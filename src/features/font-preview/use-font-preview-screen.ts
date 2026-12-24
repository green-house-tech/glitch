export interface FontPreviewOption {
  name: string;
  className: string;
  fontVariationSettings?: string;
}

export const FONT_PREVIEW_COPY = {
  appTitle: 'Glitch',
  heading: 'Relatar um bug',
  label: 'Descrição',
  helper: 'O que você fez e o que aconteceu?',
} as const;

export function useFontPreviewScreen() {
  return { copy: FONT_PREVIEW_COPY };
}
