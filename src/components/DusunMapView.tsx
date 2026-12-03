import { useState } from 'react';
import { ChevronRight, MapPin, Phone, Users } from 'lucide-react';
import { DUSUN_LIST } from '../data/seedData';
import { DusunName, TeamMember, VoterRecord } from '../types';
import {
  formatNumber,
  formatWhatsAppUrl,
  getDusunMetrics,
  getDusunZoneInfo,
} from '../utils/helpers';

interface DusunMapViewProps {
  voters: VoterRecord[];
  team: TeamMember[];
}

export default function DusunMapView({ voters, team }: DusunMapViewProps) {
  const [selectedDusun, setSelectedDusun] = useState<DusunName>('Dusun Batu Nampar');

  const selectedConfig =
    DUSUN_LIST.find((d) => d.name === selectedDusun) || DUSUN_LIST[0];
  const selectedMetrics = getDusunMetrics(
    voters,
    selectedConfig.name,
    selectedConfig.targetVotes,
  );
  const selectedZone = getDusunZoneInfo(selectedMetrics.supportPct);

  const dusunVoters = voters.filter((v) => v.dusun === selectedConfig.name);
  const dusunCoordinators = team.filter((t) =>
    t.area.toLowerCase().includes(selectedConfig.name.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Peta Sebaran Suara per Dusun
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Klik kartu dusun untuk melihat daftar koordinator lapangan dan rincian pemilih terdata.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-300">
            <span className="text-emerald-700 dark:text-emerald-400">
              Zona Hijau (&ge; 60%)
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-700 dark:text-amber-400">
              Zona Kuning (40–59%)
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-rose-700 dark:text-rose-400">
              Zona Merah (&lt; 40%)
            </span>
          </div>
        </div>

        {/* Interactive Dusun Cards Grid */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {DUSUN_LIST.map((d) => {
            const metrics = getDusunMetrics(voters, d.name, d.targetVotes);
            const zone = getDusunZoneInfo(metrics.supportPct);
            const isSelected = selectedDusun === d.name;

            return (
              <button
                key={d.name}
                type="button"
                onClick={() => setSelectedDusun(d.name)}
                className={`flex flex-col justify-between rounded-xl border p-5 text-left transition-all ${
                  isSelected
                    ? 'border-blue-900 bg-slate-50 ring-2 ring-blue-900/15 dark:border-amber-500 dark:bg-slate-800/80 dark:ring-amber-500/20'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:bg-slate-800/40'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 shrink-0 text-blue-800 dark:text-amber-400" />
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {d.name}
                      </h3>
                    </div>
                    <ChevronRight
                      className={`h-4 w-4 shrink-0 transition-transform ${
                        isSelected
                          ? 'translate-x-0.5 text-blue-900 dark:text-amber-400'
                          : 'text-slate-400'
                      }`}
                    />
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {d.description}
                  </p>

                  <div className="mt-4">
                    <span
                      className={`inline-block rounded-md border px-2.5 py-1 text-xs font-semibold ${zone.badgeClass}`}
                    >
                      {zone.label}
                    </span>
                  </div>
                </div>

                <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Terdata</p>
                      <p className="mt-0.5 font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                        {formatNumber(metrics.totalTerdata)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Pasti No. 01</p>
                      <p className="mt-0.5 font-mono-num text-sm font-bold text-emerald-700 dark:text-emerald-400">
                        {formatNumber(metrics.pasti01)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Rasio Pasti</p>
                      <p className="mt-0.5 font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                        {metrics.supportPct}%
                      </p>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>Capaian Target ({formatNumber(d.targetVotes)} suara)</span>
                      <span className="font-mono-num">{metrics.targetPct}%</span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all ${zone.barClass}`}
                        style={{ width: `${Math.max(4, metrics.supportPct)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Dusun Detail Panel */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
              RINCIAN WILAYAH TERPILIH
            </p>
            <h3 className="mt-0.5 font-display text-lg font-bold text-slate-900 dark:text-white">
              {selectedConfig.name} · {selectedZone.label}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              DPT Dusun: {formatNumber(selectedConfig.dpt)} pemilih · Target Menang:{' '}
              {formatNumber(selectedConfig.targetVotes)} suara · TPS:{' '}
              {selectedConfig.defaultTps.join(', ')}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500 dark:text-slate-400">Koordinator Utama</p>
            <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
              {selectedConfig.coordinatorName}
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Coordinators in this Dusun */}
          <div className="lg:col-span-4">
            <div className="mb-3 flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-800 dark:text-amber-400" />
              <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Koordinator & Relawan Wilayah
              </h4>
            </div>
            {dusunCoordinators.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                Belum ada relawan khusus ditugaskan di dusun ini.
              </p>
            ) : (
              <div className="space-y-2.5">
                {dusunCoordinators.map((coord) => (
                  <div
                    key={coord.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-800"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {coord.name}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {coord.role} · {coord.area}
                      </p>
                    </div>
                    <a
                      href={formatWhatsAppUrl(coord.phone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 shrink-0 rounded-lg border border-slate-200 p-2 text-emerald-600 hover:bg-emerald-50 dark:border-slate-700 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
                      title={`WhatsApp ${coord.name}`}
                    >
                      <Phone className="h-3.5 w-3.5" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Voter Breakdown in this Dusun */}
          <div className="lg:col-span-8">
            <h4 className="mb-3 font-display text-sm font-bold text-slate-900 dark:text-white">
              Daftar Pemilih Terdata di {selectedConfig.name} ({dusunVoters.length})
            </h4>
            {dusunVoters.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                Belum ada pemilih terdata di dusun ini.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="pb-2.5 pr-4">Nama Lengkap</th>
                      <th className="pb-2.5 pr-4">TPS / RT-RW</th>
                      <th className="pb-2.5 pr-4">Status Dukungan</th>
                      <th className="pb-2.5">Perekrut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {dusunVoters.map((v) => (
                      <tr key={v.id} className="h-10">
                        <td className="py-2 pr-4 font-medium text-slate-900 dark:text-slate-100">
                          {v.fullName}
                        </td>
                        <td className="py-2 pr-4 font-mono-num text-xs text-slate-600 dark:text-slate-300">
                          {v.tps} · {v.rtRw}
                        </td>
                        <td className="py-2 pr-4 text-xs font-semibold">
                          <span
                            className={
                              v.status === 'Pasti Pilih No. 01'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : v.status === 'Ragu-ragu / Perlu Pendekatan'
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : v.status === 'Condong ke Lawan'
                                    ? 'text-rose-700 dark:text-rose-400'
                                    : 'text-slate-600 dark:text-slate-400'
                            }
                          >
                            {v.status}
                          </span>
                        </td>
                        <td className="py-2 text-xs text-slate-600 dark:text-slate-400">
                          {v.recruiterName}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
