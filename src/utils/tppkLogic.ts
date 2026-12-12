import type {
  CaseStatus,
  IncidentFilterOptions,
  IncidentReport,
  NewActionLogInput,
  NewIncidentInput,
  NewPreventionProgramInput,
  PreventionProgram,
  SchoolSiteContent,
  TppkElement,
  TppkMemberInput,
  TppkTeamRole,
  UrgencyLevel,
  ViolenceCategory,
} from '../types/tppk';

export const SCHOOL_NAME = 'UPT SD Negeri 029 Bentenna';
export const ADMIN_EMAIL = 'uptsdnegeribentenna@gmail.com';

export const VIOLENCE_CATEGORIES: ViolenceCategory[] = [
  'Kekerasan Fisik',
  'Kekerasan Psikis',
  'Perundungan (Bullying)',
  'Kekerasan Seksual',
  'Diskriminasi & Intoleransi',
  'Kebijakan Kekerasan',
];

export const URGENCY_LEVELS: UrgencyLevel[] = [
  'Rendah',
  'Sedang',
  'Tinggi',
  'Darurat',
];

export const CASE_STATUS_PIPELINE: CaseStatus[] = [
  'Diterima',
  'Verifikasi & Triase',
  'Pemeriksaan & Pendampingan',
  'Rekomendasi & Sanksi',
  'Pemulihan & Selesai',
];

export const TPPK_ELEMENTS: TppkElement[] = [
  'Pendidik / Guru',
  'Komite Sekolah / Orang Tua',
  'Tenaga Kependidikan',
];

export const TPPK_TEAM_ROLES: TppkTeamRole[] = [
  'Ketua TPPK',
  'Sekretaris',
  'Koordinator Pencegahan',
  'Koordinator Penanganan',
  'Anggota',
];

// Blueprint-synchronized volumetric limits
export const FIELD_LIMITS = {
  titleMin: 5,
  titleMax: 160,
  descriptionMin: 15,
  descriptionMax: 3000,
  locationMin: 3,
  locationMax: 160,
  victimInfoMin: 2,
  victimInfoMax: 160,
  perpetratorMax: 160,
  reporterNameMin: 1,
  reporterNameMax: 120,
  assignedToMax: 120,
  recoveryPlanMax: 1000,
  logNotesMin: 5,
  logNotesMax: 1500,
  programTitleMin: 5,
  programTitleMax: 160,
  programAudienceMin: 3,
  programAudienceMax: 120,
  programDescMin: 10,
  programDescMax: 1200,
  memberNameMin: 3,
  memberNameMax: 120,
  memberPositionMin: 3,
  memberPositionMax: 120,
  memberDutyMin: 5,
  memberDutyMax: 500,
} as const;

