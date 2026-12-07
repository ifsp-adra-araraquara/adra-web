import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

import { MatriculaService } from '../../../core/matricula.service';
import { PeriodoMatriculaDTO } from '../../../shared/models/matricula/Matricula';
import { Button } from '../../../shared/components/button/button';
import { Icon } from '../../../shared/components/icon/icon';
import { Input } from '../../../shared/components/input/input';
import { Modal } from '../../../shared/components/modal/modal';
import { mensagemErro } from '../../../shared/utils/erro-http.util';
import { hojeIso, situacaoDosPeriodos } from './periodo-matricula.util';

/**
 * Faixa do período de matrícula na tela de pré-cadastros. O link público só recebe
 * inscrições com um período aberto; fora dele mostra "Inscrições encerradas".
 * Abrir, ajustar, encerrar e reabrir é só do Coordenador; os demais só veem a situação.
 */
@Component({
  selector: 'app-periodo-matricula',
  imports: [DatePipe, FormsModule, Button, Icon, Input, Modal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="faixa" [class.faixa-encerrada]="!situacao().aberto" role="status">
      <app-icon [name]="situacao().aberto ? 'calendar' : 'lock'" [size]="18" />
      <p class="texto">
        @if (situacao().aberto; as p) {
          <b>Inscrições abertas · matrícula {{ p.ano }}</b> desde {{ p.inicio | date: 'dd/MM/yyyy' }}{{ p.fim ? ' até ' + (p.fim | date: 'dd/MM/yyyy') : ', sem data para fechar' }}.
          O link de inscrição grava em {{ p.ano }}.
        } @else {
          <b>Inscrições encerradas.</b> Quem abrir o link vê o aviso de encerrado e não consegue enviar.
          @if (situacao().agendado; as a) {
            A matrícula {{ a.ano }} abre em {{ a.inicio | date: 'dd/MM/yyyy' }}.
          } @else if (situacao().ultimoEncerrado; as u) {
            A matrícula {{ u.ano }} foi de {{ u.inicio | date: 'dd/MM/yyyy' }} a {{ u.fim | date: 'dd/MM/yyyy' }}.
          }
        }
      </p>
      @if (podeEditar()) {
        <div class="acoes">
          @if (situacao().aberto; as p) {
            <app-button variant="secondary" size="sm" (click)="confirmandoEncerrar.set(true)">Encerrar agora</app-button>
            <app-button variant="secondary" size="sm" (click)="editar(p)">Ajustar período</app-button>
          } @else {
            @if (reabrivel(); as u) {
              <app-button variant="secondary" size="sm" (click)="reabrir(u)">Reabrir {{ u.ano }}</app-button>
            }
            @if (situacao().agendado; as a) {
              <app-button variant="secondary" size="sm" (click)="editar(a)">Ajustar {{ a.ano }}</app-button>
            } @else if (!temPeriodo(proximoAno)) {
              <app-button variant="secondary" size="sm" (click)="abrirNovo(proximoAno)">Abrir matrícula de {{ proximoAno }}</app-button>
            }
          }
        </div>
      }
    </div>

    <app-modal [(open)]="modalAberto" [title]="tituloModal()" size="sm">
      <p class="dica">
        @if (reabrindo()) {
          Para abrir só por alguns dias (por exemplo, para a lista de espera), coloque a data de fim.
          Depois dela o link volta a mostrar "Inscrições encerradas" sozinho.
        } @else {
          Durante o período, quem preencher o link entra na lista de {{ anoEditado() }} — famílias novas e rematrículas,
          separadas da lista atual. Fora dele, o link mostra "Inscrições encerradas".
        }
      </p>
      @if (erro()) {
        <div class="notice notice-error" role="alert">{{ erro() }}</div>
      }
      <div class="form-row">
        <app-input label="Início das inscrições" type="date" [required]="true" [ngModel]="inicio()" (ngModelChange)="inicio.set($event)" />
        <app-input label="Fim (opcional)" type="date" [ngModel]="fim()" (ngModelChange)="fim.set($event)" />
      </div>
      <p class="dica">Sem data de fim, o período fica aberto até alguém encerrar.</p>

      <ng-template #footer>
        <app-button variant="secondary" (click)="modalAberto.set(false)">Cancelar</app-button>
        <app-button [loading]="salvando()" (click)="salvar()">{{ reabrindo() ? 'Reabrir' : 'Salvar' }}</app-button>
      </ng-template>
    </app-modal>

    <app-modal [(open)]="confirmandoEncerrar" [title]="'Encerrar inscrições de ' + (situacao().aberto?.ano ?? '')" size="sm"
               (closed)="erroEncerrar.set(null)">
      <p class="dica">
        O link para de receber inscrições hoje. Quem abrir vai ver "Inscrições encerradas".
        As inscrições já recebidas continuam na lista. Dá para reabrir depois.
      </p>
      @if (erroEncerrar()) {
        <div class="notice notice-error" role="alert">{{ erroEncerrar() }}</div>
      }
      <ng-template #footer>
        <app-button variant="secondary" (click)="confirmandoEncerrar.set(false)">Cancelar</app-button>
        <app-button variant="danger" [loading]="encerrando()" (click)="encerrar()">Encerrar inscrições</app-button>
      </ng-template>
    </app-modal>
  `,
  styles: `
    .faixa {
      display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px;
      padding: 12px 16px; margin-bottom: 16px;
      border: 1px solid var(--gray-200); border-radius: var(--radius-sm); background: var(--gray-50);
      color: var(--gray-800);
    }
    .faixa-encerrada { background: var(--gray-100); }
    .texto { flex: 1 1 260px; margin: 0; font-size: 14px; line-height: 1.5; }
    .acoes { display: flex; flex-wrap: wrap; gap: 8px; }
    .dica { margin: 0 0 12px; font-size: 14px; color: var(--gray-600); }
  `,
})
export class PeriodoMatricula {
  private readonly service = inject(MatriculaService);

  readonly periodos = input.required<PeriodoMatriculaDTO[]>();
  readonly podeEditar = input(false);
  readonly salvo = output<PeriodoMatriculaDTO>();

  protected readonly anoCorrente = new Date().getFullYear();
  protected readonly proximoAno = this.anoCorrente + 1;

  protected readonly situacao = computed(() => situacaoDosPeriodos(this.periodos()));
  /** A API não reabre ano que já passou: só o corrente ou os seguintes. */
  protected readonly reabrivel = computed(() => {
    const ultimo = this.situacao().ultimoEncerrado;
    return ultimo && ultimo.ano >= this.anoCorrente ? ultimo : null;
  });

  protected readonly modalAberto = signal(false);
  protected readonly anoEditado = signal(this.proximoAno);
  protected readonly reabrindo = signal(false);
  protected readonly inicio = signal('');
  protected readonly fim = signal('');
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly tituloModal = computed(() =>
    this.reabrindo() ? `Reabrir matrícula de ${this.anoEditado()}` : `Matrícula de ${this.anoEditado()}`,
  );

  protected readonly confirmandoEncerrar = signal(false);
  protected readonly encerrando = signal(false);
  protected readonly erroEncerrar = signal<string | null>(null);

  protected temPeriodo(ano: number): boolean {
    return this.periodos().some((p) => p.ano === ano);
  }

  protected editar(periodo: PeriodoMatriculaDTO): void {
    this.abrirModal(periodo.ano, periodo.inicio, periodo.fim ?? '', false);
  }

  /** Mantém o início original e deixa o fim para escolher (janela curta). */
  protected reabrir(periodo: PeriodoMatriculaDTO): void {
    this.abrirModal(periodo.ano, periodo.inicio, '', true);
  }

  protected abrirNovo(ano: number): void {
    this.abrirModal(ano, hojeIso(), '', false);
  }

  private abrirModal(ano: number, inicio: string, fim: string, reabrindo: boolean): void {
    this.anoEditado.set(ano);
    this.inicio.set(inicio);
    this.fim.set(fim);
    this.reabrindo.set(reabrindo);
    this.erro.set(null);
    this.modalAberto.set(true);
  }

  protected async salvar(): Promise<void> {
    if (this.salvando()) return;
    if (!this.inicio()) {
      this.erro.set('Informe a data de início das inscrições.');
      return;
    }
    if (this.reabrindo() && this.fim() && this.fim() < hojeIso()) {
      this.erro.set('Para reabrir, a data de fim precisa ser hoje ou depois.');
      return;
    }
    this.salvando.set(true);
    this.erro.set(null);
    try {
      const salvo = await this.service.salvarPeriodo(this.anoEditado(), { inicio: this.inicio(), fim: this.fim() || null });
      this.modalAberto.set(false);
      this.salvo.emit(salvo);
    } catch (e) {
      this.erro.set(mensagemErro(e as HttpErrorResponse, 'Não foi possível salvar o período. Tente de novo.'));
    } finally {
      this.salvando.set(false);
    }
  }

  protected async encerrar(): Promise<void> {
    const aberto = this.situacao().aberto;
    if (!aberto || this.encerrando()) return;
    this.encerrando.set(true);
    this.erroEncerrar.set(null);
    try {
      const salvo = await this.service.encerrarPeriodo(aberto.ano);
      this.confirmandoEncerrar.set(false);
      this.salvo.emit(salvo);
    } catch (e) {
      this.erroEncerrar.set(mensagemErro(e as HttpErrorResponse, 'Não foi possível encerrar as inscrições. Tente de novo.'));
    } finally {
      this.encerrando.set(false);
    }
  }
}
