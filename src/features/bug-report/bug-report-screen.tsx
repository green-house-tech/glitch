'use client';

import { InsectBackground } from '@/features/insects/insect-background';

import { APP_IDS, APP_NAMES } from './apps';
import { AttachmentField } from './components/attachment-field';
import { describedBy, Field, fieldClassName } from './components/field';
import { LanguageSwitch } from './components/language-switch';
import { Logo } from './components/logo';
import {
  type BugReportScreenProps,
  useBugReportScreen,
} from './use-bug-report-screen';

export function BugReportScreen(props: BugReportScreenProps) {
  const {
    locale,
    setLocale,
    dictionary,
    isHydrated,
    isReady,
    register,
    onSubmit,
    errorMessages,
    attachments,
    attachmentsRef,
    addFiles,
    removeFile,
    descriptionLength,
    minDescriptionLength,
  } = useBugReportScreen(props);

  return (
    <>
      <InsectBackground />
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-6 px-4 py-6 sm:py-10">
        <header className="flex items-center justify-between gap-4">
          <Logo />
          <LanguageSwitch
            label={dictionary.languageLabel}
            locale={locale}
            onChange={setLocale}
          />
        </header>
        <main className="rounded-3xl border border-neutral-wash bg-white p-6 shadow-[0_12px_40px_rgb(22_51_0/0.12)] sm:p-8">
          <h1 className="text-3xl font-black tracking-tight">
            {dictionary.title}
          </h1>
          <p className="mt-2 text-lg">{dictionary.intro}</p>
          <p className="mt-1 text-sm">{dictionary.requiredNote}</p>

          <form className="mt-6 space-y-5" noValidate onSubmit={onSubmit}>
            <Field
              id="app"
              label={dictionary.appLabel}
              error={errorMessages.app}
            >
              <select
                id="app"
                className={fieldClassName}
                defaultValue={props.initialApp ?? ''}
                aria-required="true"
                aria-invalid={Boolean(errorMessages.app)}
                aria-describedby={describedBy(errorMessages.app && 'app-error')}
                {...register('app')}
              >
                <option value="" disabled>
                  {dictionary.appPlaceholder}
                </option>
                {APP_IDS.map((id) => (
                  <option key={id} value={id}>
                    {id === 'mydreamjob-waitlist'
                      ? dictionary.waitlistName
                      : APP_NAMES[id]}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              id="description"
              label={dictionary.descriptionLabel}
              hint={dictionary.descriptionHint}
              error={errorMessages.description}
            >
              <textarea
                id="description"
                rows={5}
                className={`${fieldClassName} resize-y`}
                placeholder={dictionary.descriptionPlaceholder}
                aria-required="true"
                aria-invalid={Boolean(errorMessages.description)}
                aria-describedby={describedBy(
                  'description-hint',
                  'description-count',
                  errorMessages.description && 'description-error',
                )}
                {...register('description')}
              />
              <p id="description-count" className="text-right text-sm">
                {dictionary.characterCount
                  .replace('{count}', String(descriptionLength))
                  .replace('{min}', String(minDescriptionLength))}
              </p>
            </Field>

            <Field
              id="email"
              label={dictionary.emailLabel}
              error={errorMessages.email}
            >
              <input
                id="email"
                type="email"
                autoComplete="email"
                className={fieldClassName}
                placeholder={dictionary.emailPlaceholder}
                aria-required="true"
                aria-invalid={Boolean(errorMessages.email)}
                aria-describedby={describedBy(
                  errorMessages.email && 'email-error',
                )}
                {...register('email')}
              />
            </Field>

            <AttachmentField
              dictionary={dictionary}
              files={attachments}
              error={errorMessages.attachments}
              inputRef={attachmentsRef}
              onAdd={addFiles}
              onRemove={removeFile}
            />

            <div aria-hidden="true" className="absolute -left-[9999px]">
              <label htmlFor="website">{dictionary.honeypotLabel}</label>
              <input
                id="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                {...register('website')}
              />
            </div>

            <button
              type="submit"
              disabled={!isHydrated}
              className="w-full cursor-pointer rounded-full bg-bright px-6 py-3.5 text-lg font-bold text-forest transition-colors hover:bg-contrast-hover-light active:bg-neutral-active disabled:cursor-wait"
            >
              {dictionary.submit}
            </button>

            <div role="status">
              {isReady && (
                <p className="rounded-xl bg-positive-bg p-4 text-positive">
                  <strong className="block">{dictionary.notSentTitle}</strong>
                  {dictionary.notSentBody}
                </p>
              )}
            </div>
          </form>
        </main>
      </div>
    </>
  );
}
