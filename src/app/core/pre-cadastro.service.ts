import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  AnexosPreCadastro,
  CorrecaoPreCadastroDTO,
  DesfazerAprovacaoPreviaDTO,
  PreCadastroRequestDTO,
  PreCadastroResponseDTO,
  PreCadastroResumoDTO,
  StatusPreCadastro,
} from '../shared/models/precadastro/PreCadastro';
import { AssistidoRequestDTO } from '../shared/models/assistido/AssistidoRequestDTO';
import { UrlArquivoDTO } from '../shared/models/arquivo/UrlArquivoDTO';
import { ComparacaoRematriculaDTO, InscricaoAbertaDTO } from '../shared/models/matricula/Matricula';

@Injectable({ providedIn: 'root' })
export class PreCadastroService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/api/pre-cadastro`;

  /** Multipart: "dados" em JSON + comprovante de endereço + foto e documentos opcionais. Devolve o protocolo (id do pré-cadastro). */
  async registrarPublico(dto: PreCadastroRequestDTO, anexos: AnexosPreCadastro, captcha: string): Promise<number | null> {
    const corpo = new FormData();
    corpo.append('dados', new Blob([JSON.stringify(dto)], { type: 'application/json' }));
    corpo.append('captcha', captcha);
    if (anexos.foto) corpo.append('foto', anexos.foto);
    anexos.documentosCrianca.forEach((arquivo) => corpo.append('documentosCrianca', arquivo));
    anexos.documentosResponsavel.forEach((arquivo) => corpo.append('documentosResponsavel', arquivo));
    anexos.comprovanteEndereco.forEach((arquivo) => corpo.append('comprovanteEndereco', arquivo));
    const resposta = await firstValueFrom(this.http.post<{ preCadastroId: number | null }>(this.api, corpo));
    return resposta?.preCadastroId ?? null;
  }

  /** {@code ano} null = inscrições de todos os anos. */
  listar(status: StatusPreCadastro, ano: number | null = null): Promise<PreCadastroResumoDTO[]> {
    const params: Record<string, string> = { status };
    if (ano != null) params['ano'] = String(ano);
    return firstValueFrom(this.http.get<PreCadastroResumoDTO[]>(this.api, { params }));
  }

  /** Link público (sem login): de que ano é a inscrição feita hoje. */
  inscricao(): Promise<InscricaoAbertaDTO> {
    return firstValueFrom(this.http.get<InscricaoAbertaDTO>(`${this.api}/inscricao`));
  }

  comparacao(preCadastroId: number): Promise<ComparacaoRematriculaDTO> {
    return firstValueFrom(this.http.get<ComparacaoRematriculaDTO>(`${this.api}/${preCadastroId}/comparacao`));
  }

  /** {@code ficha}: dados revisados na avaliação (null = a ficha fica como está). */
  rematricular(preCadastroId: number, turmaId: number, ficha: AssistidoRequestDTO | null = null): Promise<PreCadastroResponseDTO> {
    return firstValueFrom(
      this.http.post<PreCadastroResponseDTO>(`${this.api}/${preCadastroId}/rematricular`, { turmaId, ficha }),
    );
  }

  buscar(preCadastroId: number): Promise<PreCadastroResponseDTO> {
    return firstValueFrom(this.http.get<PreCadastroResponseDTO>(`${this.api}/${preCadastroId}`));
  }

  urlDoArquivo(preCadastroId: number, arquivoId: number): Promise<UrlArquivoDTO> {
    return firstValueFrom(this.http.get<UrlArquivoDTO>(`${this.api}/${preCadastroId}/arquivos/${arquivoId}/url`));
  }

  rascunhoAssistido(preCadastroId: number): Promise<AssistidoRequestDTO> {
    return firstValueFrom(this.http.get<AssistidoRequestDTO>(`${this.api}/${preCadastroId}/rascunho-assistido`));
  }

  aprovar(preCadastroId: number, dto: AssistidoRequestDTO): Promise<PreCadastroResponseDTO> {
    return firstValueFrom(this.http.post<PreCadastroResponseDTO>(`${this.api}/${preCadastroId}/aprovar`, dto));
  }

  reprovar(preCadastroId: number, motivo: string): Promise<PreCadastroResponseDTO> {
    return firstValueFrom(this.http.patch<PreCadastroResponseDTO>(`${this.api}/${preCadastroId}/reprovar`, { motivo }));
  }

  colocarNaListaEspera(preCadastroId: number, observacao: string): Promise<PreCadastroResponseDTO> {
    return firstValueFrom(this.http.patch<PreCadastroResponseDTO>(`${this.api}/${preCadastroId}/lista-espera`, { observacao }));
  }

  /** "Matrícula do próximo ano": muda o ano da inscrição sem aprovar (ou devolve ao ano atual). */
  moverParaAno(preCadastroId: number, ano: number): Promise<PreCadastroResponseDTO> {
    return firstValueFrom(this.http.patch<PreCadastroResponseDTO>(`${this.api}/${preCadastroId}/ano`, { ano }));
  }

  /** Correção da inscrição na avaliação: fica gravada e vale para a lista, a impressão e a aprovação. */
  corrigir(preCadastroId: number, dto: CorrecaoPreCadastroDTO): Promise<PreCadastroResponseDTO> {
    return firstValueFrom(this.http.put<PreCadastroResponseDTO>(`${this.api}/${preCadastroId}/dados`, dto));
  }

  /** "É a mesma pessoa": a ficha antiga sem CPF recebe o CPF da inscrição (vira rematrícula). */
  vincularFicha(preCadastroId: number, assistidoId: number): Promise<PreCadastroResponseDTO> {
    return firstValueFrom(
      this.http.post<PreCadastroResponseDTO>(`${this.api}/${preCadastroId}/vincular-ficha`, { assistidoId }),
    );
  }

  /** Se a aprovação pode ser desfeita e o que sai junto. Só o Coordenador. */
  previaDesfazerAprovacao(preCadastroId: number): Promise<DesfazerAprovacaoPreviaDTO> {
    return firstValueFrom(this.http.get<DesfazerAprovacaoPreviaDTO>(`${this.api}/${preCadastroId}/desfazer-aprovacao`));
  }

  /** Aprovação por engano: a inscrição volta para a lista de espera. */
  desfazerAprovacao(preCadastroId: number): Promise<PreCadastroResponseDTO> {
    return firstValueFrom(this.http.post<PreCadastroResponseDTO>(`${this.api}/${preCadastroId}/desfazer-aprovacao`, null));
  }

  /** Reprovada por engano: volta para a lista de espera. */
  reconsiderar(preCadastroId: number): Promise<PreCadastroResponseDTO> {
    return firstValueFrom(this.http.post<PreCadastroResponseDTO>(`${this.api}/${preCadastroId}/reconsiderar`, null));
  }

  salvarObservacao(preCadastroId: number, observacao: string): Promise<void> {
    return firstValueFrom(this.http.patch<void>(`${this.api}/${preCadastroId}/observacao`, { observacao }));
  }
}
