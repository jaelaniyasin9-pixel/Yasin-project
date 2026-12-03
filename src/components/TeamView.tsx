import { useMemo, useState, FormEvent } from 'react';
import { Phone, Plus, Search, Trash2, UserCheck } from 'lucide-react';
import { TeamMember, TeamRole, VoterRecord } from '../types';
import { formatNumber, formatWhatsAppUrl } from '../utils/helpers';
import ConfirmModal from './ConfirmModal';

interface TeamViewProps {
  team: TeamMember[];
  voters: VoterRecord[];
  onAddMember: (member: TeamMember) => void;
  onToggleActive: (id: string) => void;
  onDeleteMember: (id: string) => void;
}

const TEAM_ROLES: TeamRole[] = [
  'Tim Pemenangan',
  'Koordinator Dusun',
  'Koordinator TPS',
  'Relawan Door-to-Door',
];

export default function TeamView({
  team,
  voters,
  onAddMember,
  onToggleActive,
  onDeleteMember,
}: TeamViewProps) {
  const [name, setName] = useState('');
  const [role, setRole] = useState<TeamRole>('Relawan Door-to-Door');
  const [area, setArea] = useState('');
  const [phone, setPhone] = useState('');
  const [active, setActive] = useState(true);
  const [error, setError] = useState('');

  const [roleFilter, setRoleFilter] = useState<string>('Semua');
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<TeamMember | null>(null);

  const recruitmentCounts = useMemo(() => {
    const map = new Map<string, { total: number; pasti: number }>();
    voters.forEach((v) => {
      const key = v.recruiterName.trim().toLowerCase();
      const curr = map.get(key) || { total: 0, pasti: 0 };
      curr.total += 1;
      if (v.status === 'Pasti Pilih No. 01') curr.pasti += 1;
      map.set(key, curr);
    });
    return map;
  }, [voters]);

  const roleSummary = useMemo(() => {
    return TEAM_ROLES.map((r) => ({
      role: r,
      count: team.filter((m) => m.role === r).length,
      activeCount: team.filter((m) => m.role === r && m.active).length,
    }));
  }, [team]);

  const filteredTeam = useMemo(() => {
    const q = search.trim().toLowerCase();
    return team.filter((m) => {
      const matchRole = roleFilter === 'Semua' || m.role === roleFilter;
      const matchSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.area.toLowerCase().includes(q);
      return matchRole && matchSearch;
    });
  }, [team, roleFilter, search]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !area.trim() || !phone.trim()) {
      setError('Nama anggota, wilayah tugas, dan nomor WA wajib diisi.');
      return;
    }
    setError('');
    onAddMember({
      id: `tim-${Date.now()}`,
      name: name.trim(),
      role,
      area: area.trim(),
      phone: phone.trim(),
      active,
    });
    setName('');
    setArea('');
    setPhone('');
    setActive(true);
  };

  return (
    <div className="space-y-6">
      {/* Role Summary Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {roleSummary.map((item) => (
          <div
            key={item.role}
            className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {item.role}
            </p>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
              {formatNumber(item.count)}
            </p>
            <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
              {item.activeCount} personil aktif
            </p>
          </div>
        ))}
      </section>

      {/* Form Tambah Anggota Tim */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Tambah Anggota Tim Pemenangan
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Daftarkan koordinator dusun, TPS, atau relawan door-to-door untuk pelacakan rekrutmen otomatis.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-3">
            <label
              htmlFor="team-name"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Nama Lengkap
            </label>
            <input
              id="team-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Lalu Hendra"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-amber-500"
            />
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="team-role"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Jabatan / Peran
            </label>
            <select
              id="team-role"
              value={role}
              onChange={(e) => setRole(e.target.value as TeamRole)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-amber-500"
            >
              {TEAM_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="team-area"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Wilayah Tugas (Dusun / TPS)
            </label>
            <input
              id="team-area"
              type="text"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="Contoh: Dusun Temayang · TPS 4"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-amber-500"
            />
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="team-phone"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Nomor WhatsApp
            </label>
            <input
              id="team-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0852xxxxxxxx"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono-num text-sm text-slate-900 outline-none focus:border-blue-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-amber-500"
            />
          </div>

          {error && (
            <div className="md:col-span-12">
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300">
                {error}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 md:col-span-12">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-800 focus:ring-blue-800"
              />
              <span>Status langsung aktif bertugas</span>
            </label>

            <button
              type="submit"
              className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-900 dark:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-500"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Anggota Tim</span>
            </button>
          </div>
        </form>
      </section>

      {/* Daftar Tim & Performa */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Struktur Tim & Performa Rekrutmen
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Total {filteredTeam.length} personil ditampilkan
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama atau wilayah..."
                className="rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              aria-label="Filter Jabatan"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="Semua">Semua Jabatan</option>
              {TEAM_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-3 pr-4">Nama & Jabatan</th>
                <th className="py-3 pr-4">Wilayah Tugas</th>
                <th className="py-3 pr-4 text-right">Pemilih Direkrut</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Kontak & Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredTeam.map((member) => {
                const perf = recruitmentCounts.get(member.name.trim().toLowerCase()) || {
                  total: 0,
                  pasti: 0,
                };
                return (
                  <tr
                    key={member.id}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {member.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {member.role}
                      </p>
                    </td>
                    <td className="py-3 pr-4 text-slate-700 dark:text-slate-300">
                      {member.area}
                    </td>
                    <td className="py-3 pr-4 text-right">
                      <span className="font-mono-num font-bold text-slate-900 dark:text-white">
                        {formatNumber(perf.total)}
                      </span>
                      <span className="ml-1.5 font-mono-num text-xs text-emerald-700 dark:text-emerald-400">
                        ({perf.pasti} pasti)
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <button
                        type="button"
                        onClick={() => onToggleActive(member.id)}
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                          member.active
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>{member.active ? 'Aktif' : 'Non-Aktif'}</span>
                      </button>
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={formatWhatsAppUrl(
                            member.phone,
                            `Halo ${member.name}, koordinasi Tim Pemenangan Heri Iskandar (No. 01).`,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          <span>WA</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(member)}
                          className="rounded-lg border border-slate-200 p-1.5 text-rose-600 transition-colors hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
                          title={`Hapus ${member.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Anggota Tim"
        description={
          deleteTarget
            ? `Hapus ${deleteTarget.name} (${deleteTarget.role}) dari daftar tim pemenangan?`
            : ''
        }
        confirmLabel="Ya, Hapus"
        variant="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteMember(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
