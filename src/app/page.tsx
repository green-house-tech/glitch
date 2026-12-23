import { headers } from 'next/headers';

import { isAppId } from '@/features/bug-report/apps';
import { BugReportScreen } from '@/features/bug-report/bug-report-screen';
import { resolveLocale } from '@/i18n/locale';

export default async function Page({ searchParams }: PageProps<'/'>) {
  const { app } = await searchParams;
  const locale = resolveLocale((await headers()).get('accept-language'));

  return (
    <BugReportScreen
      initialLocale={locale}
      initialApp={isAppId(app) ? app : null}
    />
  );
}
