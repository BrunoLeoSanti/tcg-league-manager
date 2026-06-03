'use client'

import { useLang } from '@/lib/i18n'

export default function LangToggle() {
  const { lang, toggle } = useLang()
  return (
    <button
      onClick={toggle}
      aria-label={lang === 'es' ? 'Switch to English' : 'Cambiar a español'}
      className="w-9 h-9 rounded-full border border-[var(--border)] bg-[var(--surface-1)] text-[var(--text-2)] hover:text-[var(--accent)] hover:border-[var(--border-accent)] transition-colors flex items-center justify-center text-[10px] font-bold tracking-widest shadow-sm"
    >
      {lang === 'es' ? 'EN' : 'ES'}
    </button>
  )
}
