'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  type ChangeEvent,
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import { useController, useForm, useWatch } from 'react-hook-form';

import { dictionaries, type ErrorCode } from '@/i18n/dictionaries';
import { HTML_LANG, type Locale } from '@/i18n/locale';

import type { AppId } from './apps';
import { getFileKey, mergeFiles } from './attachments';
import {
  bugReportSchema,
  type BugReportValues,
  getMinDescriptionLength,
  MAX_DESCRIPTION_LENGTH,
} from './schema';

export interface BugReportScreenProps {
  initialLocale: Locale;
  initialApp: AppId | null;
}

function subscribeToNothing() {
  return () => {};
}

function getTrue() {
  return true;
}

function getFalse() {
  return false;
}

export function useBugReportScreen({
  initialLocale,
  initialApp,
}: BugReportScreenProps) {
  const [isReady, setIsReady] = useState(false);
  const isHydrated = useSyncExternalStore(
    subscribeToNothing,
    getTrue,
    getFalse,
  );
  const dictionary = dictionaries[initialLocale];

  const { control, register, handleSubmit, trigger, formState, subscribe } =
    useForm<BugReportValues>({
      resolver: zodResolver(bugReportSchema),
      defaultValues: {
        app: initialApp ?? '',
        description: '',
        email: '',
        attachments: [],
        website: '',
      },
    });
  const { errors, isSubmitted } = formState;
  const { field: attachmentsField } = useController({
    control,
    name: 'attachments',
  });
  const description = useWatch({ control, name: 'description' });
  const attachments = attachmentsField.value;
  const onAttachmentsChange = attachmentsField.onChange;

  useEffect(() => {
    document.documentElement.lang = HTML_LANG[initialLocale];
    document.title = dictionary.metaTitle;
  }, [initialLocale, dictionary]);

  useEffect(
    () =>
      subscribe({
        formState: { values: true },
        callback: () => setIsReady(false),
      }),
    [subscribe],
  );

  const updateAttachments = useCallback(
    (files: File[]) => {
      onAttachmentsChange(files);
      // The description minimum depends on whether there is an attachment.
      void trigger(
        isSubmitted ? ['attachments', 'description'] : 'attachments',
      );
    },
    [onAttachmentsChange, trigger, isSubmitted],
  );

  const addFiles = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const added = Array.from(event.target.files ?? []);
      // Lets the same file be picked again after it is removed.
      event.target.value = '';
      updateAttachments(mergeFiles(attachments, added));
    },
    [attachments, updateAttachments],
  );

  const removeFile = useCallback(
    (key: string) => {
      updateAttachments(attachments.filter((file) => getFileKey(file) !== key));
    },
    [attachments, updateAttachments],
  );

  const getErrorMessage = useCallback(
    (error: { message?: string } | undefined) =>
      error?.message
        ? dictionary.errors[error.message as ErrorCode]
        : undefined,
    [dictionary],
  );

  const showNotSent = useCallback(() => setIsReady(true), []);

  return {
    dictionary,
    isHydrated,
    isReady,
    register,
    onSubmit: handleSubmit(showNotSent),
    errorMessages: {
      app: getErrorMessage(errors.app),
      description: getErrorMessage(errors.description),
      email: getErrorMessage(errors.email),
      attachments: getErrorMessage(errors.attachments),
    },
    attachments,
    attachmentsRef: attachmentsField.ref,
    addFiles,
    removeFile,
    descriptionLength: description.trim().length,
    minDescriptionLength: getMinDescriptionLength(attachments.length),
    maxDescriptionLength: MAX_DESCRIPTION_LENGTH,
  };
}
