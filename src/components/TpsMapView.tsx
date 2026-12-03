import { useMemo } from 'react';
import { ChartConfiguration } from 'chart.js';
import { CheckCircle2, MapPin, Target } from 'lucide-react';
import { TPS_LIST } from '../data/seedData';
import { VoterRecord } from '../types';
import { formatNumber } from '../utils/helpers';
import ChartCanvas from './ChartCanvas';

interface TpsMapViewProps {
  voters: VoterRecord[];
  darkMode: boolean;
}

export default function TpsMapView({ voters, darkMode }: TpsMapViewProps) {
  const tpsData = useMemo(() => {
    return TPS_LIST.map((tps) => {
      const tpsVoters = voters.filter((v) => v.tps === tps.code);
      const pasti01 = tpsVoters.filter((v) => v.status === 'Pasti Pilih No. 01').length;
      const ragu = tpsVoters.filter((v) => v.status === 'Ragu-ragu / Perlu Pendekatan').length;
      const needed = Math.max(0, tps.targetWin - pasti01);
      const progressPct = Math.min(100, Math.round((pasti01 / tps.targetWin) * 100));

      return {
        ...tps,
        totalTerdata: tpsVoters.length,
        pasti01,
        ragu,
        needed,
        progressPct,
      };
    });
  }, [voters]);

  const chartConfig = useMemo<ChartConfiguration<'bar'>>(() => {
    const textColor = darkMode ? '#cbd5e1' : '#334155';
    const gridColor = darkMode ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.08)';

    return {
      type: 'bar',
      data: {
        labels: tpsData.map((t) => t.code),
        datasets: [
          {
            label: 'Dukungan Pasti No. 01',
            data: tpsData.map((t) => t.pasti01),
            backgroundColor: '#1e3a8a',
            borderRadius: 6,
          },
          {
            label: 'Ragu-ragu / Potensial',
            data: tpsData.map((t) => t.ragu),
            backgroundColor: '#f59e0b',
            borderRadius: 6,
          },
          {
            label: 'Total Terdata',
            data: tpsData.map((t) => t.totalTerdata),
            backgroundColor: darkMode ? '#475569' : '#94a3b8',
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: textColor,
              padding: 14,
              boxWidth: 12,
              font: { family: '"DM Sans", sans-serif', size: 12 },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: textColor, font: { family: '"DM Sans", sans-serif', size: 12 } },
          },
          y: {
            beginAtZero: true,
            grid: { color: gridColor },
            ticks: {
              stepSize: 2,
              color: textColor,
              font: { family: '"JetBrains Mono", monospace', size: 11 },
            },
          },
        },
      },
    };
  }, [tpsData, darkMode]);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Peta Sebaran Suara per TPS (TPS 1 – TPS 5)
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Pantau kapasitas DPT, jumlah dukungan terdaftar, serta kebutuhan tambahan suara untuk mengunci kemenangan di tiap TPS.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {tpsData.map((tps) => (
            <div
              key={tps.code}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono-num text-xs font-bold text-amber-600 dark:text-amber-400">
                      {tps.code}
                    </span>
                    <h3 className="mt-0.5 font-display text-base font-bold text-slate-900 dark:text-white">
                      {tps.location}
                    </h3>
                  </div>
                  <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {tps.dusun} · Kapasitas DPT {formatNumber(tps.dpt)}
                </p>

                <div className="mt-4 grid grid-cols-3 gap-2 border-y border-slate-100 py-3 dark:border-slate-800">
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Pasti No. 01</p>
                    <p className="mt-0.5 font-mono-num text-base font-bold text-emerald-700 dark:text-emerald-400">
                      {formatNumber(tps.pasti01)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Target Menang</p>
                    <p className="mt-0.5 font-mono-num text-base font-bold text-slate-900 dark:text-white">
                      {formatNumber(tps.targetWin)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Kurang Suara</p>
                    <p className="mt-0.5 font-mono-num text-base font-bold text-amber-600 dark:text-amber-400">
                      {formatNumber(tps.needed)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300">
                    Terdata: {formatNumber(tps.totalTerdata)} ({tps.ragu} ragu-ragu)
                  </span>
                  <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                    {tps.progressPct}%
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-blue-800 dark:bg-amber-500"
                    style={{ width: `${Math.max(4, tps.progressPct)}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Grafik Perbandingan Kekuatan Antar TPS
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Distribusi pemilih pasti No. 01 vs pemilih ragu-ragu di setiap TPS
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-blue-800 dark:text-amber-400" />
              Basis Terdata
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Target className="h-3.5 w-3.5 text-amber-500" />
              Target Rata-rata ~250 Suara/TPS
            </span>
          </div>
        </div>

        <ChartCanvas config={chartConfig} height={300} />
      </section>
    </div>
  );
}
