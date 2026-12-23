import { describe, expect, it } from 'vitest';

import { resolveLocale, resolveRequestLocale } from './locale';

describe('resolveLocale', () => {
  it.each([
    ['pt-BR,pt;q=0.9,en;q=0.8', 'pt'],
    ['en-US,en;q=0.9', 'en'],
    ['fr-FR,pt;q=0.8,en;q=0.5', 'pt'],
    ['pt;q=0.5,en;q=0.9', 'en'],
    ['fr-FR', 'en'],
    [null, 'en'],
  ])('resolves %s to %s', (header, locale) => {
    expect(resolveLocale(header)).toBe(locale);
  });
});

describe('resolveRequestLocale', () => {
  it('prefers a valid URL language over the browser language', () => {
    expect(
      resolveRequestLocale({
        urlLang: 'pt-BR',
        acceptLanguage: 'en-US,en;q=0.9',
      }),
    ).toBe('pt');
  });

  it('falls back to the browser language when the URL language is missing', () => {
    expect(
      resolveRequestLocale({
        urlLang: null,
        acceptLanguage: 'pt-BR,pt;q=0.9',
      }),
    ).toBe('pt');
  });

  it('falls back to the browser language when the URL language is invalid', () => {
    expect(
      resolveRequestLocale({
        urlLang: 'fr',
        acceptLanguage: 'en-US',
      }),
    ).toBe('en');
  });
});
