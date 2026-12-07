import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

import { PreCadastroService } from '../../../../core/pre-cadastro.service';
import { PreCadastroResponseDTO } from '../../../../shared/models/precadastro/PreCadastro';
import { EnderecoDTO } from '../../../../shared/models/endereco/EnderecoDTO';
import { Button } from '../../../../shared/components/button/button';
import { EnderecoForm } from '../../../../shared/components/endereco-form/endereco-form';
import { Icon } from '../../../../shared/components/icon/icon';
import { Input } from '../../../../shared/components/input/input';
import { Modal } from '../../../../shared/components/modal/modal';
import { Select } from '../../../../shared/components/select/select';
import { mensagemErro } from '../../../../shared/utils/erro-http.util';
import { SEXO_OPTIONS } from '../../assistidos/dados-complementares/dados-complementares-assistido';
import { CorrecaoForm, PessoaForm, formDaInscricao, paraCorrecao, validarCorrecao } from './correcao-inscricao.util';

type ChavePessoa = 'mae' | 'pai' | 'responsavelLegal';

/**
 * "Corrigir dados da inscrição": a equipe arruma o que a família escreveu errado (nome, CPF,
 * telefone, endereço) enquanto a inscrição está em avaliação. A correção fica gravada na
 * inscrição: aparece na lista, na impressão, no cadastro ao aprovar e na comparação da rematrícula.
 */
