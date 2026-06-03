'use client'

import { useState, useRef, useMemo } from 'react'
import Link from 'next/link'
import type { League, Tournament, Player } from '@/lib/types'
import type { PlayerStats } from './page'
import { useLang } from '@/lib/i18n'

type PublicLeague = Omit<League, 'keyHash'>

const MEDAL: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' }

function safeTeamUrl(url: string | undefined): string | undefined {
  if (!url) return undefined
  try {
    const u = new URL(url)
    if (u.protocol === 'https:' || u.protocol === 'http:') return url
  } catch {}
  return undefined
}

function WinrateBar({ rate }: { rate: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="relative w-16 h-1 rounded-full bg-s2 overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-win transition-all"
          style={{ width: `${Math.round(rate * 100)}%` }}
        />
      </div>
      <span className="font-mono text-[11px] text-[var(--text-2)]">
        {Math.round(rate * 100)}%
      </span>
    </div>
  )
}

function PlayerRow({ stat, rank }: { stat: PlayerStats; rank: number }) {
  const [open, setOpen] = useState(false)
  const { t } = useLang()

  return (
    <>
      <tr
        onClick={() => setOpen((o) => !o)}
        className="border-b border-[var(--border)] hover:bg-s1 cursor-pointer transition-colors group"
      >
        {/* Pos */}
        <td className="py-3 pl-4 pr-2 w-10">
          {MEDAL[rank] ? (
            <span className="text-base">{MEDAL[rank]}</span>
          ) : (
            <span className="font-mono text-[var(--text-2)] text-sm">{rank}</span>
          )}
        </td>
        {/* Player */}
        <td className="py-3 pr-2 sm:pr-4 overflow-hidden">
          <div className="flex items-start gap-1.5 min-w-0">
            <span className="text-[var(--text-1)] font-medium text-sm group-hover:text-accent transition-colors break-all leading-snug">
              {stat.username}
            </span>
            <span className={`transition-transform text-[var(--text-3)] text-xs shrink-0 mt-0.5 ${open ? 'rotate-180' : ''}`}>▾</span>
          </div>
        </td>
        {/* Torneos */}
        <td className="py-3 pr-2 sm:pr-4 w-8 font-mono text-sm text-[var(--text-2)] text-center">
          {stat.tournamentsPlayed}
        </td>
        {/* W / W/L */}
        <td className="py-3 pr-2 sm:pr-4 w-8 sm:w-16 font-mono text-sm text-center whitespace-nowrap">
          <span className="text-win">{stat.totalWins}</span>
          {/* Losses only visible on sm+ — on mobile just show wins */}
          <span className="hidden sm:inline">
            <span className="text-[var(--text-3)]"> / </span>
            <span className="text-loss">{stat.totalLosses}</span>
          </span>
        </td>
        {/* Winrate — desktop only */}
        <td className="py-3 pr-4 hidden md:table-cell">
          <WinrateBar rate={stat.winrate} />
        </td>
        {/* Pts */}
        <td className="py-3 pr-3 sm:pr-4 w-12 text-right">
          <span className="font-bold text-base sm:text-lg text-[var(--text-1)]">
            {stat.totalPoints}
          </span>
        </td>
      </tr>

      {/* Expandable detail */}
      <tr>
        <td colSpan={6} className="p-0">
          <div className={`expand-enter ${open ? 'open' : ''}`}>
            <div className="px-4 pb-4 pt-2 bg-s2 border-b border-[var(--border)]">

              {/* Mobile-only: W/L + Winrate summary */}
              <div className="sm:hidden flex flex-wrap gap-4 mb-3 pb-3 border-b border-[var(--border)]">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] text-[var(--text-2)] uppercase tracking-wider">W/L</span>
                  <span className="font-mono text-sm text-win">{stat.totalWins}</span>
                  <span className="text-[var(--text-3)] font-mono text-sm">/</span>
                  <span className="font-mono text-sm text-loss">{stat.totalLosses}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] text-[var(--text-2)] uppercase tracking-wider">Winrate</span>
                  <WinrateBar rate={stat.winrate} />
                </div>
              </div>

              <p className="font-semibold text-[10px] tracking-widest uppercase text-[var(--text-2)] mb-2">
                {t.tournamentHistory}
              </p>
              <div className="space-y-1">
                {stat.results.map((r) => (
                  <div
                    key={r.tournamentId}
                    className="flex items-center gap-2 text-xs rounded-lg px-3 py-2 bg-s1 border border-[var(--border)]"
                  >
                    <span className="font-mono text-accent w-8 text-right shrink-0">#{r.pos}</span>
                    <span className="font-medium text-[var(--text-1)] flex-1 truncate min-w-0">{r.tournamentName}</span>
                    <span className="font-mono text-[var(--text-2)] shrink-0 hidden sm:inline">{r.date}</span>
                    <span className="font-mono shrink-0">
                      <span className="text-win">{r.wins}W</span>
                      {r.losses !== undefined && (
                        <><span className="text-[var(--text-3)]">·</span><span className="text-loss">{r.losses}L</span></>
                      )}
                    </span>
                    {r.gamePoints !== undefined && (
                      <span className="font-mono text-[var(--text-2)] shrink-0">{r.gamePoints}pts</span>
                    )}
                    <span className="font-bold text-[var(--text-1)] w-8 text-right shrink-0">{r.points}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </td>
      </tr>
    </>
  )
}

function LinkTeamModal({
  leagueId, tournamentId, username, currentTeam,
  onClose, onSaved,
}: {
  leagueId: string; tournamentId: string; username: string; currentTeam?: string
  onClose: () => void; onSaved: (teamUrl: string) => void
}) {
  const [url, setUrl] = useState(currentTeam ?? '')
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const { t } = useLang()

  async function handleSave() {
    setErr('')
    setLoading(true)
    try {
      const res = await fetch(`/api/league/${leagueId}/team`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tournamentId, username, teamUrl: url.trim() }),
      })
      const data = await res.json()
      if (!res.ok) { setErr(data.error ?? 'Error'); return }
      onSaved(url)
      onClose()
    } catch {
      setErr(t.networkError)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70" onClick={onClose}>
      <div
        className="bg-s1 border border-[var(--border-accent)] rounded-xl p-6 w-full max-w-sm animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="font-semibold text-[10px] tracking-widest uppercase text-[var(--text-2)] mb-1">
          {t.linkTeamTitle}
        </p>
        <p className="font-medium text-[var(--text-1)] text-sm mb-4">{username}</p>
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://hcunits.net/teams/..."
          className="w-full bg-s2 border border-[var(--border)] text-[var(--text-1)] text-sm px-3 py-2.5 rounded-lg placeholder:text-[var(--text-3)] focus:outline-none focus:border-accent/60 mb-3"
        />
        {err && <p className="font-mono text-loss text-xs mb-3">{err}</p>}
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 py-2 text-xs font-semibold uppercase tracking-widest text-[var(--text-2)] border border-[var(--border)] rounded-lg hover:text-[var(--text-1)] transition-colors">
            {t.cancel}
          </button>
          <button onClick={handleSave} disabled={loading} className="flex-1 py-2 text-xs font-bold uppercase tracking-widest bg-accent text-white rounded-lg hover:opacity-90 disabled:opacity-50 transition-colors">
            {loading ? '…' : t.save}
          </button>
        </div>
      </div>
    </div>
  )
}

