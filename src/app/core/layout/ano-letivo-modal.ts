import { ChangeDetectionStrategy, Component, computed, effect, inject, model, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

import { AnoTrabalhoService } from '../ano-trabalho.service';
import { Button } from '../../shared/components/button/button';
import { Input as AppInput } from '../../shared/components/input/input';
import { Modal } from '../../shared/components/modal/modal';
import { Select, SelectOption } from '../../shared/components/select/select';
import { mensagemErro } from '../../shared/utils/erro-http.util';

/**
 * "Ano letivo" (Coordenador): define o período de atividades do ano em curso ou do seguinte.
 * Fora dele não há chamada nem falta. Abre pelo topo (ao lado do ano de trabalho) e pelo Calendário.
 */
@Component({
  selector: 'app-ano-letivo-modal',
  imports: [FormsModule, AppInput, Button, Modal, Select],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [(open)]="open" title="Ano letivo" size="sm">
      <p class="dica">
        Período de atividades do ano. Fora dele não há chamada: nenhum grupo fica com chamada pendente e ninguém leva
        falta. Chamadas já lançadas precisam ficar dentro do período.
      </p>
      @if (erro()) {
        <div class="notice notice-error" role="alert">{{ erro() }}</div>
      }
      @if (opcoes().length > 1) {
        <div class="field">
          <label for="ano-letivo-ano">Ano</label>
          <app-select id="ano-letivo-ano" [options]="opcoes()" [ngModel]="ano()" (ngModelChange)="trocarAno($event)" />
        </div>
      }
      <p class="situacao">
        @if (periodo()?.configurado) {
          <b>{{ ano() }}:</b> {{ dataBr(periodo()!.inicio) }} a {{ dataBr(periodo()!.fim) }}.
        } @else {
          <b>{{ ano() }}:</b> ainda não definido, o ano inteiro tem chamada.
        }
      </p>
      <div class="form-row">
        <app-input label="Início" type="date" [required]="true" [ngModel]="inicio()" (ngModelChange)="inicio.set($event)" />
        <app-input label="Fim" type="date" [required]="true" [ngModel]="fim()" (ngModelChange)="fim.set($event)" />
      </div>
      <ng-template #footer>
        @if (periodo()?.configurado) {
          <app-button variant="secondary" [disabled]="salvando()" (click)="usarAnoInteiro()">Usar o ano inteiro</app-button>
        }
        <app-button [loading]="salvando()" (click)="salvar()">Salvar</app-button>
      </ng-template>
    </app-modal>
  `,
  styles: `
    .dica { margin: 0 0 12px; font-size: 14px; color: var(--gray-600); }
    .situacao { margin: 0 0 12px; font-size: 14px; }
  `,
})
export class AnoLetivoModal {
  private readonly servico = inject(AnoTrabalhoService);

  readonly open = model(false);
  /** Ano sugerido ao abrir; se não puder ser definido, cai no ano em curso. */
  readonly ano = model(new Date().getFullYear());

  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly inicio = signal('');
  protected readonly fim = signal('');

  /** Só o ano corrente e o seguinte, e não encerrados (mesma regra da API). */
  protected readonly editaveis = computed(() => {
    const corrente = new Date().getFullYear();
    return [corrente, corrente + 1].filter((a) => !this.servico.periodoDe(a)?.encerrado);
  });
  protected readonly opcoes = computed<SelectOption<number>[]>(() =>
    this.editaveis().map((a) => ({ value: a, label: String(a) })),
  );
  protected readonly periodo = computed(() => this.servico.periodoDe(this.ano()) ?? null);

  constructor() {
    effect(() => {
      if (!this.open()) return;
      untracked(() => {
        const editaveis = this.editaveis();
        if (!editaveis.includes(this.ano()) && editaveis.length) this.ano.set(editaveis[0]);
        this.preencher();
        this.erro.set(null);
      });
    });
  }

  protected trocarAno(ano: number): void {
    this.ano.set(ano);
    this.preencher();
    this.erro.set(null);
  }

  protected dataBr(iso: string): string {
    return iso.split('-').reverse().join('/');
  }

  protected async salvar(): Promise<void> {
    if (this.salvando()) return;
    const inicio = this.inicio();
    const fim = this.fim();
    if (!inicio || !fim) {
      this.erro.set('Informe o início e o fim do ano letivo.');
      return;
    }
    await this.executar(
      () => this.servico.salvarAnoLetivo(this.ano(), inicio, fim),
      'Não foi possível salvar o ano letivo. Tente de novo.',
    );
  }

  protected async usarAnoInteiro(): Promise<void> {
    await this.executar(
      () => this.servico.removerAnoLetivo(this.ano()),
      'Não foi possível alterar o ano letivo. Tente de novo.',
    );
  }

  private preencher(): void {
    const ano = this.ano();
    const periodo = this.periodo();
    this.inicio.set(periodo?.configurado ? periodo.inicio : `${ano}-02-01`);
    this.fim.set(periodo?.configurado ? periodo.fim : `${ano}-12-17`);
  }

  private async executar(acao: () => Promise<unknown>, falha: string): Promise<void> {
    if (this.salvando()) return;
    this.salvando.set(true);
    this.erro.set(null);
    try {
      await acao();
      this.open.set(false);
    } catch (e) {
      this.erro.set(mensagemErro(e as HttpErrorResponse, falha));
    } finally {
      this.salvando.set(false);
    }
  }
}
