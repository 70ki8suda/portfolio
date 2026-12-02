import { useRouter } from '@tanstack/react-router';
import type { Locale } from './locale';

/**
 * UI strings live next to their area as `defineMessages({ ja, en })`. Both locales must have exactly the same keys
 * (the type enforces it), so a missing English string is a type error rather than a blank in production.
 */
export function defineMessages<T extends Record<string, unknown>>(messages: { ja: T; en: NoInfer<Widen<T>> }): { ja: Widen<T>; en: Widen<T> } {
  return messages as { ja: Widen<T>; en: Widen<T> };
}

/** Japanese literals (`'段落'`, a function returning `'主張' | '段落'`) are the shape, not the values English must use. */
type Widen<T> = T extends string ? string
  : T extends (...args: infer A) => infer R ? (...args: A) => Widen<R>
  : T extends readonly unknown[] ? { [K in keyof T]: Widen<T[K]> }
  : T extends object ? { [K in keyof T]: Widen<T[K]> }
  : T;

/** The document's locale. It is fixed for the life of the page: changing language is a full document load. */
export function useLocale(): Locale {
  return useRouter().options.context.locale;
}

export function useMessages<T>(messages: { ja: T; en: T }): T {
  return messages[useLocale()];
}
