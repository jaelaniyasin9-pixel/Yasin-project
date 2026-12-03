import {
  ArrowRight,
  CheckCircle2,
  LogIn,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import {
  CANDIDATE_NAME,
  CANDIDATE_NUMBER,
  CANDIDATE_PORTAL_POSTER_URL,
  VILLAGE_BANNER_URL,
  VILLAGE_NAME,
} from '../data/seedData';
import { AuthUser } from '../types';

export type PublicPage = 'awal' | 'login' | 'logout';

interface PortalHeaderProps {
  activePage: PublicPage;
  currentUser: AuthUser | null;
  darkMode: boolean;
  onNavigate: (page: PublicPage | 'dashboard') => void;
  onLogout: () => void;
  onToggleDarkMode: () => void;
}

export function PortalHeader({
  activePage,
  currentUser,
  darkMode,
  onNavigate,
  onLogout,
  onToggleDarkMode,
}: PortalHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-900 px-4 py-3.5 text-white sm:px-8">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6">
        {/* Zone 1: Brand */}
        <button
          type="button"
          onClick={() => onNavigate('awal')}
          className="whitespace-nowrap shrink-0 text-left font-display text-sm font-bold tracking-tight text-white sm:text-base"
        >
          01 · Heri Iskandar
        </button>

        {/* Zone 2: Navigation Links (Menu Awal, Login, Logout) */}
        <nav
          className="flex items-center gap-4 overflow-x-auto text-xs font-semibold sm:gap-6 sm:text-sm"
          aria-label="Navigasi Portal Awal"
        >
          <button
            type="button"
            onClick={() => onNavigate('awal')}
            className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
              activePage === 'awal'
                ? 'border-b-2 border-amber-400 text-amber-400'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Menu Awal
          </button>

          <button
            type="button"
            onClick={() => onNavigate('login')}
            className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
              activePage === 'login'
                ? 'border-b-2 border-amber-400 text-amber-400'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Login
          </button>

          <button
            type="button"
            onClick={onLogout}
            className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
              activePage === 'logout'
                ? 'border-b-2 border-amber-400 text-amber-400'
                : currentUser
                  ? 'text-rose-300 hover:text-rose-200'
                  : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Logout
          </button>
        </nav>

        {/* Zone 3: Theme + Auth Action */}
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="rounded-lg border border-white/15 bg-white/10 p-2 text-white transition-colors hover:bg-white/20"
            aria-label="Ubah tema gelap atau terang"
          >
            {darkMode ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {currentUser ? (
            <button
              type="button"
              onClick={onLogout}
              className="hidden whitespace-nowrap shrink-0 items-center gap-1.5 rounded-lg border border-rose-400/50 bg-rose-500/20 px-3.5 py-2 text-xs font-bold text-rose-100 transition-colors hover:bg-rose-500/30 sm:inline-flex"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="hidden whitespace-nowrap shrink-0 items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400 sm:inline-flex"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Login</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

interface PortalViewProps {
  mode: 'awal' | 'logout';
  currentUser: AuthUser | null;
  darkMode: boolean;
  onNavigate: (page: PublicPage | 'dashboard') => void;
  onLogout: () => void;
  onToggleDarkMode: () => void;
}

export default function PortalView({
  mode,
  currentUser,
  darkMode,
  onNavigate,
  onLogout,
  onToggleDarkMode,
}: PortalViewProps) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <PortalHeader
        activePage={mode}
        currentUser={currentUser}
        darkMode={darkMode}
        onNavigate={onNavigate}
        onLogout={onLogout}
        onToggleDarkMode={onToggleDarkMode}
      />

      {mode === 'logout' ? (
        <main className="flex flex-1 items-center justify-center px-4 py-12">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
              <CheckCircle2 className="h-7 w-7" />
            </div>

            <h1 className="mt-5 font-display text-2xl font-bold text-slate-900 dark:text-white">
              Anda Telah Logout
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Sesi akses Anda ke sistem pemenangan {CANDIDATE_NAME} (No. Urut {CANDIDATE_NUMBER})
              telah diakhiri dengan aman. Seluruh data tim tetap tersimpan terpusat di cloud database.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-900 dark:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-500"
              >
                <LogIn className="h-4 w-4" />
                <span>Login Kembali</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('awal')}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <span>Ke Menu Awal</span>
              </button>
            </div>
          </div>
        </main>
      ) : (
        <main className="relative flex flex-1 items-center overflow-hidden bg-slate-900 px-6 py-12 text-white sm:px-10 lg:py-16">
          <img
            src={VILLAGE_BANNER_URL}
            alt={`Pemandangan ${VILLAGE_NAME}`}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-slate-950/95 via-blue-950/90 to-slate-900/85" />

          <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold tracking-wider text-amber-400">
                Pilkades Gaspoll Batunampar Selatan 2027
              </p>
              <h1 className="mt-2 font-display text-3xl font-extrabold leading-tight text-balance text-white sm:text-4xl lg:text-5xl">
                TIM PEMENANGAN HERI ISKANDAR - NO. URUT {CANDIDATE_NUMBER}
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                Sistem Pendataan &amp; Manajemen Tim Pemenangan Calon Kepala Desa {VILLAGE_NAME}.
              </p>

              {/* Menu Awal Action Buttons: Login & Logout */}
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
                >
                  <LogIn className="h-4 w-4" />
                  <span>
                    {currentUser
                      ? `Masuk Otomatis (${currentUser.email || currentUser.displayName})`
                      : 'Login ke Sistem'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                {currentUser && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg border border-rose-400/50 bg-rose-500/20 px-5 py-3 text-sm font-semibold text-rose-100 transition-colors hover:bg-rose-500/30"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Logout</span>
                  </button>
                )}
              </div>

              {currentUser && (
                <div className="mt-5 inline-flex items-center gap-2 text-xs text-emerald-300">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>
                    Akun tersimpan: {currentUser.email || currentUser.displayName} ({currentUser.title})
                  </span>
                </div>
              )}
            </div>

            <div className="lg:col-span-5">
              <div className="relative mx-auto aspect-video w-full max-w-[460px] overflow-hidden rounded-2xl border-2 border-amber-500/80 bg-red-700 shadow-2xl">
                <img
                  src={CANDIDATE_PORTAL_POSTER_URL}
                  alt={`Poster Resmi ${CANDIDATE_NAME} Calon Kepala Desa Nomor Urut ${CANDIDATE_NUMBER}`}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
