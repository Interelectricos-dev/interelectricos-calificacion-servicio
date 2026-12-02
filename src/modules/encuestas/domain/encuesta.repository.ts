import { EncuestaExperiencia, SubmitEncuestaDTO } from './encuesta.entity';

export interface IEncuestaRepository {
  save(dto: SubmitEncuestaDTO): Promise<EncuestaExperiencia>;
  findAll(): Promise<EncuestaExperiencia[]>;
}
