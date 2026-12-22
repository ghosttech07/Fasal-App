'use client';

import { LANG_LIST, type Lang } from '@/i18n';
import { useT } from '@/i18n/client';

/** Change the app language any time; each option is written in its own script. */
export function LanguageSelect() {
  const { t, lang, setLang } = useT();
  return (
    <label>
      {t('c.language')}:{' '}
      <select value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
        {LANG_LIST.map((l) => (
          <option key={l.code} value={l.code} lang={l.code}>
            {l.nativeName}
          </option>
        ))}
      </select>
    </label>
  );
}
