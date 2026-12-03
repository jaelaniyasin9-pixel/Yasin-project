import { useMemo, useState, FormEvent, useEffect } from 'react';
import { ChartConfiguration } from 'chart.js';
import { Award, CheckCircle2, Edit3, Save } from 'lucide-react';
import {
  CANDIDATE_NAME,
  CANDIDATE_NUMBER,
  TPS_LIST,
  VILLAGE_NAME,
} from '../data/seedData';
import { RealCountTpsEntry, TpsCode } from '../types';
import { formatNumber } from '../utils/helpers';
import ChartCanvas from './ChartCanvas';

interface RealCountViewProps {
  realCount: RealCountTpsEntry[];
  darkMode: boolean;
  onSaveTpsResult: (entry: RealCountTpsEntry) => void;
}

export default function RealCountView({
  realCount,
  darkMode,
  onSaveTpsResult,
}: RealCountViewProps) {
  const [selectedTps, setSelectedTps] = useState<TpsCode>('TPS 4');
  const [votes01, setVotes01] = useState<string>('0');
  const [votes02, setVotes02] = useState<string>('0');
  const [invalidVotes, setInvalidVotes] = useState<string>('0');
  const [savedFeedback, setSavedFeedback] = useState('');

  useEffect(() => {
    const existing = realCount.find((r) => r.tps === selectedTps);
    if (existing) {
      setVotes01(String(existing.votes01));
      setVotes02(String(existing.votes02));
      setInvalidVotes(String(existing.invalidVotes));
    }
  }, [selectedTps, realCount]);

  const totals = useMemo(() => {
    const enteredList = realCount.filter((r) => r.entered);
    const sum01 = enteredList.reduce((acc, r) => acc + r.votes01, 0);
    const sum02 = enteredList.reduce((acc, r) => acc + r.votes02, 0);
    const sumInvalid = enteredList.reduce((acc, r) => acc + r.invalidVotes, 0);
    const totalValid = sum01 + sum02;
    const totalAll = totalValid + sumInvalid;

    const pct01 = totalValid > 0 ? (sum01 / totalValid) * 100 : 0;
    const pct02 = totalValid > 0 ? (sum02 / totalValid) * 100 : 0;

    const isLeading01 = sum01 >= sum02 && totalValid > 0;
    const margin = sum01 - sum02;

    return {
      enteredCount: enteredList.length,
      sum01,
      sum02,
      sumInvalid,
      totalValid,
      totalAll,
      pct01,
      pct02,
      isLeading01,
      margin,
    };
  }, [realCount]);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const v1 = Math.max(0, parseInt(votes01 || '0', 10) || 0);
    const v2 = Math.max(0, parseInt(votes02 || '0', 10) || 0);
    const vInv = Math.max(0, parseInt(invalidVotes || '0', 10) || 0);

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes(),
    ).padStart(2, '0')} WITA`;

    onSaveTpsResult({
      tps: selectedTps,
      entered: true,
      votes01: v1,
      votes02: v2,
      votes03: 0,
      invalidVotes: vInv,
      updatedAt: timeStr,
    });
    setSavedFeedback(`Hasil pleno ${selectedTps} berhasil disimpan dan diperbarui secara langsung.`);
  };

  const chartConfig = useMemo<ChartConfiguration<'bar'>>(() => {
    const textColor = darkMode ? '#cbd5e1' : '#334155';
    const gridColor = darkMode ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.08)';
    return {
      type: 'bar',
      data: {
        labels: [`01. ${CANDIDATE_NAME}`, '02. Calon Kompetitor'],
        datasets: [
          {
            label: 'Perolehan Suara Sah',
            data: [totals.sum01, totals.sum02],
            backgroundColor: ['#d97706', '#1e3a8a'],
            borderRadius: 8,
            barThickness: 42,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const val = Number(ctx.raw || 0);
                const pct =
                  totals.totalValid > 0
                    ? ((val / totals.totalValid) * 100).toFixed(1)
                    : '0.0';
                return ` ${formatNumber(val)} suara (${pct}%)`;
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: gridColor },
            ticks: {
              color: textColor,
              font: { family: '"JetBrains Mono", monospace', size: 11 },
            },
          },
          y: {
            grid: { display: false },
            ticks: {
              color: textColor,
              font: { family: '"Plus Jakarta Sans", sans-serif', size: 12, weight: 600 },
            },
          },
        },
      },
    };
  }, [totals, darkMode]);

  return (
    <div className="space-y-6">
      {/* Winner Highlight & Progress Header */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-amber-500/40 bg-slate-900 p-6 text-white lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold tracking-wider text-amber-400">
              REAL COUNT RESMI TIM · {VILLAGE_NAME.toUpperCase()}
            </span>
            <span className="font-mono-num text-xs font-semibold text-slate-300">
              {totals.enteredCount} dari 5 TPS Masuk
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Award className="h-6 w-6 text-amber-400" />
                <h2 className="font-display text-xl font-extrabold sm:text-2xl">
                  No. Urut {CANDIDATE_NUMBER} — {CANDIDATE_NAME}
                </h2>
              </div>
              <p className="mt-1 text-sm text-slate-300">
                {totals.totalValid === 0
                  ? 'Menunggu pembaruan suara masuk dari TPS.'
                  : totals.isLeading01
                    ? `Unggul sementara dengan selisih +${formatNumber(totals.margin)} suara dari Calon No. 02.`
                    : `Tertinggal ${formatNumber(Math.abs(totals.margin))} suara dari Calon No. 02.`}
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono-num text-3xl font-extrabold text-amber-400 sm:text-4xl">
                {totals.pct01.toFixed(1)}%
              </p>
              <p className="font-mono-num text-xs text-slate-300">
                {formatNumber(totals.sum01)} suara sah
              </p>
            </div>
          </div>

          {/* TPS Entry Progress */}
          <div className="mt-6">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Progres Masuknya Data Pleno TPS</span>
              <span className="font-mono-num font-semibold">
                {Math.round((totals.enteredCount / 5) * 100)}% ({totals.enteredCount}/5 TPS)
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-amber-500 transition-all"
                style={{ width: `${(totals.enteredCount / 5) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Standings Cards (2 Calon) */}
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Perbandingan Perolehan Suara (2 Calon)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Pilkades {VILLAGE_NAME} diikuti oleh 2 pasangan calon
            </p>
          </div>

          <div className="space-y-3">
            <div className="rounded-lg border border-amber-300 bg-amber-50/70 p-3.5 dark:border-amber-700/60 dark:bg-amber-950/30">
              <div className="flex items-center justify-between text-sm font-bold text-slate-900 dark:text-white">
                <span>01. {CANDIDATE_NAME}</span>
                <span className="font-mono-num text-amber-700 dark:text-amber-400">
                  {totals.pct01.toFixed(1)}% ({formatNumber(totals.sum01)})
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 p-3.5 dark:border-slate-800">
              <div className="flex items-center justify-between text-sm font-semibold text-slate-800 dark:text-slate-200">
                <span>02. Calon Kompetitor</span>
                <span className="font-mono-num text-slate-700 dark:text-slate-300">
                  {totals.pct02.toFixed(1)}% ({formatNumber(totals.sum02)})
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>Total Suara Sah: {formatNumber(totals.totalValid)}</span>
            <span>Tidak Sah: {formatNumber(totals.sumInvalid)}</span>
          </div>
        </div>
      </section>

      {/* Form Input Pleno + Chart */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Input / Koreksi Hasil Pleno TPS
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Pilih TPS lalu masukkan perolehan suara sah sesuai formulir C1-Plano.
          </p>

          <form onSubmit={handleSave} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="rc-tps"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Pilih TPS
              </label>
              <select
                id="rc-tps"
                value={selectedTps}
                onChange={(e) => {
                  setSelectedTps(e.target.value as TpsCode);
                  setSavedFeedback('');
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {TPS_LIST.map((t) => {
                  const entered = realCount.find((r) => r.tps === t.code)?.entered;
                  return (
                    <option key={t.code} value={t.code}>
                      {t.code} — {t.location} {entered ? '(Sudah Masuk)' : '(Belum Masuk)'}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-amber-700 dark:text-amber-400">
                  No. 01 · {CANDIDATE_NAME}
                </label>
                <input
                  type="number"
                  min={0}
                  value={votes01}
                  onChange={(e) => setVotes01(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-amber-400 bg-white px-3 py-2 font-mono-num text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-amber-500/30 dark:border-amber-600 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  No. 02 · Calon Kompetitor
                </label>
                <input
                  type="number"
                  min={0}
                  value={votes02}
                  onChange={(e) => setVotes02(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono-num text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Suara Tidak Sah
                </label>
                <input
                  type="number"
                  min={0}
                  value={invalidVotes}
                  onChange={(e) => setInvalidVotes(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono-num text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>

            {savedFeedback && (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                {savedFeedback}
              </p>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-900 dark:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-500"
            >
              <Save className="h-4 w-4" />
              <span>Simpan Hasil {selectedTps}</span>
            </button>
          </form>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Grafik Perolehan Suara Real Count
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Akumulasi suara sah dari {totals.enteredCount} TPS yang sudah melaporkan hasil pleno
            </p>
          </div>
          <ChartCanvas config={chartConfig} height={240} />
        </div>
      </section>

      {/* Rincian Tabel Perolehan per TPS */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="mb-4 font-display text-base font-bold text-slate-900 dark:text-white">
          Rincian Perolehan Suara per TPS
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-3 pr-4">TPS & Lokasi</th>
                <th className="py-3 pr-4 text-right">No. 01 ({CANDIDATE_NAME})</th>
                <th className="py-3 pr-4 text-right">No. 02 (Kompetitor)</th>
                <th className="py-3 pr-4 text-right">Tidak Sah</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {realCount.map((row) => {
                const info = TPS_LIST.find((t) => t.code === row.tps);
                return (
                  <tr key={row.tps} className="h-12">
                    <td className="py-2.5 pr-4">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {row.tps}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {info?.location}
                      </p>
                    </td>
                    <td className="py-2.5 pr-4 text-right font-mono-num font-bold text-amber-700 dark:text-amber-400">
                      {row.entered ? formatNumber(row.votes01) : '—'}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-mono-num text-slate-700 dark:text-slate-300">
                      {row.entered ? formatNumber(row.votes02) : '—'}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-mono-num text-slate-500 dark:text-slate-400">
                      {row.entered ? formatNumber(row.invalidVotes) : '—'}
                    </td>
                    <td className="py-2.5 pr-4">
                      {row.entered ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Masuk ({row.updatedAt})
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Menunggu Pleno</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedTps(row.tps)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="h-3 w-3" />
                        <span>{row.entered ? 'Edit' : 'Input'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