@Component({
  selector: 'app-correcao-inscricao',
  imports: [FormsModule, Button, EnderecoForm, Icon, Input, Modal, Select],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-button variant="secondary" size="sm" (click)="abrir()">
      <app-icon name="edit" [size]="16" /> Corrigir dados da inscrição
    </app-button>

    <app-modal [(open)]="aberto" title="Corrigir dados da inscrição" size="lg">
      <p class="dica">
        Corrija o que a família escreveu errado. A correção fica gravada na inscrição e aparece na lista, na impressão e no
        cadastro ao {{ rematricula() ? 'rematricular' : 'aprovar' }}. Renda, saúde e autorizações se ajustam no cadastro.
      </p>
      @if (erro()) {
        <div class="notice notice-error" role="alert">{{ erro() }}</div>
      }

      @if (form(); as f) {
        <fieldset>
          <legend>Atendido</legend>
          <app-input label="Nome completo" [required]="true" [ngModel]="f.nomeCompleto" (ngModelChange)="alterar('nomeCompleto', $event)" />
          <div class="form-row-3">
            <app-input label="CPF" mask="cpf" [required]="cpfObrigatorio()" [ngModel]="f.cpf" (ngModelChange)="alterar('cpf', $event)" />
            <app-input label="Data de nascimento" type="date" [ngModel]="f.dataNascimento" (ngModelChange)="alterar('dataNascimento', $event)" />
            <div class="field">
              <label for="ci-sexo">Sexo</label>
              <app-select id="ci-sexo" [options]="sexoOptions" [ngModel]="f.sexo" (ngModelChange)="alterar('sexo', $event)" />
            </div>
          </div>
          <app-input label="E-mail" type="email" [ngModel]="f.email" (ngModelChange)="alterar('email', $event)" />
        </fieldset>

        @if (f.mae; as mae) {
          <fieldset>
            <legend>Mãe</legend>
            <app-input label="Nome completo" [required]="true" [ngModel]="mae.nomeCompleto" (ngModelChange)="alterarPessoa('mae', 'nomeCompleto', $event)" />
            <div class="form-row-3">
              <app-input label="CPF" mask="cpf" [required]="true" [ngModel]="mae.cpf" (ngModelChange)="alterarPessoa('mae', 'cpf', $event)" />
              <app-input label="Data de nascimento" type="date" [ngModel]="mae.dataNascimento" (ngModelChange)="alterarPessoa('mae', 'dataNascimento', $event)" />
              <app-input label="Telefone" mask="telefone" [required]="true" [ngModel]="mae.telefone" (ngModelChange)="alterarPessoa('mae', 'telefone', $event)" />
            </div>
          </fieldset>
        }

        @if (f.pai; as pai) {
          <fieldset>
            <legend>Pai</legend>
            <app-input label="Nome completo" [required]="true" [ngModel]="pai.nomeCompleto" (ngModelChange)="alterarPessoa('pai', 'nomeCompleto', $event)" />
            <div class="form-row">
              <app-input label="CPF" mask="cpf" [ngModel]="pai.cpf" (ngModelChange)="alterarPessoa('pai', 'cpf', $event)" />
              <app-input label="Telefone" mask="telefone" [ngModel]="pai.telefone" (ngModelChange)="alterarPessoa('pai', 'telefone', $event)" />
            </div>
          </fieldset>
        }

        @if (f.responsavelLegal; as legal) {
          <fieldset>
            <legend>Responsável legal</legend>
            <div class="form-row">
              <app-input label="Nome completo" [required]="true" [ngModel]="legal.nomeCompleto" (ngModelChange)="alterarPessoa('responsavelLegal', 'nomeCompleto', $event)" />
              <app-input label="Parentesco" [required]="true" [ngModel]="legal.parentesco" (ngModelChange)="alterarPessoa('responsavelLegal', 'parentesco', $event)" />
            </div>
            <div class="form-row">
              <app-input label="CPF" mask="cpf" [required]="!f.mae" [ngModel]="legal.cpf" (ngModelChange)="alterarPessoa('responsavelLegal', 'cpf', $event)" />
              <app-input label="Telefone" mask="telefone" [required]="true" [ngModel]="legal.telefone" (ngModelChange)="alterarPessoa('responsavelLegal', 'telefone', $event)" />
            </div>
          </fieldset>
        }

        @if (f.enderecoFamilia) {
          <fieldset>
            <legend>Endereço da família</legend>
            <app-endereco-form [ruaObrigatoria]="true" [ngModel]="f.enderecoFamilia" (ngModelChange)="alterarEndereco($event)" />
          </fieldset>
        }

        @if (f.contatoEmergencia; as contato) {
          <fieldset>
            <legend>Quem acionar em caso de adoecimento</legend>
            <div class="form-row">
              <app-input label="Nome" [required]="true" [ngModel]="contato.nome" (ngModelChange)="alterarContato('nome', $event)" />
              <app-input label="Telefone" mask="telefone" [required]="true" [ngModel]="contato.telefone" (ngModelChange)="alterarContato('telefone', $event)" />
            </div>
          </fieldset>
        }
      }

      <ng-template #footer>
        <app-button variant="secondary" (click)="aberto.set(false)">Cancelar</app-button>
        <app-button [loading]="salvando()" (click)="salvar()">Salvar correção</app-button>
      </ng-template>
    </app-modal>
  `,
  styles: `
    .dica { margin: 0 0 14px; font-size: 14px; color: var(--gray-600); }
    fieldset { margin: 0 0 16px; padding: 0; border: 0; min-width: 0; }
    legend {
      margin-bottom: 8px; padding: 0; font-size: 13px; font-weight: 600; text-transform: uppercase;
      letter-spacing: .4px; color: var(--color-adra-green-600);
    }
  `,
})
export class CorrecaoInscricao {
  private readonly service = inject(PreCadastroService);

  readonly detalhe = input.required<PreCadastroResponseDTO>();
  /** Rematrícula: só muda o texto de ajuda. */
  readonly rematricula = input(false);
  readonly salvo = output<PreCadastroResponseDTO>();

  protected readonly sexoOptions = SEXO_OPTIONS;
  protected readonly aberto = signal(false);
  protected readonly form = signal<CorrecaoForm | null>(null);
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  /** Formulário antigo sem CPF: pode completar, mas não é obrigatório para salvar. */
  protected readonly cpfObrigatorio = computed(() => !!this.detalhe().cpf);

  protected abrir(): void {
    this.form.set(formDaInscricao(this.detalhe()));
    this.erro.set(null);
    this.aberto.set(true);
  }

  protected alterar<K extends keyof CorrecaoForm>(campo: K, valor: CorrecaoForm[K]): void {
    this.form.update((f) => (f ? { ...f, [campo]: valor } : f));
  }

  protected alterarPessoa(chave: ChavePessoa, campo: keyof PessoaForm, valor: string | null): void {
    this.form.update((f) => {
      const atual = f?.[chave];
      return f && atual ? { ...f, [chave]: { ...atual, [campo]: valor ?? '' } } : f;
    });
  }

  protected alterarEndereco(endereco: EnderecoDTO): void {
    this.alterar('enderecoFamilia', endereco);
  }

  protected alterarContato(campo: 'nome' | 'telefone', valor: string | null): void {
    this.form.update((f) =>
      f?.contatoEmergencia ? { ...f, contatoEmergencia: { ...f.contatoEmergencia, [campo]: valor ?? '' } } : f,
    );
  }

  protected async salvar(): Promise<void> {
    const f = this.form();
    if (!f || this.salvando()) return;
    const erro = validarCorrecao(f, this.cpfObrigatorio());
    if (erro) {
      this.erro.set(erro);
      return;
    }
    this.salvando.set(true);
    this.erro.set(null);
    try {
      const detalhe = await this.service.corrigir(this.detalhe().preCadastroId, paraCorrecao(f));
      this.aberto.set(false);
      this.salvo.emit(detalhe);
    } catch (e) {
      this.erro.set(mensagemErro(e as HttpErrorResponse, 'Não foi possível salvar a correção. Tente de novo.'));
    } finally {
      this.salvando.set(false);
    }
  }
}
