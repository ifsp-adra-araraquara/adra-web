import { SemanarioResponseDTO } from './SemanarioResponseDTO';

/** Uma oficina que atende o grupo, na semana: o semanário enviado ou null (pendente). */
export interface OficinaNaSemanaDTO {
  oficinaId: number;
  nomeOficina: string;
  nomeOficineiro: string | null;
  semanario: SemanarioResponseDTO | null;
  /** O semanário tem PDF para impressão. */
  temMaterial: boolean;
}

/** Tela Semanários, modo "Por semana" (GET /api/semanarios/semana). */
export interface SemanaDoGrupoDTO {
  turmaId: number;
  nomeTurma: string;
  oficinas: OficinaNaSemanaDTO[];
}
