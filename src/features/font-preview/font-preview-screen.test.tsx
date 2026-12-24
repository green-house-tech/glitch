import { ChakraProvider } from '@chakra-ui/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { system } from '@/theme';

import { FontPreviewScreen } from './font-preview-screen';

afterEach(cleanup);

const options = [
  {
    name: 'Recursive Casual Mono',
    className: 'font-recursive',
    fontVariationSettings: '"CASL" 1, "MONO" 1',
  },
  { name: 'Kode Mono', className: 'font-kode' },
  { name: 'IBM Plex Mono', className: 'font-plex' },
];

describe('FontPreviewScreen', () => {
  it('shows three fonts side by side with the comparison copy', () => {
    render(
      <ChakraProvider value={system}>
        <FontPreviewScreen options={options} />
      </ChakraProvider>,
    );

    const cards = screen.getAllByRole('article');
    expect(cards).toHaveLength(3);
    expect(cards.map((card) => card.textContent)).toEqual([
      expect.stringContaining('Recursive Casual Mono'),
      expect.stringContaining('Kode Mono'),
      expect.stringContaining('IBM Plex Mono'),
    ]);

    cards.forEach((card) => {
      expect(card.textContent).toContain('Glitch');
      expect(card.textContent).toContain('Relatar um bug');
      expect(card.textContent).toContain('Descrição');
      expect(card.textContent).toContain('O que você fez e o que aconteceu?');
    });

    expect(cards[0]?.className).toContain('font-recursive');
    expect(cards[0]?.style.fontVariationSettings).toBe('"CASL" 1, "MONO" 1');
    expect(cards[1]?.className).toContain('font-kode');
    expect(cards[2]?.className).toContain('font-plex');
  });
});
