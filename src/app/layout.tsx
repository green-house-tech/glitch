import type { Metadata } from 'next';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';

import { EmotionRegistry } from '@/components/ui/emotion-registry';
import { Provider } from '@/components/ui/provider';
import { dictionaries } from '@/i18n/dictionaries';
import { HTML_LANG, resolveRequestLocale } from '@/i18n/locale';

import './globals.css';

async function getRequestLocale() {
  const headerList = await headers();
  return resolveRequestLocale({
    urlLang: headerList.get('x-glitch-url-lang'),
    acceptLanguage: headerList.get('accept-language'),
  });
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
    <html
      lang={HTML_LANG[await getRequestLocale()]}
      className="dark"
      suppressHydrationWarning
    >
      <body>
        <EmotionRegistry>
          <Provider>{children}</Provider>
        </EmotionRegistry>
      </body>
    </html>
  );
}
