export type RequestedRole =
  | 'calon_kades'
  | 'tim_pemenangan'
  | 'kordus'
  | 'koordinator_tps'
  | 'saksi'
  | 'relawan';

export type InviteRole = 'admin' | RequestedRole;

export type UserRole = InviteRole | 'pending';

export type UserStatus = 'approved' | 'pending' | 'suspended';

export interface AuthUser {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: UserStatus;
  requestedRole?: RequestedRole;
  title: string;
}

export interface UserDirectoryItem {
  uid: string;
  displayName: string;
  email?: string;
  role: UserRole;
  status: UserStatus;
  requestedRole?: RequestedRole;
  title: string;
}

export interface UserInviteRecord {
  id: string;
  email: string;
  role: InviteRole;
  title: string;
}

export type MenuId =
  | 'dashboard'
  | 'dpt'
  | 'pemilih'
  | 'dusun'
  | 'tps'
  | 'tim'
  | 'saksi'
  | 'realcount'
  | 'pengguna';

export type SupportStatus =
  | 'Pasti Pilih No. 01'
  | 'Ragu-ragu / Perlu Pendekatan'
  | 'Condong ke Lawan'
  | 'Belum Menentukan';

export type DusunName =
  | 'Dusun Batu Nampar'
  | 'Dusun Batu Nampar Selatan'
  | 'Dusun Temayang';

export type TpsCode = 'TPS 1' | 'TPS 2' | 'TPS 3' | 'TPS 4' | 'TPS 5';

export interface DusunConfig {
  name: DusunName;
  dpt: number;
  targetVotes: number;
  defaultTps: TpsCode[];
  coordinatorName: string;
  description: string;
}

export interface TpsConfig {
  code: TpsCode;
  location: string;
  dusun: DusunName;
  dpt: number;
  targetWin: number;
}

export interface DptRecord {
  id: string;
  nik: string;
  fullName: string;
  gender: 'L' | 'P';
  dusun: DusunName;
  rtRw: string;
  tps: TpsCode;
  createdBy?: string;
}

export interface VoterRecord {
  id: string;
  nik: string;
  fullName: string;
  phone: string;
  dusun: DusunName;
  rtRw: string;
  tps: TpsCode;
  status: SupportStatus;
  recruiterName: string;
  createdAt: string;
  createdBy?: string;
}

export type TeamRole =
  | 'Tim Pemenangan'
  | 'Koordinator Dusun'
  | 'Koordinator TPS'
  | 'Relawan Door-to-Door';

export interface TeamMember {
  id: string;
  name: string;
  role: TeamRole;
  area: string;
  phone: string;
  active: boolean;
  createdBy?: string;
}

export type WitnessType = 'Saksi Utama' | 'Saksi Cadangan';

export type WitnessStatus =
  | 'Terdaftar'
  | 'Sudah Bimtek'
  | 'Hadir di TPS (Check-in)'
  | 'Laporan C1 Selesai';

export interface WitnessRecord {
  id: string;
  tps: TpsCode;
  type: WitnessType;
  name: string;
  phone: string;
  status: WitnessStatus;
  notes: string;
  createdBy?: string;
}

export interface RealCountTpsEntry {
  tps: TpsCode;
  entered: boolean;
  votes01: number; // Heri Iskandar
  votes02: number; // Kompetitor 2
  votes03: number; // Kompetitor 3
  invalidVotes: number;
  updatedAt?: string;
  updatedBy?: string;
}

export interface CampaignSummary {
  dptCount: number;
  votersTotal: number;
  pasti01: number;
  ragu: number;
  lawan: number;
  belum: number;
  activeTeamCount: number;
  batuNamparPasti: number;
  batuNamparSelatanPasti: number;
  temayangPasti: number;
}

export interface CampaignState {
  dptList: DptRecord[];
  voters: VoterRecord[];
  team: TeamMember[];
  witnesses: WitnessRecord[];
  realCount: RealCountTpsEntry[];
}
