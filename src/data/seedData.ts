import {
  AuthUser,
  CampaignState,
  DptRecord,
  DusunConfig,
  DusunName,
  MenuId,
  TpsCode,
  TpsConfig,
  UserRole,
} from '../types';

export const CANDIDATE_NAME = 'Heri Iskandar';
export const CANDIDATE_NUMBER = '01';
export const VILLAGE_NAME = 'Desa Batu Nampar Selatan';

export const BOOTSTRAP_ADMIN_EMAIL = 'jaelaniyasin9@gmail.com';

export const CANDIDATE_PORTRAIT_URL =
  '/assets/aistudio/Potret_Pria_Berudeng_di_Latar_Merah_ac19015c.png';
export const CANDIDATE_PORTAL_POSTER_URL =
  '/assets/aistudio/Poster_Kampanye_Merah_Putih_Heri_Iskandar_df71bb70.png';
export const VILLAGE_BANNER_URL =
  '/src/assets/images/desa_batu_nampar_banner_1796132356131.jpg';

export const ROLE_ALLOWED_MENUS: Record<UserRole, MenuId[]> = {
  admin: ['dashboard', 'dpt', 'pemilih', 'dusun', 'tps', 'tim', 'saksi', 'realcount', 'pengguna'],
  calon_kades: ['dashboard', 'dpt', 'pemilih', 'dusun', 'tps', 'tim', 'saksi', 'realcount'],
  tim_pemenangan: ['pemilih'],
  kordus: ['pemilih'],
  koordinator_tps: ['pemilih'],
  saksi: ['pemilih'],
  relawan: ['pemilih'],
  pending: [],
};

export function isFullAccessRole(role: UserRole): boolean {
  return role === 'admin' || role === 'calon_kades';
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'admin':
      return 'Admin Utama';
    case 'calon_kades':
      return 'Calon Kepala Desa';
    case 'tim_pemenangan':
      return 'Tim Pemenangan';
    case 'kordus':
      return 'Koordinator Dusun (Kordus)';
    case 'koordinator_tps':
      return 'Koordinator TPS';
    case 'saksi':
      return 'Saksi';
    case 'relawan':
      return 'Relawan Door-to-Door';
    default:
      return 'Menunggu Persetujuan';
  }
}

export const DUSUN_LIST: DusunConfig[] = [
  {
    name: 'Dusun Batu Nampar',
    dpt: 940,
    targetVotes: 520,
    defaultTps: ['TPS 2'],
    coordinatorName: 'Suherman, S.Pd',
    description: 'Wilayah Dusun Batu Nampar dan kawasan sekitar Perempatan Depan TPI.',
  },
  {
    name: 'Dusun Batu Nampar Selatan',
    dpt: 960,
    targetVotes: 530,
    defaultTps: ['TPS 1', 'TPS 3'],
    coordinatorName: 'Baiq Hartini',
    description: 'Wilayah pusat Desa Batu Nampar Selatan (Lapangan & Depan Kuburan Batu Nampar Selatan).',
  },
  {
    name: 'Dusun Temayang',
    dpt: 840,
    targetVotes: 450,
    defaultTps: ['TPS 4', 'TPS 5'],
    coordinatorName: 'Lalu Saeful Bahri',
    description: 'Wilayah Dusun Temayang meliputi Perempatan Temayang hingga Parak Ambat.',
  },
];

export const TPS_LIST: TpsConfig[] = [
  {
    code: 'TPS 1',
    location: 'Lapangan Batu Nampar Selatan',
    dusun: 'Dusun Batu Nampar Selatan',
    dpt: 510,
    targetWin: 280,
  },
  {
    code: 'TPS 2',
    location: 'Perempatan Depan TPI',
    dusun: 'Dusun Batu Nampar',
    dpt: 560,
    targetWin: 310,
  },
  {
    code: 'TPS 3',
    location: 'Depan Kuburan Batu Nampar Selatan',
    dusun: 'Dusun Batu Nampar Selatan',
    dpt: 530,
    targetWin: 290,
  },
  {
    code: 'TPS 4',
    location: 'Perempatan Temayang',
    dusun: 'Dusun Temayang',
    dpt: 580,
    targetWin: 315,
  },
  {
    code: 'TPS 5',
    location: 'Parak Ambat',
    dusun: 'Dusun Temayang',
    dpt: 560,
    targetWin: 305,
  },
];

