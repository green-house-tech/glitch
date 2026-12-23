import { describe, expect, it } from 'vitest';

import { MAX_FILE_BYTES } from './attachments';
import { bugReportSchema, type BugReportValues } from './schema';

function file(name: string, type: string, size = 1) {
  const result = new File(['x'], name, { type });
  Object.defineProperty(result, 'size', { value: size });
  return result;
}

const image = file('shot.png', 'image/png');
const video = file('clip.mp4', 'video/mp4');

function validate(overrides: Partial<BugReportValues> = {}) {
  const result = bugReportSchema.safeParse({
    app: 'pocket',
    description: 'a'.repeat(50),
    email: 'person@example.com',
    attachments: [],
    website: '',
    ...overrides,
  });
  return result.success
    ? { data: result.data, errors: {} as Record<string, string> }
    : {
        data: null,
        errors: Object.fromEntries(
          // Like the form resolver, keep the first issue of each field.
          result.error.issues
            .toReversed()
            .map(({ path, message }) => [path[0], message]),
        ) as Record<string, string>,
      };
}

describe('bugReportSchema', () => {
  it('requires a known app', () => {
    expect(validate({ app: '' }).errors.app).toBe('appRequired');
    expect(validate({ app: 'nope' }).errors.app).toBe('appRequired');
    expect(validate({ app: 'mydreamjob-waitlist' }).errors.app).toBe(
      'appRequired',
    );
  });

  it.each(['portfolio', 'pocket', 'belt', 'pomodo', 'finance-app'])(
    'accepts the %s app',
    (app) => {
      expect(validate({ app }).errors).toEqual({});
    },
  );

  it('requires a valid email', () => {
    expect(validate({ email: '  ' }).errors.email).toBe('emailRequired');
    expect(validate({ email: 'a@b' }).errors.email).toBe('emailInvalid');
  });

  it('needs 50 characters without an attachment', () => {
    expect(validate({ description: 'a'.repeat(49) }).errors.description).toBe(
      'descriptionTooShort',
    );
    expect(validate({ description: 'a'.repeat(50) }).errors).toEqual({});
  });

  it('rejects a description longer than 2000 characters', () => {
    expect(validate({ description: 'a'.repeat(2001) }).errors.description).toBe(
      'descriptionTooLong',
    );
    expect(validate({ description: 'a'.repeat(2000) }).errors).toEqual({});
  });

  it('needs 10 characters with an attachment', () => {
    const attachments = [image];
    expect(
      validate({ description: 'a'.repeat(9), attachments }).errors.description,
    ).toBe('descriptionTooShortWithAttachment');
    expect(
      validate({ description: 'a'.repeat(10), attachments }).errors,
    ).toEqual({});
  });

  it('counts and keeps the trimmed description', () => {
    expect(validate({ description: ' \n\t ' }).errors.description).toBe(
      'descriptionRequired',
    );
    const padded = `   ${'a'.repeat(49)}   `;
    expect(validate({ description: padded }).errors.description).toBe(
      'descriptionTooShort',
    );
    const valid = `  ${'a'.repeat(50)}  `;
    expect(validate({ description: valid }).data?.description).toBe(
      'a'.repeat(50),
    );
  });

  it('checks the description while other fields are invalid', () => {
    const { errors } = validate({ app: '', email: '', description: 'short' });
    expect(errors.description).toBe('descriptionTooShort');
  });

  it.each([
    ['1 image', [image]],
    ['2 images', [image, file('b.gif', 'image/gif')]],
    ['1 video', [video]],
    ['1 video and 1 image', [video, image]],
    ['mov without a MIME type', [file('a.MOV', '')]],
    ['a file of exactly 10 MB', [file('a.jpg', 'image/jpeg', MAX_FILE_BYTES)]],
  ])('accepts %s', (_, attachments) => {
    expect(validate({ attachments }).errors).toEqual({});
  });

  it.each([
    ['tooManyFiles', [image, image, image]],
    ['tooManyVideos', [video, file('b.webm', 'video/webm')]],
    ['fileType', [file('a.pdf', 'application/pdf')]],
    ['fileType', [file('a.png', 'application/pdf')]],
    ['fileSize', [file('a.png', 'image/png', MAX_FILE_BYTES + 1)]],
  ])('rejects with %s', (error, attachments) => {
    expect(validate({ attachments }).errors.attachments).toBe(error);
  });
});
