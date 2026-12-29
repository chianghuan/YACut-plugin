import { CJK_MESSAGES } from './i18n/messages_cjk';
import { EU_MESSAGES } from './i18n/messages_eu';
import { SEA_AR_MESSAGES } from './i18n/messages_sea_ar';
import {
  SUPPORTED_LOCALES,
  type Locale,
  type LocaleMeta,
  type MessageBundle,
} from './i18n/types';

export { SUPPORTED_LOCALES, type Locale, type LocaleMeta, type MessageBundle };

const STORAGE_KEY = 'yacut_review_deck_locale';

const ALL_MESSAGES: Record<Locale, MessageBundle> = {
  ...CJK_MESSAGES,
  ...EU_MESSAGES,
  ...SEA_AR_MESSAGES,
};

function normalizeLocaleTag(raw: string): Locale | null {
  const tag = raw.trim().toLowerCase().replace(/_/g, '-');
  if (!tag) return null;
  if (tag === 'zh-tw' || tag === 'zh-hk' || tag === 'zh-mo' || tag.startsWith('zh-hant')) {
    return 'zh-TW';
  }
  if (tag === 'zh' || tag.startsWith('zh-')) return 'zh-CN';
  if (tag.startsWith('ja')) return 'ja';
  if (tag.startsWith('ko')) return 'ko';
  if (tag.startsWith('es')) return 'es';
  if (tag.startsWith('fr')) return 'fr';
  if (tag.startsWith('de')) return 'de';
  if (tag.startsWith('pt')) return 'pt-BR';
  if (tag.startsWith('ru')) return 'ru';
  if (tag.startsWith('it')) return 'it';
  if (tag.startsWith('vi')) return 'vi';
  if (tag.startsWith('th')) return 'th';
  if (tag.startsWith('id') || tag.startsWith('in')) return 'id';
  if (tag.startsWith('ar')) return 'ar';
  if (tag.startsWith('en')) return 'en';
  return null;
}

function detectInitialLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const normalized = normalizeLocaleTag(saved);
      if (normalized) return normalized;
    }
  } catch {
    // Ignore storage errors in sandboxed iframes.
  }

  const candidates =
    Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language || 'en'];
  for (const lang of candidates) {
    const matched = normalizeLocaleTag(lang);
    if (matched) return matched;
  }
  return 'en';
}

let currentLocale: Locale = detectInitialLocale();
const listeners = new Set<(locale: Locale) => void>();

export function getLocale(): Locale {
  return currentLocale;
}

export function isRtlLocale(locale: Locale = currentLocale): boolean {
  return SUPPORTED_LOCALES.find((l) => l.id === locale)?.rtl === true;
}

export function setLocale(next: Locale): void {
  if (currentLocale === next) return;
  currentLocale = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Ignore storage errors.
  }
  document.documentElement.lang = next;
  document.documentElement.dir = isRtlLocale(next) ? 'rtl' : 'ltr';
  for (const fn of listeners) {
    fn(next);
  }
}

export function onLocaleChange(fn: (locale: Locale) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function msg(): MessageBundle {
  return ALL_MESSAGES[currentLocale];
}
