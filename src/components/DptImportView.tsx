import { useMemo, useRef, useState, FormEvent, ChangeEvent } from 'react';
import {
  CheckCircle2,
  ClipboardPaste,
  Database,
  Download,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { DUSUN_LIST, TPS_LIST, getSuggestedTpsForDusun } from '../data/seedData';
import { DptRecord, DusunName, TpsCode, VoterRecord } from '../types';
import {
  downloadDptTemplateCsv,
  exportDptToCsv,
  formatNumber,
  parseDptText,
  validateNik,
} from '../utils/helpers';
import ConfirmModal from './ConfirmModal';

interface DptImportViewProps {
  dptList: DptRecord[];
  voters: VoterRecord[];
  onImportDpt: (
    records: DptRecord[],
    mode: 'merge' | 'replace',
  ) => Promise<{ added: number; skipped: number }>;
  onAddSingleDpt: (record: DptRecord) => Promise<void> | void;
  onDeleteDpt: (id: string) => Promise<void> | void;
}

type ImportTab = 'file' | 'paste' | 'manual';

export default function DptImportView({
  dptList,
  voters,
  onImportDpt,
  onAddSingleDpt,
  onDeleteDpt,
}: DptImportViewProps) {
  const [activeTab, setActiveTab] = useState<ImportTab>('file');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [pasteText, setPasteText] = useState('');
  const [previewRecords, setPreviewRecords] = useState<DptRecord[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [feedback, setFeedback] = useState('');
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Manual single entry state
  const [mNik, setMNik] = useState('');
  const [mName, setMName] = useState('');
  const [mGender, setMGender] = useState<'L' | 'P'>('L');
  const [mDusun, setMDusun] = useState<DusunName>('Dusun Batu Nampar');
  const [mRtRw, setMRtRw] = useState('01/01');
  const [mTps, setMTps] = useState<TpsCode>('TPS 1');
  const [manualError, setManualError] = useState('');

  // Table Filters
  const [search, setSearch] = useState('');
  const [filterDusun, setFilterDusun] = useState('Semua');
  const [filterSync, setFilterSync] = useState<'Semua' | 'Terdata' | 'Belum'>('Semua');

  // Confirm modals
  const [replaceConfirmOpen, setReplaceConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DptRecord | null>(null);

  const syncedNikSet = useMemo(() => new Set(voters.map((v) => v.nik)), [voters]);

  const syncStats = useMemo(() => {
    const syncedCount = dptList.filter((d) => syncedNikSet.has(d.nik)).length;
    const unsyncedCount = dptList.length - syncedCount;
    const syncPct = dptList.length > 0 ? Math.round((syncedCount / dptList.length) * 100) : 0;
    return { syncedCount, unsyncedCount, syncPct };
  }, [dptList, syncedNikSet]);

  const filteredDpt = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dptList.filter((d) => {
      const matchQ = !q || d.fullName.toLowerCase().includes(q) || d.nik.includes(q);
      const matchDusun = filterDusun === 'Semua' || d.dusun === filterDusun;
      const isSynced = syncedNikSet.has(d.nik);
      const matchSync =
        filterSync === 'Semua' ||
        (filterSync === 'Terdata' && isSynced) ||
        (filterSync === 'Belum' && !isSynced);
      return matchQ && matchDusun && matchSync;
    });
  }, [dptList, search, filterDusun, filterSync, syncedNikSet]);

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback('');

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || '');
      const { valid, errors } = parseDptText(text);
      setPreviewRecords(valid);
      setParseErrors(errors);
    };
    reader.readAsText(file);
  };

  const handleParsePaste = () => {
    setFeedback('');
    const { valid, errors } = parseDptText(pasteText);
    setPreviewRecords(valid);
    setParseErrors(errors);
  };

  const executeImport = async () => {
    if (previewRecords.length === 0 || importing) return;
    setImporting(true);
    try {
      const result = await onImportDpt(previewRecords, importMode);
      setFeedback(
        importMode === 'replace'
          ? `Basis data DPT diperbarui di cloud dengan ${formatNumber(result.added)} pemilih.`
          : `Impor selesai: ${formatNumber(result.added)} data DPT baru ditambahkan ke cloud, ${formatNumber(result.skipped)} NIK duplikat dilewati.`,
      );
      setPreviewRecords([]);
      setParseErrors([]);
      setPasteText('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } finally {
      setImporting(false);
      setReplaceConfirmOpen(false);
    }
  };

  const handleConfirmImportClick = () => {
    if (previewRecords.length === 0) return;
    if (importMode === 'replace') {
      setReplaceConfirmOpen(true);
    } else {
      void executeImport();
    }
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    setManualError('');
    setFeedback('');
    const cleanNik = mNik.replace(/\D/g, '');
    const cleanName = mName.trim();

    const check = validateNik(cleanNik);
    if (!check.valid) {
      setManualError(check.error || 'NIK tidak valid.');
      return;
    }
    if (!cleanName) {
      setManualError('Nama lengkap wajib diisi.');
      return;
    }
    if (dptList.some((d) => d.nik === cleanNik)) {
      setManualError(`NIK ${cleanNik} sudah terdaftar di Basis Data DPT.`);
      return;
    }

    onAddSingleDpt({
      id: `dpt-${Date.now()}`,
      nik: cleanNik,
      fullName: cleanName,
      gender: mGender,
      dusun: mDusun,
      rtRw: mRtRw.trim() || '01/01',
      tps: mTps,
    });
    setMNik('');
    setMName('');
    setFeedback(`Data DPT "${cleanName}" (NIK ${cleanNik}) berhasil ditambahkan.`);
  };

  return (
    <div className="space-y-6">
      {/* KPI Sinkronisasi DPT */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Basis Data DPT Terimpor
            </span>
            <Database className="h-4 w-4 text-blue-800 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {formatNumber(dptList.length)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Referensi validasi input tim
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Sudah Terdata Tim (Sinkron)
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-bold text-emerald-700 dark:text-emerald-400">
            {formatNumber(syncStats.syncedCount)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {syncStats.syncPct}% dari DPT yang tersedia
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Belum Terdata Tim
            </span>
            <FileSpreadsheet className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {formatNumber(syncStats.unsyncedCount)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Siap disisir oleh relawan lapangan
          </p>
        </div>
      </section>

      {/* Panel Impor DPT */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Impor Basis Data DPT Desa Batu Nampar Selatan
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Semua input pemilih dari tim akan divalidasi dan disinkronkan terhadap daftar DPT di sini.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={downloadDptTemplateCsv}
              className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              <span>Unduh Template CSV DPT</span>
            </button>

            <button
              type="button"
              onClick={() => exportDptToCsv(dptList, voters)}
              className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-blue-800 dark:text-blue-400" />
              <span>Export Basis DPT</span>
            </button>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab('file')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'file'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-amber-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload File CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('paste')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'paste'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-amber-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              <span>Tempel dari Excel</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('manual')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'manual'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-amber-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah 1 DPT Manual</span>
            </button>
          </div>

          {activeTab !== 'manual' && (
            <div className="flex items-center gap-2 text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-300">
                Mode Impor:
              </span>
              <select
                value={importMode}
                onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
                aria-label="Mode Impor DPT"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="merge">Gabungkan / Tambah Data Baru</option>
                <option value="replace">Ganti Seluruh Basis Data DPT</option>
              </select>
            </div>
          )}
        </div>

        {/* Tab 1: Upload CSV */}
        {activeTab === 'file' && (
          <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center dark:border-slate-700 dark:bg-slate-950/50">
            <Upload className="mx-auto h-8 w-8 text-blue-800 dark:text-amber-400" />
            <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
              Pilih File CSV / TXT Data DPT
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Format kolom: <span className="font-mono-num">NIK, Nama Lengkap, L/P, Dusun, RT/RW, TPS</span> (mendukung pemisah koma, titik koma, atau tab).
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.txt,.tsv"
              onChange={handleFileUpload}
              className="mx-auto mt-4 block w-full max-w-xs cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:file:bg-amber-600 dark:file:text-slate-950"
            />
          </div>
        )}

        {/* Tab 2: Paste from Excel */}
        {activeTab === 'paste' && (
          <div className="mt-5 space-y-3">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Salin baris dari Microsoft Excel atau Google Sheets lalu tempel di bawah (urutan kolom:{' '}
              <span className="font-mono-num font-semibold">
                NIK, Nama Lengkap, L/P, Dusun, RT/RW, TPS
              </span>
              ):
            </p>
            <textarea
              rows={5}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={`5203021405850001\tLalu Ahmad Yani\tL\tDusun Batu Nampar Selatan\t01/01\tTPS 1\n5203025508900002\tBaiq Sri Wahyuni\tP\tDusun Temayang\t02/01\tTPS 4`}
              className="w-full rounded-lg border border-slate-300 bg-white p-3 font-mono-num text-xs text-slate-900 outline-none focus:border-blue-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-amber-500"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleParsePaste}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-900 dark:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-500"
              >
                Periksa Data Tempel
              </button>
            </div>
          </div>
        )}

        {/* Tab 3: Manual Single DPT Entry */}
        {activeTab === 'manual' && (
          <form onSubmit={handleManualSubmit} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                NIK (16 Digit)
              </label>
              <input
                type="text"
                maxLength={16}
                inputMode="numeric"
                value={mNik}
                onChange={(e) => setMNik(e.target.value.replace(/\D/g, ''))}
                placeholder="520302xxxxxxxxxx"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono-num text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nama Lengkap Sesuai DPT
              </label>
              <input
                type="text"
                value={mName}
                onChange={(e) => setMName(e.target.value)}
                placeholder="Nama lengkap"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="md:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                L/P
              </label>
              <select
                value={mGender}
                onChange={(e) => setMGender(e.target.value as 'L' | 'P')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="L">L</option>
                <option value="P">P</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Dusun
              </label>
              <select
                value={mDusun}
                onChange={(e) => {
                  const val = e.target.value as DusunName;
                  setMDusun(val);
                  setMTps(getSuggestedTpsForDusun(val));
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {DUSUN_LIST.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                RT/RW
              </label>
              <input
                type="text"
                value={mRtRw}
                onChange={(e) => setMRtRw(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono-num text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                TPS
              </label>
              <select
                value={mTps}
                onChange={(e) => setMTps(e.target.value as TpsCode)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {TPS_LIST.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.code}
                  </option>
                ))}
              </select>
            </div>

            {manualError && (
              <div className="md:col-span-12">
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
                  {manualError}
                </p>
              </div>
            )}

            <div className="flex justify-end md:col-span-12">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-900 dark:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-500"
              >
                <Plus className="h-4 w-4" />
                <span>Tambah ke Basis DPT</span>
              </button>
            </div>
          </form>
        )}

        {/* Parse Errors or Preview */}
        {parseErrors.length > 0 && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            <p className="font-bold">Catatan Validasi Baris ({parseErrors.length}):</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              {parseErrors.slice(0, 5).map((err, i) => (
                <li key={i}>{err}</li>
              ))}
              {parseErrors.length > 5 && (
                <li>...dan {parseErrors.length - 5} baris lainnya.</li>
              )}
            </ul>
          </div>
        )}

        {previewRecords.length > 0 && (
          <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50/70 p-4 dark:border-amber-700/60 dark:bg-amber-950/30">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  Pratinjau Impor: {formatNumber(previewRecords.length)} data DPT valid siap dimasukkan
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Mode: {importMode === 'replace' ? 'Ganti seluruh DPT saat ini' : 'Gabungkan ke DPT yang ada'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewRecords([]);
                    setParseErrors([]);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={importing}
                  onClick={handleConfirmImportClick}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-900 disabled:opacity-60 dark:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-500"
                >
                  {importing
                    ? 'Menyimpan ke Cloud...'
                    : `Terapkan Impor (${formatNumber(previewRecords.length)} Data)`}
                </button>
              </div>
            </div>
          </div>
        )}

        {feedback && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
            {feedback}
          </div>
        )}
      </section>

      {/* Tabel Master DPT */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Daftar Pemilih Tetap (Basis Data DPT)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Menampilkan {formatNumber(filteredDpt.length)} dari {formatNumber(dptList.length)} data DPT
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama atau NIK di DPT..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <select
              value={filterDusun}
              onChange={(e) => setFilterDusun(e.target.value)}
              aria-label="Filter Dusun DPT"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="Semua">Semua Dusun</option>
              {DUSUN_LIST.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>

            <select
              value={filterSync}
              onChange={(e) => setFilterSync(e.target.value as 'Semua' | 'Terdata' | 'Belum')}
              aria-label="Filter Status Sinkronisasi"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="Semua">Semua Status Tim</option>
              <option value="Terdata">Sudah Terdata Tim</option>
              <option value="Belum">Belum Terdata Tim</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-3 pr-4">Nama Lengkap & NIK</th>
                <th className="py-3 pr-4">L/P</th>
                <th className="py-3 pr-4">Dusun · TPS</th>
                <th className="py-3 pr-4">Sinkronisasi Tim</th>
                <th className="py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredDpt.map((d) => {
                const isSynced = syncedNikSet.has(d.nik);
                return (
                  <tr key={d.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pr-4">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {d.fullName}
                      </p>
                      <p className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                        NIK {d.nik}
                      </p>
                    </td>
                    <td className="py-2.5 pr-4 font-mono-num text-xs text-slate-700 dark:text-slate-300">
                      {d.gender}
                    </td>
                    <td className="py-2.5 pr-4">
                      <p className="text-slate-800 dark:text-slate-200">{d.dusun}</p>
                      <p className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                        {d.tps} · RT/RW {d.rtRw}
                      </p>
                    </td>
                    <td className="py-2.5 pr-4 text-xs font-semibold">
                      {isSynced ? (
                        <span className="text-emerald-700 dark:text-emerald-400">
                          Sudah Terdata Tim
                        </span>
                      ) : (
                        <span className="text-slate-500 dark:text-slate-400">
                          Belum Terdata
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(d)}
                        className="rounded-lg border border-slate-200 p-1.5 text-rose-600 transition-colors hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
                        title={`Hapus ${d.fullName} dari DPT`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmModal
        open={replaceConfirmOpen}
        title="Ganti Seluruh Basis Data DPT"
        description={`Anda memilih mode ganti seluruh DPT dengan ${formatNumber(previewRecords.length)} data baru. Data DPT lama akan digantikan seluruhnya. Lanjutkan?`}
        confirmLabel="Ya, Ganti Basis DPT"
        variant="danger"
        onCancel={() => setReplaceConfirmOpen(false)}
        onConfirm={() => {
          void executeImport();
        }}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Data dari Basis DPT"
        description={
          deleteTarget
            ? `Hapus ${deleteTarget.fullName} (NIK ${deleteTarget.nik}) dari Basis Data DPT?`
            : ''
        }
        confirmLabel="Ya, Hapus"
        variant="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteDpt(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