export const TOTAL_DPT = DUSUN_LIST.reduce((acc, d) => acc + d.dpt, 0); // 2,740
export const TARGET_KEMENANGAN = 1500; // ~54.7% from 2,740 DPT

export function getSuggestedTpsForDusun(dusun: DusunName): TpsCode {
  const found = DUSUN_LIST.find((d) => d.name === dusun);
  return found ? found.defaultTps[0] : 'TPS 1';
}

export const INITIAL_DPT_EXTRA: DptRecord[] = [
  { id: 'dpt-43', nik: '5203021001800043', fullName: 'H. Syamsudin', gender: 'L', dusun: 'Dusun Batu Nampar Selatan', rtRw: '01/01', tps: 'TPS 1' },
  { id: 'dpt-44', nik: '5203024804830044', fullName: 'Siti Hajar', gender: 'P', dusun: 'Dusun Batu Nampar Selatan', rtRw: '02/01', tps: 'TPS 1' },
  { id: 'dpt-45', nik: '5203021506900045', fullName: 'Lalu Muhammad Ridwan', gender: 'L', dusun: 'Dusun Batu Nampar', rtRw: '03/02', tps: 'TPS 2' },
  { id: 'dpt-46', nik: '5203025211930046', fullName: 'Baiq Nurul Hidayah', gender: 'P', dusun: 'Dusun Batu Nampar', rtRw: '04/02', tps: 'TPS 2' },
  { id: 'dpt-47', nik: '5203021902780047', fullName: 'Mahmudin', gender: 'L', dusun: 'Dusun Batu Nampar Selatan', rtRw: '01/01', tps: 'TPS 3' },
  { id: 'dpt-48', nik: '5203026105860048', fullName: 'Ratna Sari', gender: 'P', dusun: 'Dusun Batu Nampar Selatan', rtRw: '02/01', tps: 'TPS 3' },
  { id: 'dpt-49', nik: '5203020708940049', fullName: 'Rendra Pratama', gender: 'L', dusun: 'Dusun Batu Nampar', rtRw: '03/02', tps: 'TPS 2' },
  { id: 'dpt-50', nik: '5203024912880050', fullName: 'Yuliana Safitri', gender: 'P', dusun: 'Dusun Batu Nampar Selatan', rtRw: '04/02', tps: 'TPS 3' },
  { id: 'dpt-51', nik: '5203021103760051', fullName: 'Abdul Karim', gender: 'L', dusun: 'Dusun Temayang', rtRw: '01/01', tps: 'TPS 4' },
  { id: 'dpt-52', nik: '5203025507810052', fullName: 'Suhartini', gender: 'P', dusun: 'Dusun Temayang', rtRw: '02/01', tps: 'TPS 4' },
  { id: 'dpt-53', nik: '5203022209910053', fullName: 'Muhammad Rizal', gender: 'L', dusun: 'Dusun Temayang', rtRw: '03/02', tps: 'TPS 4' },
  { id: 'dpt-54', nik: '5203026401950054', fullName: 'Nadia Kusuma', gender: 'P', dusun: 'Dusun Temayang', rtRw: '04/02', tps: 'TPS 4' },
  { id: 'dpt-55', nik: '5203020304820055', fullName: 'Lalu Ahmad Zaini', gender: 'L', dusun: 'Dusun Temayang', rtRw: '01/01', tps: 'TPS 5' },
  { id: 'dpt-56', nik: '5203024408850056', fullName: 'Baiq Kartika', gender: 'P', dusun: 'Dusun Temayang', rtRw: '02/01', tps: 'TPS 5' },
  { id: 'dpt-57', nik: '5203021810900057', fullName: 'Syaiful Anwar', gender: 'L', dusun: 'Dusun Temayang', rtRw: '03/02', tps: 'TPS 5' },
  { id: 'dpt-58', nik: '5203025006920058', fullName: 'Fitria Ningsih', gender: 'P', dusun: 'Dusun Temayang', rtRw: '03/02', tps: 'TPS 5' },
];

