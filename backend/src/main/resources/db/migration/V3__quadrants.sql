-- Radius Control Tuluá · V3 · Cuadrantes policiales
-- Cada alerta se asigna al cuadrante cuyo polígono la contiene (ST_Contains) o, si cae fuera,
-- al más cercano. eta_*_minutes es el tiempo estimado base de llegada (urgencia ALTA).

CREATE TABLE quadrants (
    id              VARCHAR(4)                     PRIMARY KEY,
    number          SMALLINT                       NOT NULL,
    name            VARCHAR(60)                    NOT NULL,
    zone            VARCHAR(80)                    NOT NULL,
    station         VARCHAR(80)                    NOT NULL,
    area            geometry(MultiPolygon, 4326)   NOT NULL,
    eta_min_minutes SMALLINT                       NOT NULL,
    eta_max_minutes SMALLINT                       NOT NULL,

    CONSTRAINT uq_quadrants_number UNIQUE (number),
    CONSTRAINT ck_quadrants_eta    CHECK (eta_min_minutes > 0 AND eta_max_minutes >= eta_min_minutes)
);

CREATE INDEX idx_quadrants_area ON quadrants USING GIST (area);

-- ---------------------------------------------------------------------------
-- Semilla: 5 cuadrantes del casco urbano de Tuluá.
-- IMPORTANTE: son rectángulos APROXIMADOS que cubren el casco urbano sin solaparse.
-- Reemplazar por los polígonos oficiales (dibujados en geojson.io) en una migración nueva,
-- p. ej. UPDATE quadrants SET area = ST_Multi(ST_GeomFromGeoJSON('...')) WHERE id = 'C4';
--
--   lat 4.092 – 4.110  │            C1 Norte               │
--   lat 4.078 – 4.092  │ C2 Occidente │ C4 Centro │ C3 Oriente │
--   lat 4.060 – 4.078  │            C5 Sur                 │
--                      lng -76.225   -76.203   -76.188   -76.165
-- ST_MakeEnvelope(xmin = lng mín, ymin = lat mín, xmax = lng máx, ymax = lat máx, SRID)
-- ---------------------------------------------------------------------------
INSERT INTO quadrants (id, number, name, zone, station, area, eta_min_minutes, eta_max_minutes) VALUES
    ('C1', 1, 'Norte',                   'Zona Norte - La Victoria', 'Estación Norte Tuluá',
        ST_Multi(ST_MakeEnvelope(-76.225, 4.092, -76.165, 4.110, 4326)), 10, 15),
    ('C2', 2, 'Occidente',               'Zona Occidente - Sajonia', 'Estación Occidente Tuluá',
        ST_Multi(ST_MakeEnvelope(-76.225, 4.078, -76.203, 4.092, 4326)), 10, 15),
    ('C3', 3, 'Oriente',                 'Zona Oriente - Céspedes',  'Estación Oriente Tuluá',
        ST_Multi(ST_MakeEnvelope(-76.188, 4.078, -76.165, 4.092, 4326)), 9, 14),
    ('C4', 4, 'Centro (Zona Comercial)', 'Zona Centro - Río Tuluá',  'Estación Central Tuluá',
        ST_Multi(ST_MakeEnvelope(-76.203, 4.078, -76.188, 4.092, 4326)), 8, 12),
    ('C5', 5, 'Sur',                     'Zona Sur - Maracaibo',     'Estación Sur Tuluá',
        ST_Multi(ST_MakeEnvelope(-76.225, 4.060, -76.165, 4.078, 4326)), 12, 18);
