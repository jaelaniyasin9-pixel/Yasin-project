import { useEffect, useMemo, useState, FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  Phone,
  Plus,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  DUSUN_LIST,
  TPS_LIST,
  getRoleLabel,
  getSuggestedTpsForDusun,
} from '../data/seedData';
import {
  AuthUser,
  DptRecord,
  DusunName,
  SupportStatus,
  TeamMember,
  TpsCode,
  VoterRecord,
} from '../types';
import {
  exportVotersToCsv,
  formatNumber,
  formatWhatsAppUrl,
  normalizeText,
  validateNik,
} from '../utils/helpers';
import ConfirmModal from './ConfirmModal';

interface VotersViewProps {
  dptList: DptRecord[];
  voters: VoterRecord[];
  team: TeamMember[];
  restrictedInputOnly?: boolean;
  currentUser?: AuthUser;
  onLookupDptByNik?: (nik: string) => Promise<DptRecord | null>;
  onCheckVoterNikTaken?: (nik: string) => Promise<boolean>;
  onAddVoter: (voter: VoterRecord) => Promise<void> | void;
  onUpdateStatus: (id: string, status: SupportStatus) => Promise<void> | void;
  onDeleteVoter: (id: string) => Promise<void> | void;
  onOpenDptMenu?: () => void;
}

const SUPPORT_OPTIONS: SupportStatus[] = [
  'Pasti Pilih No. 01',
  'Ragu-ragu / Perlu Pendekatan',
  'Belum Menentukan',
  'Condong ke Lawan',
];

