import { useEffect, useState, FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  CANDIDATE_NAME,
  CANDIDATE_NUMBER,
  VILLAGE_NAME,
} from '../data/seedData';
import { AuthUser, RequestedRole } from '../types';
import { PortalHeader, PublicPage } from './PortalView';

interface LoginViewProps {
  currentUser: AuthUser | null;
  authLoading: boolean;
  redirectNotice?: string;
  onGoogleLogin: (mode?: 'default' | 'admin' | 'switch') => Promise<void>;
  onUpdatePendingRequest: (displayName: string, requestedRole: RequestedRole) => Promise<void>;
  onNavigate: (page: PublicPage | 'dashboard') => void;
  onLogout: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

const REQUEST_ROLE_OPTIONS: { value: RequestedRole; label: string }[] = [
  { value: 'tim_pemenangan', label: 'Tim Pemenangan (Hanya Input Pemilih)' },
  { value: 'kordus', label: 'Koordinator Dusun / Kordus (Hanya Input Pemilih)' },
  { value: 'koordinator_tps', label: 'Koordinator TPS (Hanya Input Pemilih)' },
  { value: 'saksi', label: 'Saksi (Hanya Input Pemilih)' },
  { value: 'relawan', label: 'Relawan Door-to-Door (Hanya Input Pemilih)' },
  { value: 'calon_kades', label: 'Calon Kepala Desa (Akses Penuh Semua Data)' },
];

export default function LoginView({
  currentUser,
  authLoading,
  redirectNotice,
  onGoogleLogin,
  onUpdatePendingRequest,
  onNavigate,
  onLogout,
  darkMode,
  onToggleDarkMode,
}: LoginViewProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState('');

  // Pending profile request form
  const [reqName, setReqName] = useState(currentUser?.displayName || '');
  const [reqRole, setReqRole] = useState<RequestedRole>(
    currentUser?.requestedRole || 'relawan',
  );
  const [savingReq, setSavingReq] = useState(false);
  const [reqSavedMsg, setReqSavedMsg] = useState('');

  useEffect(() => {
    if (currentUser) {
      setReqName((prev) => prev || currentUser.displayName || '');
      if (currentUser.requestedRole) {
        setReqRole(currentUser.requestedRole);
      }
    }
  }, [currentUser?.uid, currentUser?.displayName, currentUser?.requestedRole]);

  const handleGoogleSignIn = async (mode: 'default' | 'admin' | 'switch' = 'default') => {
    setError('');
    setSigningIn(true);
    try {
      await onGoogleLogin(mode);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan akun Google.';
      if (msg.includes('popup-closed-by-user')) {
        setError('Jendela login Google ditutup sebelum proses selesai. Silakan coba lagi.');
      } else if (msg.includes('popup-blocked')) {
        setError('Popup login diblokir oleh browser. Izinkan popup untuk melanjutkan login Google.');
      } else {
        setError(msg);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleRequestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSavingReq(true);
    setReqSavedMsg('');
    try {
      await onUpdatePendingRequest(reqName || currentUser?.displayName || 'Anggota Tim', reqRole);
      setReqSavedMsg('Permintaan peran berhasil diperbarui. Tunggu persetujuan Admin Utama.');
    } catch {
      setError('Gagal memperbarui permintaan akses.');
    } finally {
      setSavingReq(false);
    }
  };

  const isPending = currentUser && currentUser.status === 'pending';
  const isSuspended = currentUser && currentUser.status === 'suspended';

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <PortalHeader
        activePage="login"
        currentUser={currentUser && currentUser.status === 'approved' ? currentUser : null}
        darkMode={darkMode}
        onNavigate={onNavigate}
        onLogout={onLogout}
        onToggleDarkMode={onToggleDarkMode}
      />

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="mb-6">
            <button
              type="button"
              onClick={() => onNavigate('awal')}
              className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Kembali ke Menu Awal</span>
            </button>

            <p className="text-xs font-semibold tracking-wider text-amber-600 dark:text-amber-400">
              TIM PEMENANGAN {CANDIDATE_NAME.toUpperCase()} · NO. {CANDIDATE_NUMBER}
            </p>
            <h1 className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-white">
              {isPending
                ? 'Menunggu Persetujuan Admin'
                : isSuspended
                  ? 'Akses Akun Dinonaktifkan'
                  : 'Login Sistem Pemenangan'}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {VILLAGE_NAME} · Sistem multi-pengguna terpusat di cloud secara real-time.
            </p>
          </div>

          {redirectNotice && !currentUser && (
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-300">
              {redirectNotice}
            </div>
          )}

          {authLoading ? (
            <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Memeriksa sesi autentikasi cloud...
            </div>
          ) : isPending && currentUser ? (
            <div className="space-y-5">
              <div className="rounded-lg border border-amber-200 bg-amber-50/80 p-4 dark:border-amber-800/60 dark:bg-amber-950/30">
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    <p className="font-bold text-slate-900 dark:text-white">
                      Akun Google Terdaftar: {currentUser.email}
                    </p>
                    <p className="mt-1">
                      Akun Anda sedang menunggu persetujuan Admin Utama. Halaman akan terbuka
                      otomatis begitu Admin menyetujui peran Anda.
                    </p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleRequestSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Nama Lengkap / Panggilan di Tim
                  </label>
                  <input
                    type="text"
                    required
                    value={reqName}
                    onChange={(e) => setReqName(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Ajukan Peran Tugas
                  </label>
                  <select
                    value={reqRole}
                    onChange={(e) => setReqRole(e.target.value as RequestedRole)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {REQUEST_ROLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {reqSavedMsg && (
                  <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                    {reqSavedMsg}
                  </p>
                )}

                <div className="flex gap-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={savingReq}
                    className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-900 disabled:opacity-60 dark:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-500"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{savingReq ? 'Menyimpan...' : 'Simpan Pengajuan'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Logout</span>
                  </button>
                </div>
              </form>
            </div>
          ) : isSuspended && currentUser ? (
            <div className="space-y-5">
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 dark:border-rose-900/70 dark:bg-rose-950/40">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                  <div className="text-xs leading-relaxed text-rose-800 dark:text-rose-200">
                    <p className="font-bold">Akses untuk {currentUser.email} sedang dinonaktifkan.</p>
                    <p className="mt-1">
                      Hubungi Admin Utama tim pemenangan jika Anda memerlukan pengaktifan kembali.
                    </p>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <LogOut className="h-4 w-4" />
                <span>Keluar dari Akun</span>
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Pembagian Hak Akses */}
              <div className="space-y-2.5">
                <div className="rounded-lg border border-blue-900/15 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-800 dark:text-amber-400" />
                    <div className="text-xs text-slate-700 dark:text-slate-300">
                      <p className="font-bold text-slate-900 dark:text-white">
                        Calon Kepala Desa &amp; Admin
                      </p>
                      <p className="mt-0.5">
                        Hak akses penuh melihat seluruh hasil inputan, grafik sebaran dusun/TPS,
                        data tim, saksi, dan Real Count.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                  <div className="flex items-start gap-2.5">
                    <UserPlus className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <div className="text-xs text-slate-700 dark:text-slate-300">
                      <p className="font-bold text-slate-900 dark:text-white">
                        Tim Pemenangan, Kordus, Koordinator TPS, Saksi &amp; Relawan
                      </p>
                      <p className="mt-0.5">
                        Masuk menggunakan akun Google pribadi lalu pilih peran Anda. Setelah
                        disetujui Admin, Anda langsung mengakses menu{' '}
                        <strong>Input Data Pemilih / Pendukung</strong> tanpa melihat data
                        keseluruhan aplikasi.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300"
                >
                  {error}
                </div>
              )}

              <div className="space-y-2.5">
                <div className="rounded-lg border border-amber-300/70 bg-amber-50/70 px-3.5 py-2.5 text-xs text-slate-700 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-slate-300">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Gmail Admin Utama Tersimpan Otomatis
                  </p>
                  <p className="mt-0.5 font-mono-num text-[11px] text-amber-800 dark:text-amber-300">
                    {BOOTSTRAP_ADMIN_EMAIL}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                    Setelah login sekali, sesi Admin tetap tersimpan otomatis di browser selama
                    tidak menekan Logout.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleGoogleSignIn('admin')}
                  disabled={signingIn}
                  className="flex w-full items-center justify-center gap-2.5 rounded-lg bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-900 disabled:opacity-60 dark:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-500"
                >
                  <LogIn className="h-4 w-4" />
                  <span>
                    {signingIn
                      ? 'Menghubungkan ke Google...'
                      : `Masuk Admin (${BOOTSTRAP_ADMIN_EMAIL})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleGoogleSignIn('switch')}
                  disabled={signingIn}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Masuk / Pilih Akun Gmail Lain (Calon &amp; Tim)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
