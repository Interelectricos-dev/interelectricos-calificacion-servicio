-- ====================================================================
-- INTERELÉCTRICOS - ESQUEMA DE BASE DE DATOS (SUPABASE / POSTGRESQL)
-- ====================================================================

-- 1. Tabla de Asesores y Puntos de Atención (Mostrador y Ventanilla)
CREATE TABLE IF NOT EXISTS asesores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo_slug VARCHAR(50) UNIQUE NOT NULL,      -- Slug para el QR (ej: "carlos-mendez" o "ventanilla-entregas")
    nombre VARCHAR(120) NOT NULL,
    cargo VARCHAR(100) DEFAULT 'Asesor Comercial',
    tipo VARCHAR(30) NOT NULL DEFAULT 'asesor' CHECK (tipo IN ('asesor', 'punto_atencion')),
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Tabla de Calificaciones (Paso 1: 1-5 Rayos + Etiquetas Rápidas + Comentario)
CREATE TABLE IF NOT EXISTS calificaciones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asesor_id UUID REFERENCES asesores(id) ON DELETE CASCADE NOT NULL,
    estrellas INT CHECK (estrellas >= 1 AND estrellas <= 5) NOT NULL,
    etiquetas TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
    comentario TEXT,
    device_id VARCHAR(100),                      -- Identificador anónimo para control de cooldown
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2.1. Tabla de Encuestas de Experiencia (Paso 2 Opcional de Gerencia: Motivos, Faltantes y NPS)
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

-- 3. Índices de Rendimiento
CREATE INDEX IF NOT EXISTS idx_calificaciones_asesor_id ON calificaciones(asesor_id);
CREATE INDEX IF NOT EXISTS idx_calificaciones_created_at ON calificaciones(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_asesores_codigo_slug ON asesores(codigo_slug);
CREATE INDEX IF NOT EXISTS idx_asesores_tipo ON asesores(tipo);
CREATE INDEX IF NOT EXISTS idx_encuestas_created_at ON encuestas_experiencia(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_encuestas_asesor_id ON encuestas_experiencia(asesor_id);
CREATE INDEX IF NOT EXISTS idx_encuestas_falto_producto ON encuestas_experiencia(falto_producto) WHERE falto_producto = TRUE;

-- 4. Seguridad a nivel de fila (Row Level Security - RLS)
ALTER TABLE asesores ENABLE ROW LEVEL SECURITY;
ALTER TABLE calificaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE encuestas_experiencia ENABLE ROW LEVEL SECURITY;

-- Asesores: Permitir lectura pública de asesores activos
CREATE POLICY "Permitir lectura de asesores activos" 
ON asesores FOR SELECT USING (true);

-- Asesores: Permitir insertar nuevos asesores desde el panel
CREATE POLICY "Permitir crear asesores" 
ON asesores FOR INSERT WITH CHECK (true);

-- Asesores: Permitir dar de baja / reactivar asesores
CREATE POLICY "Permitir actualizar estado de asesores" 
ON asesores FOR UPDATE USING (true);

-- Calificaciones: Permitir que los clientes inserten su calificación
CREATE POLICY "Permitir insertar calificaciones" 
ON calificaciones FOR INSERT WITH CHECK (true);

-- Calificaciones: Permitir lectura para métricas y buzón de opiniones
CREATE POLICY "Permitir lectura de calificaciones" 
ON calificaciones FOR SELECT USING (true);

-- Encuestas de experiencia (Paso 2): Permitir inserción pública y lectura administrativa
CREATE POLICY "Permitir insertar encuestas de experiencia"
ON encuestas_experiencia FOR INSERT WITH CHECK (true);

CREATE POLICY "Permitir lectura de encuestas de experiencia"
ON encuestas_experiencia FOR SELECT USING (true);
