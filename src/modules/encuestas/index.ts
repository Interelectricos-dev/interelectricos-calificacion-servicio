import { SupabaseEncuestaRepository } from './infrastructure/supabase-encuesta.repository';
import { EncuestaService } from './services/encuesta.service';
import { DeviceRateLimiterService } from '@/modules/calificaciones/services/rate-limiter.service';

export * from './domain/encuesta.entity';
export * from './domain/encuesta.repository';
export * from './services/encuesta.service';

const defaultEncuestaRepository = new SupabaseEncuestaRepository();
const defaultRateLimiter = new DeviceRateLimiterService();

export const encuestaService = new EncuestaService(defaultEncuestaRepository, defaultRateLimiter);