export const TICKET_CODE_REGEX = /^TPPK-[0-9]{4}-[0-9]{4}$/;
export const TRACKING_PIN_REGEX = /^[0-9]{4,8}$/;
export const DATE_ISO_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function validateIncidentInput(input: NewIncidentInput): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  if (!input.category) {
    errors.category = 'Pilih jenis tindak kekerasan.';
  }
  if (!input.urgency) {
    errors.urgency = 'Pilih tingkat urgensi penanganan.';
  }

  const title = input.title.trim();
  if (title.length < FIELD_LIMITS.titleMin) {
    errors.title = `Ringkasan kejadian minimal ${FIELD_LIMITS.titleMin} karakter.`;
  } else if (title.length > FIELD_LIMITS.titleMax) {
    errors.title = `Ringkasan kejadian maksimal ${FIELD_LIMITS.titleMax} karakter.`;
  }

  const description = input.description.trim();
  if (description.length < FIELD_LIMITS.descriptionMin) {
    errors.description = `Kronologi kejadian minimal ${FIELD_LIMITS.descriptionMin} karakter agar tim TPPK dapat menindaklanjuti.`;
  } else if (description.length > FIELD_LIMITS.descriptionMax) {
    errors.description = `Kronologi maksimal ${FIELD_LIMITS.descriptionMax} karakter.`;
  }

  const location = input.location.trim();
  if (location.length < FIELD_LIMITS.locationMin) {
    errors.location = 'Masukkan lokasi kejadian (mis. Ruang Kelas 5B, Halaman Sekolah).';
  } else if (location.length > FIELD_LIMITS.locationMax) {
    errors.location = `Lokasi maksimal ${FIELD_LIMITS.locationMax} karakter.`;
  }

  if (!DATE_ISO_REGEX.test(input.incidentDate.trim())) {
    errors.incidentDate = 'Pilih tanggal kejadian yang valid (YYYY-MM-DD).';
  }

  const victimInfo = input.victimInfo.trim();
  if (victimInfo.length < FIELD_LIMITS.victimInfoMin) {
    errors.victimInfo = 'Masukkan identitas atau inisial korban (mis. Siswa Kelas 4).';
  } else if (victimInfo.length > FIELD_LIMITS.victimInfoMax) {
    errors.victimInfo = `Identitas korban maksimal ${FIELD_LIMITS.victimInfoMax} karakter.`;
  }

  if (!input.isConfidential && input.reporterName.trim().length < 2) {
    errors.reporterName = 'Masukkan nama pelapor atau aktifkan opsi Rahasia / Anonim.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateActionLogInput(input: NewActionLogInput): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  if (input.authorName.trim().length < 2) {
    errors.authorName = 'Nama petugas penangan wajib diisi.';
  }
  const notes = input.notes.trim();
  if (notes.length < FIELD_LIMITS.logNotesMin) {
    errors.notes = `Catatan tindak lanjut minimal ${FIELD_LIMITS.logNotesMin} karakter.`;
  } else if (notes.length > FIELD_LIMITS.logNotesMax) {
    errors.notes = `Catatan tindak lanjut maksimal ${FIELD_LIMITS.logNotesMax} karakter.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validatePreventionProgramInput(input: NewPreventionProgramInput): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  if (input.title.trim().length < FIELD_LIMITS.programTitleMin) {
    errors.title = `Judul program minimal ${FIELD_LIMITS.programTitleMin} karakter.`;
  }
  if (!input.category) {
    errors.category = 'Pilih kategori program pencegahan.';
  }
  if (input.targetAudience.trim().length < FIELD_LIMITS.programAudienceMin) {
    errors.targetAudience = 'Isi sasaran program (mis. Seluruh Siswa Kelas 1–6).';
  }
  if (!DATE_ISO_REGEX.test(input.scheduleDate.trim())) {
    errors.scheduleDate = 'Tanggal pelaksanaan tidak valid.';
  }
  if (input.coordinator.trim().length < 3) {
    errors.coordinator = 'Nama penanggung jawab wajib diisi.';
  }
  if (input.description.trim().length < FIELD_LIMITS.programDescMin) {
    errors.description = `Deskripsi program minimal ${FIELD_LIMITS.programDescMin} karakter.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateTppkMemberInput(input: TppkMemberInput): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  const fullName = input.fullName.trim();
  if (fullName.length < FIELD_LIMITS.memberNameMin) {
    errors.fullName = `Nama lengkap minimal ${FIELD_LIMITS.memberNameMin} karakter.`;
  } else if (fullName.length > FIELD_LIMITS.memberNameMax) {
    errors.fullName = `Nama lengkap maksimal ${FIELD_LIMITS.memberNameMax} karakter.`;
  }

  const position = input.position.trim();
  if (position.length < FIELD_LIMITS.memberPositionMin) {
    errors.position = `Jabatan di sekolah minimal ${FIELD_LIMITS.memberPositionMin} karakter.`;
  } else if (position.length > FIELD_LIMITS.memberPositionMax) {
    errors.position = `Jabatan di sekolah maksimal ${FIELD_LIMITS.memberPositionMax} karakter.`;
  }

  if (!TPPK_ELEMENTS.includes(input.element)) {
    errors.element = 'Pilih unsur keanggotaan yang valid.';
  }

  if (!TPPK_TEAM_ROLES.includes(input.roleInTeam)) {
    errors.roleInTeam = 'Pilih peran di tim TPPK yang valid.';
  }

  const dutySummary = input.dutySummary.trim();
  if (dutySummary.length < FIELD_LIMITS.memberDutyMin) {
    errors.dutySummary = `Ringkasan tugas minimal ${FIELD_LIMITS.memberDutyMin} karakter.`;
  } else if (dutySummary.length > FIELD_LIMITS.memberDutyMax) {
    errors.dutySummary = `Ringkasan tugas maksimal ${FIELD_LIMITS.memberDutyMax} karakter.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function generateTicketCode(
  existingTicketCodes: string[],
  year = new Date().getFullYear()
): string {
  const prefix = `TPPK-${year}-`;
  let maxSeq = 0;

  for (const code of existingTicketCodes) {
    if (code.startsWith(prefix)) {
      const seq = Number.parseInt(code.slice(prefix.length), 10);
      if (Number.isFinite(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  }

  const nextSeq = String(maxSeq + 1).padStart(4, '0');
  return `${prefix}${nextSeq}`;
}

export function generateTrackingPin(randomFn: () => number = Math.random): string {
  const num = Math.floor(100000 + randomFn() * 900000);
  return String(num);
}

export function findTicketByCodeAndPin(
  incidents: IncidentReport[],
  ticketCode: string,
  pin: string
): IncidentReport | null {
  const cleanCode = ticketCode.trim().toUpperCase();
  const cleanPin = pin.trim();
  if (!cleanCode || !cleanPin) return null;

  return (
    incidents.find(
      (item) =>
        item.ticketCode.toUpperCase() === cleanCode &&
        item.trackingPin === cleanPin
    ) ?? null
  );
}

const URGENCY_WEIGHT: Record<UrgencyLevel, number> = {
  Darurat: 4,
  Tinggi: 3,
  Sedang: 2,
  Rendah: 1,
};

export function filterIncidents(
  incidents: IncidentReport[],
  filters: IncidentFilterOptions
): IncidentReport[] {
  const q = filters.search.trim().toLowerCase();

  return incidents
    .filter((item) => {
      if (filters.status !== 'Semua' && item.status !== filters.status) {
        return false;
      }
      if (filters.category !== 'Semua' && item.category !== filters.category) {
        return false;
      }
      if (filters.urgency !== 'Semua' && item.urgency !== filters.urgency) {
        return false;
      }
      if (q) {
        const haystack = [
          item.ticketCode,
          item.title,
          item.location,
          item.victimInfo,
          item.category,
          item.assignedToName,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      // Unresolved urgent cases float up when both are active, otherwise newest first
      const aResolved = a.status === 'Pemulihan & Selesai' ? 1 : 0;
      const bResolved = b.status === 'Pemulihan & Selesai' ? 1 : 0;
      if (aResolved !== bResolved) return aResolved - bResolved;

      const dateDiff = b.createdAtIso.localeCompare(a.createdAtIso);
      if (dateDiff !== 0) return dateDiff;

      return URGENCY_WEIGHT[b.urgency] - URGENCY_WEIGHT[a.urgency];
    });
}

export interface DashboardMetrics {
  totalReports: number;
  activeCases: number;
  urgentCases: number;
  resolvedCases: number;
  resolutionRatePercent: number;
  activeProgramsCount: number;
  byCategory: Array<{ category: ViolenceCategory; count: number }>;
  byStatus: Array<{ status: CaseStatus; count: number }>;
}

export function computeDashboardMetrics(
  incidents: IncidentReport[],
  programs: PreventionProgram[]
): DashboardMetrics {
  const totalReports = incidents.length;
  const resolvedCases = incidents.filter(
    (item) => item.status === 'Pemulihan & Selesai'
  ).length;
  const activeCases = totalReports - resolvedCases;
  const urgentCases = incidents.filter(
    (item) =>
      item.status !== 'Pemulihan & Selesai' &&
      (item.urgency === 'Tinggi' || item.urgency === 'Darurat')
  ).length;

  const resolutionRatePercent =
    totalReports === 0 ? 0 : Math.round((resolvedCases / totalReports) * 100);

  const activeProgramsCount = programs.filter(
    (p) => p.status === 'Berjalan' || p.status === 'Terjadwal'
  ).length;

  const byCategory = VIOLENCE_CATEGORIES.map((category) => ({
    category,
    count: incidents.filter((item) => item.category === category).length,
  }));

  const byStatus = CASE_STATUS_PIPELINE.map((status) => ({
    status,
    count: incidents.filter((item) => item.status === status).length,
  }));

  return {
    totalReports,
    activeCases,
    urgentCases,
    resolvedCases,
    resolutionRatePercent,
    activeProgramsCount,
    byCategory,
    byStatus,
  };
}

export function getNextRecommendedStatus(current: CaseStatus): CaseStatus {
  const idx = CASE_STATUS_PIPELINE.indexOf(current);
  if (idx === -1 || idx >= CASE_STATUS_PIPELINE.length - 1) {
    return 'Pemulihan & Selesai';
  }
  return CASE_STATUS_PIPELINE[idx + 1];
}

export const DEFAULT_SCHOOL_PHOTO_URL =
  '/src/assets/images/sdn_bentenna_safe_school_1796880762907.jpg';
export const DEFAULT_PRINCIPAL_PHOTO_URL =
  '/src/assets/images/kepala_sekolah_bentenna_1796911466312.jpg';
export const DEFAULT_COUNSELING_PHOTO_URL =
  '/src/assets/images/tppk_counseling_support_1796880763973.jpg';

export const SCHOOL_CONTENT_LIMITS = {
  heroEyebrowMin: 3,
  heroEyebrowMax: 140,
  heroTitleMin: 5,
  heroTitleMax: 180,
  heroSubtitleMin: 10,
  heroSubtitleMax: 600,
  heroCaptionMin: 3,
  heroCaptionMax: 160,
  principalNameMin: 2,
  principalNameMax: 120,
  principalTitleMin: 2,
  principalTitleMax: 140,
  greetingOpeningMin: 3,
  greetingOpeningMax: 240,
  greetingBodyMin: 15,
  greetingBodyMax: 4000,
  closingQuoteMin: 3,
  closingQuoteMax: 300,
  preventionTitleMin: 3,
  preventionTitleMax: 160,
  preventionBodyMin: 10,
  preventionBodyMax: 1000,
  photoUrlMax: 260000,
} as const;

export const ALLOWED_PHOTO_URL_REGEX =
  /^(https:\/\/|\/src\/assets\/|data:image\/(jpeg|png|webp);base64,).*$/;

export const DEFAULT_SCHOOL_CONTENT: SchoolSiteContent = {
  heroEyebrow: `Beranda Resmi · ${SCHOOL_NAME}`,
  heroTitle:
    'Bersama Mewujudkan Sekolah Ramah Anak dan Bebas Tindak Kekerasan',
  heroSubtitle: `Selamat datang di sistem manajemen, pelaporan, dan penanggulangan tindak kekerasan ${SCHOOL_NAME}. Setiap laporan ditangani secara rahasia, objektif, dan berorientasi pada pemulihan peserta didik.`,
  heroCaption: `${SCHOOL_NAME} · Mengacu Permendikbudristek No. 46 Tahun 2023`,
  schoolPhotoUrl: DEFAULT_SCHOOL_PHOTO_URL,
  principalName: 'Kepala UPT SD Negeri 029 Bentenna',
  principalTitle: 'Kepala Sekolah · Penanggung Jawab TPPK',
  greetingOpening:
    'Assalamu’alaikum Warahmatullahi Wabarakatuh, Salam Sejahtera untuk kita semua.',
  greetingBody: [
    'Puji syukur kita panjatkan ke hadirat Tuhan Yang Maha Esa atas rahmat dan bimbingan-Nya sehingga UPT SD Negeri 029 Bentenna terus berkomitmen menghadirkan lingkungan belajar yang aman, nyaman, inklusif, dan ramah bagi seluruh peserta didik.',
    'Sekolah dasar adalah rumah kedua tempat anak-anak kita bertumbuh, belajar saling menghargai, dan membangun karakter. Oleh karena itu, segala bentuk perundungan, kekerasan fisik maupun psikis, diskriminasi, dan intimidasi tidak memiliki tempat di lingkungan sekolah kita. Melalui sistem SIGAP TPPK ini, seluruh warga sekolah—siswa, orang tua/wali, guru, dan komite sekolah—memiliki saluran pelaporan yang aman, terjaga kerahasiaannya, dan dapat dipantau secara transparan.',
    'Tim Pencegahan dan Penanganan Kekerasan (TPPK) UPT SD Negeri 029 Bentenna bekerja mengacu pada Permendikbudristek Nomor 46 Tahun 2023 dengan mengedepankan prinsip kehati-hatian, perlindungan korban, keadilan edukatif, serta pemulihan psikososial anak. Mari kita bergandengan tangan menjaga putra-putri kita agar dapat belajar dengan gembira tanpa rasa takut.',
  ].join('\n\n'),
  closingQuote:
    'Setiap anak berhak merasa aman, didengar, dan dihargai di sekolahnya sendiri.',
  principalPhotoUrl: DEFAULT_PRINCIPAL_PHOTO_URL,
  preventionTitle: 'Pendekatan Preventif & Edukatif',
  preventionBody: `${SCHOOL_NAME} mengedepankan budaya empati, disiplin positif, dan keterlibatan orang tua untuk mencegah terjadinya kekerasan sejak dini.`,
  counselingPhotoUrl: DEFAULT_COUNSELING_PHOTO_URL,
};

export function isAllowedPhotoSource(url: string): boolean {
  const clean = url.trim();
  return (
    clean.length >= 1 &&
    clean.length <= SCHOOL_CONTENT_LIMITS.photoUrlMax &&
    ALLOWED_PHOTO_URL_REGEX.test(clean)
  );
}

export function splitParagraphs(body: string): string[] {
  return body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function validateSchoolContentInput(input: SchoolSiteContent): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  const checkText = (
    key: keyof SchoolSiteContent,
    label: string,
    min: number,
    max: number
  ) => {
    const val = input[key].trim();
    if (val.length < min) {
      errors[key] = `${label} minimal ${min} karakter.`;
    } else if (val.length > max) {
      errors[key] = `${label} maksimal ${max} karakter.`;
    }
  };

  checkText(
    'heroEyebrow',
    'Label tajuk beranda',
    SCHOOL_CONTENT_LIMITS.heroEyebrowMin,
    SCHOOL_CONTENT_LIMITS.heroEyebrowMax
  );
  checkText(
    'heroTitle',
    'Judul utama beranda',
    SCHOOL_CONTENT_LIMITS.heroTitleMin,
    SCHOOL_CONTENT_LIMITS.heroTitleMax
  );
  checkText(
    'heroSubtitle',
    'Narasi pembuka beranda',
    SCHOOL_CONTENT_LIMITS.heroSubtitleMin,
    SCHOOL_CONTENT_LIMITS.heroSubtitleMax
  );
  checkText(
    'heroCaption',
    'Keterangan foto sekolah',
    SCHOOL_CONTENT_LIMITS.heroCaptionMin,
    SCHOOL_CONTENT_LIMITS.heroCaptionMax
  );
  checkText(
    'principalName',
    'Nama Kepala Sekolah',
    SCHOOL_CONTENT_LIMITS.principalNameMin,
    SCHOOL_CONTENT_LIMITS.principalNameMax
  );
  checkText(
    'principalTitle',
    'Jabatan Kepala Sekolah',
    SCHOOL_CONTENT_LIMITS.principalTitleMin,
    SCHOOL_CONTENT_LIMITS.principalTitleMax
  );
  checkText(
    'greetingOpening',
    'Salam pembuka sambutan',
    SCHOOL_CONTENT_LIMITS.greetingOpeningMin,
    SCHOOL_CONTENT_LIMITS.greetingOpeningMax
  );
  checkText(
    'greetingBody',
    'Isi sambutan Kepala Sekolah',
    SCHOOL_CONTENT_LIMITS.greetingBodyMin,
    SCHOOL_CONTENT_LIMITS.greetingBodyMax
  );
  checkText(
    'closingQuote',
    'Kutipan penutup sambutan',
    SCHOOL_CONTENT_LIMITS.closingQuoteMin,
    SCHOOL_CONTENT_LIMITS.closingQuoteMax
  );
  checkText(
    'preventionTitle',
    'Judul narasi pencegahan',
    SCHOOL_CONTENT_LIMITS.preventionTitleMin,
    SCHOOL_CONTENT_LIMITS.preventionTitleMax
  );
  checkText(
    'preventionBody',
    'Narasi pendekatan pencegahan',
    SCHOOL_CONTENT_LIMITS.preventionBodyMin,
    SCHOOL_CONTENT_LIMITS.preventionBodyMax
  );

  if (!isAllowedPhotoSource(input.schoolPhotoUrl)) {
    errors.schoolPhotoUrl =
      'Foto sekolah harus berupa unggahan gambar, tautan HTTPS, atau foto bawaan.';
  }
  if (!isAllowedPhotoSource(input.principalPhotoUrl)) {
    errors.principalPhotoUrl =
      'Foto Kepala Sekolah harus berupa unggahan gambar, tautan HTTPS, atau foto bawaan.';
  }
  if (!isAllowedPhotoSource(input.counselingPhotoUrl)) {
    errors.counselingPhotoUrl =
      'Foto layanan konseling harus berupa unggahan gambar, tautan HTTPS, atau foto bawaan.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

