export const LOCALES = ['pt', 'en'] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en';

export const HTML_LANG: Record<Locale, string> = { pt: 'pt-BR', en: 'en' };

function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export function parseLocaleTag(
  value: string | string[] | null | undefined,
): Locale | null {
  const tag = Array.isArray(value) ? value[0] : value;
  if (!tag) return null;

  const language = tag.trim().split('-')[0]?.toLowerCase() ?? '';
  return isLocale(language) ? language : null;
}

export function resolveLocale(acceptLanguage: string | null): Locale {
  const preferred = (acceptLanguage ?? '')
    .split(',')
    .map((entry) => {
      const [tag, ...params] = entry.trim().split(';');
      const quality = params.find((param) => param.trim().startsWith('q='));
      return {
        language: tag.split('-')[0].toLowerCase(),
        quality: quality ? Number(quality.trim().slice(2)) : 1,
      };
    })
    .filter(({ quality }) => quality > 0)
    .sort((a, b) => b.quality - a.quality)
    .map(({ language }) => language)
    .find(isLocale);

  return preferred ?? DEFAULT_LOCALE;
}

export function resolveRequestLocale({
  urlLang,
  acceptLanguage,
}: {
  urlLang?: string | string[] | null;
  acceptLanguage: string | null;
}): Locale {
  return parseLocaleTag(urlLang) ?? resolveLocale(acceptLanguage);
}
