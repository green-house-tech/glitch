import { memo, type MouseEvent, useCallback } from 'react';

import { HTML_LANG, type Locale, LOCALES } from '@/i18n/locale';

const LANGUAGE_NAMES: Record<Locale, string> = {
  pt: 'Português',
  en: 'English',
};

interface LanguageSwitchProps {
  label: string;
  locale: Locale;
  onChange: (locale: Locale) => void;
}

export const LanguageSwitch = memo(function LanguageSwitch({
  label,
  locale,
  onChange,
}: LanguageSwitchProps) {
  const handleClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      onChange(event.currentTarget.value as Locale);
    },
    [onChange],
  );

  return (
    <div
      role="group"
      aria-label={label}
      className="flex rounded-full bg-neutral-wash p-1"
    >
      {LOCALES.map((option) => (
        <button
          key={option}
          type="button"
          value={option}
          lang={HTML_LANG[option]}
          aria-pressed={option === locale}
          onClick={handleClick}
          className="cursor-pointer rounded-full px-3 py-1 text-sm font-bold hover:bg-neutral-hover aria-pressed:bg-forest aria-pressed:text-white aria-pressed:hover:bg-forest-hover"
        >
          {LANGUAGE_NAMES[option]}
        </button>
      ))}
    </div>
  );
});
