-- Radius Control Tuluá · V4 · Incidentes, alertas (radicados) y adjuntos
--
-- alerts    : cada reporte de un ciudadano, con SU PROPIO radicado (RC-xxx).
-- incidents : agrupa los reportes del mismo hecho (mismo tipo, misma cuadra ≤ 100 m, ≤ 20 min).
--             Es la FUENTE DE VERDAD del estado: al atender el incidente se atienden todos sus radicados.
-- alerts.status es una copia del estado del incidente, actualizada en la misma transacción.

CREATE SEQUENCE alert_radicado_seq START WITH 100;

-- ---------------------------------------------------------------------------
-- Incidentes
-- ---------------------------------------------------------------------------
CREATE TABLE incidents (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    type              VARCHAR(30)             NOT NULL,
    urgency           VARCHAR(10)             NOT NULL,
    status            VARCHAR(20)             NOT NULL DEFAULT 'RECIBIDA',
    center            geography(Point, 4326)  NOT NULL,
    quadrant_id       VARCHAR(4)              NOT NULL REFERENCES quadrants (id),
    report_count      INTEGER                 NOT NULL DEFAULT 1,
    primary_alert_id  BIGINT,
    first_reported_at TIMESTAMPTZ             NOT NULL DEFAULT now(),
    last_reported_at  TIMESTAMPTZ             NOT NULL DEFAULT now(),
    attended_at       TIMESTAMPTZ,
    created_at        TIMESTAMPTZ             NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ             NOT NULL DEFAULT now(),

    CONSTRAINT ck_incidents_type     CHECK (type IN ('INSEGURIDAD', 'EMERGENCIA_MEDICA', 'ACCIDENTE_VIAL', 'RIESGO_VIA', 'OTRO')),
    CONSTRAINT ck_incidents_urgency  CHECK (urgency IN ('ALTA', 'MEDIA', 'BAJA')),
    CONSTRAINT ck_incidents_status   CHECK (status IN ('RECIBIDA', 'EN_REVISION', 'ATENDIDA')),
    CONSTRAINT ck_incidents_reports  CHECK (report_count >= 1),
    CONSTRAINT ck_incidents_attended CHECK ((status = 'ATENDIDA') = (attended_at IS NOT NULL))
);

COMMENT ON COLUMN incidents.center  IS 'Ubicación del primer reporte; no se mueve para que el área de la cuadra no se desplace';
COMMENT ON COLUMN incidents.urgency IS 'La urgencia más alta entre sus reportes';

-- Búsqueda de incidentes abiertos del mismo tipo cerca de un punto (agrupación por cuadra)
CREATE INDEX idx_incidents_center ON incidents USING GIST (center);
CREATE INDEX idx_incidents_open   ON incidents (type, last_reported_at) WHERE status <> 'ATENDIDA';
-- Cola del panel y estadísticas por cuadrante/turno
CREATE INDEX idx_incidents_status_last   ON incidents (status, last_reported_at DESC);
CREATE INDEX idx_incidents_quadrant_last ON incidents (quadrant_id, last_reported_at DESC);

-- ---------------------------------------------------------------------------
-- Alertas (radicados)
-- ---------------------------------------------------------------------------
CREATE TABLE alerts (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    radicado        VARCHAR(20)             NOT NULL DEFAULT ('RC-' || nextval('alert_radicado_seq')),
    citizen_id      UUID                    NOT NULL REFERENCES users (id),
    incident_id     BIGINT                  NOT NULL REFERENCES incidents (id),
    type            VARCHAR(30)             NOT NULL,
    urgency         VARCHAR(10)             NOT NULL,
    status          VARCHAR(20)             NOT NULL DEFAULT 'RECIBIDA',
    title           VARCHAR(120)            NOT NULL,
    description     VARCHAR(200)            NOT NULL,
    location        geography(Point, 4326)  NOT NULL,
    address         VARCHAR(200)            NOT NULL DEFAULT '',
    neighborhood    VARCHAR(120),
    reference       VARCHAR(80),
    location_source VARCHAR(10)             NOT NULL,
    accuracy_m      NUMERIC(8, 2),
    quadrant_id     VARCHAR(4)              NOT NULL REFERENCES quadrants (id),
    eta_min         SMALLINT                NOT NULL,
    eta_max         SMALLINT                NOT NULL,
    assignment      VARCHAR(120),
    client_sent_at  TIMESTAMPTZ,
    created_at      TIMESTAMPTZ             NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ             NOT NULL DEFAULT now(),

    CONSTRAINT uq_alerts_radicado    UNIQUE (radicado),
    CONSTRAINT ck_alerts_type        CHECK (type IN ('INSEGURIDAD', 'EMERGENCIA_MEDICA', 'ACCIDENTE_VIAL', 'RIESGO_VIA', 'OTRO')),
    CONSTRAINT ck_alerts_urgency     CHECK (urgency IN ('ALTA', 'MEDIA', 'BAJA')),
    CONSTRAINT ck_alerts_status      CHECK (status IN ('RECIBIDA', 'EN_REVISION', 'ATENDIDA')),
    CONSTRAINT ck_alerts_description CHECK (char_length(trim(description)) >= 10),
    CONSTRAINT ck_alerts_source      CHECK (location_source IN ('GPS', 'MAPA')),
    CONSTRAINT ck_alerts_accuracy    CHECK (accuracy_m IS NULL OR accuracy_m >= 0),
    CONSTRAINT ck_alerts_eta         CHECK (eta_min > 0 AND eta_max >= eta_min)
);

