import { IBM_Plex_Mono, Recursive } from 'next/font/google';

export { kodeMono } from '@/fonts';

export const recursiveCasualMono = Recursive({
  subsets: ['latin', 'latin-ext'],
  axes: ['CASL', 'MONO'],
  display: 'swap',
});

export const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '700'],
  display: 'swap',
});
