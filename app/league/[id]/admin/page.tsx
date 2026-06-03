'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import type { League, Tournament } from '@/lib/types'
import { useLang } from '@/lib/i18n'

type PublicLeague = Omit<League, 'keyHash'>

// ─── Small UI atoms ──────────────────────────────────────────────────────────

function Label({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-semibold text-[10px] tracking-widest uppercase text-[var(--text-2)] mb-1.5">
      {children}
    </p>
  )
}

function Input({
  value, onChange, type = 'text', placeholder, disabled, required, className = '',
}: {
  value: string; onChange: (v: string) => void
  type?: string; placeholder?: string; disabled?: boolean; required?: boolean; className?: string
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      disabled={disabled}
      required={required}
      className={`w-full bg-s2 border border-[var(--border)] text-[var(--text-1)] text-sm px-4 py-2.5 rounded-lg
                 placeholder:text-[var(--text-3)] focus:outline-none focus:border-accent/60 disabled:opacity-40 transition-colors ${className}`}
    />
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-bold text-2xl text-[var(--text-1)] mb-3">{children}</h2>
  )
}

function ErrMsg({ msg }: { msg: string }) {
  if (!msg) return null
  return (
    <p className="font-mono text-loss text-xs border border-loss/30 bg-loss/10 rounded-lg px-3 py-2">
      {msg}
    </p>
  )
}

// ─── Auth gate ────────────────────────────────────────────────────────────────

