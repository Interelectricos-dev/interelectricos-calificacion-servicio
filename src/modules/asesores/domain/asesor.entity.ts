export type TipoAtencion = 'asesor' | 'punto_atencion';

export interface Asesor {
  id: string;
  codigoSlug: string;
  nombre: string;
  cargo?: string | null;
  tipo: TipoAtencion;
  activo: boolean;
  createdAt: string;
}

export interface CreateAsesorDTO {
  codigoSlug: string;
  nombre: string;
  cargo?: string;
  tipo?: TipoAtencion;
  activo?: boolean;
}

