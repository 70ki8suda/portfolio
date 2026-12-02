import { useRouter } from '@tanstack/react-router';
import type { Locale } from './locale';

/**
 * UI strings live next to their area as `defineMessages({ ja, en })`. Both locales must have exactly the same keys
 * (the type enforces it), so a missing English string is a type error rather than a blank in production.
 */
export function defineMessages<T extends Record<string, unknown>>(messages: { ja: T; en: NoInfer<T> }) {
  return messages;
}

/** The document's locale. It is fixed for the life of the page: changing language is a full document load. */
export function useLocale(): Locale {
  return useRouter().options.context.locale;
}

export function useMessages<T>(messages: { ja: T; en: T }): T {
  return messages[useLocale()];
}
