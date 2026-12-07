import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ArquivoService } from '../../../core/arquivo.service';
import { CartaoSemanario } from './cartao-semanario';

// Dados inventados.
const semanario = {
  semanarioId: 7, oficinaId: 1, nomeOficina: 'Vôlei', turmaId: 2, nomeTurma: 'Grupo A', semanaInicio: '2026-11-23',
  conteudoPrevisto: 'Saque', objetivos: null, recursosNecessarios: null, nomeEnviadoPor: 'Oficineiro', atualizadoEm: '',
};

describe('CartaoSemanario', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [CartaoSemanario],
      providers: [provideRouter([]), { provide: ArquivoService, useValue: { listar: vi.fn().mockResolvedValue([]), revisaoArquivos: signal(0) } }],
    }),
  );

  it('"Imprimir" leva à folha do semanário', () => {
    const fixture = TestBed.createComponent(CartaoSemanario);
    fixture.componentRef.setInput('semanario', semanario);
    fixture.detectChanges();
    const link = (fixture.nativeElement as HTMLElement).querySelector('a') as HTMLAnchorElement;
    expect(link.textContent).toContain('Imprimir');
    expect(link.getAttribute('href')).toBe('/semanarios/7/imprimir');
  });

  it('sem impressão quando imprimivel = false', () => {
    const fixture = TestBed.createComponent(CartaoSemanario);
    fixture.componentRef.setInput('semanario', semanario);
    fixture.componentRef.setInput('imprimivel', false);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('a')).toBeNull();
  });
});
