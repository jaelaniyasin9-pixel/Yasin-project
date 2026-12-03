import { DptRecord, DusunName, TpsCode, VoterRecord } from '../types';
import { DUSUN_LIST, TPS_LIST } from '../data/seedData';

export function formatNumber(num: number): string {
  return new Intl.NumberFormat('id-ID').format(num);
}

export function normalizeText(str: string): string {
  return str.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function formatWhatsAppUrl(phone: string, message?: string): string {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.startsWith('0')
    ? `62${digits.slice(1)}`
    : digits.startsWith('62')
      ? digits
      : `62${digits}`;
  const base = `https://wa.me/${normalized}`;
  if (message) {
    return `${base}?text=${encodeURIComponent(message)}`;
  }
  return base;
}

export function validateNik(nik: string): { valid: boolean; error?: string } {
  const trimmed = nik.trim();
  if (!/^\d{16}$/.test(trimmed)) {
    return {
      valid: false,
      error: `NIK harus tepat 16 digit angka (saat ini ${trimmed.length} digit).`,
    };
  }
  return { valid: true };
}

function escapeCsvCell(val: string | number): string {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportVotersToCsv(voters: VoterRecord[], filename = 'data-pemilih-heri-iskandar-01.csv'): void {
  const headers = [
    'No',
    'NIK',
    'Nama Lengkap',
    'No. WhatsApp / HP',
    'Dusun',
    'RT/RW',
    'TPS',
    'Status Dukungan',
    'Koordinator / Perekrut',
    'Tanggal Input',
  ];

  const rows = voters.map((v, idx) => [
    idx + 1,
    `'${v.nik}`, // prefix apostrophe so Excel preserves 16-digit NIK without scientific notation
    v.fullName,
    v.phone,
    v.dusun,
    v.rtRw,
    v.tps,
    v.status,
    v.recruiterName,
    v.createdAt,
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
      .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadDptTemplateCsv(): void {
  const headers = ['NIK', 'Nama Lengkap', 'L/P', 'Dusun', 'RT/RW', 'TPS'];
  const sampleRows = [
    ["'5203021405850001", 'Lalu Ahmad Yani', 'L', 'Dusun Batu Nampar Selatan', '01/01', 'TPS 1'],
    ["'5203025508900002", 'Baiq Sri Wahyuni', 'P', 'Dusun Batu Nampar', '02/01', 'TPS 2'],
    ["'5203022103820003", 'Mustofa Kamil', 'L', 'Dusun Temayang', '01/02', 'TPS 4'],
  ];

  const csvContent =
    '\uFEFF' +
    [headers, ...sampleRows]
      .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
      .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'template-impor-dpt-batu-nampar-selatan.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportDptToCsv(dptList: DptRecord[], voters: VoterRecord[]): void {
  const voterNikSet = new Set(voters.map((v) => v.nik));
  const headers = ['No', 'NIK', 'Nama Lengkap', 'L/P', 'Dusun', 'RT/RW', 'TPS', 'Status Pendataan Tim'];
  const rows = dptList.map((d, idx) => [
    idx + 1,
    `'${d.nik}`,
    d.fullName,
    d.gender,
    d.dusun,
    d.rtRw,
    d.tps,
    voterNikSet.has(d.nik) ? 'Sudah Terdata Tim' : 'Belum Terdata',
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
      .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'basis-data-dpt-batu-nampar-selatan.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function matchDusun(input: string): DusunName {
  const norm = normalizeText(input);
  if (norm.includes('selatan')) return 'Dusun Batu Nampar Selatan';
  if (norm.includes('temayang')) return 'Dusun Temayang';
  if (norm.includes('batu nampar')) return 'Dusun Batu Nampar';
  return 'Dusun Batu Nampar';
}

function matchTps(input: string): TpsCode {
  const num = parseInt(input.replace(/\D/g, ''), 10);
  const candidate = `TPS ${num}` as TpsCode;
  const found = TPS_LIST.find((t) => t.code === candidate);
  return found ? found.code : 'TPS 1';
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseDptText(rawText: string): { valid: DptRecord[]; errors: string[] } {
  const lines = rawText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { valid: [], errors: ['Tidak ada baris data yang ditemukan.'] };
  }

  // Detect delimiter from first line
  const first = lines[0];
  const delimiter = first.includes('\t')
    ? '\t'
    : first.includes(';')
      ? ';'
      : ',';

  const valid: DptRecord[] = [];
  const errors: string[] = [];
  const seenNiks = new Set<string>();

  lines.forEach((line, idx) => {
    const cols = splitCsvLine(line, delimiter).map((c) =>
      c.replace(/^'+/, '').trim(),
    );

    // Skip header line if detected
    if (
      idx === 0 &&
      (cols.some((c) => /^nik$/i.test(c)) ||
        cols.some((c) => /nama/i.test(c) && !/^\d{16}$/.test(cols[0]?.replace(/\D/g, '') || '')))
    ) {
      return;
    }

    // Support both formats:
    // Format A (6 cols): NIK, Nama, L/P, Dusun, RT/RW, TPS
    // Format B (5 cols): NIK, Nama, Dusun, RT/RW, TPS
    // Format C (with leading No col): No, NIK, Nama, ...
    let offset = 0;
    if (cols[0] && /^\d{1,4}$/.test(cols[0]) && cols[1] && /^\d{16}$/.test(cols[1].replace(/\D/g, ''))) {
      offset = 1;
    }

    const rawNik = (cols[offset] || '').replace(/\D/g, '');
    const rawName = (cols[offset + 1] || '').trim();

    if (!/^\d{16}$/.test(rawNik)) {
      errors.push(`Baris ${idx + 1}: NIK "${cols[offset] || '-'}" tidak valid (harus 16 digit).`);
      return;
    }
    if (!rawName) {
      errors.push(`Baris ${idx + 1}: Nama lengkap untuk NIK ${rawNik} kosong.`);
      return;
    }
    if (seenNiks.has(rawNik)) {
      errors.push(`Baris ${idx + 1}: NIK ${rawNik} ganda di dalam file impor.`);
      return;
    }

    let gender: 'L' | 'P' = 'L';
    let dusunCol = cols[offset + 2] || '';
    let rtRwCol = cols[offset + 3] || '01/01';
    let tpsCol = cols[offset + 4] || 'TPS 1';

    if (/^[lp]$/i.test(cols[offset + 2] || '')) {
      gender = (cols[offset + 2] || 'L').toUpperCase() === 'P' ? 'P' : 'L';
      dusunCol = cols[offset + 3] || '';
      rtRwCol = cols[offset + 4] || '01/01';
      tpsCol = cols[offset + 5] || 'TPS 1';
    }

    seenNiks.add(rawNik);
    valid.push({
      id: `dpt-${Date.now()}-${idx}`,
      nik: rawNik,
      fullName: rawName,
      gender,
      dusun: matchDusun(dusunCol),
      rtRw: rtRwCol || '01/01',
      tps: matchTps(tpsCol),
    });
  });

  return { valid, errors };
}

/**
 * Computes realistic baseline + newly entered voters per Dusun so that
 * initial charts/maps look rich and dynamic while strictly reflecting user inputs!
 */
export function getDusunZoneInfo(percentage: number): {
  label: string;
  zoneTitle: string;
  badgeClass: string;
  barClass: string;
} {
  if (percentage >= 60) {
    return {
      label: 'Zona Hijau · Basis Kuat',
      zoneTitle: 'Basis Kuat (>= 60%)',
      badgeClass:
        'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/60 dark:border-emerald-800',
      barClass: 'bg-emerald-600 dark:bg-emerald-500',
    };
  }
  if (percentage >= 40) {
    return {
      label: 'Zona Kuning · Berimbang',
      zoneTitle: 'Berimbang (40–59%)',
      badgeClass:
        'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/60 dark:border-amber-800',
      barClass: 'bg-amber-500 dark:bg-amber-400',
    };
  }
  return {
    label: 'Zona Merah · Perlu Penguatan',
    zoneTitle: 'Perlu Penguatan (< 40%)',
    badgeClass:
      'text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-300 dark:bg-rose-950/60 dark:border-rose-800',
    barClass: 'bg-rose-600 dark:bg-rose-500',
  };
}

export function getDusunMetrics(voters: VoterRecord[], dusunName: DusunName, targetVotes: number) {
  const dusunVoters = voters.filter((v) => v.dusun === dusunName);
  const totalTerdata = dusunVoters.length;
  const pasti01 = dusunVoters.filter((v) => v.status === 'Pasti Pilih No. 01').length;
  const ragu = dusunVoters.filter((v) => v.status === 'Ragu-ragu / Perlu Pendekatan').length;
  const lawan = dusunVoters.filter((v) => v.status === 'Condong ke Lawan').length;
  const belum = dusunVoters.filter((v) => v.status === 'Belum Menentukan').length;

  // Percentage of surveyed/terdata voters who are Pasti No. 01
  const supportPct = totalTerdata > 0 ? Math.round((pasti01 / totalTerdata) * 100) : 0;
  const targetPct = targetVotes > 0 ? Math.min(100, Math.round((pasti01 / targetVotes) * 100)) : 0;

  return {
    totalTerdata,
    pasti01,
    ragu,
    lawan,
    belum,
    supportPct,
    targetPct,
  };
}
