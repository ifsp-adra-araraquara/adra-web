import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';

import { ArquivoService } from '../../../core/arquivo.service';
import { SemanarioService } from '../../../core/semanario.service';
import { CategoriaArquivo } from '../../../shared/enum/CategoriaArquivo';
import { EntidadeArquivo } from '../../../shared/enum/EntidadeArquivo';
import { SemanarioResponseDTO } from '../../../shared/models/semanario/SemanarioResponseDTO';
import { FolhaA4 } from '../../../shared/components/folha-a4/folha-a4';
import { ListaDocumentos } from '../../../shared/components/lista-documentos/lista-documentos';
import { mensagemErro } from '../../../shared/utils/erro-http.util';
import { rotuloSemana } from '../../../shared/utils/semana.util';

/** "02/11 a 08/11/2026": o ano é o do domingo (semana que vira o ano fica com o ano novo). */
export function semanaComAno(segunda: string): string {
  const [ano, mes, dia] = segunda.split('-').map(Number);
  const domingo = new Date(Date.UTC(ano, mes - 1, dia + 6));
  return `${rotuloSemana(segunda)}/${domingo.getUTCFullYear()}`;
}

/**
 * /semanarios/:id/imprimir — um semanário no modelo "SEMANÁRIO – ADRA NÚCLEO ARARAQUARA"
 * que os oficineiros preenchiam no Word: oficina, oficineiro, grupo e semana; Conteúdo e
 * Estratégia lado a lado; Solicitação de Material / Compra. O PDF anexado (material para
 * impressão) aparece pelo nome e se abre à parte para imprimir.
 */
@Component({
  selector: 'app-imprimir-semanario',
  imports: [FolhaA4, ListaDocumentos],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (carregando()) {
      <p class="muted no-print" role="status">Carregando…</p>
    } @else if (erro()) {
      <div class="notice notice-error no-print" role="alert">{{ erro() }}</div>
    } @else if (semanario(); as s) {
      @if (materiais().length) {
        <div class="material-tela no-print">
          <p>
            <b>Material para impressão em PDF:</b> abra o arquivo e imprima à parte. A folha abaixo lista o nome dele.
          </p>
          <app-lista-documentos
            [entidadeTipo]="EntidadeArquivo.SEMANARIO"
            [entidadeId]="s.semanarioId"
            [categoria]="CategoriaArquivo.MATERIAL_SEMANARIO"
            rotulo="Material para impressão"
          />
        </div>
      }

      <app-folha-a4 [rotulo]="'Semanário ' + s.nomeOficina" rotuloImprimir="Imprimir ou salvar PDF">
        <h2 class="doc-titulo">SEMANÁRIO – ADRA NÚCLEO ARARAQUARA</h2>

        <dl class="doc-ident">
          <div><dt>OFICINA:</dt><dd>{{ s.nomeOficina }}</dd></div>
          <div><dt>OFICINEIRO:</dt><dd>{{ s.nomeEnviadoPor }}</dd></div>
          <div><dt>GRUPO:</dt><dd>{{ s.nomeTurma }}</dd></div>
          <div><dt>SEMANA:</dt><dd>{{ semanaComAno(s.semanaInicio) }}</dd></div>
        </dl>

        <table class="doc-tabela">
          <caption class="sr-only">Conteúdo e estratégia da semana</caption>
          <thead>
            <tr>
              <th scope="col">CONTEÚDO</th>
              <th scope="col">ESTRATÉGIA</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td data-label="Conteúdo">{{ s.conteudoPrevisto }}</td>
              <td data-label="Estratégia">{{ s.objetivos || '—' }}</td>
            </tr>
          </tbody>
        </table>

        <p class="doc-material"><b>Solicitação de Material / Compra:</b> {{ s.recursosNecessarios || '—' }}</p>

        @if (materiais().length) {
          <p class="doc-material">
            <b>Material para impressão (PDF anexo, imprimir à parte):</b> {{ materiais().join(', ') }}
          </p>
        }
      </app-folha-a4>
    }
  `,
  styles: `
    .material-tela {
      max-width: 210mm; margin: 0 auto 16px; padding: 12px 16px;
      border: 1px solid var(--gray-200); border-radius: var(--radius-sm); background: var(--gray-50);
      font-size: 14px;
    }
    .material-tela p { margin: 0 0 8px; }
    .doc-titulo { margin: 18px 0 14px; font-family: inherit; font-size: 13pt; font-weight: 700; text-align: center; letter-spacing: .3px; }
    .doc-ident { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 24px; margin: 0 0 12px; font-size: 10.5pt; }
    .doc-ident div { display: flex; gap: 6px; min-width: 0; }
    .doc-ident dt { font-weight: 700; white-space: nowrap; }
    .doc-ident dd { margin: 0; overflow-wrap: anywhere; }
    .doc-tabela { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 10pt; }
    .doc-tabela th, .doc-tabela td { border: 1px solid #333; padding: 6px 8px; text-align: left; vertical-align: top; }
    /* Sobrescreve o cabeçalho padrão das tabelas da tela (altura fixa, cor). */
    .doc-tabela thead th {
      height: auto; background: #f0f0f0; color: #111; font-size: 10pt; font-weight: 700;
      text-transform: none; letter-spacing: normal; text-align: center;
    }
    .doc-tabela tbody td { color: #111; white-space: pre-line; overflow-wrap: anywhere; }
    .doc-tabela thead { break-after: avoid; }
    .doc-material { margin: 12px 0 0 !important; font-size: 10pt; white-space: pre-line; overflow-wrap: anywhere; }
    /* Só na tela do celular: as duas colunas viram blocos. A impressão/PDF continua em tabela. */
    @media screen and (max-width: 719px) {
      .doc-ident { grid-template-columns: 1fr; }
      .doc-tabela, .doc-tabela tbody, .doc-tabela tr, .doc-tabela td { display: block; }
      .doc-tabela thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
      .doc-tabela td { border: 1px solid #bbb; margin-bottom: 8px; }
      .doc-tabela td::before { content: attr(data-label); display: block; margin-bottom: 4px; font-weight: 700; }
    }
  `,
})
export class ImprimirSemanario implements OnInit {
  private readonly service = inject(SemanarioService);
  private readonly arquivoService = inject(ArquivoService);
  private readonly semanarioId = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  protected readonly EntidadeArquivo = EntidadeArquivo;
  protected readonly CategoriaArquivo = CategoriaArquivo;
  protected readonly semanaComAno = semanaComAno;

  protected readonly semanario = signal<SemanarioResponseDTO | null>(null);
  /** Nomes dos PDFs anexados (material para impressão). */
  protected readonly materiais = signal<string[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    try {
      const [semanario, arquivos] = await Promise.all([
        this.service.buscar(this.semanarioId),
        this.arquivoService
          .listar(EntidadeArquivo.SEMANARIO, this.semanarioId, CategoriaArquivo.MATERIAL_SEMANARIO)
          .catch(() => []),
      ]);
      this.semanario.set(semanario);
      this.materiais.set(arquivos.map((a) => a.nomeOriginal || 'material.pdf'));
    } catch (e) {
      this.erro.set(mensagemErro(e as HttpErrorResponse, 'Não foi possível abrir o semanário.'));
    } finally {
      this.carregando.set(false);
    }
  }
}
