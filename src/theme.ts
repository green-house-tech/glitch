import { createSystem, defaultConfig, defineConfig } from '@chakra-ui/react';

const config = defineConfig({
  globalCss: {
    html: {
      colorScheme: 'dark',
    },
    body: {
      bg: 'bg',
      color: 'fg',
    },
  },
  theme: {
    tokens: {
      colors: {
        forest: {
          DEFAULT: { value: '#163300' },
          hover: { value: '#0D1F00' },
        },
        bright: {
          DEFAULT: { value: '#9FE870' },
          hover: { value: '#CDFFAD' },
        },
        contrast: {
          hover: { value: '#214D00' },
        },
        positive: {
          DEFAULT: { value: '#054D28' },
          bg: { value: '#E2F6D5' },
        },
        wash: {
          DEFAULT: { value: '#ECEFEB' },
        },
        panel: {
          DEFAULT: { value: '#24361A' },
          border: { value: '#0A1206' },
        },
        input: {
          DEFAULT: { value: '#0D1F00' },
          border: { value: '#3A5228' },
        },
        danger: {
          DEFAULT: { value: '#FFD6D6' },
        },
        white: {
          DEFAULT: { value: '#FFFFFF' },
        },
      },
    },
    semanticTokens: {
      colors: {
        bg: {
          DEFAULT: { value: '{colors.forest.hover}' },
          panel: { value: '{colors.panel}' },
          muted: { value: '{colors.input}' },
        },
        fg: {
          DEFAULT: { value: '{colors.positive.bg}' },
          muted: { value: '{colors.bright.hover}' },
          panel: { value: '{colors.positive.bg}' },
        },
        border: {
          DEFAULT: { value: '{colors.input.border}' },
        },
      },
    },
  },
});

export const system = createSystem(defaultConfig, config);
