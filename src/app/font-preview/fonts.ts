import { IBM_Plex_Mono, Kode_Mono, Recursive } from 'next/font/google';

export const recursiveCasualMono = Recursive({
  subsets: ['latin', 'latin-ext'],
  axes: ['CASL', 'MONO'],
  display: 'swap',
});

export const kodeMono = Kode_Mono({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
});

export const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '700'],
  display: 'swap',
});
