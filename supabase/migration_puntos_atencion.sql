-- ====================================================================
-- MIGRACIÓN: Soporte para Puntos de Atención (Ventanilla de Entregas)
-- Proyecto: Intereléctricos - Sistema de Calificación de Servicio
-- ====================================================================
-- Esta migración es 100% retrocompatible: todos los asesores existentes
-- conservan sus calificaciones, slugs y QRs físicos bajo tipo = 'asesor'.

-- 1. Agregar columna clasificadora 'tipo' en la tabla asesores
ALTER TABLE asesores
ADD COLUMN IF NOT EXISTS tipo VARCHAR(30) NOT NULL DEFAULT 'asesor';

-- 2. Restricción de integridad para valores permitidos
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'asesores_tipo_check'
    ) THEN
        ALTER TABLE asesores
        ADD CONSTRAINT asesores_tipo_check CHECK (tipo IN ('asesor', 'punto_atencion'));
    END IF;
END $$;

-- 3. Índice para optimizar filtros por área/tipo
CREATE INDEX IF NOT EXISTS idx_asesores_tipo ON asesores(tipo);

-- 4. (Opcional) Crear el punto inicial de Ventanilla de Entregas
--    También puede crearse directamente desde el panel administrativo en /asesores
INSERT INTO asesores (codigo_slug, nombre, cargo, tipo, activo)
VALUES ('ventanilla-entregas', 'Ventanilla de Entregas', 'Entrega de Pedidos', 'punto_atencion', true)
ON CONFLICT (codigo_slug) DO NOTHING;
