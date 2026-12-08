import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../environments/environment';
import { Role } from '../shared/enum/role.enum';
import { AnoLetivoDTO, AnosDeTrabalhoDTO } from '../shared/models/anoletivo/AnoLetivo';
import { AuthService } from './auth.service';

const PREFIXO = 'adra.anoTrabalho.';

/** O que fica guardado: o ano escolhido e qual era o padrão naquela hora. */
interface Escolha {
  ano: number;
  padrao: number;
}

/**
 * "Ano de trabalho" do topo do sistema. Coordenador e Assistente Social escolhem o ano (ex.: 2027
 * durante a rematrícula) e Atendidos, Grupos, Semanários e Pré-cadastros mostram aquele ano. Os
 * demais perfis ficam sempre no ano em curso. A escolha fica guardada por usuário neste navegador e
 * volta ao ano em curso quando ele muda (ex.: depois do encerramento do ano).
 *
 * Também guarda o ano letivo (período de atividades) de cada ano, que o Coordenador define pelo topo.
 */
@Injectable({ providedIn: 'root' })
export class AnoTrabalhoService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly api = `${environment.apiUrl}/api/anos-letivos`;

  readonly anoPadrao = signal(new Date().getFullYear());
  readonly anos = signal<AnoLetivoDTO[]>([]);
  private readonly escolhido = signal<number | null>(null);

  readonly podeTrocar = computed(() => {
    const perfil = this.auth.currentProfile();
    return perfil === Role.COORD || perfil === Role.ASSISTENTE;
  });
  /** Só o Coordenador define o ano letivo (período de atividades). */
  readonly podeDefinirAnoLetivo = computed(() => this.auth.currentProfile() === Role.COORD);
  readonly ano = computed(() => {
    const escolhido = this.escolhido();
    return this.podeTrocar() && escolhido != null ? escolhido : this.anoPadrao();
  });
  readonly foraDoPadrao = computed(() => this.ano() !== this.anoPadrao());

  async carregar(): Promise<void> {
    try {
      const resposta = await firstValueFrom(this.http.get<AnosDeTrabalhoDTO>(this.api));
      this.anoPadrao.set(resposta.anoPadrao);
      this.anos.set(resposta.anos);
      const guardada = this.lerEscolha();
      const valida = guardada && guardada.padrao === resposta.anoPadrao && resposta.anos.some((a) => a.ano === guardada.ano);
      this.escolhido.set(valida ? guardada.ano : null);
    } catch {
      // Sem a lista, fica no ano em curso (o comportamento de sempre).
    }
  }

  escolher(ano: number): void {
    this.escolhido.set(ano === this.anoPadrao() ? null : ano);
    this.gravarEscolha(ano);
  }

  /** Período do ano (o configurado ou o ano inteiro); undefined se o ano não está na lista. */
  periodoDe(ano: number): AnoLetivoDTO | undefined {
    return this.anos().find((a) => a.ano === ano);
  }

  /**
   * Período do ano de trabalho para telas por data (relatórios, frequência, calendário): o ano
   * letivo configurado, ou o ano inteiro. null no ano em curso (a tela segue com "hoje").
   */
  periodoForaDoAnoCorrente(): { inicio: string; fim: string } | null {
    const ano = this.ano();
    if (ano === new Date().getFullYear()) return null;
    const periodo = this.periodoDe(ano);
    return periodo ? { inicio: periodo.inicio, fim: periodo.fim } : { inicio: `${ano}-01-01`, fim: `${ano}-12-31` };
  }

  /**
   * Mês (AAAA-MM) em que telas mensais abrem: {@code mesAtual} no ano em curso; o último mês do
   * ano letivo num ano que já passou; o primeiro num ano que ainda não começou.
   */
  mesPadrao(mesAtual: string): string {
    const periodo = this.periodoForaDoAnoCorrente();
    if (!periodo) return mesAtual;
    return (this.ano() < new Date().getFullYear() ? periodo.fim : periodo.inicio).slice(0, 7);
  }

  /** Acrescenta {@code ano} só para quem troca o ano (para os demais a API ignora mesmo). */
  paramAno(params: HttpParams = new HttpParams()): HttpParams {
    return this.podeTrocar() ? params.set('ano', this.ano()) : params;
  }

  /**
   * Chama {@code acao} quando o ano muda (não na primeira leitura). Usar no construtor do
   * componente: o efeito vive enquanto o componente existir.
   */
  aoTrocar(acao: () => void): void {
    let anterior: number | undefined;
    effect(() => {
      const atual = this.ano();
      if (anterior !== undefined && anterior !== atual) {
        untracked(acao);
      }
      anterior = atual;
    });
  }

  async salvarAnoLetivo(ano: number, inicio: string, fim: string): Promise<AnoLetivoDTO> {
    const salvo = await firstValueFrom(this.http.put<AnoLetivoDTO>(`${this.api}/${ano}`, { inicio, fim }));
    await this.carregar();
    return salvo;
  }

  async removerAnoLetivo(ano: number): Promise<void> {
    await firstValueFrom(this.http.delete<AnoLetivoDTO>(`${this.api}/${ano}`));
    await this.carregar();
  }

  private chave(): string | null {
    const id = this.auth.currentUserResponse?.()?.usuarioId;
    return id ? PREFIXO + id : null;
  }

  private lerEscolha(): Escolha | null {
    const chave = this.chave();
    if (!chave) return null;
    try {
      const valor: unknown = JSON.parse(localStorage.getItem(chave) ?? 'null');
      if (valor && typeof valor === 'object' && 'ano' in valor && 'padrao' in valor) {
        const { ano, padrao } = valor as Escolha;
        return typeof ano === 'number' && typeof padrao === 'number' ? { ano, padrao } : null;
      }
      return null;
    } catch {
      return null;
    }
  }

  private gravarEscolha(ano: number): void {
    const chave = this.chave();
    if (!chave) return;
    try {
      localStorage.setItem(chave, JSON.stringify({ ano, padrao: this.anoPadrao() } satisfies Escolha));
    } catch {
      // Sem armazenamento: a escolha vale só até recarregar a página.
    }
  }
}
