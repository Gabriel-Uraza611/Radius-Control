-- Radius Control Tuluá · V5 · Acciones del operador sobre un incidente
-- Las unidades en campo (patrullas/ambulancias) están fuera del alcance: el operador gestiona
-- externamente a quién envía; aquí solo queda el registro de que despachó.

CREATE TABLE dispatches (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    incident_id   BIGINT        NOT NULL REFERENCES incidents (id) ON DELETE CASCADE,
    quadrant_id   VARCHAR(4)    NOT NULL REFERENCES quadrants (id),
    operator_id   UUID          NOT NULL REFERENCES users (id),
    note          VARCHAR(500),
    dispatched_at TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX idx_dispatches_incident ON dispatches (incident_id, dispatched_at);

CREATE TABLE entity_notifications (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    incident_id BIGINT       NOT NULL REFERENCES incidents (id) ON DELETE CASCADE,
    entity      VARCHAR(20)  NOT NULL,
    operator_id UUID         NOT NULL REFERENCES users (id),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT ck_notifications_entity CHECK (entity IN ('CELSIA', 'BOMBEROS'))
);

CREATE INDEX idx_notifications_incident ON entity_notifications (incident_id, created_at);

-- Bitácora central: novedades que registra el operador
CREATE TABLE log_entries (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    incident_id BIGINT         NOT NULL REFERENCES incidents (id) ON DELETE CASCADE,
    operator_id UUID           NOT NULL REFERENCES users (id),
    note        VARCHAR(1000)  NOT NULL,
    created_at  TIMESTAMPTZ    NOT NULL DEFAULT now(),

    CONSTRAINT ck_log_note CHECK (char_length(trim(note)) > 0)
);

CREATE INDEX idx_log_entries_incident ON log_entries (incident_id, created_at);
