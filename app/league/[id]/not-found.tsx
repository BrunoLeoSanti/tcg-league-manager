import Link from 'next/link'

export default function LeagueNotFound() {
  return (
    <div className="min-h-screen bg-bg flex flex-col items-center justify-center p-6 text-center">
      <Link href="/" className="text-xs font-mono text-[var(--text-2)] hover:text-accent transition-colors mb-8 block">
        ← LIGA.
      </Link>
      <p className="font-mono text-accent text-xs tracking-widest uppercase mb-2">404</p>
      <h1 className="font-bold text-5xl text-[var(--text-1)] leading-none mb-4">
        Liga no encontrada
      </h1>
      <p className="font-mono text-[var(--text-2)] text-sm mb-8">
        Esta liga no existe o el ID es incorrecto.
      </p>
      <Link
        href="/"
        className="font-bold text-xs tracking-widest uppercase px-5 py-3 bg-accent text-white rounded-lg hover:opacity-90 transition-opacity"
      >
        Ir al inicio →
      </Link>
    </div>
  )
}
