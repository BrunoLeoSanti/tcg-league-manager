'use client'

import { createContext, useContext, useEffect, useState } from 'react'

export type Lang = 'es' | 'en'

export const T = {
  es: {
    // Nav
    backHome: '← LIGA.',
    // Theme / Lang toggle
    themeLight: 'Cambiar a modo claro',
    themeDark: 'Cambiar a modo oscuro',
    // Home
    access: 'Acceder',
    createLeague: 'Crear liga',
    leagueNameOrId: 'Nombre o ID de liga',
    leagueNameOrIdPlaceholder: 'ej. Liga Boedo S1 · o liga_xxxxxxxxxx',
    leagueNotFound: 'Liga no encontrada.',
    leagueNotFoundCheck: 'Liga no encontrada. Verificá el nombre o ID.',
    networkError: 'Error de red.',
    searching: 'Buscando…',
    search: 'Buscar →',
    viewStandings: 'Ver standings',
    game: 'Juego',
    gameActive: 'activo',
    leagueName: 'Nombre de la liga',
    leagueNamePlaceholder: 'ej. Liga Boedo S1',
    adminKey: 'Clave admin',
    adminKeyPlaceholder: 'mínimo 4 caracteres',
    confirmKey: 'Confirmar clave',
    confirmKeyPlaceholder: 'repetir clave',
    keysMismatch: 'Las claves no coinciden.',
    keyTooShort: 'La clave debe tener al menos 4 caracteres.',
    errorCreating: 'Error al crear la liga.',
    creating: 'Creando…',
    createLeagueBtn: 'Crear liga →',
    scrollMore: 'más',
    // Feature cards
    f1Title: 'Importá torneos al instante',
    f1Desc: 'Pegá el link de un evento de hcunits.net y los standings se cargan solos — sin copiar ni pegar nada a mano.',
    f2Title: 'Tabla de posiciones viva',
    f2Desc: 'Puntos, OWP y OOWP se recalculan automáticamente tras cada torneo importado.',
    f3Title: 'Sin registro',
    f3Desc: 'Creá tu liga con una clave simple. No hay cuentas, no hay formularios — listo para usar en minutos.',
    f4Title: 'Dark mode incluido',
    f4Desc: 'Diseñado para largas noches de torneo. Cambiá de tema con un clic desde cualquier página.',
    // Standings view
    share: 'Compartir',
    export: 'Exportar',
    admin: 'Admin',
    players: 'jugadores',
    player: 'Jugador',
    noDataYet: 'Sin datos aún.',
    adminMustImport: 'El admin debe importar torneos.',
    colTournaments: 'T',
    colPts: 'Pts',
    tournamentHistory: 'Historial por torneo',
    // Tournament list section
    tournamentsSection: 'TORNEOS',
    all: 'Todos',
    sortOldest: '↑ Más antiguo',
    sortNewest: '↓ Más reciente',
    noTournamentsYet: 'Sin torneos aún.',
    noTournamentsFormat: 'Sin torneos con ese formato.',
    // Tournament detail table
    colTeam: 'Equipo',
    linkTeamBtn: 'Linkear',
    teamViewBtn: 'Equipo',
    editTeamLabel: 'Editar',
    // Link team modal
    linkTeamTitle: 'Linkear equipo',
    cancel: 'Cancelar',
    save: 'Guardar',
    // Share/Export feedback
    linkCopied: '¡Enlace copiado!',
    couldntCopy: 'No se pudo copiar',
    imageCopied: '¡Imagen copiada!',
    imageDownloaded: 'Imagen descargada',
    exportError: 'Error al exportar',
    // Mobile expand labels
    details: 'Detalles',
    // Admin page
    adminAccess: 'acceso',
    adminKeyLabel: 'Clave admin',
    adminKeyPlaceholder2: 'clave de administrador',
    verifying: 'Verificando…',
    enter: 'Entrar →',
    leagueNotFoundAdmin: 'Liga no encontrada.',
    wrongKey: 'Clave incorrecta.',
    copyPublicLink: 'Copiar link público ⤴',
    copied: '¡Copiado!',
    notAvailable: 'No disponible',
    backToStandings: '← Standings',
    importTournament: 'Importar torneo',
    hcunitsUrl: 'URL de hcunits.net',
    hcunitsPlaceholder: 'https://hcunits.net/tournaments/...',
    importing: 'Importando…',
    importAndScrape: 'Importar y scrapear →',
    importErrorDefault: 'Error al importar',
    tournamentsTitle: 'Torneos',
    noTournamentsAdmin: 'Sin torneos aún.',
    deleteBtn: 'Eliminar',
    pointsByPosition: 'Puntos por posición',
    positionNote: 'Posición 1 = mayor puntaje. 0 = sin puntos.',
    savingBtn: '…',
    saveBtn: 'Guardar',
    loading: 'Cargando…',
    metrics: 'Métricas',
    noMetricsYet: 'Sin datos aún — importá torneos para ver métricas.',
    metricTournaments: 'Torneos',
    metricUniquePlayers: 'Jugadores únicos',
    metricAvgAttendance: 'Promedio asistencia',
    metricMostFrequent: '+ frecuente',
    attendanceByTournament: 'Asistencia por torneo',
    legendReturning: 'Recurrentes',
    legendNew: 'Nuevos',
    mostFrequentPlayers: 'Jugadores más recurrentes',
    retentionBetween: 'Retención entre torneos consecutivos',
    retentionNote: '% de jugadores del torneo anterior que volvieron al siguiente',
  },
  en: {
    // Nav
    backHome: '← LIGA.',
    // Theme / Lang toggle
    themeLight: 'Switch to light mode',
    themeDark: 'Switch to dark mode',
    // Home
    access: 'Access',
    createLeague: 'Create league',
    leagueNameOrId: 'League name or ID',
    leagueNameOrIdPlaceholder: 'e.g. Liga Boedo S1 · or liga_xxxxxxxxxx',
    leagueNotFound: 'League not found.',
    leagueNotFoundCheck: 'League not found. Check the name or ID.',
    networkError: 'Network error.',
    searching: 'Searching…',
    search: 'Search →',
    viewStandings: 'View standings',
    game: 'Game',
    gameActive: 'active',
    leagueName: 'League name',
    leagueNamePlaceholder: 'e.g. Liga Boedo S1',
    adminKey: 'Admin key',
    adminKeyPlaceholder: 'minimum 4 characters',
    confirmKey: 'Confirm key',
    confirmKeyPlaceholder: 'repeat key',
    keysMismatch: "Keys don't match.",
    keyTooShort: 'Key must be at least 4 characters.',
    errorCreating: 'Error creating league.',
    creating: 'Creating…',
    createLeagueBtn: 'Create league →',
    scrollMore: 'more',
    // Feature cards
    f1Title: 'Import tournaments instantly',
    f1Desc: 'Paste the link of an hcunits.net event and standings load automatically — no manual copying.',
    f2Title: 'Live standings table',
    f2Desc: 'Points, OWP and OOWP are recalculated automatically after each imported tournament.',
    f3Title: 'No registration',
    f3Desc: 'Create your league with a simple key. No accounts, no forms — ready to use in minutes.',
    f4Title: 'Dark mode included',
    f4Desc: 'Designed for long tournament nights. Switch themes with one click from any page.',
    // Standings view
    share: 'Share',
    export: 'Export',
    admin: 'Admin',
    players: 'players',
    player: 'Player',
    noDataYet: 'No data yet.',
    adminMustImport: 'Admin must import tournaments.',
    colTournaments: 'T',
    colPts: 'Pts',
    tournamentHistory: 'Tournament history',
    // Tournament list section
    tournamentsSection: 'TOURNAMENTS',
    all: 'All',
    sortOldest: '↑ Oldest',
    sortNewest: '↓ Newest',
    noTournamentsYet: 'No tournaments yet.',
    noTournamentsFormat: 'No tournaments with that format.',
    // Tournament detail table
    colTeam: 'Team',
    linkTeamBtn: 'Link',
    teamViewBtn: 'Team',
    editTeamLabel: 'Edit',
    // Link team modal
    linkTeamTitle: 'Link team',
    cancel: 'Cancel',
    save: 'Save',
    // Share/Export feedback
    linkCopied: 'Link copied!',
    couldntCopy: "Couldn't copy",
    imageCopied: 'Image copied!',
    imageDownloaded: 'Image downloaded',
    exportError: 'Export error',
    // Mobile expand labels
    details: 'Details',
    // Admin page
    adminAccess: 'access',
    adminKeyLabel: 'Admin key',
    adminKeyPlaceholder2: 'admin password',
    verifying: 'Verifying…',
    enter: 'Enter →',
    leagueNotFoundAdmin: 'League not found.',
    wrongKey: 'Wrong key.',
    copyPublicLink: 'Copy public link ⤴',
    copied: 'Copied!',
    notAvailable: 'Not available',
    backToStandings: '← Standings',
    importTournament: 'Import tournament',
    hcunitsUrl: 'hcunits.net URL',
    hcunitsPlaceholder: 'https://hcunits.net/tournaments/...',
    importing: 'Importing…',
    importAndScrape: 'Import and scrape →',
    importErrorDefault: 'Error importing',
    tournamentsTitle: 'Tournaments',
    noTournamentsAdmin: 'No tournaments yet.',
    deleteBtn: 'Delete',
    pointsByPosition: 'Points by position',
    positionNote: 'Position 1 = highest score. 0 = no points.',
    savingBtn: '…',
    saveBtn: 'Save',
    loading: 'Loading…',
    metrics: 'Metrics',
    noMetricsYet: 'No data yet — import tournaments to see metrics.',
    metricTournaments: 'Tournaments',
    metricUniquePlayers: 'Unique players',
    metricAvgAttendance: 'Avg attendance',
    metricMostFrequent: 'Most frequent',
    attendanceByTournament: 'Attendance by tournament',
    legendReturning: 'Returning',
    legendNew: 'New',
    mostFrequentPlayers: 'Most frequent players',
    retentionBetween: 'Retention between consecutive tournaments',
    retentionNote: '% of players from the previous tournament who returned to the next',
  },
}

export type Translations = typeof T.es

const LanguageContext = createContext<{
  lang: Lang
  t: Translations
  toggle: () => void
}>({
  lang: 'es',
  t: T.es,
  toggle: () => {},
})

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>('es')

  useEffect(() => {
    try {
      const stored = localStorage.getItem('liga-lang')
      if (stored === 'en' || stored === 'es') setLang(stored)
    } catch {}
  }, [])

  function toggle() {
    const next: Lang = lang === 'es' ? 'en' : 'es'
    setLang(next)
    try { localStorage.setItem('liga-lang', next) } catch {}
  }

  return (
    <LanguageContext.Provider value={{ lang, t: T[lang], toggle }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLang() {
  return useContext(LanguageContext)
}
