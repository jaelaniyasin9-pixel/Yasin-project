import { useState, FormEvent } from 'react';
import {
  CheckCircle2,
  MailPlus,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import { getRoleLabel, isFullAccessRole } from '../data/seedData';
import {
  InviteRole,
  UserDirectoryItem,
  UserInviteRecord,
  UserRole,
  UserStatus,
} from '../types';
import { formatNumber } from '../utils/helpers';

interface UsersViewProps {
  currentUserUid: string;
  users: UserDirectoryItem[];
  invites: UserInviteRecord[];
  onUpdateUserAccess: (
    uid: string,
    role: UserRole,
    status: UserStatus,
    title?: string,
  ) => Promise<void>;
  onCreateInvite: (
    email: string,
    role: InviteRole,
    title: string,
  ) => Promise<void>;
  onDeleteInvite: (inviteId: string) => Promise<void>;
}

const INVITE_ROLES: { value: InviteRole; label: string; defaultTitle: string; tier: string }[] = [
  {
    value: 'calon_kades',
    label: 'Calon Kepala Desa (Heri Iskandar)',
    defaultTitle: 'Calon Kepala Desa · Heri Iskandar',
    tier: 'Akses Penuh',
  },
  {
    value: 'admin',
    label: 'Admin Utama',
    defaultTitle: 'Admin Utama · Tim Pemenangan',
    tier: 'Akses Penuh',
  },
  {
    value: 'tim_pemenangan',
    label: 'Tim Pemenangan',
    defaultTitle: 'Tim Pemenangan',
    tier: 'Input Pemilih Saja',
  },
  {
    value: 'kordus',
    label: 'Koordinator Dusun (Kordus)',
    defaultTitle: 'Koordinator Dusun (Kordus)',
    tier: 'Input Pemilih Saja',
  },
  {
    value: 'koordinator_tps',
    label: 'Koordinator TPS',
    defaultTitle: 'Koordinator TPS',
    tier: 'Input Pemilih Saja',
  },
  {
    value: 'saksi',
    label: 'Saksi',
    defaultTitle: 'Saksi TPS',
    tier: 'Input Pemilih Saja',
  },
  {
    value: 'relawan',
    label: 'Relawan Door-to-Door',
    defaultTitle: 'Relawan Door-to-Door',
    tier: 'Input Pemilih Saja',
  },
];

export default function UsersView({
  currentUserUid,
  users,
  invites,
  onUpdateUserAccess,
  onCreateInvite,
  onDeleteInvite,
}: UsersViewProps) {
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<InviteRole>('calon_kades');
  const [inviteTitle, setInviteTitle] = useState('Calon Kepala Desa · Heri Iskandar');
  const [inviteError, setInviteError] = useState('');
  const [inviteSuccess, setInviteSuccess] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [selectedRoles, setSelectedRoles] = useState<Record<string, InviteRole>>({});

  const handleInviteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setInviteError('');
    setInviteSuccess('');
    const cleanEmail = inviteEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setInviteError('Masukkan alamat email Google yang valid.');
      return;
    }
    setBusyId('invite-form');
    try {
      await onCreateInvite(cleanEmail, inviteRole, inviteTitle);
      setInviteEmail('');
      setInviteSuccess(
        `Akun ${cleanEmail} berhasil didaftarkan sebagai ${getRoleLabel(inviteRole)}.`,
      );
    } catch {
      setInviteError('Gagal menyimpan pra-persetujuan email.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRoleAction = async (
    uid: string,
    role: UserRole,
    status: UserStatus,
    title?: string,
  ) => {
    setBusyId(uid);
    try {
      await onUpdateUserAccess(uid, role, status, title);
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = users.filter((u) => u.status === 'pending').length;
  const approvedCount = users.filter((u) => u.status === 'approved').length;

  const statusBadgeClass = (s: UserStatus) => {
    switch (s) {
      case 'approved':
        return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
      case 'pending':
        return 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
      default:
        return 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300';
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Pengguna Aktif Disetujui
            </span>
            <UserCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {formatNumber(approvedCount)} Akun
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Admin/Calon Kades (Penuh) &amp; Tim Lapangan (Input)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Menunggu Persetujuan Admin
            </span>
            <Users className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-bold text-amber-600 dark:text-amber-400">
            {formatNumber(pendingCount)} Akun
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tentukan peran akses di tabel bawah
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Undangan Email Pra-Persetujuan
            </span>
            <ShieldCheck className="h-4 w-4 text-blue-800 dark:text-blue-400" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {formatNumber(invites.length)} Email
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Otomatis aktif saat login Google pertama kali
          </p>
        </div>
      </section>

      {/* Registered Users Table (Cara 2: Pengajuan Mandiri & Persetujuan Admin di Atas) */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Persetujuan &amp; Daftar Akun Pengguna ({formatNumber(users.length)})
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Anggota tim yang login mandiri melalui Google akan muncul di paling atas dengan status{' '}
              <strong>Menunggu</strong>. Pastikan peran tugasnya sesuai lalu klik{' '}
              <strong>Setujui</strong>.
            </p>
          </div>
          {pendingCount > 0 && (
            <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              {formatNumber(pendingCount)} Permintaan Baru Menunggu
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-3 pr-4">Nama &amp; Email</th>
                <th className="py-3 pr-4">Peran &amp; Cakupan</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Tetapkan Peran / Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {[...users]
                .sort((a, b) => {
                  const rank = (s: UserStatus) => (s === 'pending' ? 0 : s === 'approved' ? 1 : 2);
                  return rank(a.status) - rank(b.status) || a.displayName.localeCompare(b.displayName);
                })
                .map((u) => {
                  const isSelf = u.uid === currentUserUid;
                  const isBusy = busyId === u.uid;
                  const defaultAssign: InviteRole =
                    u.role !== 'pending'
                      ? (u.role as InviteRole)
                      : u.requestedRole || 'relawan';
                  const currentChoice = selectedRoles[u.uid] || defaultAssign;

                  return (
                    <tr
                      key={u.uid}
                      className={
                        u.status === 'pending'
                          ? 'bg-amber-50/50 hover:bg-amber-50 dark:bg-amber-950/20 dark:hover:bg-amber-950/30'
                          : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                      }
                    >
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {u.displayName}{' '}
                          {isSelf && <span className="text-xs text-amber-600">(Anda)</span>}
                        </p>
                        <p className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                          {u.email || `UID ${u.uid.slice(0, 10)}...`}
                        </p>
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {getRoleLabel(u.role)}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {u.status === 'pending' && u.requestedRole
                            ? `Mengajukan: ${getRoleLabel(u.requestedRole)}`
                            : isFullAccessRole(u.role)
                              ? 'Akses Penuh Semua Data'
                              : u.role === 'pending'
                                ? 'Belum Disetujui'
                                : 'Hanya Input Data Pemilih'}
                        </p>
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-block rounded-lg border px-2.5 py-1 text-xs font-semibold ${statusBadgeClass(
                            u.status,
                          )}`}
                        >
                          {u.status === 'approved'
                            ? 'Aktif'
                            : u.status === 'pending'
                              ? 'Menunggu'
                              : 'Dinonaktifkan'}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        {isSelf ? (
                          <span className="text-xs text-slate-400">Admin Utama Aktif</span>
                        ) : (
                          <div className="inline-flex flex-wrap items-center justify-end gap-2">
                            <select
                              value={currentChoice}
                              onChange={(e) =>
                                setSelectedRoles((prev) => ({
                                  ...prev,
                                  [u.uid]: e.target.value as InviteRole,
                                }))
                              }
                              aria-label={`Pilih peran ${u.displayName}`}
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                            >
                              {INVITE_ROLES.map((r) => (
                                <option key={r.value} value={r.value}>
                                  {r.label}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                const found = INVITE_ROLES.find((r) => r.value === currentChoice);
                                void handleRoleAction(
                                  u.uid,
                                  currentChoice,
                                  'approved',
                                  found?.defaultTitle,
                                );
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-900 disabled:opacity-50 dark:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-500"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>{u.status === 'approved' ? 'Simpan' : 'Setujui'}</span>
                            </button>

                            {u.status !== 'suspended' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleRoleAction(
                                    u.uid,
                                    u.role,
                                    'suspended',
                                    'Akses Dinonaktifkan',
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-400"
                                title="Nonaktifkan akun ini"
                              >
                                <UserX className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Pre-approve Email Form (Opsional) */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Pra-Persetujuan Email (Opsional)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Selain persetujuan setelah anggota login mandiri, Admin juga dapat mendaftarkan email
            Google tertentu lebih dulu (misalnya untuk akun Calon Kepala Desa).
          </p>
        </div>

        <form onSubmit={handleInviteSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Alamat Gmail Pengguna
            </label>
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="contoh: heri.iskandar@gmail.com"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Peran &amp; Hak Akses
            </label>
            <select
              value={inviteRole}
              onChange={(e) => {
                const val = e.target.value as InviteRole;
                setInviteRole(val);
                const found = INVITE_ROLES.find((r) => r.value === val);
                if (found) setInviteTitle(found.defaultTitle);
              }}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {INVITE_ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label} ({r.tier})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Jabatan / Wilayah Tugas
            </label>
            <input
              type="text"
              required
              value={inviteTitle}
              onChange={(e) => setInviteTitle(e.target.value)}
              placeholder="Contoh: Kordus Temayang / Saksi TPS 1"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              disabled={busyId === 'invite-form'}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-900 disabled:opacity-60 dark:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-500"
            >
              <MailPlus className="h-4 w-4" />
              <span>Daftarkan</span>
            </button>
          </div>

          {(inviteError || inviteSuccess) && (
            <div className="md:col-span-12">
              {inviteError && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
                  {inviteError}
                </p>
              )}
              {inviteSuccess && (
                <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                  {inviteSuccess}
                </p>
              )}
            </div>
          )}
        </form>

        {invites.length > 0 && (
          <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <p className="mb-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              Daftar Email Terdaftar Otomatis ({invites.length})
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {invites.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                      {inv.email}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {getRoleLabel(inv.role)} ·{' '}
                      {isFullAccessRole(inv.role) ? 'Akses Penuh' : 'Input Pemilih'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteInvite(inv.id)}
                    className="rounded-md p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                    title="Hapus undangan"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