export const INITIAL_CAMPAIGN_STATE: CampaignState = {
  dptList: [],
  team: [
    {
      id: 'tim-1',
      name: 'H. Muhammad Syukur',
      role: 'Tim Pemenangan',
      area: 'Seluruh Desa Batu Nampar Selatan',
      phone: '081907112201',
      active: true,
    },
    {
      id: 'tim-2',
      name: 'Lalu Erwin Hidayat',
      role: 'Tim Pemenangan',
      area: 'Koordinator Lapangan Desa',
      phone: '081907112202',
      active: true,
    },
    {
      id: 'tim-3',
      name: 'Suherman, S.Pd',
      role: 'Koordinator Dusun',
      area: 'Dusun Batu Nampar',
      phone: '085239104401',
      active: true,
    },
    {
      id: 'tim-4',
      name: 'Baiq Hartini',
      role: 'Koordinator Dusun',
      area: 'Dusun Batu Nampar Selatan',
      phone: '085239104402',
      active: true,
    },
    {
      id: 'tim-5',
      name: 'Lalu Saeful Bahri',
      role: 'Koordinator Dusun',
      area: 'Dusun Temayang',
      phone: '085239104404',
      active: true,
    },
    {
      id: 'tim-6',
      name: 'Saprudin',
      role: 'Koordinator TPS',
      area: 'TPS 1 · Lapangan Batu Nampar Selatan',
      phone: '087864201101',
      active: true,
    },
    {
      id: 'tim-7',
      name: 'Marzuki Rahman',
      role: 'Koordinator TPS',
      area: 'TPS 2 · Perempatan Depan TPI',
      phone: '087864201102',
      active: true,
    },
    {
      id: 'tim-8',
      name: 'Mustakim Jaya',
      role: 'Koordinator TPS',
      area: 'TPS 4 · Perempatan Temayang',
      phone: '085239104403',
      active: true,
    },
    {
      id: 'tim-9',
      name: 'Nurhayati',
      role: 'Relawan Door-to-Door',
      area: 'Dusun Batu Nampar (RT 01-03)',
      phone: '087864201103',
      active: true,
    },
    {
      id: 'tim-10',
      name: 'Zulkipli',
      role: 'Relawan Door-to-Door',
      area: 'Dusun Batu Nampar Selatan (RT 01-04)',
      phone: '087864201104',
      active: true,
    },
    {
      id: 'tim-11',
      name: 'Hamzanwadi',
      role: 'Relawan Door-to-Door',
      area: 'Dusun Temayang · Parak Ambat (TPS 5)',
      phone: '087864201105',
      active: false,
    },
  ],
  voters: [
    // Dusun Batu Nampar (TPS 2 - Perempatan Depan TPI) -> 12 data, 10 Pasti (83% - Zona Hijau)
    { id: 'v-01', nik: '5203021204850001', fullName: 'H. Abdul Majid', phone: '081907441101', dusun: 'Dusun Batu Nampar', rtRw: '01/01', tps: 'TPS 2', status: 'Pasti Pilih No. 01', recruiterName: 'Suherman, S.Pd', createdAt: '2026-11-12' },
    { id: 'v-02', nik: '5203025506880002', fullName: 'Siti Aminah', phone: '081907441102', dusun: 'Dusun Batu Nampar', rtRw: '01/01', tps: 'TPS 2', status: 'Pasti Pilih No. 01', recruiterName: 'Nurhayati', createdAt: '2026-11-12' },
    { id: 'v-03', nik: '5203021908790003', fullName: 'Lalu Muhammad Nasir', phone: '081907441103', dusun: 'Dusun Batu Nampar', rtRw: '02/01', tps: 'TPS 2', status: 'Pasti Pilih No. 01', recruiterName: 'Marzuki Rahman', createdAt: '2026-11-13' },
    { id: 'v-04', nik: '5203024403920004', fullName: 'Baiq Rahmawati', phone: '081907441104', dusun: 'Dusun Batu Nampar', rtRw: '02/01', tps: 'TPS 2', status: 'Pasti Pilih No. 01', recruiterName: 'Nurhayati', createdAt: '2026-11-13' },
    { id: 'v-05', nik: '5203020711810005', fullName: 'Muhamad Jamil', phone: '081907441105', dusun: 'Dusun Batu Nampar', rtRw: '03/01', tps: 'TPS 2', status: 'Pasti Pilih No. 01', recruiterName: 'Suherman, S.Pd', createdAt: '2026-11-14' },
    { id: 'v-06', nik: '5203026109950006', fullName: 'Rohani', phone: '081907441106', dusun: 'Dusun Batu Nampar', rtRw: '03/02', tps: 'TPS 2', status: 'Pasti Pilih No. 01', recruiterName: 'Nurhayati', createdAt: '2026-11-14' },
    { id: 'v-07', nik: '5203021501740007', fullName: 'Sahabudin', phone: '081907441107', dusun: 'Dusun Batu Nampar', rtRw: '04/02', tps: 'TPS 2', status: 'Pasti Pilih No. 01', recruiterName: 'Marzuki Rahman', createdAt: '2026-11-15' },
    { id: 'v-08', nik: '5203022205900008', fullName: 'Ahmad Muzaki', phone: '081907441108', dusun: 'Dusun Batu Nampar', rtRw: '04/02', tps: 'TPS 2', status: 'Ragu-ragu / Perlu Pendekatan', recruiterName: 'Suherman, S.Pd', createdAt: '2026-11-15' },
    { id: 'v-09', nik: '5203024907860009', fullName: 'Marniati', phone: '081907441109', dusun: 'Dusun Batu Nampar', rtRw: '05/02', tps: 'TPS 2', status: 'Pasti Pilih No. 01', recruiterName: 'Nurhayati', createdAt: '2026-11-16' },
    { id: 'v-10', nik: '5203020303830010', fullName: 'Kamarudin', phone: '081907441110', dusun: 'Dusun Batu Nampar', rtRw: '05/02', tps: 'TPS 2', status: 'Pasti Pilih No. 01', recruiterName: 'Marzuki Rahman', createdAt: '2026-11-16' },
    { id: 'v-11', nik: '5203021102870011', fullName: 'Hendra Wijaya', phone: '081907441111', dusun: 'Dusun Batu Nampar', rtRw: '02/01', tps: 'TPS 2', status: 'Pasti Pilih No. 01', recruiterName: 'Suherman, S.Pd', createdAt: '2026-11-17' },
    { id: 'v-12', nik: '5203025812910012', fullName: 'Laila Fitriani', phone: '081907441112', dusun: 'Dusun Batu Nampar', rtRw: '01/01', tps: 'TPS 2', status: 'Condong ke Lawan', recruiterName: 'Nurhayati', createdAt: '2026-11-17' },

    // Dusun Batu Nampar Selatan (TPS 1 & TPS 3) -> 16 data, 9 Pasti (56% - Zona Kuning / Berimbang)
    { id: 'v-13', nik: '5203021406800013', fullName: 'H. Rusdianto', phone: '085239881201', dusun: 'Dusun Batu Nampar Selatan', rtRw: '01/01', tps: 'TPS 1', status: 'Pasti Pilih No. 01', recruiterName: 'Baiq Hartini', createdAt: '2026-11-14' },
    { id: 'v-14', nik: '5203025204840014', fullName: 'Suriati', phone: '085239881202', dusun: 'Dusun Batu Nampar Selatan', rtRw: '01/01', tps: 'TPS 1', status: 'Pasti Pilih No. 01', recruiterName: 'Zulkipli', createdAt: '2026-11-14' },
    { id: 'v-15', nik: '5203020809770015', fullName: 'Baharudin', phone: '085239881203', dusun: 'Dusun Batu Nampar Selatan', rtRw: '02/01', tps: 'TPS 1', status: 'Pasti Pilih No. 01', recruiterName: 'Saprudin', createdAt: '2026-11-15' },
    { id: 'v-16', nik: '5203022510930016', fullName: 'M. Yusuf Alamsyah', phone: '085239881204', dusun: 'Dusun Batu Nampar Selatan', rtRw: '02/02', tps: 'TPS 1', status: 'Pasti Pilih No. 01', recruiterName: 'Saprudin', createdAt: '2026-11-15' },
    { id: 'v-17', nik: '5203024601890017', fullName: 'Kartini', phone: '085239881205', dusun: 'Dusun Batu Nampar Selatan', rtRw: '03/02', tps: 'TPS 1', status: 'Pasti Pilih No. 01', recruiterName: 'Zulkipli', createdAt: '2026-11-16' },
    { id: 'v-18', nik: '5203021803820018', fullName: 'Nasrullah', phone: '085239881206', dusun: 'Dusun Batu Nampar Selatan', rtRw: '03/02', tps: 'TPS 1', status: 'Ragu-ragu / Perlu Pendekatan', recruiterName: 'Saprudin', createdAt: '2026-11-16' },
    { id: 'v-19', nik: '5203020905750019', fullName: 'Junaidi', phone: '085239881207', dusun: 'Dusun Batu Nampar Selatan', rtRw: '04/02', tps: 'TPS 1', status: 'Ragu-ragu / Perlu Pendekatan', recruiterName: 'Zulkipli', createdAt: '2026-11-17' },
    { id: 'v-20', nik: '5203026408960020', fullName: 'Wahyuni', phone: '085239881208', dusun: 'Dusun Batu Nampar Selatan', rtRw: '04/02', tps: 'TPS 1', status: 'Pasti Pilih No. 01', recruiterName: 'Baiq Hartini', createdAt: '2026-11-18' },
    { id: 'v-21', nik: '5203022707880021', fullName: 'Sulaiman', phone: '085239881209', dusun: 'Dusun Batu Nampar Selatan', rtRw: '01/01', tps: 'TPS 3', status: 'Pasti Pilih No. 01', recruiterName: 'Baiq Hartini', createdAt: '2026-11-18' },
    { id: 'v-22', nik: '5203021012710022', fullName: 'Mansur', phone: '085239881210', dusun: 'Dusun Batu Nampar Selatan', rtRw: '02/01', tps: 'TPS 3', status: 'Condong ke Lawan', recruiterName: 'Zulkipli', createdAt: '2026-11-19' },
    { id: 'v-23', nik: '5203025402900023', fullName: 'Baiq Marlina', phone: '087864110301', dusun: 'Dusun Batu Nampar Selatan', rtRw: '01/01', tps: 'TPS 3', status: 'Pasti Pilih No. 01', recruiterName: 'Baiq Hartini', createdAt: '2026-11-15' },
    { id: 'v-24', nik: '5203021604860024', fullName: 'Lalu Agus Salim', phone: '087864110302', dusun: 'Dusun Batu Nampar Selatan', rtRw: '01/01', tps: 'TPS 3', status: 'Pasti Pilih No. 01', recruiterName: 'Baiq Hartini', createdAt: '2026-11-16' },
    { id: 'v-25', nik: '5203020509830025', fullName: 'Fathurrahman', phone: '087864110303', dusun: 'Dusun Batu Nampar Selatan', rtRw: '02/01', tps: 'TPS 3', status: 'Ragu-ragu / Perlu Pendekatan', recruiterName: 'Lalu Erwin Hidayat', createdAt: '2026-11-16' },
    { id: 'v-26', nik: '5203026011940026', fullName: 'Nurmala Dewi', phone: '087864110304', dusun: 'Dusun Batu Nampar Selatan', rtRw: '02/02', tps: 'TPS 3', status: 'Ragu-ragu / Perlu Pendekatan', recruiterName: 'Baiq Hartini', createdAt: '2026-11-17' },
    { id: 'v-27', nik: '5203022101780027', fullName: 'Muhamad Tahir', phone: '087864110305', dusun: 'Dusun Batu Nampar Selatan', rtRw: '03/02', tps: 'TPS 3', status: 'Condong ke Lawan', recruiterName: 'Lalu Erwin Hidayat', createdAt: '2026-11-18' },
    { id: 'v-28', nik: '5203024305890028', fullName: 'Halimah', phone: '087864110306', dusun: 'Dusun Batu Nampar Selatan', rtRw: '03/02', tps: 'TPS 3', status: 'Belum Menentukan', recruiterName: 'Baiq Hartini', createdAt: '2026-11-18' },

    // Dusun Temayang (TPS 4 & TPS 5) -> 14 data, 5 Pasti (36% - Zona Merah / Perlu Penguatan)
    { id: 'v-29', nik: '5203021307840029', fullName: 'Samsul Hadi', phone: '087864110307', dusun: 'Dusun Temayang', rtRw: '01/01', tps: 'TPS 4', status: 'Pasti Pilih No. 01', recruiterName: 'Mustakim Jaya', createdAt: '2026-11-19' },
    { id: 'v-30', nik: '5203022908970030', fullName: 'Rizal Efendi', phone: '087864110308', dusun: 'Dusun Temayang', rtRw: '01/01', tps: 'TPS 4', status: 'Belum Menentukan', recruiterName: 'Lalu Erwin Hidayat', createdAt: '2026-11-20' },
    { id: 'v-31', nik: '5203020403800031', fullName: 'Lalu Wirentana', phone: '081917552101', dusun: 'Dusun Temayang', rtRw: '02/01', tps: 'TPS 4', status: 'Pasti Pilih No. 01', recruiterName: 'Lalu Saeful Bahri', createdAt: '2026-11-16' },
    { id: 'v-32', nik: '5203025107850032', fullName: 'Baiq Yuliana', phone: '081917552102', dusun: 'Dusun Temayang', rtRw: '02/01', tps: 'TPS 4', status: 'Pasti Pilih No. 01', recruiterName: 'Lalu Saeful Bahri', createdAt: '2026-11-17' },
    { id: 'v-33', nik: '5203021710760033', fullName: 'H. Mahsun', phone: '081917552103', dusun: 'Dusun Temayang', rtRw: '02/02', tps: 'TPS 4', status: 'Pasti Pilih No. 01', recruiterName: 'H. Muhammad Syukur', createdAt: '2026-11-17' },
    { id: 'v-34', nik: '5203022405910034', fullName: 'Irfan Hakim', phone: '081917552104', dusun: 'Dusun Temayang', rtRw: '03/01', tps: 'TPS 4', status: 'Ragu-ragu / Perlu Pendekatan', recruiterName: 'Mustakim Jaya', createdAt: '2026-11-18' },
    { id: 'v-35', nik: '5203024808870035', fullName: 'Husnul Khatimah', phone: '081917552105', dusun: 'Dusun Temayang', rtRw: '03/02', tps: 'TPS 4', status: 'Belum Menentukan', recruiterName: 'Lalu Saeful Bahri', createdAt: '2026-11-19' },
    { id: 'v-36', nik: '5203020612820036', fullName: 'Sabri', phone: '081917552106', dusun: 'Dusun Temayang', rtRw: '03/02', tps: 'TPS 4', status: 'Condong ke Lawan', recruiterName: 'Lalu Saeful Bahri', createdAt: '2026-11-20' },
    { id: 'v-37', nik: '5203021509830037', fullName: 'Subhan', phone: '085337009101', dusun: 'Dusun Temayang', rtRw: '01/01', tps: 'TPS 5', status: 'Pasti Pilih No. 01', recruiterName: 'Hamzanwadi', createdAt: '2026-11-18' },
    { id: 'v-38', nik: '5203025902920038', fullName: 'Siti Fatimah', phone: '085337009102', dusun: 'Dusun Temayang', rtRw: '01/01', tps: 'TPS 5', status: 'Ragu-ragu / Perlu Pendekatan', recruiterName: 'Lalu Saeful Bahri', createdAt: '2026-11-18' },
    { id: 'v-39', nik: '5203022011790039', fullName: 'Hermanudin', phone: '085337009103', dusun: 'Dusun Temayang', rtRw: '02/01', tps: 'TPS 5', status: 'Condong ke Lawan', recruiterName: 'Lalu Saeful Bahri', createdAt: '2026-11-19' },
    { id: 'v-40', nik: '5203020206880040', fullName: 'M. Fauzan', phone: '085337009104', dusun: 'Dusun Temayang', rtRw: '02/02', tps: 'TPS 5', status: 'Ragu-ragu / Perlu Pendekatan', recruiterName: 'Lalu Erwin Hidayat', createdAt: '2026-11-19' },
    { id: 'v-41', nik: '5203024704950041', fullName: 'Sri Wahyuni', phone: '085337009105', dusun: 'Dusun Temayang', rtRw: '03/02', tps: 'TPS 5', status: 'Belum Menentukan', recruiterName: 'Hamzanwadi', createdAt: '2026-11-20' },
    { id: 'v-42', nik: '5203021108810042', fullName: 'Zainal Abidin', phone: '085337009106', dusun: 'Dusun Temayang', rtRw: '03/02', tps: 'TPS 5', status: 'Condong ke Lawan', recruiterName: 'Lalu Saeful Bahri', createdAt: '2026-11-21' },
  ],
  witnesses: [
    {
      id: 'w-01',
      tps: 'TPS 1',
      type: 'Saksi Utama',
      name: 'Ahmad Yani',
      phone: '081907551001',
      status: 'Laporan C1 Selesai',
      notes: 'Proses pencoblosan di Lapangan Batu Nampar Selatan tertib. Salinan C1 sudah diterima posko.',
    },
    {
      id: 'w-02',
      tps: 'TPS 1',
      type: 'Saksi Cadangan',
      name: 'Lalu Rizki Pratama',
      phone: '081907551002',
      status: 'Hadir di TPS (Check-in)',
      notes: 'Membantu pengamanan logistik dan dokumentasi papan pleno.',
    },
    {
      id: 'w-03',
      tps: 'TPS 2',
      type: 'Saksi Utama',
      name: 'M. Khairul Anam',
      phone: '081907551003',
      status: 'Laporan C1 Selesai',
      notes: 'Semua suara sah di Perempatan Depan TPI terverifikasi.',
    },
    {
      id: 'w-04',
      tps: 'TPS 2',
      type: 'Saksi Cadangan',
      name: 'Baiq Sulistiawati',
      phone: '081907551004',
      status: 'Sudah Bimtek',
      notes: 'Siaga pergantian shift siang.',
    },
    {
      id: 'w-05',
      tps: 'TPS 3',
      type: 'Saksi Utama',
      name: 'Abdul Hafiz',
      phone: '081907551005',
      status: 'Laporan C1 Selesai',
      notes: 'Terdapat 2 surat suara rusak sebelum pencoblosan, sudah diganti KPPS.',
    },
    {
      id: 'w-06',
      tps: 'TPS 3',
      type: 'Saksi Cadangan',
      name: 'Siti Mariam',
      phone: '081907551006',
      status: 'Hadir di TPS (Check-in)',
      notes: 'Standby di area luar TPS 3 memantau daftar hadir pemilih.',
    },
    {
      id: 'w-07',
      tps: 'TPS 4',
      type: 'Saksi Utama',
      name: 'H. Burhanudin',
      phone: '081907551007',
      status: 'Hadir di TPS (Check-in)',
      notes: 'Tahap penghitungan suara di Perempatan Temayang berlangsung kondusif.',
    },
    {
      id: 'w-08',
      tps: 'TPS 4',
      type: 'Saksi Cadangan',
      name: 'Zulkipli',
      phone: '081907551008',
      status: 'Sudah Bimtek',
      notes: 'Membantu koordinasi pemilih lansia menuju TPS 4.',
    },
    {
      id: 'w-09',
      tps: 'TPS 5',
      type: 'Saksi Utama',
      name: 'Lalu M. Iqbal',
      phone: '081907551009',
      status: 'Hadir di TPS (Check-in)',
      notes: 'Penghitungan suara di Parak Ambat baru dimulai.',
    },
    {
      id: 'w-10',
      tps: 'TPS 5',
      type: 'Saksi Cadangan',
      name: 'Yudianto',
      phone: '081907551010',
      status: 'Terdaftar',
      notes: 'Membawa perlengkapan formulir C1 cadangan.',
    },
  ],
  realCount: [
    {
      tps: 'TPS 1',
      entered: true,
      votes01: 268,
      votes02: 176,
      votes03: 0,
      invalidVotes: 8,
      updatedAt: '14:25 WITA',
    },
    {
      tps: 'TPS 2',
      entered: true,
      votes01: 294,
      votes02: 209,
      votes03: 0,
      invalidVotes: 6,
      updatedAt: '14:40 WITA',
    },
    {
      tps: 'TPS 3',
      entered: true,
      votes01: 246,
      votes02: 214,
      votes03: 0,
      invalidVotes: 9,
      updatedAt: '15:05 WITA',
    },
    {
      tps: 'TPS 4',
      entered: false,
      votes01: 0,
      votes02: 0,
      votes03: 0,
      invalidVotes: 0,
    },
    {
      tps: 'TPS 5',
      entered: false,
      votes01: 0,
      votes02: 0,
      votes03: 0,
      invalidVotes: 0,
    },
  ],
};

// Sinkronkan Basis Data DPT awal dengan seluruh pemilih awal + DPT cadangan belum terdata
INITIAL_CAMPAIGN_STATE.dptList = [
  ...INITIAL_CAMPAIGN_STATE.voters.map((v, index) => ({
    id: `dpt-${index + 1}`,
    nik: v.nik,
    fullName: v.fullName,
    gender: (Number(v.nik.slice(6, 8)) > 40 ? 'P' : 'L') as 'L' | 'P',
    dusun: v.dusun,
    rtRw: v.rtRw,
    tps: v.tps,
  })),
  ...INITIAL_DPT_EXTRA,
];
