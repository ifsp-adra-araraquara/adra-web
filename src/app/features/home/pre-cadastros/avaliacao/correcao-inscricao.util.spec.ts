import { PreCadastroResponseDTO } from '../../../../shared/models/precadastro/PreCadastro';
import { formDaInscricao, paraCorrecao, validarCorrecao } from './correcao-inscricao.util';

// Dados inventados.
const inscricao = {
  preCadastroId: 1,
  nomeCompleto: 'Crianca Teste',
  dataNascimento: '2016-04-12',
  cpf: '56532228281',
  sexo: 'FEMININO',
  email: null,
  dados: {
    mae: {
      nomeCompleto: 'Mae Teste', dataNascimento: '1990-01-20', cpf: '96234168493', escolaridade: 'MEDIO_COMPLETO',
      estadoCivil: 'SOLTEIRO', estadoCivilOutro: null, profissao: null, renda: 1500, telefone: '16991234567',
    },
    pai: { nomeCompleto: 'Pai Teste', cpf: null, profissao: null, renda: 0, telefone: '' },
    responsavelLegal: null,
    enderecoFamilia: { logradouro: 'Rua A', numero: '10', bairro: '', pontoReferencia: null },
    saude: { possuiProblema: false, descricao: null, contatoEmergenciaNome: 'Tia', contatoEmergenciaTelefone: '16998765432' },
  },
} as unknown as PreCadastroResponseDTO;

describe('correção da inscrição', () => {
  it('monta o formulário só com os blocos que a família preencheu', () => {
    const f = formDaInscricao(inscricao);
    expect(f.nomeCompleto).toBe('Crianca Teste');
    expect(f.mae?.telefone).toBe('16991234567');
    expect(f.pai?.cpf).toBe('');
    expect(f.responsavelLegal).toBeNull();
    expect(f.enderecoFamilia?.pontoReferencia).toBe('');
    expect(f.contatoEmergencia).toEqual({ nome: 'Tia', telefone: '16998765432' });
  });

  it('formulário antigo (sem blocos) não quebra', () => {
    const f = formDaInscricao({ ...inscricao, cpf: null, dados: {} });
    expect(f.cpf).toBe('');
    expect(f.mae).toBeNull();
    expect(f.enderecoFamilia).toBeNull();
    expect(validarCorrecao(f, false)).toBeNull();
  });

  it('valida como a API', () => {
    const f = formDaInscricao(inscricao);
    expect(validarCorrecao(f, true)).toBeNull();
    expect(validarCorrecao({ ...f, nomeCompleto: ' ' }, true)).toBe('Informe o nome completo do atendido.');
    expect(validarCorrecao({ ...f, cpf: '' }, true)).toBe('Informe o CPF do atendido.');
    expect(validarCorrecao({ ...f, cpf: '12345678900' }, true)).toBe('CPF do atendido inválido.');
    expect(validarCorrecao({ ...f, mae: { ...f.mae!, telefone: '123' } }, true)).toBe('Informe o telefone da mãe com DDD.');
    expect(validarCorrecao({ ...f, enderecoFamilia: { ...f.enderecoFamilia!, logradouro: '' } }, true)).toBe(
      'Informe a rua do endereço da família.',
    );
    const semMae = { ...f, mae: null, responsavelLegal: { nomeCompleto: 'Avó', cpf: '', dataNascimento: '', telefone: '16991112222', parentesco: 'Avó' } };
    expect(validarCorrecao(semMae, true)).toBe('Informe o CPF do responsável legal.');
  });

  it('envia vazio como null e tira espaços', () => {
    const f = formDaInscricao(inscricao);
    const dto = paraCorrecao({ ...f, nomeCompleto: '  Criança Corrigida ', email: ' ' });
    expect(dto.nomeCompleto).toBe('Criança Corrigida');
    expect(dto.email).toBeNull();
    expect(dto.pai).toEqual({ nomeCompleto: 'Pai Teste', cpf: null, dataNascimento: null, telefone: null, parentesco: null });
    expect(dto.enderecoFamilia).toEqual({ logradouro: 'Rua A', numero: '10', bairro: null, pontoReferencia: null });
    expect(dto.responsavelLegal).toBeNull();
  });
});