function AuthGate({ onAuth }: { onAuth: (key: string) => void }) {
  const { id } = useParams<{ id: string }>()
  const { t } = useLang()
  const [key, setKey]         = useState('')
  const [loading, setLoading] = useState(false)
  const [err, setErr]         = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    setLoading(true)
    try {
      const res = await fetch(`/api/league/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tournamentUrl: '', keyPlain: key }),
      })
      if (res.status === 404) { setErr(t.leagueNotFoundAdmin); return }
      if (res.status === 401) { setErr(t.wrongKey); return }
      onAuth(key)
    } catch {
      setErr(t.networkError)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <a href="/" className="text-xs font-mono text-[var(--text-2)] hover:text-accent transition-colors block mb-3">{t.backHome}</a>
          <p className="font-mono text-[var(--text-2)] text-xs tracking-widest mb-2">{id}</p>
          <h1 className="font-bold text-5xl text-[var(--text-1)] leading-none">
            Admin <span className="text-accent text-3xl">/ {t.adminAccess}</span>
          </h1>
        </div>
        <form onSubmit={handleSubmit} className="bg-s1 border border-[var(--border)] rounded-xl p-6 space-y-4">
          <div>
            <Label>{t.adminKeyLabel}</Label>
            <Input type="password" value={key} onChange={(v) => setKey(v)} placeholder={t.adminKeyPlaceholder2} required />
          </div>
          <ErrMsg msg={err} />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-accent text-white font-bold text-xs tracking-[0.3em] uppercase rounded-lg hover:opacity-90 disabled:opacity-50 transition-colors"
          >
            {loading ? t.verifying : t.enter}
          </button>
        </form>
      </div>
    </div>
  )
}

// ─── Admin panel ─────────────────────────────────────────────────────────────

function AdminPanel({ adminKey, leagueId }: { adminKey: string; leagueId: string }) {
  const { t } = useLang()
  const [league, setLeague]         = useState<PublicLeague | null>(null)
  const [loading, setLoading]       = useState(true)

  const [tournUrl, setTournUrl]     = useState('')
  const [importing, setImporting]   = useState(false)
  const [importErr, setImportErr]   = useState('')
  const [importMsg, setImportMsg]   = useState('')

  const [pts, setPts]               = useState<number[]>([10, 7, 5, 3, 2, 1, 0, 0])
  const [savingPts, setSavingPts]   = useState(false)
  const [ptsMsg, setPtsMsg]         = useState('')

  const [shareMsg, setShareMsg]     = useState('')

  const fetchLeague = useCallback(async () => {
    try {
      const res = await fetch(`/api/league/${leagueId}`)
      if (!res.ok) return
      const data: PublicLeague = await res.json()
      setLeague(data)
      setPts(data.ptsConfig.length === 8 ? data.ptsConfig : [...data.ptsConfig, ...Array(8).fill(0)].slice(0, 8))
    } finally {
      setLoading(false)
    }
  }, [leagueId])

  useEffect(() => { fetchLeague() }, [fetchLeague])

  async function handleImport(e: React.FormEvent) {
    e.preventDefault()
    setImportErr('')
    setImportMsg('')
    setImporting(true)
    try {
      const res = await fetch(`/api/league/${leagueId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tournamentUrl: tournUrl, keyPlain: adminKey }),
      })
      const data = await res.json()
      if (!res.ok) { setImportErr(data.error ?? t.importErrorDefault); return }
      setTournUrl('')
      setImportMsg(`✓ "${data.name}" — ${data.players.length} ${t.players}`)
      await fetchLeague()
    } catch {
      setImportErr(t.networkError)
    } finally {
      setImporting(false)
    }
  }

  async function handleDelete(tournamentId: string) {
    try {
      const res = await fetch(`/api/league/${leagueId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tournamentId, keyPlain: adminKey }),
      })
      if (res.ok) await fetchLeague()
    } catch { /* silent */ }
  }

  async function handleSavePts() {
    setSavingPts(true)
    setPtsMsg('')
    try {
      const res = await fetch(`/api/league/${leagueId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ptsConfig: pts, keyPlain: adminKey }),
      })
      const data = await res.json()
      if (!res.ok) { setPtsMsg(data.error ?? 'Error'); return }
      setPtsMsg('✓ ' + t.saveBtn)
    } catch {
      setPtsMsg(t.networkError)
    } finally {
      setSavingPts(false)
      setTimeout(() => setPtsMsg(''), 3000)
    }
  }

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/league/${leagueId}`)
      setShareMsg(t.copied); setTimeout(() => setShareMsg(''), 2500)
    } catch { setShareMsg(t.notAvailable) }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <p className="font-mono text-[var(--text-2)] text-sm animate-pulse">{t.loading}</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-bg">
      <div className="max-w-2xl mx-auto px-4 py-10 space-y-10">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pr-20 sm:pr-0">
          <div className="min-w-0">
            <a href="/" className="text-xs font-mono text-[var(--text-2)] hover:text-accent transition-colors">{t.backHome}</a>
            <p className="font-mono text-[var(--text-2)] text-xs tracking-widest mt-1 truncate">{leagueId}</p>
            <h1 className="font-bold text-4xl md:text-5xl text-[var(--text-1)] leading-none mt-1 truncate">
              {league?.name ?? 'Admin'} <span className="text-accent text-2xl">/ admin</span>
            </h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleShare}
              className="font-semibold text-[10px] tracking-widest uppercase px-3 py-2 border border-[var(--border)] text-[var(--text-2)] rounded-lg hover:text-accent hover:border-accent/40 transition-colors whitespace-nowrap"
            >
              {shareMsg || t.copyPublicLink}
            </button>
            <a
              href={`/league/${leagueId}`}
              className="font-semibold text-[10px] tracking-widest uppercase px-3 py-2 border border-[var(--border)] text-[var(--text-2)] rounded-lg hover:text-accent hover:border-accent/40 transition-colors whitespace-nowrap"
            >
              {t.backToStandings}
            </a>
          </div>
        </div>

        {/* Import tournament */}
        <section className="bg-s1 border border-[var(--border)] rounded-xl p-6 space-y-4">
          <SectionTitle>{t.importTournament}</SectionTitle>
          <form onSubmit={handleImport} className="space-y-3">
            <div>
              <Label>{t.hcunitsUrl}</Label>
              <Input
                value={tournUrl}
                onChange={setTournUrl}
                placeholder={t.hcunitsPlaceholder}
                disabled={importing}
              />
            </div>
            <ErrMsg msg={importErr} />
            {importMsg && (
              <p className="font-mono text-win text-xs border border-win/30 bg-win/10 rounded-lg px-3 py-2">
                {importMsg}
              </p>
            )}
            <button
              type="submit"
              disabled={importing || !tournUrl.trim()}
              className="w-full py-3 bg-accent text-white font-bold text-xs tracking-[0.3em] uppercase rounded-lg hover:opacity-90 disabled:opacity-50 transition-colors"
            >
              {importing ? t.importing : t.importAndScrape}
            </button>
          </form>
        </section>

        {/* Tournament list */}
        <section>
          <SectionTitle>{t.tournamentsTitle}</SectionTitle>
          {!league?.tournaments.length ? (
            <p className="font-mono text-[var(--text-2)] text-sm">{t.noTournamentsAdmin}</p>
          ) : (
            <div className="space-y-2">
              {league.tournaments.map((tournament: Tournament) => (
                <div
                  key={tournament.id}
                  className="flex items-center justify-between bg-s1 border border-[var(--border)] rounded-xl px-4 sm:px-5 py-3.5 gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm text-[var(--text-1)] truncate">{tournament.name}</p>
                    <p className="font-mono text-[10px] text-[var(--text-2)] mt-0.5">
                      {tournament.date} · {tournament.players.length} {t.players}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDelete(tournament.id)}
                    className="font-semibold text-[10px] tracking-widest uppercase px-3 py-2 text-loss border border-loss/30 rounded-lg hover:bg-loss/10 transition-colors shrink-0"
                  >
                    {t.deleteBtn}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Points config */}
        <section className="bg-s1 border border-[var(--border)] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <SectionTitle>{t.pointsByPosition}</SectionTitle>
            <div className="flex items-center gap-2 mb-3">
              {ptsMsg && (
                <span className={`font-mono text-xs ${ptsMsg.startsWith('✓') ? 'text-win' : 'text-loss'}`}>
                  {ptsMsg}
                </span>
              )}
              <button
                onClick={handleSavePts}
                disabled={savingPts}
                className="font-bold text-[10px] tracking-widest uppercase px-3 py-2 bg-accent text-white rounded-lg hover:opacity-90 disabled:opacity-50 transition-colors"
              >
                {savingPts ? t.savingBtn : t.saveBtn}
              </button>
            </div>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {pts.map((v, i) => (
              <div key={i} className="text-center">
                <p className="font-mono text-[10px] text-[var(--text-2)] mb-1">#{i + 1}</p>
                <input
                  type="number"
                  min={0}
                  value={v}
                  onChange={(e) => {
                    const next = [...pts]
                    next[i] = parseInt(e.target.value) || 0
                    setPts(next)
                  }}
                  className="w-full text-center bg-s2 border border-[var(--border)] text-[var(--text-1)] font-mono text-sm py-2 rounded-lg focus:outline-none focus:border-accent/60 transition-colors"
                />
              </div>
            ))}
          </div>
          <p className="font-mono text-[var(--text-3)] text-[10px]">
            {t.positionNote}
          </p>
        </section>

        {/* Metrics */}
        <MetricsSection tournaments={league?.tournaments ?? []} />

      </div>
    </div>
  )
}

// ─── Metrics ─────────────────────────────────────────────────────────────────

function fmtDate(dateStr: string, locale = 'es-AR'): string {
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return dateStr.slice(0, 10)
    return d.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: '2-digit' })
  } catch { return dateStr.slice(0, 10) }
}

function computeMetrics(tournaments: Tournament[]) {
  const sorted = [...tournaments].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  )

  const allNames = new Set<string>()
  const countByPlayer = new Map<string, number>()
  for (const t of sorted) {
    for (const p of t.players) {
      allNames.add(p.username)
      countByPlayer.set(p.username, (countByPlayer.get(p.username) ?? 0) + 1)
    }
  }

  const topPlayers = Array.from(countByPlayer.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)

  const avgPlayers = sorted.length
    ? sorted.reduce((s, t) => s + t.players.length, 0) / sorted.length
    : 0

  const seen = new Set<string>()
  const timeline = sorted.map(t => {
    const newP: string[] = []
    const retP: string[] = []
    for (const p of t.players) {
      if (seen.has(p.username)) retP.push(p.username)
      else { newP.push(p.username); seen.add(p.username) }
    }
    return { id: t.id, name: t.name, date: t.date, total: t.players.length, new: newP.length, returning: retP.length }
  })

  const retention = sorted.slice(0, -1).map((t, i) => {
    const curr = new Set(t.players.map(p => p.username))
    const next = new Set(sorted[i + 1].players.map(p => p.username))
    const retained = Array.from(curr).filter(u => next.has(u)).length
    return { from: t.name, to: sorted[i + 1].name, rate: curr.size ? retained / curr.size : 0, retained, total: curr.size }
  })

  return {
    totalTournaments: sorted.length,
    uniquePlayers: allNames.size,
    avgPlayers: Math.round(avgPlayers * 10) / 10,
    topPlayer: topPlayers[0]?.[0] ?? '—',
    topPlayers,
    timeline,
    retention,
    maxPlayers: Math.max(...sorted.map(t => t.players.length), 1),
  }
}

function MetricsSection({ tournaments }: { tournaments: Tournament[] }) {
  const { t, lang } = useLang()
  const locale = lang === 'en' ? 'en-US' : 'es-AR'

  if (tournaments.length === 0) {
    return (
      <section>
        <SectionTitle>{t.metrics}</SectionTitle>
        <p className="font-mono text-[var(--text-2)] text-sm">{t.noMetricsYet}</p>
      </section>
    )
  }

  const m = computeMetrics(tournaments)

  return (
    <section className="space-y-6">
      <SectionTitle>{t.metrics}</SectionTitle>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: t.metricTournaments, value: m.totalTournaments },
          { label: t.metricUniquePlayers, value: m.uniquePlayers },
          { label: t.metricAvgAttendance, value: m.avgPlayers },
          { label: t.metricMostFrequent, value: m.topPlayer },
        ].map(({ label, value }) => (
          <div key={label} className="bg-s1 border border-[var(--border)] rounded-xl p-4 text-center">
            <p className="font-bold text-2xl text-[var(--text-1)] truncate">{value}</p>
            <p className="font-mono text-[9px] uppercase tracking-widest text-[var(--text-2)] mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Timeline */}
      <div className="bg-s1 border border-[var(--border)] rounded-xl p-5">
        <p className="font-semibold text-[10px] tracking-widest uppercase text-[var(--text-2)] mb-4">
          {t.attendanceByTournament}
        </p>
        <div className="overflow-x-auto">
          <div className="flex items-end gap-2 min-w-0" style={{ minHeight: '120px' }}>
            {m.timeline.map(entry => {
              const totalH  = Math.max(4, Math.round((entry.total    / m.maxPlayers) * 100))
              const retH    = Math.max(0, Math.round((entry.returning / m.maxPlayers) * 100))
              const newH    = totalH - retH
              return (
                <div key={entry.id} className="flex flex-col items-center gap-1 flex-1 min-w-[40px]"
                     title={`${entry.name}\n${fmtDate(entry.date, locale)}\n${entry.total} ${t.players}`}>
                  <div className="w-full flex flex-col justify-end rounded-t overflow-hidden" style={{ height: '100px' }}>
                    <div style={{ height: `${newH}%` }} className="bg-accent/40 w-full" />
                    <div style={{ height: `${retH}%` }} className="bg-accent w-full" />
                  </div>
                  <p className="font-mono text-[9px] text-[var(--text-2)] text-center leading-tight truncate w-full">
                    {entry.total}
                  </p>
                  <p className="font-mono text-[8px] text-[var(--text-3)] text-center leading-tight truncate w-full">
                    {fmtDate(entry.date, locale)}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
        <div className="flex items-center gap-4 mt-3">
          <span className="flex items-center gap-1.5 font-mono text-[9px] text-[var(--text-2)]">
            <span className="w-3 h-2 rounded-sm bg-accent inline-block" /> {t.legendReturning}
          </span>
          <span className="flex items-center gap-1.5 font-mono text-[9px] text-[var(--text-2)]">
            <span className="w-3 h-2 rounded-sm bg-accent/40 inline-block" /> {t.legendNew}
          </span>
        </div>
      </div>

      {/* Top recurring players */}
      <div className="bg-s1 border border-[var(--border)] rounded-xl p-5">
        <p className="font-semibold text-[10px] tracking-widest uppercase text-[var(--text-2)] mb-3">
          {t.mostFrequentPlayers}
        </p>
        <div className="space-y-2">
          {m.topPlayers.map(([name, count]) => (
            <div key={name} className="flex items-center gap-3">
              <span className="font-mono text-xs text-[var(--text-1)] w-32 truncate shrink-0">{name}</span>
              <div className="flex-1 h-2 bg-s2 rounded-full overflow-hidden">
                <div
                  className="h-full bg-accent rounded-full transition-all"
                  style={{ width: `${(count / (m.topPlayers[0]?.[1] ?? 1)) * 100}%` }}
                />
              </div>
              <span className="font-mono text-[10px] text-[var(--text-2)] w-24 text-right shrink-0">
                {count}/{m.totalTournaments} {t.metricTournaments.toLowerCase()}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Retention */}
      {m.retention.length > 0 && (
        <div className="bg-s1 border border-[var(--border)] rounded-xl p-5">
          <p className="font-semibold text-[10px] tracking-widest uppercase text-[var(--text-2)] mb-3">
            {t.retentionBetween}
          </p>
          <div className="flex flex-wrap gap-3">
            {m.retention.map((r, i) => {
              const pct = Math.round(r.rate * 100)
              const color = pct >= 70 ? 'text-win border-win/30 bg-win/10'
                          : pct >= 40 ? 'text-accent border-accent/30 bg-accent/10'
                          :             'text-loss border-loss/30 bg-loss/10'
              return (
                <div key={i} className={`font-mono text-xs px-3 py-2 rounded-lg border ${color}`}
                     title={`${r.retained} / ${r.total}`}>
                  T{i + 1}→T{i + 2} <span className="font-bold">{pct}%</span>
                </div>
              )
            })}
          </div>
          <p className="font-mono text-[9px] text-[var(--text-3)] mt-2">
            {t.retentionNote}
          </p>
        </div>
      )}
    </section>
  )
}

// ─── Page entry point ─────────────────────────────────────────────────────────

export default function AdminPage() {
  const { id } = useParams<{ id: string }>()
  const [adminKey, setAdminKey] = useState<string | null>(null)

  useEffect(() => {
    const stored = sessionStorage.getItem(`admin_key_${id}`)
    if (stored) setAdminKey(stored)
  }, [id])

  function handleAuth(key: string) {
    sessionStorage.setItem(`admin_key_${id}`, key)
    setAdminKey(key)
  }

  if (!adminKey) return <AuthGate onAuth={handleAuth} />
  return <AdminPanel adminKey={adminKey} leagueId={id} />
}
