-- Radius Control Tuluá · V7 · Administración de cuadrantes
-- Los 5 cuadrantes de V3 son aproximados. Desde el panel del operador se pueden reemplazar sus
-- coordenadas por las oficiales de la Policía sin tocar código; `official` distingue unos de otros.

ALTER TABLE quadrants
    ADD COLUMN official   BOOLEAN     NOT NULL DEFAULT FALSE,
    ADD COLUMN updated_at TIMESTAMPTZ,
    ADD COLUMN updated_by UUID        REFERENCES users (id);

COMMENT ON COLUMN quadrants.official   IS 'TRUE cuando el polígono son los límites oficiales entregados por la Policía';
COMMENT ON COLUMN quadrants.updated_by IS 'Operador que cambió por última vez el polígono o los datos';

-- Un polígono de cuadrante debe ser válido para que ST_Contains asigne bien las alertas
ALTER TABLE quadrants
    ADD CONSTRAINT ck_quadrants_area_valid CHECK (ST_IsValid(area) AND NOT ST_IsEmpty(area));
