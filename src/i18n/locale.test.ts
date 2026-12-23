import { describe, expect, it } from 'vitest';

import { resolveLocale } from './locale';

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