COMMENT ON COLUMN alerts.radicado       IS 'Número de radicado visible para el ciudadano (RC-100, RC-101, ...)';
COMMENT ON COLUMN alerts.status         IS 'Copia del estado del incidente (se actualiza en la misma transacción)';
COMMENT ON COLUMN alerts.client_sent_at IS 'Hora de envío en el dispositivo; sirve para medir el requisito de < 3 s';

CREATE INDEX idx_alerts_incident        ON alerts (incident_id);
CREATE INDEX idx_alerts_citizen_created ON alerts (citizen_id, created_at DESC);
CREATE INDEX idx_alerts_location        ON alerts USING GIST (location);
CREATE INDEX idx_alerts_created         ON alerts (created_at DESC);

-- El radicado principal del incidente (el primero). Diferida porque incidente y alerta se crean en la misma transacción.
ALTER TABLE incidents
    ADD CONSTRAINT fk_incidents_primary_alert
        FOREIGN KEY (primary_alert_id) REFERENCES alerts (id) DEFERRABLE INITIALLY DEFERRED;

-- ---------------------------------------------------------------------------
-- Adjuntos (evidencias). Límites: 2 fotos, 1 video ≤ 60 s, 1 audio ≤ 60 s por alerta
-- (la cantidad por tipo se valida en el servicio).
-- ---------------------------------------------------------------------------
CREATE TABLE attachments (
    id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    alert_id      BIGINT        NOT NULL REFERENCES alerts (id) ON DELETE CASCADE,
    kind          VARCHAR(10)   NOT NULL,
    original_name VARCHAR(255)  NOT NULL,
    content_type  VARCHAR(100)  NOT NULL,
    size_bytes    BIGINT        NOT NULL,
    duration_sec  NUMERIC(6, 2),
    storage_key   VARCHAR(255)  NOT NULL,
    created_at    TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT uq_attachments_storage_key UNIQUE (storage_key),
    CONSTRAINT ck_attachments_kind        CHECK (kind IN ('IMAGEN', 'VIDEO', 'AUDIO')),
    CONSTRAINT ck_attachments_size        CHECK (size_bytes > 0 AND size_bytes <= 31457280), -- 30 MB
    CONSTRAINT ck_attachments_duration    CHECK (duration_sec IS NULL OR (duration_sec >= 0 AND duration_sec <= 60))
);

CREATE INDEX idx_attachments_alert ON attachments (alert_id);

-- ---------------------------------------------------------------------------
-- Historial de estados del incidente (auditoría + indicadores de tiempo de atención)
-- ---------------------------------------------------------------------------
CREATE TABLE incident_status_history (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    incident_id BIGINT       NOT NULL REFERENCES incidents (id) ON DELETE CASCADE,
    from_status VARCHAR(20),
    to_status   VARCHAR(20)  NOT NULL,
    operator_id UUID         REFERENCES users (id),
    changed_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT ck_history_from CHECK (from_status IS NULL OR from_status IN ('RECIBIDA', 'EN_REVISION', 'ATENDIDA')),
    CONSTRAINT ck_history_to   CHECK (to_status IN ('RECIBIDA', 'EN_REVISION', 'ATENDIDA')),
    -- Solo hacia adelante y sin saltos: (null → RECIBIDA), RECIBIDA → EN_REVISION, EN_REVISION → ATENDIDA
    CONSTRAINT ck_history_forward CHECK (
        (from_status IS NULL AND to_status = 'RECIBIDA')
        OR (from_status = 'RECIBIDA' AND to_status = 'EN_REVISION')
        OR (from_status = 'EN_REVISION' AND to_status = 'ATENDIDA')
    )
);

CREATE INDEX idx_history_incident ON incident_status_history (incident_id, changed_at);
