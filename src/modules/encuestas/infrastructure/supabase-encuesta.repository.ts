import { IEncuestaRepository } from '../domain/encuesta.repository';
import { EncuestaExperiencia, SubmitEncuestaDTO } from '../domain/encuesta.entity';
import { getSupabaseClient } from '@/lib/supabase/client';

const IN_MEMORY_ENCUESTAS: EncuestaExperiencia[] = [];

export class SupabaseEncuestaRepository implements IEncuestaRepository {
  async save(dto: SubmitEncuestaDTO): Promise<EncuestaExperiencia> {
    const supabase = getSupabaseClient();

    if (!supabase) {
      const newEncuesta: EncuestaExperiencia = {
        id: crypto.randomUUID ? crypto.randomUUID() : 'mock_enc_' + Date.now(),
        calificacionId: dto.calificacionId || null,
        asesorId: dto.asesorId || null,
        motivosCompra: dto.motivosCompra || [],
        faltoProducto: Boolean(dto.faltoProducto),
        productoFaltante: dto.productoFaltante || null,
        nps: dto.nps ?? null,
        sugerencia: dto.sugerencia || null,
        deviceId: dto.deviceId || null,
        createdAt: new Date().toISOString(),
      };
      IN_MEMORY_ENCUESTAS.unshift(newEncuesta);
      return newEncuesta;
    }

    const { data, error } = await supabase
      .from('encuestas_experiencia')
      .insert({
        calificacion_id: dto.calificacionId || null,
        asesor_id: dto.asesorId || null,
        motivos_compra: dto.motivosCompra || [],
        falto_producto: Boolean(dto.faltoProducto),
        producto_faltante: dto.productoFaltante || null,
        nps: dto.nps ?? null,
        sugerencia: dto.sugerencia || null,
        device_id: dto.deviceId || null,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(
        `Error al registrar encuesta de experiencia: ${error?.message || 'Error desconocido'}`
      );
    }

    return this.mapToDomain(data);
  }

  async findAll(): Promise<EncuestaExperiencia[]> {
    const supabase = getSupabaseClient();

    if (!supabase) {
      return IN_MEMORY_ENCUESTAS;
    }

    const { data, error } = await supabase
      .from('encuestas_experiencia')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) {
      return [];
    }

    return data.map(this.mapToDomain);
  }

  private mapToDomain(row: Record<string, unknown>): EncuestaExperiencia {
    return {
      id: String(row.id),
      calificacionId: row.calificacion_id ? String(row.calificacion_id) : null,
      asesorId: row.asesor_id ? String(row.asesor_id) : null,
      motivosCompra: Array.isArray(row.motivos_compra) ? row.motivos_compra.map(String) : [],
      faltoProducto: Boolean(row.falto_producto),
      productoFaltante: row.producto_faltante ? String(row.producto_faltante) : null,
      nps: row.nps !== null && row.nps !== undefined ? Number(row.nps) : null,
      sugerencia: row.sugerencia ? String(row.sugerencia) : null,
      deviceId: row.device_id ? String(row.device_id) : null,
      createdAt: String(row.created_at || new Date().toISOString()),
    };
  }
}
