import { type ChangeEvent, memo, type Ref, useCallback } from 'react';

import type { Dictionary } from '@/i18n/dictionaries';

import { ACCEPTED_EXTENSIONS, getFileError, getFileKey } from '../attachments';
import { describedBy, FieldError } from './field';

interface AttachmentItemProps {
  fileKey: string;
  file: File;
  dictionary: Dictionary;
  onRemove: (key: string) => void;
}

function AttachmentItem({
  fileKey,
  file,
  dictionary,
  onRemove,
}: AttachmentItemProps) {
  const error = getFileError(file);
  const handleRemove = useCallback(() => {
    document.getElementById('attachments')?.focus();
    onRemove(fileKey);
  }, [fileKey, onRemove]);

  return (
    <li className="flex items-center justify-between gap-3 rounded-xl bg-neutral-wash px-4 py-2">
      <span className="min-w-0">
        <span className="block truncate">{file.name}</span>
        {error && (
          <span className="block text-sm font-bold">
            {dictionary.fileErrors[error]}
          </span>
        )}
      </span>
      <button
        type="button"
        onClick={handleRemove}
        aria-label={dictionary.removeFile.replace('{name}', file.name)}
        className="shrink-0 cursor-pointer rounded-full px-3 py-1 font-bold underline hover:bg-neutral-hover active:bg-neutral-active"
      >
        {dictionary.remove}
      </button>
    </li>
  );
}

interface AttachmentFieldProps {
  dictionary: Dictionary;
  files: File[];
  error?: string;
  inputRef: Ref<HTMLInputElement>;
  onAdd: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: (key: string) => void;
}

export const AttachmentField = memo(function AttachmentField({
  dictionary,
  files,
  error,
  inputRef,
  onAdd,
  onRemove,
}: AttachmentFieldProps) {
  return (
    <div className="space-y-2">
      <p id="attachments-label" className="font-bold">
        {dictionary.attachmentsLabel}
      </p>
      <p id="attachments-hint" className="text-sm">
        {dictionary.attachmentsHint}
      </p>
      <div>
        <input
          ref={inputRef}
          id="attachments"
          type="file"
          multiple
          accept={ACCEPTED_EXTENSIONS}
          onChange={onAdd}
          className="peer sr-only"
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy(
            'attachments-hint',
            error && 'attachments-error',
          )}
        />
        <label
          htmlFor="attachments"
          className="inline-block cursor-pointer rounded-full border-2 border-forest px-5 py-2 font-bold peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-contrast-hover hover:bg-neutral-hover active:bg-neutral-active"
        >
          {dictionary.chooseFiles}
        </label>
      </div>
      {files.length > 0 && (
        <ul aria-label={dictionary.selectedFiles} className="space-y-2">
          {files.map((file) => {
            const key = getFileKey(file);
            return (
              <AttachmentItem
                key={key}
                fileKey={key}
                file={file}
                dictionary={dictionary}
                onRemove={onRemove}
              />
            );
          })}
        </ul>
      )}
      <div role="alert">
        <FieldError id="attachments-error" message={error} />
      </div>
    </div>
  );
});
