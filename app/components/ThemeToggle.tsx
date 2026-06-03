'use client'

import { useEffect, useState } from 'react'
import { useLang } from '@/lib/i18n'

export default function ThemeToggle() {
  const [dark, setDark] = useState(false)
  const { t } = useLang()

  useEffect(() => {
    setDark(document.documentElement.getAttribute('data-theme') === 'dark')
  }, [])

  function toggle() {
    const next = dark ? 'light' : 'dark'
    document.documentElement.setAttribute('data-theme', next)
    localStorage.setItem('liga-theme', next)
    setDark(!dark)
  }

  return (
    <button
      onClick={toggle}
      aria-label={dark ? t.themeLight : t.themeDark}
      className="w-9 h-9 rounded-full border border-[var(--border)] bg-[var(--surface-1)] text-[var(--text-2)] hover:text-[var(--accent)] hover:border-[var(--border-accent)] transition-colors flex items-center justify-center text-base shadow-sm"
    >
      {dark ? '☀' : '☾'}
    </button>
  )
}
