'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useLang } from '@/lib/i18n'

const DEFAULT_PTS = [10, 7, 5, 3, 2, 1, 0, 0]

// ─── Shared atoms ────────────────────────────────────────────────────────────

function FormField({
  label, value, onChange, type = 'text', placeholder, required,
}: {
  label: string; value: string; onChange: (v: string) => void
  type?: string; placeholder?: string; required?: boolean
}) {
  return (
    <div>
      <label className="block text-xs font-semibold tracking-wide uppercase text-[var(--text-2)] mb-1.5">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="w-full bg-s2 border border-[var(--border)] text-[var(--text-1)] text-sm px-4 py-2.5 rounded-lg
                   placeholder:text-[var(--text-3)] focus:outline-none focus:border-accent transition-colors"
      />
    </div>
  )
}

function ErrMsg({ msg }: { msg: string }) {
  if (!msg) return null
  return (
    <p className="text-loss text-xs border border-loss/30 bg-loss/10 rounded-lg px-3 py-2 font-mono">
      {msg}
    </p>
  )
}

// ─── Acceder tab ─────────────────────────────────────────────────────────────

function AccederTab() {
  const router = useRouter()
  const { t } = useLang()
  const [input, setInput]       = useState('')
  const [loading, setLoading]   = useState(false)
  const [err, setErr]           = useState('')
  const [found, setFound]       = useState<{ id: string; name: string } | null>(null)

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    const val = input.trim()
    if (!val) return
    setErr(''); setFound(null); setLoading(true)

    try {
      if (val.startsWith('liga_')) {
        const res = await fetch(`/api/league/${val}`)
        if (!res.ok) { setErr(t.leagueNotFound); return }
        const data = await res.json()
        setFound({ id: val, name: data.name })
      } else {
        const res = await fetch(`/api/league/search?name=${encodeURIComponent(val)}`)
        if (!res.ok) { setErr(t.leagueNotFoundCheck); return }
        const { id } = await res.json()
        const league = await fetch(`/api/league/${id}`)
        const data = await league.json()
        setFound({ id, name: data.name })
      }
    } catch {
      setErr(t.networkError)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <form onSubmit={handleSearch} className="space-y-3">
        <FormField
          label={t.leagueNameOrId}
          value={input}
          onChange={(v) => { setInput(v); setFound(null); setErr('') }}
          placeholder={t.leagueNameOrIdPlaceholder}
          required
        />
        <ErrMsg msg={err} />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="w-full py-2.5 bg-accent text-white font-semibold text-sm rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
        >
          {loading ? t.searching : t.search}
        </button>
      </form>

      {found && (
        <div className="border border-[var(--border-accent)] bg-[var(--accent-dim)] rounded-xl p-4 space-y-3 animate-fade-in">
          <div>
            <p className="text-xs text-[var(--text-2)] font-mono">{found.id}</p>
            <p className="font-bold text-[var(--text-1)] text-base mt-0.5">{found.name}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => router.push(`/league/${found.id}`)}
              className="py-2.5 text-sm font-semibold border border-[var(--border)] text-[var(--text-1)] rounded-lg hover:border-accent hover:text-accent bg-s1 transition-colors"
            >
              {t.viewStandings}
            </button>
            <button
              onClick={() => router.push(`/league/${found.id}/admin`)}
              className="py-2.5 text-sm font-bold text-white bg-accent rounded-lg hover:opacity-90 transition-opacity"
            >
              Admin →
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Crear tab ────────────────────────────────────────────────────────────────

function CrearTab() {
  const router = useRouter()
  const { t } = useLang()
  const [name, setName]             = useState('')
  const [key, setKey]               = useState('')
  const [keyConfirm, setKeyConfirm] = useState('')
  const [creating, setCreating]     = useState(false)
  const [err, setErr]               = useState('')

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    if (key !== keyConfirm) { setErr(t.keysMismatch); return }
    if (key.length < 4)     { setErr(t.keyTooShort); return }
    setCreating(true)
    try {
      const res = await fetch('/api/league', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, game: 'heroclix', key, ptsConfig: DEFAULT_PTS }),
      })
      const data = await res.json()
      if (!res.ok) { setErr(data.error ?? t.errorCreating); return }
      router.push(`/league/${data.id}/admin`)
    } catch {
      setErr(t.networkError)
    } finally {
      setCreating(false)
    }
  }

  return (
    <form onSubmit={handleCreate} className="space-y-4 animate-fade-in">
      {/* Game selector */}
      <div>
        <p className="text-xs font-semibold tracking-wide uppercase text-[var(--text-2)] mb-1.5">{t.game}</p>
        <div className="flex items-center gap-3 p-3 rounded-lg border border-accent/40 bg-[var(--accent-dim)]">
          <div className="w-9 h-9 rounded-md bg-accent flex items-center justify-center flex-shrink-0">
            <span className="font-bold text-white text-sm leading-none">HC</span>
          </div>
          <div className="flex-1">
            <p className="font-semibold text-sm text-[var(--text-1)]">HeroClix</p>
            <p className="font-mono text-[10px] text-[var(--text-2)]">WizKids · {t.gameActive}</p>
          </div>
          <span className="flex items-center gap-1.5 text-win font-mono text-[10px] tracking-widest">
            <span className="w-1.5 h-1.5 rounded-full bg-win" />ON
          </span>
        </div>
      </div>

      <FormField label={t.leagueName} value={name} onChange={setName} placeholder={t.leagueNamePlaceholder} required />
      <FormField label={t.adminKey} value={key} onChange={setKey} type="password" placeholder={t.adminKeyPlaceholder} required />
      <FormField label={t.confirmKey} value={keyConfirm} onChange={setKeyConfirm} type="password" placeholder={t.confirmKeyPlaceholder} required />

      <ErrMsg msg={err} />

      <button
        type="submit"
        disabled={creating}
        className="w-full py-2.5 bg-accent text-white font-bold text-sm rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
      >
        {creating ? t.creating : t.createLeagueBtn}
      </button>
    </form>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function HomePage() {
  const [tab, setTab] = useState<'acceder' | 'crear'>('acceder')
  const { t } = useLang()

  const features = [
    { title: t.f1Title, desc: t.f1Desc },
    { title: t.f2Title, desc: t.f2Desc },
    { title: t.f3Title, desc: t.f3Desc },
    { title: t.f4Title, desc: t.f4Desc },
  ]

  return (
    <div className="flex flex-col items-center bg-bg">
      {/* Hero — full viewport */}
      <section className="relative min-h-screen w-full flex flex-col items-center justify-center p-6">
        {/* Logo */}
        <div className="mb-10 text-center">
          <Link href="/" className="group inline-block">
            <h1 className="font-bold text-7xl md:text-9xl text-[var(--text-1)] leading-none tracking-tight group-hover:text-accent transition-colors">
              LIGA<span className="text-accent">.</span>
            </h1>
          </Link>
        </div>

        {/* Panel */}
        <div className="w-full max-w-md">
          <div className="flex rounded-t-xl overflow-hidden border border-[var(--border)]">
            {(['acceder', 'crear'] as const).map((tabKey) => (
              <button
                key={tabKey}
                onClick={() => setTab(tabKey)}
                className={`flex-1 py-3 text-xs font-bold tracking-widest uppercase transition-colors ${
                  tab === tabKey
                    ? 'bg-accent text-white'
                    : 'bg-s1 text-[var(--text-2)] hover:text-[var(--text-1)]'
                }`}
              >
                {tabKey === 'acceder' ? t.access : t.createLeague}
              </button>
            ))}
          </div>

          <div className="bg-s1 border border-t-0 border-[var(--border)] rounded-b-xl p-6">
            {tab === 'acceder' ? <AccederTab /> : <CrearTab />}
          </div>
        </div>

        {/* Scroll hint */}
        <div className="absolute bottom-8 flex flex-col items-center gap-1 text-[var(--text-3)]">
          <span className="text-xs tracking-widest uppercase font-mono">{t.scrollMore}</span>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="animate-bounce">
            <path d="M3 6l5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
      </section>

      {/* Feature cards */}
      <section className="w-full max-w-2xl px-6 py-20 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {features.map(({ title, desc }) => (
          <div
            key={title}
            className="bg-s1 border border-[var(--border)] rounded-xl p-5 flex flex-col gap-2"
          >
            <div className="w-4 h-0.5 bg-accent rounded-full" />
            <p className="font-bold text-sm text-[var(--text-1)] leading-snug">{title}</p>
            <p className="text-xs text-[var(--text-2)] leading-relaxed">{desc}</p>
          </div>
        ))}
      </section>
    </div>
  )
}
