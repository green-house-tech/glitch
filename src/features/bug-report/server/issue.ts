import type { AppId } from '../apps';

export const TITLE_SNIPPET_LENGTH = 72;

export interface UploadedAttachment {
  name: string;
  url: string;
}

export function buildIssueTitle(app: AppId, description: string) {
  return `[${app}] ${description.slice(0, TITLE_SNIPPET_LENGTH)}`;
}

export function buildIssueBody({
  app,
  description,
  email,
  attachments,
}: {
  app: AppId;
  description: string;
  email: string;
  attachments: UploadedAttachment[];
}) {
  const attachmentLines =
    attachments.length === 0
      ? 'None'
      : attachments.map((file) => `- [${file.name}](${file.url})`).join('\n');

  return [
    `**App:** ${app}`,
    '',
    '**Description:**',
    description,
    '',
    `**Email:** ${email}`,
    '',
    '**Attachments:**',
    attachmentLines,
  ].join('\n');
}

export function sanitizeFileName(name: string, index: number) {
  const base = name.split(/[/\\]/).pop() ?? 'file';
  const cleaned = base.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 80);
  return `${index}-${cleaned || 'file'}`;
}
