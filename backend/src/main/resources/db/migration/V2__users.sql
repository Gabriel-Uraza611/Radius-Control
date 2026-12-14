-- Radius Control Tuluá · V2 · Usuarios
-- Un solo tipo de usuario con dos roles: CITIZEN (ciudadano) y OPERATOR (sala de monitoreo).
-- El ciudadano se registra con nombre completo, cédula, correo, teléfono y acepta el tratamiento
-- de datos (Ley 1581 de 2012). El operador se crea desde la configuración (OperatorSeeder).

CREATE TABLE users (
    id                UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    role              VARCHAR(20)  NOT NULL,
    full_name         VARCHAR(120) NOT NULL,
    document_number   VARCHAR(10),
    email             VARCHAR(160) NOT NULL,
    phone             VARCHAR(10),
    password_hash     VARCHAR(100) NOT NULL,
    active            BOOLEAN      NOT NULL DEFAULT TRUE,
    email_verified_at TIMESTAMPTZ,
    data_consent_at   TIMESTAMPTZ,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    last_login_at     TIMESTAMPTZ,

    CONSTRAINT uq_users_email           UNIQUE (email),
    CONSTRAINT uq_users_document_number UNIQUE (document_number),
    CONSTRAINT ck_users_role            CHECK (role IN ('CITIZEN', 'OPERATOR')),
    CONSTRAINT ck_users_full_name       CHECK (char_length(trim(full_name)) >= 3),
    CONSTRAINT ck_users_email_lower     CHECK (email = lower(email)),
    CONSTRAINT ck_users_document_format CHECK (document_number ~ '^[0-9]{6,10}$'),
    CONSTRAINT ck_users_phone_format    CHECK (phone ~ '^3[0-9]{9}$'),
    -- Al ciudadano se le exigen cédula, teléfono y consentimiento de datos
    CONSTRAINT ck_users_citizen_fields  CHECK (
        role <> 'CITIZEN'
        OR (document_number IS NOT NULL AND phone IS NOT NULL AND data_consent_at IS NOT NULL)
    )
);

COMMENT ON TABLE  users                   IS 'Ciudadanos y operadores de la sala de monitoreo';
COMMENT ON COLUMN users.document_number   IS 'Cédula de ciudadanía (solo dígitos)';
COMMENT ON COLUMN users.phone             IS 'Celular colombiano de 10 dígitos que inicia en 3';
COMMENT ON COLUMN users.email_verified_at IS 'Null mientras el correo no se verifique; sin verificar no se puede reportar';
COMMENT ON COLUMN users.data_consent_at   IS 'Aceptación de la política de tratamiento de datos (Ley 1581/2012)';
