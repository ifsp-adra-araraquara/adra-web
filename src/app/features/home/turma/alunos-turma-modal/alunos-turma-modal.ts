import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Router } from '@angular/router';
import { AnoTrabalhoService } from '../../../../core/ano-trabalho.service';
import { environment } from '../../../../../environments/environment';
import { TurmaResponseDTO } from '../../../../shared/models/turma/TurmaResponseDTO';
import { AssistidoResponseDTO } from '../../../../shared/models/assistido/AssistidoResponseDTO';
import { PaginaResponse } from '../../../../shared/models/PaginaResponse';
import { StatusGeral } from '../../../../shared/enum/StatusGeral';
import { Modal } from '../../../../shared/components/modal/modal';
import { Avatar } from '../../../../shared/components/avatar/avatar';
import { Icon } from '../../../../shared/components/icon/icon';
import { Button } from '../../../../shared/components/button/button';
import { formatarTelefone } from '../../../../shared/utils/mascara.util';
import { normalizar } from '../../../../shared/utils/nome.util';

/**
 * Visão rápida dos alunos ATUAIS de uma turma: foto, nome, responsável e
 * contato, com busca por nome. Clicar num aluno abre a ficha dele na tela de
 * Assistidos; "Ver lista completa" abre a listagem filtrada pela turma.
 *
 *   <app-alunos-turma-modal [turma]="turmaSelecionada()" (fechar)="turmaSelecionada.set(null)" />
 */
@Component({
  selector: 'app-alunos-turma-modal',
  imports: [Modal, Avatar, Icon, Button],
  templateUrl: './alunos-turma-modal.html',
  styleUrl: './alunos-turma-modal.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlunosTurmaModal {
  private readonly http = inject(HttpClient);
  private readonly anoTrabalho = inject(AnoTrabalhoService);
  private readonly router = inject(Router);

  turma = input<TurmaResponseDTO | null>(null);
  fechar = output<void>();

  protected readonly alunos = signal<AssistidoResponseDTO[]>([]);
  protected readonly carregando = signal(false);
  protected readonly erro = signal(false);
  protected readonly busca = signal('');

  protected readonly filtrados = computed(() => {
    const termo = normalizar(this.busca().trim());
    return termo ? this.alunos().filter((a) => normalizar(a.nomeCompleto).includes(termo)) : this.alunos();
  });

  constructor() {
    effect((onCleanup) => {
      const turma = this.turma();
      this.busca.set('');
      this.alunos.set([]);
      if (!turma) return;

      this.carregando.set(true);
      this.erro.set(false);
      const outroAno = this.anoTrabalho.foraDoPadrao();
      const params = this.anoTrabalho.paramAno()
        .set('turmaId', turma.turmaId)
        .set('status', StatusGeral.ATIVO)
        .set('pagina', 0)
        .set('tamanho', 200);
      const sub = this.http
        .get<PaginaResponse<AssistidoResponseDTO>>(`${environment.apiUrl}/api/assistidos`, { params })
        .subscribe({
          next: (pagina) => {
            // A listagem por turma traz também quem já saiu — aqui só quem está hoje. Em outro ano
            // (seletor do topo) a API já devolve só os do grupo naquele ano.
            this.alunos.set(outroAno ? pagina.conteudo
              : pagina.conteudo.filter((a) => !a.dataSaidaTurma && a.turmaId === turma.turmaId));
            this.carregando.set(false);
          },
          error: () => {
            this.erro.set(true);
            this.carregando.set(false);
          },
        });
      onCleanup(() => sub.unsubscribe());
    });
  }

  protected telefone(numero: string | null | undefined): string {
    return numero ? formatarTelefone(numero) : '';
  }

  protected linkTelefone(numero: string): string {
    return 'tel:+55' + numero.replace(/\D/g, '');
  }

  protected abrirAluno(aluno: AssistidoResponseDTO): void {
    const turma = this.turma();
    this.fechar.emit();
    this.router.navigate(['/assistidos'], {
      queryParams: { turmaId: turma?.turmaId, assistidoId: aluno.assistidoId },
    });
  }

  protected verListaCompleta(): void {
    const turma = this.turma();
    this.fechar.emit();
    this.router.navigate(['/assistidos'], { queryParams: { turmaId: turma?.turmaId } });
  }
}
