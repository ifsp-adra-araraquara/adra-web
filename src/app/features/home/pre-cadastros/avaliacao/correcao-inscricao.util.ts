import { Sexo } from '../../../../shared/enum/Sexo';
import { EnderecoDTO } from '../../../../shared/models/endereco/EnderecoDTO';
import {
  CorrecaoPreCadastroDTO,
  PessoaCorrigidaDTO,
  PreCadastroResponseDTO,
} from '../../../../shared/models/precadastro/PreCadastro';
import { cpfValido, telefoneValido } from '../../../../shared/validators/cpf.validator';
import { enderecoParaForm, enderecoParaPayload } from '../../../../shared/utils/endereco.util';

/** Mãe, pai ou responsável legal no formulário (sempre strings, para os campos). */
export interface PessoaForm {
  nomeCompleto: string;
  cpf: string;
  dataNascimento: string;
  telefone: string;
  parentesco: string;
}

/** Só existem os blocos que a família preencheu: não dá para criar mãe/pai/responsável aqui. */
export interface CorrecaoForm {
  nomeCompleto: string;
  dataNascimento: string;
  cpf: string;
  sexo: Sexo | null;
  email: string;
  mae: PessoaForm | null;
  pai: PessoaForm | null;
  responsavelLegal: PessoaForm | null;
  enderecoFamilia: EnderecoDTO | null;
  contatoEmergencia: { nome: string; telefone: string } | null;
}

function pessoa(p: Partial<Record<keyof PessoaForm, string | null>> | null | undefined): PessoaForm | null {
  if (!p) return null;
  return {
    nomeCompleto: p.nomeCompleto ?? '',
    cpf: p.cpf ?? '',
    dataNascimento: p.dataNascimento ?? '',
    telefone: p.telefone ?? '',
    parentesco: p.parentesco ?? '',
  };
}

/** Campos nulos viram texto vazio (o formulário público grava "" ou null). */
function enderecoEditavel(endereco: EnderecoDTO): EnderecoDTO {
  const e = enderecoParaForm(endereco);
  return {
    logradouro: e.logradouro ?? '',
    numero: e.numero ?? '',
    bairro: e.bairro ?? '',
    pontoReferencia: e.pontoReferencia ?? '',
  };
}

/** O que está gravado na inscrição, pronto para editar. */
export function formDaInscricao(d: PreCadastroResponseDTO): CorrecaoForm {
  const dados = d.dados ?? {};
  return {
    nomeCompleto: d.nomeCompleto,
    dataNascimento: d.dataNascimento ?? '',
    cpf: d.cpf ?? '',
    sexo: d.sexo,
    email: d.email ?? '',
    mae: pessoa(dados.mae),
    pai: pessoa(dados.pai),
    responsavelLegal: pessoa(dados.responsavelLegal),
    enderecoFamilia: dados.enderecoFamilia ? enderecoEditavel(dados.enderecoFamilia) : null,
    contatoEmergencia: dados.saude
      ? { nome: dados.saude.contatoEmergenciaNome ?? '', telefone: dados.saude.contatoEmergenciaTelefone ?? '' }
      : null,
  };
}

/** Mesmas regras da API, para avisar antes de enviar. */
export function validarCorrecao(f: CorrecaoForm, cpfObrigatorio: boolean): string | null {
  if (!f.nomeCompleto.trim()) return 'Informe o nome completo do atendido.';
  if (cpfObrigatorio && !f.cpf) return 'Informe o CPF do atendido.';
  if (f.cpf && !cpfValido(f.cpf)) return 'CPF do atendido inválido.';
  if (f.mae) {
    if (!f.mae.nomeCompleto.trim()) return 'Informe o nome da mãe.';
    if (!cpfValido(f.mae.cpf)) return 'Informe um CPF válido para a mãe.';
    if (!f.mae.telefone || !telefoneValido(f.mae.telefone)) return 'Informe o telefone da mãe com DDD.';
  }
  if (f.pai) {
    if (!f.pai.nomeCompleto.trim()) return 'Informe o nome do pai.';
    if (f.pai.cpf && !cpfValido(f.pai.cpf)) return 'CPF do pai inválido.';
    if (!telefoneValido(f.pai.telefone)) return 'Telefone do pai deve ter DDD + número.';
  }
  if (f.responsavelLegal) {
    const r = f.responsavelLegal;
    if (!r.nomeCompleto.trim()) return 'Informe o nome do responsável legal.';
    if (!r.parentesco.trim()) return 'Informe o parentesco do responsável legal.';
    if (!f.mae && !r.cpf) return 'Informe o CPF do responsável legal.';
    if (r.cpf && !cpfValido(r.cpf)) return 'CPF do responsável legal inválido.';
    if (!r.telefone || !telefoneValido(r.telefone)) return 'Informe o telefone do responsável legal com DDD.';
  }
  if (f.enderecoFamilia && !f.enderecoFamilia.logradouro?.trim()) return 'Informe a rua do endereço da família.';
  if (f.contatoEmergencia) {
    if (!f.contatoEmergencia.nome.trim()) return 'Informe quem acionar em caso de adoecimento.';
    if (!f.contatoEmergencia.telefone || !telefoneValido(f.contatoEmergencia.telefone)) {
      return 'Informe o telefone de quem acionar em caso de adoecimento.';
    }
  }
  return null;
}

function texto(valor: string | null | undefined): string | null {
  return valor?.trim() || null;
}

function pessoaParaPayload(p: PessoaForm | null): PessoaCorrigidaDTO | null {
  if (!p) return null;
  return {
    nomeCompleto: p.nomeCompleto.trim(),
    cpf: texto(p.cpf),
    dataNascimento: texto(p.dataNascimento),
    telefone: texto(p.telefone),
    parentesco: texto(p.parentesco),
  };
}

export function paraCorrecao(f: CorrecaoForm): CorrecaoPreCadastroDTO {
  return {
    nomeCompleto: f.nomeCompleto.trim(),
    dataNascimento: texto(f.dataNascimento),
    cpf: texto(f.cpf),
    sexo: f.sexo,
    email: texto(f.email),
    mae: pessoaParaPayload(f.mae),
    pai: pessoaParaPayload(f.pai),
    responsavelLegal: pessoaParaPayload(f.responsavelLegal),
    enderecoFamilia: f.enderecoFamilia ? enderecoParaPayload(f.enderecoFamilia) : null,
    contatoEmergencia: f.contatoEmergencia
      ? { nome: f.contatoEmergencia.nome.trim(), telefone: f.contatoEmergencia.telefone }
      : null,
  };
}
