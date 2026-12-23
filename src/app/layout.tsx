import type { Metadata } from 'next';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';

import { dictionaries } from '@/i18n/dictionaries';
import { HTML_LANG, resolveLocale } from '@/i18n/locale';

import './globals.css';

async function getRequestLocale() {
  return resolveLocale((await headers()).get('accept-language'));
}

export async function generateMetadata(): Promise<Metadata> {
  const dictionary = dictionaries[await getRequestLocale()];

  return {
    title: dictionary.metaTitle,
    description: dictionary.metaDescription,
  };
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang={HTML_LANG[await getRequestLocale()]}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
