[![🇬🇧 English](https://img.shields.io/badge/lang-en-blue)](README.md)

# TCG League Manager

App web full-stack para gestionar standings de ligas TCG competitivas, con importación automática de torneos.

## Demo en vivo

**[https://league-manager-tcg.vercel.app/](https://league-manager-tcg.vercel.app/)**

## Demo

<!--
  PARA AGREGAR EL DEMO:
  1. Grabá una captura de pantalla (ver checklist de portfolio para saber qué mostrar)
  2. Exportá como demo.gif y arrastralo al repo desde el editor web de GitHub, O hacé commit local
  3. Descomentá la línea de abajo:

![TCG League Manager demo](demo.gif)
-->

## El problema que resuelve

Gestionar una temporada de liga con múltiples torneos es un infierno de planillas. Hay que sumar puntos manualmente, calcular los porcentajes de Strength of Schedule, recalcular el ranking después de cada evento y compartirlo por chat o mail.

TCG League Manager automatiza todo eso. El admin pega la URL de un torneo de hcunits.net y la app scrape los resultados, acumula los puntos de la temporada y actualiza una página pública de standings que cualquiera puede guardar en favoritos — sin cuentas, sin apps.

El resultado: un sistema de ranking estacional con puntaje configurable por posición, winrate (OWP/OOWP), y links a los equipos de cada jugador — todo desde una sola URL.

## Stack tecnológico

| Tecnología | Por qué |
|------------|---------|
| **Next.js 14 App Router** | Server Components + rutas API en un solo proyecto; el scraping corre en el servidor sin backend separado |
| **TypeScript** | Detecta errores de tipo en el scraper en tiempo de compilación — el HTML de hcunits.net es frágil y cambia sin aviso |
| **Tailwind CSS** | UI responsive rápida sin depender de una librería de componentes |
| **Vercel KV (Redis)** | Persistencia zero-config en el free tier de Vercel; valores JSON flexibles sin migraciones de esquema |
| **Cheerio** | Parsing de HTML server-side; hcunits.net renderiza en el servidor sin necesitar JS — 10× más rápido que Puppeteer |
| **bcryptjs** | Auth de admin sin base de datos de usuarios; un hash bcrypt por liga, verificado en cada request mutante |
| **nanoid** | IDs de liga seguros y sin colisiones con prefijo `liga_` |
| **Vitest** | Tests unitarios rápidos con soporte ESM nativo; sin configuración extra para Next.js + TypeScript |

## Arquitectura

```
league-manager/
├── app/
│   ├── page.tsx                  # Home — crear o buscar una liga
│   ├── layout.tsx                # Layout raíz, script de tema, ThemeToggle
│   └── league/[id]/
│       ├── page.tsx              # Standings públicos (Server Component)
│       ├── StandingsView.tsx     # Tabla de standings + filtros (Client Component)
│       └── admin/
│           └── page.tsx          # Panel admin (auth + importación de torneos)
├── app/api/league/
│   ├── route.ts                  # POST — crear liga
│   ├── search/route.ts           # GET — buscar por nombre
│   └── [id]/
│       ├── route.ts              # GET/PATCH/DELETE/PUT — leer, importar, borrar, actualizar puntos
│       └── team/route.ts         # POST — linkear equipo de jugador
└── lib/
    ├── types.ts                  # Tipos de dominio: League, Tournament, Player
    ├── kv.ts                     # Vercel KV + fallback en memoria para dev local
    └── scraper.ts                # Scraper HTML de hcunits.net
```

**Flujo de importación de torneo:**

1. El admin envía la URL del torneo + clave admin desde el panel
2. El servidor scrape standings, metadatos del evento y páginas de jugadores en paralelo
3. Los usernames (segmentos `/users/<slug>/` estables) consolidan resultados entre torneos
4. Los puntos de temporada se acumulan según la tabla de puntaje configurable por posición
5. Los standings actualizados se ven inmediatamente en la página pública

## Decisiones técnicas clave

### ¿Por qué Vercel KV y no SQL?

Los datos de cada liga son un documento JSON (lista de jugadores, torneos, configuración). No hay consultas relacionales — la app lee el objeto completo en cada request. Redis evita migraciones de esquema cuando el modelo evoluciona y en Vercel es zero-config en el free tier.

### ¿Por qué scraping server-side?

Correr Cheerio en las rutas API de Next.js evita problemas de CORS, mantiene el procesamiento de HTML en el servidor (cacheable) y elimina cualquier dependencia de extensión de navegador o script cliente. El scraper hace las requests concurrentemente con `Promise.all` y tarda 3–8 segundos por torneo.

### ¿Por qué una clave bcrypt en lugar de OAuth?

Cada liga tiene exactamente un admin. El problema es "¿sabés la clave?", no gestión de usuarios. Un hash bcrypt guardado con la liga se verifica en cada request mutante. Sin registro de app OAuth, sin sesiones, sin refresh tokens.

### ¿Por qué Cheerio y no Puppeteer?

hcunits.net renderiza su HTML en el servidor. Los datos están en la respuesta HTTP inicial — sin JavaScript que ejecutar. Cheerio carga en milisegundos contra los ~2 segundos de arranque de Puppeteer, no tiene dependencias binarias y corre en el runtime serverless de Vercel sin configuración.

## Cómo correrlo localmente

```bash
# 1. Clonar e instalar dependencias
git clone https://github.com/BrunoLeoSanti/tcg-league-manager.git
cd league-manager
npm install

# 2. Configurar variables de entorno
cp .env.example .env.local
# Completar con las credenciales de Vercel KV (ver .env.example para descripciones)
# Para dev local sin KV: omitir este paso — la app usa un store en memoria como fallback

# 3. Iniciar el servidor de desarrollo
npm run dev
# Abre en http://localhost:3000 (o :3001 si el puerto está ocupado)
```

> **¿Sin credenciales KV?** La app usa un store en memoria para dev local. Los datos se resetean al reiniciar el servidor pero todas las features funcionan.

## Cómo deployar en Vercel

```bash
# 1. Instalar Vercel CLI
npm i -g vercel

# 2. Login
vercel login

# 3. Deploy (ejecutar desde adentro de la carpeta league-manager)
vercel
```

Después, en el dashboard de Vercel:

4. Ir al proyecto → **Storage** → **Create** → **KV Database**
5. Conectar la KV database — Vercel inyecta `KV_URL`, `KV_REST_API_URL`, `KV_REST_API_TOKEN` y `KV_REST_API_READ_ONLY_TOKEN` automáticamente en todos los entornos
6. Redeploy para tomar las nuevas variables:

```bash
vercel --prod
```

> **Free tier:** Funciones serverless (100 GB-hours/mes) + KV (30 MB) — entra cómodo en el plan gratuito.

## Tests

80+ tests unitarios con Vitest cubriendo parsing del scraper, comportamiento del KV store y contratos de tipos de dominio.

```bash
npm test            # correr todos los tests
npm run test:watch  # modo watch
```
