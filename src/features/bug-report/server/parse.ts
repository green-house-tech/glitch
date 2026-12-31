import { MAX_FILES, MAX_FILE_BYTES } from '../attachments';
import { bugReportSchema, type BugReportValues } from '../schema';

export const MAX_BODY_BYTES = MAX_FILES * MAX_FILE_BYTES + 256 * 1024;

const RESUBMIT_KEY_PATTERN = /^[A-Za-z0-9_-]{8,128}$/;

export type ParsedReport =
  | { kind: 'honeypot' }
  | { kind: 'invalid' }
  | {
      kind: 'valid';
      values: BugReportValues & {
        app: BugReportValues['app'];
        description: string;
        email: string;
      };
      resubmitKey: string;
    };

function asString(value: FormDataEntryValue | null) {
  return typeof value === 'string' ? value : '';
}

function asFiles(form: FormData) {
  return form
    .getAll('attachments')
    .filter((entry): entry is File => entry instanceof File)
    .filter((file) => file.size > 0 || file.name !== '');
}

export async function readFormData(request: Request) {
  const lengthHeader = request.headers.get('content-length');
  const length = lengthHeader ? Number(lengthHeader) : Number.NaN;
  if (Number.isFinite(length) && length > MAX_BODY_BYTES) return null;

  try {
    return await request.formData();
  } catch {
    return null;
  }
}

export function parseReportForm(form: FormData): ParsedReport {
  const website = asString(form.get('website'));
  if (website.trim()) return { kind: 'honeypot' };

  const resubmitKey = asString(form.get('resubmitKey')).trim();
  if (!RESUBMIT_KEY_PATTERN.test(resubmitKey)) return { kind: 'invalid' };

  const parsed = bugReportSchema.safeParse({
    app: asString(form.get('app')),
    description: asString(form.get('description')),
    email: asString(form.get('email')),
    attachments: asFiles(form),
    website,
  });
  if (!parsed.success) return { kind: 'invalid' };

  return {
    kind: 'valid',
    values: parsed.data,
    resubmitKey,
  };
}
