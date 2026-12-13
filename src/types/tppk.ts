export type ViolenceCategory =
  | 'Kekerasan Fisik'
  | 'Kekerasan Psikis'
  | 'Perundungan (Bullying)'
  | 'Kekerasan Seksual'
  | 'Diskriminasi & Intoleransi'
  | 'Kebijakan Kekerasan';

export type UrgencyLevel = 'Rendah' | 'Sedang' | 'Tinggi' | 'Darurat';

export type CaseStatus =
  | 'Diterima'
  | 'Verifikasi & Triase'
  | 'Pemeriksaan & Pendampingan'
  | 'Rekomendasi & Sanksi'
  | 'Pemulihan & Selesai';

export type ReporterRole =
  | 'Murid'
  | 'Siswa'
  | 'Orang Tua / Wali'
  | 'Guru / Staf'
  | 'Saksi / Masyarakat';

export type ActionType =
  | 'Penerimaan Laporan'
  | 'Triase & Asesmen'
  | 'Konseling & Pendampingan'
  | 'Mediasi / Klarifikasi'
  | 'Keputusan & Sanksi Edukatif'
  | 'Pemulihan & Monitoring';

export type ProgramCategory =
  | 'Sosialisasi Anti-Perundungan'
  | 'Pelatihan Guru & Staf'
  | 'Konseling & Kesehatan Mental'
  | 'Parenting & Komite Sekolah'
  | 'Kampanye Sekolah Aman';

export type ProgramStatus = 'Terjadwal' | 'Berjalan' | 'Selesai';

export type TppkElement =
  | 'Pendidik / Guru'
  | 'Komite Sekolah / Orang Tua'
  | 'Tenaga Kependidikan';

export type TppkTeamRole =
  | 'Ketua TPPK'
  | 'Sekretaris'
  | 'Koordinator Pencegahan'
  | 'Koordinator Penanganan'
  | 'Anggota';

export interface IncidentActionLog {
  id: string;
  incidentId: string;
  authorUid: string;
  authorName: string;
  actionType: ActionType;
  notes: string;
  statusAfter: CaseStatus;
  createdAtIso: string;
}

export interface IncidentReport {
  id: string;
  ticketCode: string;
  trackingPin: string;
  reporterUid: string;
  reporterRole: ReporterRole;
  isConfidential: boolean;
  reporterName: string;
  category: ViolenceCategory;
  urgency: UrgencyLevel;
  status: CaseStatus;
  title: string;
  description: string;
  location: string;
  incidentDate: string;
  victimInfo: string;
  allegedPerpetratorInfo: string;
  assignedToName: string;
  recoveryPlan: string;
  createdAtIso: string;
  updatedAtIso: string;
  actionLogs: IncidentActionLog[];
}

export interface PreventionProgram {
  id: string;
  title: string;
  category: ProgramCategory;
  targetAudience: string;
  scheduleDate: string;
  coordinator: string;
  status: ProgramStatus;
  description: string;
  isPublic: boolean;
  createdByUid: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface TppkMember {
  id: string;
  fullName: string;
  position: string;
  element: TppkElement;
  roleInTeam: TppkTeamRole;
  dutySummary: string;
  isActive: boolean;
  isPublic: boolean;
  createdByUid: string;
}

export interface NewIncidentInput {
  reporterRole: ReporterRole;
  isConfidential: boolean;
  reporterName: string;
  category: ViolenceCategory | '';
  urgency: UrgencyLevel | '';
  title: string;
  description: string;
  location: string;
  incidentDate: string;
  victimInfo: string;
  allegedPerpetratorInfo: string;
}

export interface NewActionLogInput {
  authorName: string;
  actionType: ActionType;
  notes: string;
  statusAfter: CaseStatus;
  assignedToName?: string;
  recoveryPlan?: string;
}

export interface NewPreventionProgramInput {
  title: string;
  category: ProgramCategory | '';
  targetAudience: string;
  scheduleDate: string;
  coordinator: string;
  status: ProgramStatus;
  description: string;
}

export interface TppkMemberInput {
  fullName: string;
  position: string;
  element: TppkElement;
  roleInTeam: TppkTeamRole;
  dutySummary: string;
  isActive: boolean;
}

export interface IncidentFilterOptions {
  search: string;
  status: CaseStatus | 'Semua';
  category: ViolenceCategory | 'Semua';
  urgency: UrgencyLevel | 'Semua';
}

export interface SchoolSiteContent {
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCaption: string;
  schoolPhotoUrl: string;
  principalName: string;
  principalTitle: string;
  greetingOpening: string;
  greetingBody: string;
  closingQuote: string;
  principalPhotoUrl: string;
  preventionTitle: string;
  preventionBody: string;
  counselingPhotoUrl: string;
}

