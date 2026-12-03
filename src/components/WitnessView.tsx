import { useState, FormEvent } from 'react';
import { CheckCircle2, Phone, Plus, Shield } from 'lucide-react';
import { TPS_LIST } from '../data/seedData';
import { TpsCode, WitnessRecord, WitnessStatus, WitnessType } from '../types';
import { formatWhatsAppUrl } from '../utils/helpers';

interface WitnessViewProps {
  witnesses: WitnessRecord[];
  onUpdateWitness: (id: string, updates: Partial<WitnessRecord>) => void;
  onAddWitness: (witness: WitnessRecord) => void;
}

const WITNESS_STATUSES: WitnessStatus[] = [
  'Terdaftar',
  'Sudah Bimtek',
  'Hadir di TPS (Check-in)',
  'Laporan C1 Selesai',
];

export default function WitnessView({
  witnesses,
  onUpdateWitness,
  onAddWitness,
}: WitnessViewProps) {
  const [selectedTpsFilter, setSelectedTpsFilter] = useState<string>('Semua');
  const [tps, setTps] = useState<TpsCode>('TPS 1');
  const [type, setType] = useState<WitnessType>('Saksi Cadangan');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [formMsg, setFormMsg] = useState('');

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      setFormMsg('Nama saksi dan nomor WhatsApp wajib diisi.');
      return;
    }
    onAddWitness({
      id: `w-${Date.now()}`,
      tps,
      type,
      name: name.trim(),
      phone: phone.trim(),
      status: 'Terdaftar',
      notes: notes.trim() || 'Siap mengawal suara No. 01 di TPS.',
    });
    setName('');
    setPhone('');
    setNotes('');
    setFormMsg(`Saksi "${name.trim()}" berhasil ditambahkan ke ${tps}.`);
  };

  const statusBadgeStyle = (s: WitnessStatus) => {
    switch (s) {
      case 'Laporan C1 Selesai':
        return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
      case 'Hadir di TPS (Check-in)':
        return 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300';
      case 'Sudah Bimtek':
        return 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
      default:
        return 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
    }
  };

  const visibleTps =
    selectedTpsFilter === 'Semua'
      ? TPS_LIST
      : TPS_LIST.filter((t) => t.code === selectedTpsFilter);

  const c1DoneCount = witnesses.filter((w) => w.status === 'Laporan C1 Selesai').length;
  const checkinCount = witnesses.filter(
    (w) =>
      w.status === 'Hadir di TPS (Check-in)' || w.status === 'Laporan C1 Selesai',
  ).length;

  return (
    <div className="space-y-6">
      {/* Header & Readiness KPI */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Saksi Terdaftar (TPS 1–5)
          </p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {witnesses.length} Personil
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Mencakup Saksi Utama & Cadangan
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Saksi Hadir / Check-in di TPS
          </p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-blue-800 dark:text-blue-400">
            {checkinCount} Personil
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Mengawal pemungutan & penghitungan
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Laporan C1 Selesai
          </p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-emerald-700 dark:text-emerald-400">
            {c1DoneCount} TPS / Saksi
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Foto salinan C1 diterima posko
          </p>
        </div>
      </section>

      {/* Form Tambah Saksi */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Penugasan Saksi TPS
        </h2>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Kelola status kesiapan saksi utama & cadangan serta catatan kejadian di setiap TPS.
        </p>

        <form onSubmit={handleAdd} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              TPS
            </label>
            <select
              value={tps}
              onChange={(e) => setTps(e.target.value as TpsCode)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {TPS_LIST.map((t) => (
                <option key={t.code} value={t.code}>
                  {t.code}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Jenis Saksi
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as WitnessType)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="Saksi Utama">Saksi Utama</option>
              <option value="Saksi Cadangan">Saksi Cadangan</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Nama Saksi
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama lengkap saksi"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              No. WhatsApp
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0819xxxxxxxx"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono-num text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Catatan Awal
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Keterangan penugasan..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {formMsg && (
            <div className="md:col-span-12">
              <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                {formMsg}
              </p>
            </div>
          )}

          <div className="flex justify-end md:col-span-12">
            <button
              type="submit"
              className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-900 dark:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-500"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Saksi</span>
            </button>
          </div>
        </form>
      </section>

      {/* Filter & Daftar Saksi per TPS */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Monitoring Saksi TPS 1 – TPS 5
          </h3>
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
            {['Semua', ...TPS_LIST.map((t) => t.code)].map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setSelectedTpsFilter(code)}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  selectedTpsFilter === code
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-amber-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {visibleTps.map((tpsItem) => {
            const tpsWitnesses = witnesses.filter((w) => w.tps === tpsItem.code);
            return (
              <div
                key={tpsItem.code}
                className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-blue-800 dark:text-amber-400" />
                      <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {tpsItem.code} · {tpsItem.location}
                      </h4>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {tpsItem.dusun}
                    </p>
                  </div>
                  <span className="font-mono-num text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {tpsWitnesses.length} Saksi
                  </span>
                </div>

                <div className="space-y-4">
                  {tpsWitnesses.map((w) => (
                    <div
                      key={w.id}
                      className="rounded-lg border border-slate-200 p-4 dark:border-slate-800"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                            {w.type}
                          </p>
                          <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                            {w.name}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={w.status}
                            onChange={(e) =>
                              onUpdateWitness(w.id, {
                                status: e.target.value as WitnessStatus,
                              })
                            }
                            aria-label={`Status saksi ${w.name}`}
                            className={`rounded-md border px-2.5 py-1 text-xs font-semibold outline-none ${statusBadgeStyle(
                              w.status,
                            )}`}
                          >
                            {WITNESS_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>

                          <a
                            href={formatWhatsAppUrl(
                              w.phone,
                              `Halo Saksi ${w.name} (${w.tps}), mohon update laporan dari TPS.`,
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            <span>WA</span>
                          </a>
                        </div>
                      </div>

                      <div className="mt-3">
                        <label
                          htmlFor={`notes-${w.id}`}
                          className="block text-[11px] font-medium text-slate-500 dark:text-slate-400"
                        >
                          Catatan Kendala / Kejadian Khusus di TPS
                        </label>
                        <div className="mt-1 flex items-center gap-2">
                          <input
                            id={`notes-${w.id}`}
                            type="text"
                            value={w.notes}
                            onChange={(e) =>
                              onUpdateWitness(w.id, { notes: e.target.value })
                            }
                            placeholder="Tulis catatan lapangan..."
                            className="w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-blue-800 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:border-amber-500"
                          />
                          {w.status === 'Laporan C1 Selesai' && (
                            <CheckCircle2
                              className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                              aria-label="C1 Selesai"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
