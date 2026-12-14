-- Radius Control Tuluá · V6 · Caché de geocodificación y códigos de verificación

-- Caché de direcciones de Nominatim (OpenStreetMap, gratuito, límite 1 req/s).
-- cell_key = lat/lng redondeados a 4 decimales (~11 m), p. ej. '4.0847:-76.1954'.
CREATE TABLE geocode_cache (
    cell_key     VARCHAR(32)   PRIMARY KEY,
    address      VARCHAR(200)  NOT NULL,
    landmark     VARCHAR(120),
    sector       VARCHAR(80),
    neighborhood VARCHAR(120),
    cached_at    TIMESTAMPTZ   NOT NULL DEFAULT now()
);

-- Códigos de 6 dígitos enviados por correo (verificación de cuenta y recuperación de contraseña).
-- Solo se guarda el hash del código.
CREATE TABLE email_verifications (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    purpose     VARCHAR(20)   NOT NULL,
    code_hash   VARCHAR(100)  NOT NULL,
    attempts    SMALLINT      NOT NULL DEFAULT 0,
    expires_at  TIMESTAMPTZ   NOT NULL,
    consumed_at TIMESTAMPTZ,
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT ck_verifications_purpose  CHECK (purpose IN ('VERIFY_EMAIL', 'RESET_PASSWORD')),
    CONSTRAINT ck_verifications_attempts CHECK (attempts BETWEEN 0 AND 5),
    CONSTRAINT ck_verifications_expiry   CHECK (expires_at > created_at)
);

CREATE INDEX idx_verifications_user ON email_verifications (user_id, purpose, created_at DESC);