function TournamentPlayerRow({
  p, onLinkClick,
}: {
  p: Player
  onLinkClick: (username: string, currentTeam?: string) => void
}) {
  const [open, setOpen] = useState(false)
  const { t } = useLang()

  return (
    <>
      <tr className="border-b border-[var(--border)] last:border-0">
        <td className="py-2.5 pl-4 pr-2 font-mono text-accent text-xs shrink-0">#{p.pos}</td>
        <td className="py-2.5 pr-2 font-medium text-[var(--text-1)] min-w-0">
          {/* On mobile: clicking player name toggles expand */}
          <div
            className="flex items-center gap-1 cursor-pointer sm:cursor-default"
            onClick={() => setOpen((o) => !o)}
          >
            <span className="truncate">{p.username}</span>
            <span className={`sm:hidden text-[var(--text-3)] text-[9px] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}>▾</span>
          </div>
        </td>
        {/* W/L — always visible */}
        <td className="py-2.5 pr-2 font-mono text-xs text-center shrink-0">
          <span className="text-win">{p.wins}W</span>
          {p.losses !== undefined && (
            <><span className="text-[var(--text-3)]">·</span><span className="text-loss">{p.losses}L</span></>
          )}
        </td>
        {/* Pts — always visible */}
        <td className="py-2.5 pr-2 font-mono text-xs text-center text-[var(--text-2)] shrink-0">
          {p.points !== undefined ? p.points : '—'}
        </td>
        {/* OWP — md+ */}
        <td className="py-2.5 pr-4 font-mono text-xs text-center text-[var(--text-2)] hidden md:table-cell">
          {p.owp !== undefined ? `${(p.owp * 100).toFixed(1)}%` : '—'}
        </td>
        {/* OOWP — lg+ */}
        <td className="py-2.5 pr-4 font-mono text-xs text-center text-[var(--text-2)] hidden lg:table-cell">
          {p.oowp !== undefined ? `${(p.oowp * 100).toFixed(1)}%` : '—'}
        </td>
        {/* Team — sm+ */}
        <td className="py-2.5 pr-4 hidden sm:table-cell max-w-[160px]">
          {p.team ? (
            <a href={safeTeamUrl(p.team)} target="_blank" rel="noopener noreferrer"
               className="font-mono text-[10px] text-accent hover:underline truncate block">
              {p.team.replace('https://hcunits.net', '')}
            </a>
          ) : (
            <span className="text-[var(--text-3)] font-mono text-[10px]">—</span>
          )}
        </td>
        {/* Equipo / Linkear button — always visible */}
        <td className="py-2.5 pr-3 text-right shrink-0">
          {p.team ? (
            <div className="inline-flex items-stretch">
              <a
                href={safeTeamUrl(p.team)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="font-semibold text-[9px] tracking-widest uppercase px-2 py-1 rounded-l border border-accent/50 text-accent hover:bg-accent/10 transition-colors leading-none flex items-center whitespace-nowrap"
              >
                {t.teamViewBtn}
              </a>
              <button
                onClick={() => onLinkClick(p.username, p.team)}
                title={t.editTeamLabel}
                className="px-1.5 py-1 rounded-r border border-l-0 border-accent/50 text-[var(--text-3)] hover:text-accent hover:bg-accent/10 transition-colors leading-none flex items-center"
              >
                <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </button>
            </div>
          ) : (
            <button
              onClick={() => onLinkClick(p.username, p.team)}
              className="font-semibold text-[9px] tracking-widest uppercase px-2 py-1 rounded border border-[var(--border)] text-[var(--text-2)] hover:border-accent/50 hover:text-accent transition-colors whitespace-nowrap"
            >
              {t.linkTeamBtn}
            </button>
          )}
        </td>
      </tr>

      {/* Mobile-only expand: OWP, OOWP, Team */}
      <tr className="sm:hidden">
        <td colSpan={8} className="p-0">
          <div className={`expand-enter ${open ? 'open' : ''}`}>
            <div className="px-4 py-2 bg-s2 border-b border-[var(--border)] flex flex-wrap gap-x-4 gap-y-1">
              {p.owp !== undefined && (
                <span className="font-mono text-xs text-[var(--text-2)]">
                  OWP: <span className="text-[var(--text-1)]">{(p.owp * 100).toFixed(1)}%</span>
                </span>
              )}
              {p.oowp !== undefined && (
                <span className="font-mono text-xs text-[var(--text-2)]">
                  OOWP: <span className="text-[var(--text-1)]">{(p.oowp * 100).toFixed(1)}%</span>
                </span>
              )}
              {p.team ? (
                <a href={safeTeamUrl(p.team)} target="_blank" rel="noopener noreferrer"
                   className="font-mono text-[10px] text-accent hover:underline break-all">
                  {p.team.replace('https://hcunits.net', '')}
                </a>
              ) : (
                <span className="font-mono text-xs text-[var(--text-3)]">{t.colTeam}: —</span>
              )}
            </div>
          </div>
        </td>
      </tr>
    </>
  )
}

function TournamentDetail({
  tournament, leagueId,
}: {
  tournament: Tournament; leagueId: string
}) {
  const [players, setPlayers] = useState(tournament.players)
  const [modal, setModal] = useState<{ username: string; currentTeam?: string } | null>(null)
  const { t } = useLang()

  function handleSaved(username: string, teamUrl: string) {
    setPlayers((prev) => prev.map((p) => p.username === username ? { ...p, team: teamUrl } : p))
  }

  return (
    <div className="mt-3 rounded-xl border border-[var(--border)]">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-s2 border-b border-[var(--border)]">
            <th className="py-2 pl-4 pr-2 text-left font-semibold text-[10px] tracking-widest uppercase text-[var(--text-2)] w-10">#</th>
            <th className="py-2 pr-2 text-left font-semibold text-[10px] tracking-widest uppercase text-[var(--text-2)]">{t.player}</th>
            {/* W/L — always visible (was just "W" before) */}
            <th className="py-2 pr-2 text-center font-semibold text-[10px] tracking-widest uppercase text-[var(--text-2)]">W/L</th>
            {/* Pts — always visible */}
            <th className="py-2 pr-2 text-center font-semibold text-[10px] tracking-widest uppercase text-[var(--text-2)]">{t.colPts}</th>
            <th className="py-2 pr-4 text-center font-semibold text-[10px] tracking-widest uppercase text-[var(--text-2)] hidden md:table-cell">OWP</th>
            <th className="py-2 pr-4 text-center font-semibold text-[10px] tracking-widest uppercase text-[var(--text-2)] hidden lg:table-cell">OOWP</th>
            <th className="py-2 pr-4 text-left font-semibold text-[10px] tracking-widest uppercase text-[var(--text-2)] hidden sm:table-cell">{t.colTeam}</th>
            <th className="py-2 pr-4 w-20" />
          </tr>
        </thead>
        <tbody>
          {players.map((p) => (
            <TournamentPlayerRow
              key={p.username}
              p={p}
              onLinkClick={(username, currentTeam) => setModal({ username, currentTeam })}
            />
          ))}
        </tbody>
      </table>

      {modal && (
        <LinkTeamModal
          leagueId={leagueId}
          tournamentId={tournament.id}
          username={modal.username}
          currentTeam={modal.currentTeam}
          onClose={() => setModal(null)}
          onSaved={(url) => { handleSaved(modal.username, url); setModal(null) }}
        />
      )}
    </div>
  )
}

function tournamentTimestamp(t: Tournament): number {
  const d = new Date(t.date)
  return isNaN(d.getTime()) ? 0 : d.getTime()
}

export default function StandingsView({
  league, stats, leagueId,
}: {
  league: PublicLeague; stats: PlayerStats[]; leagueId: string
}) {
  const tableRef = useRef<HTMLDivElement>(null)
  const [shareMsg, setShareMsg]   = useState('')
  const [exportMsg, setExportMsg] = useState('')
  const [openTournament, setOpenTournament] = useState<string | null>(null)
  const [sortAsc, setSortAsc]     = useState(false)
  const [filterFormat, setFilterFormat] = useState<string | null>(null)
  const { t } = useLang()

  const formats = useMemo(
    () => Array.from(new Set(league.tournaments.map(t => t.format).filter(Boolean) as string[])),
    [league.tournaments]
  )

  const visibleTournaments = useMemo(
    () => [...league.tournaments]
      .filter(t => filterFormat === null || t.format === filterFormat)
      .sort((a, b) => {
        const diff = tournamentTimestamp(a) - tournamentTimestamp(b)
        return sortAsc ? diff : -diff
      }),
    [league.tournaments, sortAsc, filterFormat]
  )

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setShareMsg(t.linkCopied); setTimeout(() => setShareMsg(''), 2500)
    } catch { setShareMsg(t.couldntCopy) }
  }

  async function handleExport() {
    if (!tableRef.current) return
    try {
      const { default: html2canvas } = await import('html2canvas')
      const canvas = await html2canvas(tableRef.current, {
        backgroundColor: '#0c1121',
        scale: 2,
      })
      canvas.toBlob(async (blob) => {
        if (!blob) return
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
          setExportMsg(t.imageCopied)
        } catch {
          const a = document.createElement('a')
          a.href = canvas.toDataURL('image/png')
          a.download = `${league.name}-standings.png`
          a.click()
          setExportMsg(t.imageDownloaded)
        }
        setTimeout(() => setExportMsg(''), 2500)
      }, 'image/png')
    } catch { setExportMsg(t.exportError) }
  }

  return (
    <div className="min-h-screen bg-bg">
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-8">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pr-20 sm:pr-0">
          <div className="min-w-0">
            <Link href="/" className="text-xs font-mono text-[var(--text-2)] hover:text-accent transition-colors">
              {t.backHome}
            </Link>
            <p className="font-mono text-[var(--text-2)] text-xs tracking-widest uppercase mt-1">
              {league.game} · {leagueId}
            </p>
            <h1 className="font-bold text-4xl md:text-6xl text-[var(--text-1)] leading-none mt-1 hover:text-accent transition-colors cursor-default">
              {league.name}
            </h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <ActionBtn onClick={handleShare} label={shareMsg || t.share} icon="⤴" />
            <ActionBtn onClick={handleExport} label={exportMsg || t.export} icon="⬚" />
            <a
              href={`/league/${leagueId}/admin`}
              className="font-semibold text-[10px] tracking-widest uppercase px-3 py-2 rounded-lg border border-[var(--border)] text-[var(--text-2)] hover:text-accent hover:border-accent/40 transition-colors"
            >
              {t.admin}
            </a>
          </div>
        </div>

        {/* Standings table */}
        <div ref={tableRef} className="rounded-xl border border-[var(--border)] overflow-hidden">
          {/* Table header bar */}
          <div className="bg-s2 border-b border-[var(--border)] px-4 py-2.5 flex items-center justify-between gap-2">
            <p className="font-semibold text-[10px] tracking-widest uppercase text-[var(--text-2)]">
              Standings — {stats.length} {t.players}
            </p>
            <p className="font-mono text-[10px] text-[var(--text-3)] shrink-0">
              pts: {league.ptsConfig.filter(Boolean).join(' · ')}
            </p>
          </div>

          {stats.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-mono text-[var(--text-2)] text-sm">{t.noDataYet}</p>
              <p className="font-mono text-[var(--text-3)] text-xs mt-1">{t.adminMustImport}</p>
            </div>
          ) : (
            <div>
              <table className="w-full table-fixed sm:table-auto">
                <thead>
                  <tr className="border-b border-[var(--border)]">
                    <th className="py-2.5 pl-4 pr-2 text-left w-10 font-semibold text-[10px] tracking-widest uppercase text-[var(--text-2)]">#</th>
                    <th className="py-2.5 pr-2 sm:pr-4 text-left font-semibold text-[10px] tracking-widest uppercase text-[var(--text-2)]">{t.player}</th>
                    <th className="py-2.5 pr-2 sm:pr-4 text-center w-8 font-semibold text-[10px] tracking-widest uppercase text-[var(--text-2)]">{t.colTournaments}</th>
                    {/* W on mobile, W/L on sm+ */}
                    <th className="py-2.5 pr-2 sm:pr-4 text-center w-8 sm:w-16 font-semibold text-[10px] tracking-widest uppercase text-[var(--text-2)]">
                      <span className="hidden sm:inline">W/L</span>
                      <span className="sm:hidden">W</span>
                    </th>
                    <th className="py-2.5 pr-4 hidden md:table-cell text-left font-semibold text-[10px] tracking-widest uppercase text-[var(--text-2)]">Winrate</th>
                    <th className="py-2.5 pr-3 sm:pr-4 text-right w-12 font-semibold text-[10px] tracking-widest uppercase text-[var(--text-2)]">{t.colPts}</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.map((s, i) => (
                    <PlayerRow key={s.username} stat={s} rank={i + 1} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Tournaments list */}
        <div>
          <div className="flex items-center gap-3 mb-4">
            <h2 className="font-bold text-2xl text-[var(--text-1)]">{t.tournamentsSection}</h2>
            <span className="font-mono text-[var(--text-2)] text-xs border border-[var(--border)] px-2 py-0.5 rounded">
              {league.tournaments.length}
            </span>
          </div>

          {league.tournaments.length === 0 ? (
            <p className="font-mono text-[var(--text-2)] text-sm">{t.noTournamentsYet}</p>
          ) : (
            <>
              {/* Sort + format filter controls */}
              <div className="flex flex-wrap items-center gap-2 mb-3">
                {formats.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      onClick={() => setFilterFormat(null)}
                      className={`font-mono text-[9px] tracking-widest uppercase px-2 py-1 rounded border transition-colors ${
                        filterFormat === null
                          ? 'bg-accent text-white border-accent'
                          : 'border-[var(--border)] text-[var(--text-2)] hover:text-accent hover:border-accent/40'
                      }`}
                    >
                      {t.all}
                    </button>
                    {formats.map(f => (
                      <button
                        key={f}
                        onClick={() => setFilterFormat(filterFormat === f ? null : f)}
                        className={`font-mono text-[9px] tracking-widest uppercase px-2 py-1 rounded border transition-colors ${
                          filterFormat === f
                            ? 'bg-accent text-white border-accent'
                            : 'border-[var(--border)] text-[var(--text-2)] hover:text-accent hover:border-accent/40'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  onClick={() => setSortAsc(s => !s)}
                  className="ml-auto font-mono text-[9px] tracking-widest uppercase px-2.5 py-1.5 rounded border border-[var(--border)] text-[var(--text-2)] hover:text-accent hover:border-accent/40 transition-colors"
                >
                  {sortAsc ? t.sortOldest : t.sortNewest}
                </button>
              </div>

              <div className="space-y-3">
                {visibleTournaments.map((tournament) => (
                  <div key={tournament.id} className="bg-s1 border border-[var(--border)] rounded-xl overflow-hidden">
                    <button
                      onClick={() => setOpenTournament(openTournament === tournament.id ? null : tournament.id)}
                      className="w-full flex items-center justify-between px-4 sm:px-5 py-3.5 hover:bg-s2 transition-colors"
                    >
                      <div className="text-left min-w-0 flex-1 mr-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <p className="font-semibold text-sm text-[var(--text-1)] truncate">{tournament.name}</p>
                          {tournament.format && (
                            <span className="font-mono text-[9px] uppercase tracking-widest px-1.5 py-0.5 rounded bg-accent/10 text-accent border border-accent/20 shrink-0">
                              {tournament.format}
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-[10px] text-[var(--text-2)] mt-0.5">
                          {tournament.date} · {tournament.players.length} {t.players}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <a
                          href={tournament.url} target="_blank" rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="font-mono text-[10px] text-[var(--text-2)] hover:text-accent transition-colors hidden sm:inline"
                        >
                          hcunits.net ↗
                        </a>
                        <span className={`text-[var(--text-3)] text-xs transition-transform ${openTournament === tournament.id ? 'rotate-180' : ''}`}>
                          ▾
                        </span>
                      </div>
                    </button>

                    <div className={openTournament === tournament.id ? 'px-3 sm:px-4 pb-4 border-t border-[var(--border)]' : 'hidden'}>
                      <TournamentDetail tournament={tournament} leagueId={leagueId} />
                    </div>
                  </div>
                ))}
                {visibleTournaments.length === 0 && filterFormat && (
                  <p className="font-mono text-[var(--text-2)] text-sm">{t.noTournamentsFormat}</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function ActionBtn({ onClick, label, icon }: { onClick: () => void; label: string; icon: string }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 font-semibold text-[10px] tracking-widest uppercase px-2.5 sm:px-3 py-2 rounded-lg border border-[var(--border)] text-[var(--text-2)] hover:text-accent hover:border-accent/40 transition-colors"
    >
      <span>{icon}</span>
      <span className="hidden sm:inline">{label}</span>
    </button>
  )
}
