import { headers } from 'next/headers';

import { isAppId } from '@/features/bug-report/apps';
import { BugReportScreen } from '@/features/bug-report/bug-report-screen';
import { resolveRequestLocale } from '@/i18n/locale';

export default async function Page({ searchParams }: PageProps<'/'>) {
  const { app, lang, submit } = await searchParams;
  const locale = resolveRequestLocale({
    urlLang: lang,
    acceptLanguage: (await headers()).get('accept-language'),
  });
  const submitValue = Array.isArray(submit) ? submit[0] : submit;

  return (
    <BugReportScreen
      initialLocale={locale}
      initialApp={isAppId(app) ? app : null}
      submitFails={submitValue === 'fail'}
    />
  );
}
