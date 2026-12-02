-- ====================================================================
-- MIGRACIÓN: Encuesta en 2 Pasos (Etiquetas Rápidas + Experiencia Gerencia)
-- Proyecto: Intereléctricos - Sistema de Calificación de Servicio
-- ====================================================================
-- 100% retrocompatible con las calificaciones y asesores existentes.

-- 1. Agregar columna de etiquetas rápidas en calificaciones (Paso 1)
ALTER TABLE calificaciones
ADD COLUMN IF NOT EXISTS etiquetas TEXT[] NOT NULL DEFAULT '{}'::TEXT[];

-- 2. Crear tabla de encuestas de experiencia de Gerencia (Paso 2 opcional)
CREATE TABLE IF NOT EXISTS encuestas_experiencia (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    calificacion_id UUID REFERENCES calificaciones(id) ON DELETE SET NULL,
    asesor_id UUID REFERENCES asesores(id) ON DELETE SET NULL,
    motivos_compra TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
    falto_producto BOOLEAN NOT NULL DEFAULT FALSE,
    producto_faltante TEXT,
    nps SMALLINT CHECK (nps >= 1 AND nps <= 10),
    sugerencia TEXT,
    device_id VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2.1. Asegurar columna sugerencia si la tabla ya había sido creada previamente
ALTER TABLE encuestas_experiencia
ADD COLUMN IF NOT EXISTS sugerencia TEXT;

-- 3. Índices para analítica en Dashboard
CREATE INDEX IF NOT EXISTS idx_encuestas_created_at ON encuestas_experiencia(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_encuestas_asesor_id ON encuestas_experiencia(asesor_id);
CREATE INDEX IF NOT EXISTS idx_encuestas_falto_producto ON encuestas_experiencia(falto_producto) WHERE falto_producto = TRUE;

-- 4. Políticas RLS (Solo inserción pública y lectura para métricas)
ALTER TABLE encuestas_experiencia ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'encuestas_experiencia' AND policyname = 'Permitir insertar encuestas de experiencia'
    ) THEN
        CREATE POLICY "Permitir insertar encuestas de experiencia"
        ON encuestas_experiencia FOR INSERT WITH CHECK (true);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'encuestas_experiencia' AND policyname = 'Permitir lectura de encuestas de experiencia'
    ) THEN
        CREATE POLICY "Permitir lectura de encuestas de experiencia"
        ON encuestas_experiencia FOR SELECT USING (true);
    END IF;
END $$;