export default function VotersView({
  dptList,
  voters,
  team,
  restrictedInputOnly = false,
  currentUser,
  onLookupDptByNik,
  onCheckVoterNikTaken,
  onAddVoter,
  onUpdateStatus,
  onDeleteVoter,
  onOpenDptMenu,
}: VotersViewProps) {
  // DPT Autocomplete lookup state (for Full Access only)
  const [dptSearch, setDptSearch] = useState('');

  // Form State
  const [fullName, setFullName] = useState('');
  const [nik, setNik] = useState('');
  const [phone, setPhone] = useState('');
  const [dusun, setDusun] = useState<DusunName>('Dusun Batu Nampar');
  const [rtRw, setRtRw] = useState('01/01');
  const [tps, setTps] = useState<TpsCode>('TPS 1');
  const [tpsManual, setTpsManual] = useState(false);
  const [status, setStatus] = useState<SupportStatus>('Pasti Pilih No. 01');
  const [recruiterName, setRecruiterName] = useState(
    restrictedInputOnly
      ? `${currentUser?.displayName || 'Anggota Tim'} (${currentUser ? getRoleLabel(currentUser.role) : ''})`
      : team[0]?.name || currentUser?.displayName || 'H. Muhammad Syukur',
  );
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Remote single-NIK DPT verification for restricted field operators
  const [lookedUpDpt, setLookedUpDpt] = useState<DptRecord | null>(null);
  const [lookingUpDpt, setLookingUpDpt] = useState(false);

  // Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDusun, setFilterDusun] = useState<string>('Semua');
  const [filterStatus, setFilterStatus] = useState<string>('Semua');

  // Delete Modal State
  const [deleteTarget, setDeleteTarget] = useState<VoterRecord | null>(null);

  useEffect(() => {
    if (restrictedInputOnly && currentUser) {
      setRecruiterName(`${currentUser.displayName} (${getRoleLabel(currentUser.role)})`);
    }
  }, [restrictedInputOnly, currentUser]);

  // Lookup single DPT record by exact 16-digit NIK when restrictedInputOnly is true
  useEffect(() => {
    if (!restrictedInputOnly || !onLookupDptByNik) return;
    const cleanNik = nik.replace(/\D/g, '');
    if (cleanNik.length !== 16) {
      setLookedUpDpt(null);
      return;
    }

    let cancelled = false;
    setLookingUpDpt(true);
    void onLookupDptByNik(cleanNik)
      .then((res) => {
        if (!cancelled) {
          setLookedUpDpt(res);
        }
      })
      .catch(() => {
        if (!cancelled) setLookedUpDpt(null);
      })
      .finally(() => {
        if (!cancelled) setLookingUpDpt(false);
      });

    return () => {
      cancelled = true;
    };
  }, [nik, restrictedInputOnly, onLookupDptByNik]);

  const dptNikMap = useMemo(() => {
    const map = new Map<string, DptRecord>();
    dptList.forEach((d) => map.set(d.nik, d));
    return map;
  }, [dptList]);

  const voterNikSet = useMemo(() => new Set(voters.map((v) => v.nik)), [voters]);

  const dptSuggestions = useMemo(() => {
    if (restrictedInputOnly) return [];
    const q = dptSearch.trim().toLowerCase();
    if (!q) return [];
    return dptList
      .filter(
        (d) =>
          d.fullName.toLowerCase().includes(q) ||
          d.nik.includes(q),
      )
      .slice(0, 6);
  }, [dptList, dptSearch, restrictedInputOnly]);

  const liveDptMatch = useMemo(() => {
    const cleanNik = nik.replace(/\D/g, '');
    if (restrictedInputOnly) {
      return cleanNik.length === 16 ? lookedUpDpt : null;
    }
    if (cleanNik.length === 16) {
      return dptNikMap.get(cleanNik) || null;
    }
    if (fullName.trim().length >= 3) {
      const norm = normalizeText(fullName);
      return dptList.find((d) => normalizeText(d.fullName) === norm) || null;
    }
    return null;
  }, [nik, fullName, dptNikMap, dptList, restrictedInputOnly, lookedUpDpt]);

  const handleSelectDptSuggestion = (item: DptRecord) => {
    setFullName(item.fullName);
    setNik(item.nik);
    setDusun(item.dusun);
    setRtRw(item.rtRw);
    setTps(item.tps);
    setTpsManual(true);
    setDptSearch('');
    setFormError('');
    setFormSuccess('');
  };

  const handleDusunChange = (newDusun: DusunName) => {
    setDusun(newDusun);
    if (!tpsManual) {
      setTps(getSuggestedTpsForDusun(newDusun));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');
    setFormSuccess('');

    const cleanName = fullName.trim();
    const cleanNik = nik.replace(/\D/g, '');
    const cleanPhone = phone.trim();

    if (!cleanName) {
      setFormError('Nama lengkap wajib diisi.');
      return;
    }

    const nikValidation = validateNik(cleanNik);
    if (!nikValidation.valid) {
      setFormError(nikValidation.error || 'NIK tidak valid.');
      return;
    }

    setSubmitting(true);
    try {
      // Validasi Sinkronisasi DPT Wajib
      let dptByNik: DptRecord | null | undefined = dptNikMap.get(cleanNik);
      if (restrictedInputOnly && onLookupDptByNik) {
        dptByNik = lookedUpDpt && lookedUpDpt.nik === cleanNik
          ? lookedUpDpt
          : await onLookupDptByNik(cleanNik);
      }

      if (!dptByNik) {
        if (!restrictedInputOnly) {
          const dptByName = dptList.find(
            (d) => normalizeText(d.fullName) === normalizeText(cleanName),
          );
          if (dptByName) {
            setFormError(
              `NIK tidak cocok dengan Basis Data DPT. Atas nama "${dptByName.fullName}" terdaftar dengan NIK ${dptByName.nik}.`,
            );
            return;
          }
        }
        setFormError(
          `Data ditolak: NIK ${cleanNik} tidak terdaftar dalam Basis Data DPT Desa Batu Nampar Selatan. Hubungi Admin jika ada warga yang belum masuk DPT.`,
        );
        return;
      }

      if (normalizeText(dptByNik.fullName) !== normalizeText(cleanName)) {
        setFormError(
          restrictedInputOnly
            ? `Nama tidak cocok dengan data DPT resmi untuk NIK ${cleanNik}. Periksa kembali ejaan nama lengkap sesuai KTP.`
            : `Nama tidak sinkron dengan Basis Data DPT untuk NIK ${cleanNik}. Nama resmi di DPT adalah "${dptByNik.fullName}".`,
        );
        return;
      }

      // Cek duplikasi NIK lintas tim
      if (restrictedInputOnly && onCheckVoterNikTaken) {
        const alreadyTaken = await onCheckVoterNikTaken(cleanNik);
        if (alreadyTaken) {
          setFormError(
            `NIK ${cleanNik} sudah pernah didata sebelumnya oleh tim. Duplikasi input dicegah.`,
          );
          return;
        }
      } else {
        const duplicate = voters.find((v) => v.nik === cleanNik);
        if (duplicate) {
          setFormError(
            `NIK ${cleanNik} sudah pernah didata oleh ${duplicate.recruiterName} atas nama ${duplicate.fullName} (${duplicate.dusun}). Duplikasi dicegah.`,
          );
          return;
        }
      }

      const newVoter: VoterRecord = {
        id: `v_${cleanNik}`,
        nik: cleanNik,
        fullName: dptByNik.fullName,
        phone: cleanPhone,
        dusun: restrictedInputOnly ? dptByNik.dusun : dusun,
        rtRw: rtRw.trim() || dptByNik.rtRw,
        tps: restrictedInputOnly ? dptByNik.tps : tps,
        status,
        recruiterName: recruiterName.trim() || 'Tim Pemenangan',
        createdAt: new Date().toISOString().slice(0, 10),
      };

      await onAddVoter(newVoter);
      setFullName('');
      setNik('');
      setPhone('');
      setLookedUpDpt(null);
      setFormSuccess(
        `Data pemilih "${dptByNik.fullName}" terverifikasi DPT dan berhasil disimpan ke ${newVoter.tps}.`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filteredVoters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return voters.filter((v) => {
      const matchSearch =
        !q ||
        v.fullName.toLowerCase().includes(q) ||
        v.nik.includes(q) ||
        v.recruiterName.toLowerCase().includes(q);
      const matchDusun = filterDusun === 'Semua' || v.dusun === filterDusun;
      const matchStatus = filterStatus === 'Semua' || v.status === filterStatus;
      return matchSearch && matchDusun && matchStatus;
    });
  }, [voters, searchQuery, filterDusun, filterStatus]);

  const syncedVotersCount = useMemo(
    () => (restrictedInputOnly ? voters.length : voters.filter((v) => dptNikMap.has(v.nik)).length),
    [voters, dptNikMap, restrictedInputOnly],
  );

  const statusBadgeClass = (s: SupportStatus) => {
    switch (s) {
      case 'Pasti Pilih No. 01':
        return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
      case 'Ragu-ragu / Perlu Pendekatan':
        return 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
      case 'Condong ke Lawan':
        return 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300';
      default:
        return 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
    }
  };

  return (
    <div className="space-y-6">
      {/* Form Input Pendukung */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Input Data Pendukung &amp; Pemilih
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              {restrictedInputOnly
                ? 'Mode input lapangan: masukkan Nama Lengkap & NIK 16 digit sesuai KTP/DPT. Data langsung tersimpan ke pusat.'
                : `Wajib sinkron dengan Basis Data DPT (${formatNumber(dptList.length)} data terdaftar) untuk mencegah salah input.`}
            </p>
          </div>

          {!restrictedInputOnly && (
            <div className="flex flex-wrap items-center gap-2">
              {onOpenDptMenu && (
                <button
                  type="button"
                  onClick={onOpenDptMenu}
                  className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Database className="h-3.5 w-3.5 text-blue-800 dark:text-amber-400" />
                  <span>Kelola Basis DPT</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => exportVotersToCsv(filteredVoters)}
                className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <Download className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <span>Export Excel/CSV</span>
              </button>
            </div>
          )}
        </div>

        {/* Pencarian Cepat dari Basis Data DPT (Hanya untuk Admin & Calon Kades) */}
        {!restrictedInputOnly && (
          <div className="mb-5 rounded-lg border border-blue-900/15 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <label
              htmlFor="dpt-quick-lookup"
              className="block text-xs font-bold text-slate-800 dark:text-amber-400"
            >
              Cari &amp; Pilih Nama / NIK dari Basis Data DPT (Otomatis Mengisi Form)
            </label>
            <div className="relative mt-2">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="dpt-quick-lookup"
                type="search"
                value={dptSearch}
                onChange={(e) => setDptSearch(e.target.value)}
                placeholder="Ketik minimal 2 huruf nama atau NIK pemilih dari DPT..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-blue-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-amber-500"
              />
            </div>

            {dptSearch.trim().length > 0 && (
              <div className="mt-2 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-700 dark:bg-slate-900">
                {dptSuggestions.length === 0 ? (
                  <p className="px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-400">
                    Tidak ditemukan di Basis Data DPT. Pastikan warga sudah terdaftar atau impor di
                    menu Basis Data DPT.
                  </p>
                ) : (
                  dptSuggestions.map((item) => {
                    const alreadyEntered = voterNikSet.has(item.nik);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={alreadyEntered}
                        onClick={() => handleSelectDptSuggestion(item)}
                        className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition-colors ${
                          alreadyEntered
                            ? 'cursor-not-allowed opacity-60'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {item.fullName} ({item.gender})
                          </p>
                          <p className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                            NIK {item.nik} · {item.dusun} · {item.tps}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 font-semibold ${
                            alreadyEntered
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-blue-800 dark:text-amber-400'
                          }`}
                        >
                          {alreadyEntered ? 'Sudah Didata' : 'Pilih'}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-4">
            <label
              htmlFor="voter-name"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Nama Lengkap (Harus Sesuai KTP / DPT)
            </label>
            <input
              id="voter-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Contoh: H. Syamsudin"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-800/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-amber-500"
            />
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="voter-nik"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              NIK (16 Digit Terdaftar di DPT)
            </label>
            <input
              id="voter-nik"
              type="text"
              inputMode="numeric"
              maxLength={16}
              value={nik}
              onChange={(e) => setNik(e.target.value.replace(/\D/g, ''))}
              placeholder="520302xxxxxxxxxx"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono-num text-sm text-slate-900 outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-800/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-amber-500"
            />
            <div className="mt-1 flex items-center justify-between text-[11px]">
              <span className="font-mono-num text-slate-500 dark:text-slate-400">
                Terisi: {nik.length}/16 digit
              </span>
              {nik.length === 16 && (
                lookingUpDpt ? (
                  <span className="text-slate-500 dark:text-slate-400">Memeriksa DPT...</span>
                ) : liveDptMatch ? (
                  restrictedInputOnly ? (
                    normalizeText(fullName) === normalizeText(liveDptMatch.fullName) ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" />
                        Sinkron DPT ({liveDptMatch.tps})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                        <CheckCircle2 className="h-3 w-3" />
                        NIK terdaftar di DPT
                      </span>
                    )
                  ) : (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-3 w-3" />
                      DPT: {liveDptMatch.fullName}
                    </span>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-rose-600 dark:text-rose-400">
                    <AlertCircle className="h-3 w-3" />
                    NIK tidak ada di DPT
                  </span>
                )
              )}
            </div>
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="voter-phone"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Nomor WhatsApp / HP (Opsional)
            </label>
            <input
              id="voter-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Opsional (0819xxxxxxxx)"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono-num text-sm text-slate-900 outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-800/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-amber-500"
            />
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="voter-dusun"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Dusun
            </label>
            <select
              id="voter-dusun"
              value={dusun}
              onChange={(e) => handleDusunChange(e.target.value as DusunName)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-800/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-amber-500"
            >
              {DUSUN_LIST.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="voter-rtrw"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              RT / RW
            </label>
            <input
              id="voter-rtrw"
              type="text"
              value={rtRw}
              onChange={(e) => setRtRw(e.target.value)}
              placeholder="01/01"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono-num text-sm text-slate-900 outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-800/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-amber-500"
            />
          </div>

          <div className="md:col-span-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="voter-tps"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                TPS
              </label>
              <button
                type="button"
                onClick={() => {
                  const next = !tpsManual;
                  setTpsManual(next);
                  if (!next) setTps(getSuggestedTpsForDusun(dusun));
                }}
                className="text-[11px] font-medium text-blue-800 hover:underline dark:text-amber-400"
              >
                {tpsManual ? 'Manual' : 'Otomatis'}
              </button>
            </div>
            <select
              id="voter-tps"
              value={tps}
              onChange={(e) => {
                setTpsManual(true);
                setTps(e.target.value as TpsCode);
              }}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-800/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-amber-500"
            >
              {TPS_LIST.map((t) => (
                <option key={t.code} value={t.code}>
                  {t.code}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="voter-status"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Status Dukungan
            </label>
            <select
              id="voter-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as SupportStatus)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-800/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-amber-500"
            >
              {SUPPORT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="voter-recruiter"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Perekrut / Relawan
            </label>
            {restrictedInputOnly ? (
              <input
                id="voter-recruiter"
                type="text"
                readOnly
                value={recruiterName}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              />
            ) : (
              <select
                id="voter-recruiter"
                value={recruiterName}
                onChange={(e) => setRecruiterName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-800/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-amber-500"
              >
                {team.map((member) => (
                  <option key={member.id} value={member.name}>
                    {member.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {(formError || formSuccess) && (
            <div className="md:col-span-12">
              {formError && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300">
                  {formError}
                </p>
              )}
              {formSuccess && (
                <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/50 dark:text-emerald-300">
                  {formSuccess}
                </p>
              )}
            </div>
          )}

          <div className="flex justify-end md:col-span-12">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-900 disabled:opacity-60 dark:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-500"
            >
              <UserPlus className="h-4 w-4" />
              <span>{submitting ? 'Menyimpan...' : 'Simpan Data Pemilih'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Tabel Data Pemilih: Full Data untuk Admin/Calon Kades, Riwayat Sendiri untuk Petugas Lapangan */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {restrictedInputOnly ? 'Riwayat Inputan Anda Sendiri' : 'Daftar Pemilih Terdata'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {restrictedInputOnly
                ? `Menampilkan ${formatNumber(filteredVoters.length)} data yang Anda input (data tim lain disembunyikan).`
                : (
                  <>
                    Menampilkan {formatNumber(filteredVoters.length)} dari {formatNumber(voters.length)} data ·{' '}
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {formatNumber(syncedVotersCount)} sinkron DPT
                    </span>
                  </>
                )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama atau NIK..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-blue-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-amber-500"
              />
            </div>

            <select
              value={filterDusun}
              onChange={(e) => setFilterDusun(e.target.value)}
              aria-label="Filter Dusun"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="Semua">Semua Dusun</option>
              {DUSUN_LIST.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              aria-label="Filter Status Dukungan"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="Semua">Semua Status</option>
              {SUPPORT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredVoters.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 py-12 text-center dark:border-slate-700">
            <Plus className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">
              {restrictedInputOnly
                ? 'Belum ada data pemilih yang Anda input.'
                : 'Tidak ada data pemilih yang cocok dengan filter.'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Tambahkan pemilih baru melalui formulir di atas.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-3 pr-4">Pemilih &amp; NIK</th>
                  <th className="py-3 pr-4">Wilayah &amp; TPS</th>
                  <th className="py-3 pr-4">Perekrut &amp; DPT</th>
                  <th className="py-3 pr-4">Ubah Status Cepat</th>
                  <th className="py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredVoters.map((v) => {
                  const isInDpt = restrictedInputOnly ? true : dptNikMap.has(v.nik);
                  return (
                    <tr
                      key={v.id}
                      className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {v.fullName}
                        </p>
                        <p className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                          NIK {v.nik}
                        </p>
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {v.dusun}
                        </p>
                        <p className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                          {v.tps} · RT/RW {v.rtRw}
                        </p>
                      </td>
                      <td className="py-3 pr-4 text-slate-700 dark:text-slate-300">
                        <p>{v.recruiterName}</p>
                        <p className="text-xs">
                          {isInDpt ? (
                            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                              Sinkron DPT
                            </span>
                          ) : (
                            <span className="font-semibold text-rose-600 dark:text-rose-400">
                              Tidak di DPT
                            </span>
                          )}
                        </p>
                      </td>
                      <td className="py-3 pr-4">
                        <select
                          value={v.status}
                          onChange={(e) =>
                            void onUpdateStatus(v.id, e.target.value as SupportStatus)
                          }
                          aria-label={`Ubah status ${v.fullName}`}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold outline-none ${statusBadgeClass(
                            v.status,
                          )}`}
                        >
                          {SUPPORT_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {v.phone.trim() && (
                            <a
                              href={formatWhatsAppUrl(v.phone)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-lg border border-slate-200 p-2 text-emerald-600 transition-colors hover:bg-emerald-50 dark:border-slate-700 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
                              title={`Hubungi ${v.fullName} via WhatsApp`}
                            >
                              <Phone className="h-4 w-4" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(v)}
                            className="rounded-lg border border-slate-200 p-2 text-rose-600 transition-colors hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
                            title={`Hapus data ${v.fullName}`}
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
        )}
      </section>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Data Pemilih"
        description={
          deleteTarget
            ? `Apakah Anda yakin ingin menghapus data atas nama ${deleteTarget.fullName} (NIK ${deleteTarget.nik})?`
            : ''
        }
        confirmLabel="Ya, Hapus Data"
        variant="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            void onDeleteVoter(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
