'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  type BaseSyntheticEvent,
  type ChangeEvent,
  useCallback,
  useEffect,
  useRef,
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
  MAX_DESCRIPTION_LENGTH,
} from './schema';
import { submitBugReport } from './submit-client';
import { SWARM_HOLD_MS } from './submit-swarm';
import type { SubmitPhase } from './use-submit-swarm';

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
  const [submitPhase, setSubmitPhase] = useState<SubmitPhase>('idle');
  const [submitOutcome, setSubmitOutcome] = useState<'success' | 'fail' | null>(
    null,
  );
  const [submitError, setSubmitError] = useState<string>();
  const isHydrated = useSyncExternalStore(
    subscribeToNothing,
    getTrue,
    getFalse,
  );
  const dictionary = dictionaries[initialLocale];
  const outcomeRef = useRef<'success' | 'fail' | null>(null);
  const phaseRef = useRef<SubmitPhase>('idle');
  const swarmDoneRef = useRef(false);
  const submitStartedAtRef = useRef(0);
  const resubmitKeyRef = useRef<string | null>(null);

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

  const setPhase = useCallback((phase: SubmitPhase) => {
    phaseRef.current = phase;
    setSubmitPhase(phase);
  }, []);

  useEffect(() => {
    phaseRef.current = submitPhase;
  }, [submitPhase]);

  useEffect(() => {
    document.documentElement.lang = HTML_LANG[initialLocale];
    document.title = dictionary.metaTitle;
  }, [initialLocale, dictionary]);

  useEffect(
    () =>
      subscribe({
        formState: { values: true },
        callback: () => {
          if (phaseRef.current === 'success' || phaseRef.current === 'failed') {
            const previous = phaseRef.current;
            outcomeRef.current = null;
            setSubmitOutcome(null);
            setSubmitError(undefined);
            setPhase('idle');
            if (previous === 'success') {
              resubmitKeyRef.current = null;
            }
          }
        },
      }),
    [subscribe, setPhase],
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

  const applyOutcome = useCallback(() => {
    setPhase('leaving');
  }, [setPhase]);

  const onSwarmComplete = useCallback(() => {
    if (phaseRef.current !== 'swarming') return;
    swarmDoneRef.current = true;
    setPhase('loading');
    const outcome = outcomeRef.current;
    const waited = Date.now() - submitStartedAtRef.current >= SWARM_HOLD_MS;
    if (outcome && waited) applyOutcome();
  }, [applyOutcome, setPhase]);

  const onLeaveComplete = useCallback(() => {
    if (outcomeRef.current === 'success') {
      setSubmitError(undefined);
      setPhase('success');
      return;
    }

    setSubmitError(dictionary.submitFailed);
    setPhase('failed');
  }, [dictionary.submitFailed, setPhase]);

  const sendReport = useCallback(
    async (values: BugReportValues) => {
      outcomeRef.current = null;
      swarmDoneRef.current = false;
      setSubmitOutcome(null);
      setSubmitError(undefined);
      setPhase('swarming');
      const startedAt = Date.now();
      submitStartedAtRef.current = startedAt;
      if (!resubmitKeyRef.current) {
        resubmitKeyRef.current = crypto.randomUUID();
      }

      try {
        await submitBugReport(values, resubmitKeyRef.current);
        outcomeRef.current = 'success';
        setSubmitOutcome('success');
      } catch {
        outcomeRef.current = 'fail';
        setSubmitOutcome('fail');
      }

      const remainingMs = SWARM_HOLD_MS - (Date.now() - startedAt);
      if (remainingMs > 0) {
        await new Promise((resolve) => {
          setTimeout(resolve, remainingMs);
        });
      }

      if (
        swarmDoneRef.current &&
        (phaseRef.current === 'swarming' || phaseRef.current === 'loading')
      ) {
        applyOutcome();
      }
    },
    [applyOutcome, setPhase],
  );

  const onSubmit = useCallback(
    (event?: BaseSyntheticEvent) => handleSubmit(sendReport)(event),
    [handleSubmit, sendReport],
  );

  return {
    dictionary,
    isHydrated,
    submitPhase,
    submitOutcome,
    submitError,
    register,
    onSubmit,
    onSwarmComplete,
    onLeaveComplete,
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
    maxDescriptionLength: MAX_DESCRIPTION_LENGTH,
  };
}
