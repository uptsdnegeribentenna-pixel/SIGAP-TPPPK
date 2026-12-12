import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Copy,
  Lock,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type {
  IncidentReport,
  NewIncidentInput,
  ReporterRole,
  UrgencyLevel,
  ViolenceCategory,
} from '../types/tppk';
import {
  FIELD_LIMITS,
  SCHOOL_NAME,
  URGENCY_LEVELS,
  validateIncidentInput,
  VIOLENCE_CATEGORIES,
} from '../utils/tppkLogic';

interface ReportFormViewProps {
  onSubmitReport: (input: NewIncidentInput) => Promise<IncidentReport>;
  onTrackTicket: (ticketCode: string, trackingPin: string) => void;
}

const REPORTER_ROLES: ReporterRole[] = [
  'Siswa',
  'Orang Tua / Wali',
  'Guru / Staf',
  'Saksi / Masyarakat',
];

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function ReportFormView({
  onSubmitReport,
  onTrackTicket,
}: ReportFormViewProps) {
  const [form, setForm] = useState<NewIncidentInput>({
    reporterRole: 'Orang Tua / Wali',
    isConfidential: true,
    reporterName: '',
    category: '',
    urgency: '',
    title: '',
    description: '',
    location: '',
    incidentDate: getTodayIso(),
    victimInfo: '',
    allegedPerpetratorInfo: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedIncident, setSubmittedIncident] =
    useState<IncidentReport | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const validation = validateIncidentInput(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const created = await onSubmitReport(form);
      setSubmittedIncident(created);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Gagal mengirim laporan. Silakan periksa isian dan coba lagi.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyTicket = async () => {
    if (!submittedIncident) return;
    const text = `Kode Tiket: ${submittedIncident.ticketCode} | PIN Lacak: ${submittedIncident.trackingPin}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleCreateAnother = () => {
    setSubmittedIncident(null);
    setCopied(false);
    setForm({
      reporterRole: 'Orang Tua / Wali',
      isConfidential: true,
      reporterName: '',
      category: '',
      urgency: '',
      title: '',
      description: '',
      location: '',
      incidentDate: getTodayIso(),
      victimInfo: '',
      allegedPerpetratorInfo: '',
    });
  };

  if (submittedIncident) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-4">
          <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-700 shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-slate-900">
              Laporan Berhasil Diterima oleh TPPK
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Simpan kode tiket dan PIN pelacakan di bawah ini untuk memantau perkembangan penanganan kasus secara tertutup di {SCHOOL_NAME}.
            </p>
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">Kode Tiket Laporan</p>
            <p
              data-testid="submitted-ticket-code"
              className="text-xl font-mono font-semibold text-slate-900 tabular-nums mt-1"
            >
              {submittedIncident.ticketCode}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">PIN Pelacakan (6 Digit)</p>
            <p
              data-testid="submitted-tracking-pin"
              className="text-xl font-mono font-semibold text-teal-800 tabular-nums mt-1"
            >
              {submittedIncident.trackingPin}
            </p>
          </div>
        </div>

        <div className="text-xs text-slate-600 space-y-1 bg-slate-50 rounded-lg p-4 border border-slate-200">
          <p>
            <span className="font-semibold text-slate-800">Ringkasan:</span>{' '}
            {submittedIncident.title}
          </p>
          <p>
            <span className="font-semibold text-slate-800">Kategori:</span>{' '}
            {submittedIncident.category} ·{' '}
            <span className="font-semibold text-slate-800">Urgensi:</span>{' '}
            {submittedIncident.urgency}
          </p>
          <p>
            <span className="font-semibold text-slate-800">Kerahasiaan:</span>{' '}
            {submittedIncident.isConfidential
              ? 'Identitas pelapor dirahasiakan'
              : submittedIncident.reporterName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() =>
              onTrackTicket(
                submittedIncident.ticketCode,
                submittedIncident.trackingPin
              )
            }
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Search className="w-4 h-4" />
            <span>Lacak Tiket Ini</span>
          </button>

          <button
            type="button"
            onClick={handleCopyTicket}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <Copy className="w-4 h-4" />
            <span>{copied ? 'Tersalin' : 'Salin Kode & PIN'}</span>
          </button>

          <button
            type="button"
            onClick={handleCreateAnother}
            className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Buat Laporan Baru
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="space-y-1.5 pb-6 border-b border-slate-100">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Formulir Pelaporan Tindak Kekerasan
          </h1>
          <p className="text-sm text-slate-600">
            Sampaikan kejadian kekerasan atau perundungan di {SCHOOL_NAME}. Setiap laporan mendapat nomor tiket untuk pemantauan progres.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="pt-6 space-y-6">
          {/* Privacy Toggle */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Lock className="w-4 h-4 text-teal-700 mt-0.5 shrink-0" />
              <div className="space-y-0.5">
                <label
                  htmlFor="isConfidential"
                  className="text-sm font-semibold text-slate-900 cursor-pointer"
                >
                  Lindungi Identitas Pelapor (Mode Rahasia)
                </label>
                <p className="text-xs text-slate-600">
                  Nama pelapor disamarkan sebagai &ldquo;Pelapor Dirahasiakan&rdquo; dalam daftar kasus.
                </p>
              </div>
            </div>
            <input
              id="isConfidential"
              type="checkbox"
              checked={form.isConfidential}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  isConfidential: e.target.checked,
                }))
              }
              className="h-5 w-5 rounded border-slate-300 text-teal-700 focus:ring-teal-700 cursor-pointer shrink-0"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label
                htmlFor="reporterRole"
                className="block text-sm font-medium text-slate-800"
              >
                Peran Pelapor
              </label>
              <select
                id="reporterRole"
                value={form.reporterRole}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    reporterRole: e.target.value as ReporterRole,
                  }))
                }
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
              >
                {REPORTER_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reporterName"
                className="block text-sm font-medium text-slate-800"
              >
                Nama Pelapor {!form.isConfidential && <span className="text-red-600">*</span>}
              </label>
              <input
                id="reporterName"
                type="text"
                disabled={form.isConfidential}
                value={form.isConfidential ? 'Pelapor Dirahasiakan' : form.reporterName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, reporterName: e.target.value }))
                }
                maxLength={FIELD_LIMITS.reporterNameMax}
                placeholder="Nama lengkap atau panggilan"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
              {errors.reporterName && (
                <p className="text-xs text-red-600" role="alert">
                  {errors.reporterName}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label
                htmlFor="category"
                className="block text-sm font-medium text-slate-800"
              >
                Jenis Tindak Kekerasan <span className="text-red-600">*</span>
              </label>
              <select
                id="category"
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    category: e.target.value as ViolenceCategory | '',
                  }))
                }
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
              >
                <option value="">Pilih kategori kekerasan</option>
                {VIOLENCE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="text-xs text-red-600" role="alert">
                  {errors.category}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="urgency"
                className="block text-sm font-medium text-slate-800"
              >
                Tingkat Urgensi <span className="text-red-600">*</span>
              </label>
              <select
                id="urgency"
                value={form.urgency}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    urgency: e.target.value as UrgencyLevel | '',
                  }))
                }
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
              >
                <option value="">Pilih tingkat urgensi</option>
                {URGENCY_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
              {errors.urgency && (
                <p className="text-xs text-red-600" role="alert">
                  {errors.urgency}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="incidentTitle"
              className="block text-sm font-medium text-slate-800"
            >
              Ringkasan Singkat Kejadian <span className="text-red-600">*</span>
            </label>
            <input
              id="incidentTitle"
              type="text"
              value={form.title}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, title: e.target.value }))
              }
              maxLength={FIELD_LIMITS.titleMax}
              placeholder="Contoh: Perundungan verbal terhadap siswa kelas 5 di jam istirahat"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
            {errors.title && (
              <p className="text-xs text-red-600" role="alert">
                {errors.title}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label
                htmlFor="incidentDate"
                className="block text-sm font-medium text-slate-800"
              >
                Tanggal Kejadian <span className="text-red-600">*</span>
              </label>
              <input
                id="incidentDate"
                type="date"
                value={form.incidentDate}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, incidentDate: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
              {errors.incidentDate && (
                <p className="text-xs text-red-600" role="alert">
                  {errors.incidentDate}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="incidentLocation"
                className="block text-sm font-medium text-slate-800"
              >
                Lokasi Kejadian <span className="text-red-600">*</span>
              </label>
              <input
                id="incidentLocation"
                type="text"
                value={form.location}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, location: e.target.value }))
                }
                maxLength={FIELD_LIMITS.locationMax}
                placeholder="Mis. Kantin sekolah, Ruang Kelas 4B"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
              {errors.location && (
                <p className="text-xs text-red-600" role="alert">
                  {errors.location}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label
                htmlFor="victimInfo"
                className="block text-sm font-medium text-slate-800"
              >
                Identitas / Inisial Korban <span className="text-red-600">*</span>
              </label>
              <input
                id="victimInfo"
                type="text"
                value={form.victimInfo}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, victimInfo: e.target.value }))
                }
                maxLength={FIELD_LIMITS.victimInfoMax}
                placeholder="Mis. Siswa R (Kelas 4A)"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
              {errors.victimInfo && (
                <p className="text-xs text-red-600" role="alert">
                  {errors.victimInfo}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="allegedPerpetratorInfo"
                className="block text-sm font-medium text-slate-800"
              >
                Pihak Terduga (Opsional)
              </label>
              <input
                id="allegedPerpetratorInfo"
                type="text"
                value={form.allegedPerpetratorInfo}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    allegedPerpetratorInfo: e.target.value,
                  }))
                }
                maxLength={FIELD_LIMITS.perpetratorMax}
                placeholder="Mis. Siswa kelas atas / belum diketahui"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="incidentDescription"
              className="block text-sm font-medium text-slate-800"
            >
              Kronologi Kejadian <span className="text-red-600">*</span>
            </label>
            <textarea
              id="incidentDescription"
              rows={5}
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
              maxLength={FIELD_LIMITS.descriptionMax}
              placeholder="Ceritakan urutan kejadian, waktu perkiraan, dampak yang dialami siswa, serta saksi yang mengetahui."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>{errors.description ? '' : 'Minimal 15 karakter'}</span>
              <span className="tabular-nums">
                {form.description.length}/{FIELD_LIMITS.descriptionMax}
              </span>
            </div>
            {errors.description && (
              <p className="text-xs text-red-600" role="alert">
                {errors.description}
              </p>
            )}
          </div>

          {submitError && (
            <div
              role="alert"
              className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700"
            >
              {submitError}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Mengirim Laporan...' : 'Kirim Laporan'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Sidebar Guidance */}
      <aside className="lg:col-span-4 space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0" />
            <h2 className="text-base font-semibold text-slate-900">
              Jaminan Perlindungan Pelapor
            </h2>
          </div>
          <ul className="space-y-3 text-sm text-slate-600 leading-relaxed">
            <li>
              1. Identitas pelapor dan korban dirahasiakan dari pihak yang tidak berkepentingan.
            </li>
            <li>
              2. Laporan langsung ditinjau oleh Ketua dan Koordinator Penanganan TPPK {SCHOOL_NAME}.
            </li>
            <li>
              3. Pendampingan psikososial diutamakan agar siswa tetap merasa aman bersekolah.
            </li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
