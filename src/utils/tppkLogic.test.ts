import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDashboardMetrics,
  DEFAULT_SCHOOL_CONTENT,
  filterIncidents,
  findTicketByCodeAndPin,
  generateTicketCode,
  generateTrackingPin,
  getNextRecommendedStatus,
  isAllowedPhotoSource,
  splitParagraphs,
  TICKET_CODE_REGEX,
  TRACKING_PIN_REGEX,
  validateActionLogInput,
  validateIncidentInput,
  validatePreventionProgramInput,
  validateSchoolContentInput,
  validateTppkMemberInput,
} from './tppkLogic';
import type { IncidentReport, PreventionProgram } from '../types/tppk';

const SAMPLE_INCIDENTS: IncidentReport[] = [
  {
    id: 'inc-1',
    ticketCode: 'TPPK-2026-0001',
    trackingPin: '482910',
    reporterUid: 'demo-user',
    reporterRole: 'Orang Tua / Wali',
    isConfidential: true,
    reporterName: 'Pelapor Dirahasiakan',
    category: 'Perundungan (Bullying)',
    urgency: 'Tinggi',
    status: 'Pemeriksaan & Pendampingan',
    title: 'Ejekan berulang terhadap murid kelas 4 di jam istirahat',
    description: 'Murid mengalami ejekan verbal berulang di area kantin selama tiga hari berturut-turut.',
    location: 'Area Kantin Sekolah',
    incidentDate: '2026-12-05',
    victimInfo: 'Murid R (Kelas 4A)',
    allegedPerpetratorInfo: 'Kelompok murid kelas 5',
    assignedToName: 'Ibu Hj. Nurhayati, S.Pd',
    recoveryPlan: 'Konseling psikososial mingguan dan pengawasan wali kelas.',
    createdAtIso: '2026-12-05T09:15:00Z',
    updatedAtIso: '2026-12-06T10:30:00Z',
    actionLogs: [],
  },
  {
    id: 'inc-2',
    ticketCode: 'TPPK-2026-0002',
    trackingPin: '193847',
    reporterUid: 'demo-user',
    reporterRole: 'Guru / Staf',
    isConfidential: false,
    reporterName: 'Bapak Muh. Ridwan, S.Pd',
    category: 'Kekerasan Fisik',
    urgency: 'Sedang',
    status: 'Pemulihan & Selesai',
    title: 'Dorong-mendorong saat antre upacara bendera',
    description: 'Terjadi aksi saling dorong yang menyebabkan murid terjatuh dan lecet ringan di lutut.',
    location: 'Lapangan Upacara',
    incidentDate: '2026-12-01',
    victimInfo: 'Murid A (Kelas 3B)',
    allegedPerpetratorInfo: 'Murid F (Kelas 3B)',
    assignedToName: 'Bapak Muh. Ridwan, S.Pd',
    recoveryPlan: 'Mediasi orang tua dan pembinaan empati selesai dilaksanakan.',
    createdAtIso: '2026-12-01T08:00:00Z',
    updatedAtIso: '2026-12-04T11:00:00Z',
    actionLogs: [],
  },
];

const SAMPLE_PROGRAMS: PreventionProgram[] = [
  {
    id: 'prog-1',
    title: 'Deklarasi Sekolah Ramah Anak',
    category: 'Kampanye Sekolah Aman',
    targetAudience: 'Seluruh Murid Kelas 1–6',
    scheduleDate: '2026-12-15',
    coordinator: 'Ibu Hj. Nurhayati, S.Pd',
    status: 'Terjadwal',
    description: 'Penandatanganan komitmen bersama anti-kekerasan oleh murid, guru, dan komite sekolah.',
    isPublic: true,
    createdByUid: 'admin-1',
    createdAtIso: '2026-12-01T08:00:00Z',
    updatedAtIso: '2026-12-01T08:00:00Z',
  },
];

