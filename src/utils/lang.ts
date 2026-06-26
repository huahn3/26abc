import { getSettings } from './settings';

export function t(zh: string, en: string): { text: string; lang: 'zh' | 'en' } {
  const lang = getSettings().language;
  return { text: lang === 'zh' ? zh : en, lang };
}
