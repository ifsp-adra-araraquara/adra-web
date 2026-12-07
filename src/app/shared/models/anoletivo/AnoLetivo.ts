/** Um ano no seletor do topo e no calendário (espelha AnoLetivoDTO). */
export interface AnoLetivoDTO {
  ano: number;
  /** "2027-02-01". Sem configuração, 01/01 a 31/12. */
  inicio: string;
  fim: string;
  /** O Coordenador definiu o período (fora dele não há chamada). */
  configurado: boolean;
  encerrado: boolean;
}

export interface AnosDeTrabalhoDTO {
  /** O ano em curso (o seguinte, depois do encerramento). */
  anoPadrao: number;
  anos: AnoLetivoDTO[];
}
