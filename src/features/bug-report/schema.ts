import { z } from 'zod';

import type { ErrorCode } from '@/i18n/dictionaries';

import { isAppId } from './apps';
import { getAttachmentError } from './attachments';

export const MIN_DESCRIPTION_WITH_ATTACHMENT = 10;
export const MIN_DESCRIPTION_WITHOUT_ATTACHMENT = 50;
export const MAX_DESCRIPTION_LENGTH = 2000;

export function getMinDescriptionLength(attachmentCount: number) {
  return attachmentCount > 0
    ? MIN_DESCRIPTION_WITH_ATTACHMENT
    : MIN_DESCRIPTION_WITHOUT_ATTACHMENT;
}

function errorCode(code: ErrorCode) {
  return code;
}

export const bugReportSchema = z
  .object({
    app: z.string().refine(isAppId, errorCode('appRequired')),
    description: z.string().trim(),
    email: z
      .string()
      .trim()
      .min(1, errorCode('emailRequired'))
      .regex(z.regexes.email, errorCode('emailInvalid')),
    attachments: z.array(z.instanceof(File)),
    website: z.string(),
  })
  .superRefine(
    ({ description, attachments }, context) => {
      const attachmentError = getAttachmentError(attachments);
      if (attachmentError) {
        context.addIssue({
          code: 'custom',
          path: ['attachments'],
          message: errorCode(attachmentError),
        });
      }

      const { length } = description.trim();
      if (length > MAX_DESCRIPTION_LENGTH) {
        context.addIssue({
          code: 'custom',
          path: ['description'],
          message: errorCode('descriptionTooLong'),
        });
        return;
      }

      if (length >= getMinDescriptionLength(attachments.length)) return;

      const tooShort: ErrorCode = attachments.length
        ? 'descriptionTooShortWithAttachment'
        : 'descriptionTooShort';
      context.addIssue({
        code: 'custom',
        path: ['description'],
        message: length ? tooShort : errorCode('descriptionRequired'),
      });
    },
    // Without this, zod skips these rules while another field is invalid.
    { when: () => true },
  );

export type BugReportValues = z.input<typeof bugReportSchema>;
