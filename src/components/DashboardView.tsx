import { useMemo } from 'react';
import { ChartConfiguration } from 'chart.js';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  HelpCircle,
  Target,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  CANDIDATE_NAME,
  CANDIDATE_NUMBER,
  CANDIDATE_PORTRAIT_URL,
  DUSUN_LIST,
  TARGET_KEMENANGAN,
  TOTAL_DPT,
  VILLAGE_NAME,
} from '../data/seedData';
import { CampaignState, CampaignSummary, MenuId } from '../types';
import { formatNumber, getDusunMetrics } from '../utils/helpers';
import ChartCanvas from './ChartCanvas';

interface DashboardViewProps {
  state: CampaignState;
  summary?: CampaignSummary | null;
  darkMode: boolean;
  allowedMenus: MenuId[];
  onNavigate: (menu: MenuId) => void;
}

export default function DashboardView({
  state,
  summary,
  darkMode,
  allowedMenus,
  onNavigate,
}: DashboardViewProps) {
  const { voters, team, realCount } = state;
  const useSummaryFallback = voters.length === 0 && Boolean(summary);

  const stats = useMemo(() => {
    const pasti01 = useSummaryFallback
      ? summary!.pasti01
      : voters.filter((v) => v.status === 'Pasti Pilih No. 01').length;
    const ragu = useSummaryFallback
      ? summary!.ragu
      : voters.filter((v) => v.status === 'Ragu-ragu / Perlu Pendekatan').length;
    const lawan = useSummaryFallback
      ? summary!.lawan
      : voters.filter((v) => v.status === 'Condong ke Lawan').length;
    const belumMenentukan = useSummaryFallback
      ? summary!.belum
      : voters.filter((v) => v.status === 'Belum Menentukan').length;
    const votersCount = useSummaryFallback ? summary!.votersTotal : voters.length;
    const belumTerdata = Math.max(0, TOTAL_DPT - votersCount) + belumMenentukan;
    const activeVolunteers =
      team.length > 0 ? team.filter((t) => t.active).length : summary?.activeTeamCount || 0;

    const enteredTps = realCount.filter((r) => r.entered);
    const totalRc01 = enteredTps.reduce((sum, r) => sum + r.votes01, 0);
    const totalRcValid = enteredTps.reduce(
      (sum, r) => sum + r.votes01 + r.votes02,
      0,
    );
    const rcPct01 = totalRcValid > 0 ? ((totalRc01 / totalRcValid) * 100).toFixed(1) : '0.0';

    return {
      pasti01,
      ragu,
      lawan,
      belumTerdata,
      activeVolunteers,
      enteredTpsCount: enteredTps.length,
      totalRc01,
      rcPct01,
    };
  }, [voters, team, realCount, summary, useSummaryFallback]);

  const topRecruiters = useMemo(() => {
    const counts = new Map<string, { total: number; pasti: number }>();
    voters.forEach((v) => {
      const curr = counts.get(v.recruiterName) || { total: 0, pasti: 0 };
      curr.total += 1;
      if (v.status === 'Pasti Pilih No. 01') curr.pasti += 1;
      counts.set(v.recruiterName, curr);
    });
    return Array.from(counts.entries())
      .map(([name, val]) => ({ name, ...val }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 4);
  }, [voters]);

  const doughnutConfig = useMemo<ChartConfiguration<'doughnut'>>(() => {
    const textColor = darkMode ? '#cbd5e1' : '#334155';
    return {
      type: 'doughnut',
      data: {
        labels: [
          'Pasti Pilih No. 01',
          'Ragu-ragu / Abu-abu',
          'Condong ke Lawan',
          'Belum Terdata / Menentukan',
        ],
        datasets: [
          {
            data: [stats.pasti01, stats.ragu, stats.lawan, stats.belumTerdata],
            backgroundColor: ['#1e3a8a', '#f59e0b', '#e11d48', darkMode ? '#334155' : '#cbd5e1'],
            borderColor: darkMode ? '#0f172a' : '#ffffff',
            borderWidth: 2,
            hoverOffset: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '64%',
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
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const value = Number(ctx.raw || 0);
                const pct = ((value / Math.max(1, TOTAL_DPT)) * 100).toFixed(1);
                return ` ${ctx.label}: ${formatNumber(value)} pemilih (${pct}% DPT)`;
              },
            },
          },
        },
      },
    };
  }, [stats, darkMode]);

  const barConfig = useMemo<ChartConfiguration<'bar'>>(() => {
    const textColor = darkMode ? '#cbd5e1' : '#334155';
    const gridColor = darkMode ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.08)';
    const dusunStats = DUSUN_LIST.map((d) =>
      getDusunMetrics(voters, d.name, d.targetVotes),
    );

    const pastiSeries = useSummaryFallback && summary
      ? [
          summary.batuNamparPasti,
          summary.batuNamparSelatanPasti,
          summary.temayangPasti,
        ]
      : dusunStats.map((s) => s.pasti01);

    return {
      type: 'bar',
      data: {
        labels: DUSUN_LIST.map((d) => d.name.replace('Dusun ', '')),
        datasets: useSummaryFallback
          ? [
              {
                label: 'Pasti Pilih No. 01',
                data: pastiSeries,
                backgroundColor: '#1e3a8a',
                borderRadius: 6,
                barPercentage: 0.55,
              },
            ]
          : [
              {
                label: 'Pasti Pilih No. 01',
                data: pastiSeries,
                backgroundColor: '#1e3a8a',
                borderRadius: 6,
                barPercentage: 0.65,
              },
              {
                label: 'Ragu-ragu',
                data: dusunStats.map((s) => s.ragu),
                backgroundColor: '#f59e0b',
                borderRadius: 6,
                barPercentage: 0.65,
              },
              {
                label: 'Total Terdata',
                data: dusunStats.map((s) => s.totalTerdata),
                backgroundColor: darkMode ? '#475569' : '#94a3b8',
                borderRadius: 6,
                barPercentage: 0.65,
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
  }, [voters, darkMode, useSummaryFallback, summary]);

  const achievementPct = ((stats.pasti01 / TARGET_KEMENANGAN) * 100).toFixed(1);

  return (
    <div className="space-y-6">
      {/* Candidate Header Banner */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col items-center p-6 text-center sm:p-8">
          <img
            src={CANDIDATE_PORTRAIT_URL}
            alt={CANDIDATE_NAME}
            className="h-32 w-32 shrink-0 rounded-2xl border-2 border-amber-500/80 bg-red-600 object-cover object-top shadow-lg sm:h-40 sm:w-40"
          />

          <div className="mt-4 max-w-2xl">
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
              <span>CALON NOMOR URUT {CANDIDATE_NUMBER}</span>
              <span aria-hidden="true">·</span>
              <span>{VILLAGE_NAME}</span>
            </div>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              {CANDIDATE_NAME}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
              Ringkasan eksekutif pendataan basis suara, kesiapan tim lapangan, dan real count.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {allowedMenus.includes('pemilih') && (
              <button
                type="button"
                onClick={() => onNavigate('pemilih')}
                className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-900 dark:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-500"
              >
                <span>Input Pemilih Baru</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
            {allowedMenus.includes('realcount') && (
              <button
                type="button"
                onClick={() => onNavigate('realcount')}
                className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <span>Pantau Real Count</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 5 Main KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total DPT Desa
            </span>
            <Users className="h-4 w-4 text-blue-800 dark:text-blue-400" />
          </div>
          <p className="mt-3 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {formatNumber(TOTAL_DPT)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tersebar di 3 Dusun · 5 TPS
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Target Kemenangan
            </span>
            <Target className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-3 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {formatNumber(TARGET_KEMENANGAN)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            54,7% dari total DPT
          </p>
        </div>

        <div className="rounded-xl border border-blue-900/20 bg-slate-900 p-5 text-white dark:border-amber-500/30 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-amber-400">
              Dukungan Pasti (No. 01)
            </span>
            <CheckCircle2 className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-3 font-mono-num text-2xl font-bold text-white">
            {formatNumber(stats.pasti01)}
          </p>
          <p className="mt-1 text-xs text-slate-300">
            {achievementPct}% menuju target menang
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Pemilih Ragu-ragu
            </span>
            <HelpCircle className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-3 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {formatNumber(stats.ragu)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Prioritas pendekatan tim
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Relawan Aktif
            </span>
            <UserCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-3 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {formatNumber(stats.activeVolunteers)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Dari {team.length} total anggota tim
          </p>
        </div>
      </section>

      {/* Charts Grid */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Komposisi Dukungan Pemilih
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Proporsi status dukungan terhadap total {formatNumber(TOTAL_DPT)} DPT Desa
            </p>
          </div>
          <ChartCanvas config={doughnutConfig} height={280} />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Perbandingan Dukungan Pasti per Dusun
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Sebaran pemilih terdata di 3 dusun {VILLAGE_NAME}
            </p>
          </div>
          <ChartCanvas config={barConfig} height={280} />
        </div>
      </section>

      {/* Bottom Summary Row */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Peringkat Perekrutan Koordinator & Relawan
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Dihitung otomatis dari data pemilih yang diinput
              </p>
            </div>
            {allowedMenus.includes('tim') && (
              <button
                type="button"
                onClick={() => onNavigate('tim')}
                className="text-xs font-semibold text-blue-800 hover:underline dark:text-amber-400"
              >
                Lihat Semua Tim
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-2.5 pr-4">Koordinator / Relawan</th>
                  <th className="pb-2.5 pr-4 text-right">Total Terdata</th>
                  <th className="pb-2.5 text-right">Pasti No. 01</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {topRecruiters.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="py-6 text-center text-xs text-slate-500 dark:text-slate-400"
                    >
                      Rincian nama perekrut dan pemilih hanya ditampilkan untuk peran Admin &amp; Calon Kepala Desa.
                    </td>
                  </tr>
                ) : (
                  topRecruiters.map((rec, idx) => (
                    <tr key={rec.name} className="h-11">
                      <td className="py-2 pr-4 font-medium text-slate-900 dark:text-slate-100">
                        <span className="mr-2 font-mono-num text-xs text-slate-400">
                          0{idx + 1}.
                        </span>
                        {rec.name}
                      </td>
                      <td className="py-2 pr-4 text-right font-mono-num text-slate-700 dark:text-slate-300">
                        {formatNumber(rec.total)}
                      </td>
                      <td className="py-2 text-right font-mono-num font-semibold text-emerald-700 dark:text-emerald-400">
                        {formatNumber(rec.pasti)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Progres Real Count Sementara
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Rekapitulasi suara masuk dari pleno TPS
              </p>
            </div>
            <Award className="h-5 w-5 text-amber-500" />
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  TPS Masuk
                </span>
                <span className="font-mono-num font-bold text-slate-900 dark:text-white">
                  {stats.enteredTpsCount} / 5 TPS
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-amber-500 transition-all"
                  style={{ width: `${(stats.enteredTpsCount / 5) * 100}%` }}
                />
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Perolehan Sementara No. Urut 01 ({CANDIDATE_NAME})
              </p>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="font-mono-num text-2xl font-bold text-blue-900 dark:text-amber-400">
                  {stats.rcPct01}%
                </span>
                <span className="font-mono-num text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {formatNumber(stats.totalRc01)} Suara Sah
                </span>
              </div>
            </div>

            {allowedMenus.includes('realcount') && (
              <button
                type="button"
                onClick={() => onNavigate('realcount')}
                className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-center text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Buka Modul Real Count Lengkap
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
