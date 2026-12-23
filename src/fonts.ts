import { Kode_Mono } from 'next/font/google';

export const kodeMono = Kode_Mono({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
});

export const kodeMonoFontFamily = kodeMono.style.fontFamily;
