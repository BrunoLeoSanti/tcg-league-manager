import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import ThemeToggle from "./components/ThemeToggle";
import LangToggle from "./components/LangToggle";
import { LanguageProvider } from "@/lib/i18n";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "Liga — TCG League Manager",
  description: "Gestión de ligas TCG con standings de hcunits.net",
};

// Runs synchronously before React hydrates to prevent theme flash.
// This is a hardcoded static string — no user-supplied data is ever interpolated,
// so dangerouslySetInnerHTML is safe here (same pattern used by next-themes, shadcn/ui).
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('liga-theme');document.documentElement.setAttribute('data-theme',t==='dark'?'dark':'light')}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-bg text-[var(--text-1)] font-sans`}>
        <LanguageProvider>
          <div className="fixed top-4 right-4 z-50 flex items-center gap-2">
            <LangToggle />
            <ThemeToggle />
          </div>
          {children}
          <footer className="w-full flex justify-center pb-8 pt-2">
            <a
              href="https://cafecito.app/brunoleodev"
              rel="noopener"
              target="_blank"
              className="opacity-80 hover:opacity-100 transition-opacity"
              aria-label="Invitame un café en cafecito.app"
            >
              <img
                src="https://cdn.cafecito.app/imgs/buttons/button_1.svg"
                alt="Invitame un café en cafecito.app"
                width={160}
                height={40}
              />
            </a>
          </footer>
        </LanguageProvider>
      </body>
    </html>
  );
}
