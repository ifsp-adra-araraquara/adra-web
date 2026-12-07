import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { ArquivoService } from '../../../core/arquivo.service';
import { SemanarioService } from '../../../core/semanario.service';
import { SemanarioResponseDTO } from '../../../shared/models/semanario/SemanarioResponseDTO';
import { ImprimirSemanario, semanaComAno } from './imprimir-semanario';

// Dados inventados.
const semanario: SemanarioResponseDTO = {
  semanarioId: 7,
  oficinaId: 1,
  nomeOficina: 'Orientação Profissional',
  turmaId: 2,
  nomeTurma: 'Sonho Infantil – Manhã',
  semanaInicio: '2026-11-23',
  conteudoPrevisto: 'Autoconhecimento: interesses, habilidades e sonhos;\nNoções iniciais sobre profissões.',
  objetivos: 'Roda de conversa: "O que eu quero ser quando crescer".',
  recursosNecessarios: 'Canetas, folhas A4 e lápis.',
  nomeEnviadoPor: 'Oficineiro Teste',
  atualizadoEm: '2026-11-22T10:00:00',
};

describe('ImprimirSemanario', () => {
  let fixture: ComponentFixture<ImprimirSemanario>;
  const service = { buscar: vi.fn() };
  const arquivos = { listar: vi.fn(), gerarUrl: vi.fn(), revisaoArquivos: signal(0) };

  async function abrir(): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [ImprimirSemanario],
      providers: [
        provideRouter([]),
        { provide: SemanarioService, useValue: service },
        { provide: ArquivoService, useValue: arquivos },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '7' }) } } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ImprimirSemanario);
    fixture.detectChanges();
    for (let i = 0; i < 3; i++) await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const texto = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  beforeEach(() => {
    service.buscar.mockReset();
    arquivos.listar.mockReset();
    arquivos.gerarUrl.mockReset();
  });

  it('mostra o semanário no modelo: identificação, conteúdo, estratégia e material', async () => {
    service.buscar.mockResolvedValue(semanario);
    arquivos.listar.mockResolvedValue([]);
    await abrir();

    expect(service.buscar).toHaveBeenCalledWith(7);
    expect(texto()).toContain('SEMANÁRIO – ADRA NÚCLEO ARARAQUARA');
    expect(texto()).toContain('Orientação Profissional');
    expect(texto()).toContain('Oficineiro Teste');
    expect(texto()).toContain('Sonho Infantil – Manhã');
    expect(texto()).toContain('23/11 a 29/11/2026');
    expect(texto()).toContain('Noções iniciais sobre profissões.');
    expect(texto()).toContain('O que eu quero ser quando crescer');
    expect(texto()).toContain('Solicitação de Material / Compra: Canetas, folhas A4 e lápis.');
    expect(texto()).not.toContain('PDF anexo');
  });

  it('campos vazios saem com "—" e o PDF anexado aparece pelo nome', async () => {
    service.buscar.mockResolvedValue({ ...semanario, objetivos: null, recursosNecessarios: null });
    arquivos.listar.mockResolvedValue([{ arquivoId: 1, nomeOriginal: 'atividade.pdf', mimeType: 'application/pdf' }]);
    arquivos.gerarUrl.mockResolvedValue({ url: 'https://storage.test/a', expiraEm: '2099-01-01T00:00:00Z' });
    await abrir();

    expect(texto()).toContain('Solicitação de Material / Compra: —');
    expect(texto()).toContain('Material para impressão (PDF anexo, imprimir à parte): atividade.pdf');
    expect(texto()).toContain('abra o arquivo e imprima à parte');
  });

  it('semanário que não existe: mostra o erro', async () => {
    service.buscar.mockRejectedValue(
      new HttpErrorResponse({ status: 404, error: { mensagem: 'Semanário não encontrado: id 7' } }),
    );
    arquivos.listar.mockResolvedValue([]);
    await abrir();

    expect(texto()).toContain('Semanário não encontrado');
  });

  it('semana que vira o ano fica com o ano do domingo', () => {
    expect(semanaComAno('2026-12-28')).toBe('28/12 a 03/01/2027');
  });
});
