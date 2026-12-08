import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { AnoTrabalhoService } from '../../../core/ano-trabalho.service';
import { AssistidoContagemDTO } from '../../../shared/models/assistido/AssistidoContagemDTO';
import { TurmaResponseDTO } from '../../../shared/models/turma/TurmaResponseDTO';

interface Previa {
  matriculados: number;
  grupos: number;
  gruposComAtendidos: number;
  atendidosEmGrupos: number;
  vagas: number;
}

/**
 * Painel de um ano que ainda não começou (ex.: 2027 durante a rematrícula): ainda não há chamada
 * nem disciplinar, então mostra quantos já estão matriculados e como ficam os grupos.
 * Os números do mês voltam quando o ano começar.
 */
@Component({
  selector: 'app-painel-previa',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="previa-titulo">
      <h2 id="previa-titulo">Prévia de {{ ano() }}</h2>
      <p class="texto">
        @if (periodo()?.configurado) {
          O ano letivo de {{ ano() }} vai de {{ dataBr(periodo()!.inicio) }} a {{ dataBr(periodo()!.fim) }}.
        } @else {
          O ano letivo de {{ ano() }} ainda não foi definido (ícone de calendário no topo).
        }
        Frequência, chamadas e disciplinar de {{ ano() }} aparecem aqui quando o ano começar.
      </p>

      @if (erro()) {
        <p class="notice notice-error" role="alert">{{ erro() }}</p>
      } @else if (dados(); as d) {
        <dl class="numeros">
          <div>
            <dt>Matriculados</dt>
            <dd>{{ d.matriculados }}</dd>
          </div>
          <div>
            <dt>Grupos com atendidos</dt>
            <dd>{{ d.gruposComAtendidos }} <small>de {{ d.grupos }}</small></dd>
          </div>
          <div>
            <dt>Ocupação dos grupos</dt>
            <dd>
              @if (ocupacao() != null) { {{ ocupacao() }}% } @else { — }
              <small>{{ d.atendidosEmGrupos }} de {{ d.vagas }} vagas</small>
            </dd>
          </div>
        </dl>
        <p class="links">
          <a routerLink="/assistidos">Ver atendidos de {{ ano() }}</a>
          <a routerLink="/turmas">Ver grupos de {{ ano() }}</a>
          <a routerLink="/pre-cadastros">Ver pré-cadastros</a>
        </p>
      } @else {
        <p class="texto" aria-busy="true">Carregando…</p>
      }
    </section>
  `,
  styles: `
    :host { display: block; }
    h2 { margin: 0 0 6px; font-size: 16px; }
    .texto { margin: 0 0 16px; font-size: 14px; color: var(--gray-600); }
    .numeros { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin: 0 0 16px; }
    .numeros div { border: 1px solid var(--gray-200); border-radius: var(--radius-sm); padding: 12px 14px; }
    dt { font-size: 13px; color: var(--gray-600); }
    dd { margin: 4px 0 0; font-size: 26px; font-weight: 700; color: var(--gray-900); }
    dd small { display: block; font-size: 12px; font-weight: 400; color: var(--gray-600); }
    .numeros div:nth-child(2) dd small { display: inline; font-size: 14px; }
    .links { display: flex; flex-wrap: wrap; gap: 8px 18px; margin: 0; font-size: 14px; }
    .links a { color: var(--color-adra-green-600); font-weight: 600; }
  `,
})
export class PainelPrevia {
  private readonly http = inject(HttpClient);
  private readonly anoTrabalho = inject(AnoTrabalhoService);

  protected readonly ano = this.anoTrabalho.ano;
  protected readonly periodo = computed(() => this.anoTrabalho.periodoDe(this.ano()) ?? null);
  protected readonly dados = signal<Previa | null>(null);
  protected readonly erro = signal<string | null>(null);
  protected readonly ocupacao = computed(() => {
    const d = this.dados();
    return d && d.vagas > 0 ? Math.round((d.atendidosEmGrupos * 100) / d.vagas) : null;
  });

  constructor() {
    effect(() => this.carregar(this.ano()));
  }

  protected dataBr(iso: string): string {
    return iso.split('-').reverse().join('/');
  }

  private async carregar(ano: number): Promise<void> {
    this.dados.set(null);
    this.erro.set(null);
    const params = new HttpParams().set('ano', ano);
    try {
      const [contagem, grupos] = await Promise.all([
        firstValueFrom(this.http.get<AssistidoContagemDTO>(`${environment.apiUrl}/api/assistidos/contagem`, { params })),
        firstValueFrom(
          this.http.get<TurmaResponseDTO[]>(`${environment.apiUrl}/api/turmas`, { params: params.set('ativo', true) }),
        ),
      ]);
      if (ano !== this.ano()) return;
      this.dados.set({
        matriculados: contagem.ativos,
        grupos: grupos.length,
        gruposComAtendidos: grupos.filter((g) => (g.quantidadeAlunos ?? 0) > 0).length,
        atendidosEmGrupos: grupos.reduce((soma, g) => soma + (g.quantidadeAlunos ?? 0), 0),
        vagas: grupos.reduce((soma, g) => soma + (g.capacidade > 0 ? g.capacidade : 0), 0),
      });
    } catch {
      if (ano === this.ano()) this.erro.set('Não foi possível carregar a prévia do ano. Tente de novo.');
    }
  }
}