test('validateIncidentInput rejects empty required fields and accepts valid input', () => {
  const invalid = validateIncidentInput({
    reporterRole: 'Murid',
    isConfidential: false,
    reporterName: '',
    category: '',
    urgency: '',
    title: 'abc',
    description: 'terlalu pendek',
    location: '',
    incidentDate: 'invalid',
    victimInfo: '',
    allegedPerpetratorInfo: '',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.category);
  assert.ok(invalid.errors.urgency);
  assert.ok(invalid.errors.title);
  assert.ok(invalid.errors.description);
  assert.ok(invalid.errors.reporterName);

  const valid = validateIncidentInput({
    reporterRole: 'Murid',
    isConfidential: true,
    reporterName: '',
    category: 'Perundungan (Bullying)',
    urgency: 'Tinggi',
    title: 'Perundungan verbal di lorong kelas 5',
    description: 'Kejadian terjadi saat jam istirahat kedua dan disaksikan dua teman sekelas.',
    location: 'Lorong Kelas 5',
    incidentDate: '2026-12-09',
    victimInfo: 'Murid K (Kelas 5A)',
    allegedPerpetratorInfo: 'Belum diketahui',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('generateTicketCode increments sequential codes and matches blueprint regex', () => {
  const code = generateTicketCode(['TPPK-2026-0001', 'TPPK-2026-0004'], 2026);
  assert.equal(code, 'TPPK-2026-0005');
  assert.match(code, TICKET_CODE_REGEX);

  const first = generateTicketCode([], 2026);
  assert.equal(first, 'TPPK-2026-0001');
});

test('generateTrackingPin produces valid 6-digit numeric PIN', () => {
  const pin = generateTrackingPin(() => 0.5);
  assert.match(pin, TRACKING_PIN_REGEX);
  assert.equal(pin.length, 6);
});

test('findTicketByCodeAndPin performs case-insensitive ticket lookup with exact PIN', () => {
  const hit = findTicketByCodeAndPin(SAMPLE_INCIDENTS, ' tppk-2026-0001 ', '482910');
  assert.equal(hit?.id, 'inc-1');

  const wrongPin = findTicketByCodeAndPin(SAMPLE_INCIDENTS, 'TPPK-2026-0001', '000000');
  assert.equal(wrongPin, null);
});

test('filterIncidents filters by search, status, urgency, and prioritizes active cases', () => {
  const all = filterIncidents(SAMPLE_INCIDENTS, {
    search: '',
    status: 'Semua',
    category: 'Semua',
    urgency: 'Semua',
  });
  assert.equal(all.length, 2);
  assert.equal(all[0].id, 'inc-1');

  const bySearch = filterIncidents(SAMPLE_INCIDENTS, {
    search: 'kantin',
    status: 'Semua',
    category: 'Semua',
    urgency: 'Semua',
  });
  assert.equal(bySearch.length, 1);
  assert.equal(bySearch[0].ticketCode, 'TPPK-2026-0001');
});

test('computeDashboardMetrics calculates counts and resolution rate accurately', () => {
  const metrics = computeDashboardMetrics(SAMPLE_INCIDENTS, SAMPLE_PROGRAMS);
  assert.equal(metrics.totalReports, 2);
  assert.equal(metrics.activeCases, 1);
  assert.equal(metrics.urgentCases, 1);
  assert.equal(metrics.resolvedCases, 1);
  assert.equal(metrics.resolutionRatePercent, 50);
  assert.equal(metrics.activeProgramsCount, 1);
});

test('getNextRecommendedStatus and action/program validators behave deterministically', () => {
  assert.equal(getNextRecommendedStatus('Diterima'), 'Verifikasi & Triase');
  assert.equal(getNextRecommendedStatus('Pemulihan & Selesai'), 'Pemulihan & Selesai');

  assert.equal(
    validateActionLogInput({
      authorName: 'Ketua TPPK',
      actionType: 'Triase & Asesmen',
      notes: 'Telah dilakukan asesmen awal kepada pelapor dan wali kelas.',
      statusAfter: 'Verifikasi & Triase',
    }).valid,
    true
  );

  assert.equal(
    validatePreventionProgramInput({
      title: 'Workshop Sekolah Aman',
      category: 'Pelatihan Guru & Staf',
      targetAudience: 'Seluruh Guru UPT SD Negeri 029 Bentenna',
      scheduleDate: '2026-12-20',
      coordinator: 'Ketua TPPK',
      status: 'Terjadwal',
      description: 'Pelatihan mekanisme deteksi dini dan pendampingan ramah anak.',
    }).valid,
    true
  );
});

test('validateSchoolContentInput accepts default content and rejects empty text or unsafe photo URLs', () => {
  const defaultCheck = validateSchoolContentInput(DEFAULT_SCHOOL_CONTENT);
  assert.equal(defaultCheck.valid, true);
  assert.deepEqual(defaultCheck.errors, {});

  const invalid = validateSchoolContentInput({
    ...DEFAULT_SCHOOL_CONTENT,
    heroTitle: 'Hi',
    principalName: '',
    greetingBody: 'Singkat',
    schoolPhotoUrl: 'javascript:alert(1)',
    principalPhotoUrl: 'http://insecure.example.com/photo.jpg',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.heroTitle);
  assert.ok(invalid.errors.principalName);
  assert.ok(invalid.errors.greetingBody);
  assert.ok(invalid.errors.schoolPhotoUrl);
  assert.ok(invalid.errors.principalPhotoUrl);

  assert.equal(
    isAllowedPhotoSource('data:image/jpeg;base64,/9j/4AAQSkZJRg=='),
    true
  );
  assert.equal(isAllowedPhotoSource('https://example.com/foto.png'), true);
  assert.equal(isAllowedPhotoSource('data:text/html;base64,PGI+'), false);
  assert.equal(splitParagraphs('Paragraf satu\n\nParagraf dua').length, 2);
});

test('validateTppkMemberInput validates TPPK member fields according to blueprint bounds', () => {
  const valid = validateTppkMemberInput({
    fullName: 'Ibu Hj. Nurhayati, S.Pd',
    position: 'Guru Kelas VI & Koordinator Kesiswaan',
    element: 'Pendidik / Guru',
    roleInTeam: 'Ketua TPPK',
    dutySummary: 'Memimpin koordinasi pencegahan dan penanganan kasus di sekolah.',
    isActive: true,
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});

  const invalid = validateTppkMemberInput({
    fullName: 'Ab',
    position: 'Gr',
    element: 'Pendidik / Guru',
    roleInTeam: 'Anggota',
    dutySummary: 'OK',
    isActive: false,
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.fullName);
  assert.ok(invalid.errors.position);
  assert.ok(invalid.errors.dutySummary);
});

