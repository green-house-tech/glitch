import type { BugReportValues } from './schema';

export async function submitBugReport(
  values: BugReportValues,
  resubmitKey: string,
) {
  const body = new FormData();
  body.set('app', values.app);
  body.set('description', values.description);
  body.set('email', values.email);
  body.set('website', values.website);
  body.set('resubmitKey', resubmitKey);
  for (const file of values.attachments) {
    body.append('attachments', file);
  }

  const response = await fetch('/api/reports', {
    method: 'POST',
    body,
  });
  if (!response.ok) {
    throw new Error('submit-failed');
  }
}
