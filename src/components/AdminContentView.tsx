import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  Image as ImageIcon,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import type { SchoolSiteContent } from '../types/tppk';
import { compressImageFileToDataUrl } from '../utils/imageUtils';
import {
  DEFAULT_COUNSELING_PHOTO_URL,
  DEFAULT_PRINCIPAL_PHOTO_URL,
  DEFAULT_SCHOOL_CONTENT,
  DEFAULT_SCHOOL_PHOTO_URL,
  SCHOOL_CONTENT_LIMITS,
  validateSchoolContentInput,
} from '../utils/tppkLogic';

interface AdminContentViewProps {
  siteContent: SchoolSiteContent;
  isCloudSynced: boolean;
  onSaveContent: (next: SchoolSiteContent) => Promise<void>;
  onPreviewBeranda: () => void;
}

type PhotoFieldKey =
  | 'schoolPhotoUrl'
  | 'principalPhotoUrl'
  | 'counselingPhotoUrl';

export function AdminContentView({
  siteContent,
  isCloudSynced,
  onSaveContent,
  onPreviewBeranda,
}: AdminContentViewProps) {
  const [draft, setDraft] = useState<SchoolSiteContent>(siteContent);
  const [isDirty, setIsDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploadErrors, setUploadErrors] = useState<
    Partial<Record<PhotoFieldKey, string>>
  >({});
  const [uploadingField, setUploadingField] = useState<PhotoFieldKey | null>(
    null
  );
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (!isDirty) {
      setDraft(siteContent);
    }
  }, [siteContent, isDirty]);

  const updateField = <K extends keyof SchoolSiteContent>(
    key: K,
    value: SchoolSiteContent[K]
  ) => {
    setIsDirty(true);
    setSaveSuccess('');
    setSaveError('');
    setDraft((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handlePhotoUpload = async (
    field: PhotoFieldKey,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingField(field);
    setUploadErrors((prev) => ({ ...prev, [field]: undefined }));
    setSaveSuccess('');

    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      updateField(field, dataUrl);
    } catch (err) {
      setUploadErrors((prev) => ({
        ...prev,
        [field]:
          err instanceof Error
            ? err.message
            : 'Gagal memproses berkas foto yang dipilih.',
      }));
    } finally {
      setUploadingField(null);
    }
  };

  const handleResetPhoto = (field: PhotoFieldKey, defaultUrl: string) => {
    setUploadErrors((prev) => ({ ...prev, [field]: undefined }));
    updateField(field, defaultUrl);
  };

  const handleResetAll = () => {
    setDraft(DEFAULT_SCHOOL_CONTENT);
    setIsDirty(true);
    setErrors({});
    setUploadErrors({});
    setSaveSuccess('');
    setSaveError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaveSuccess('');
    setSaveError('');

    const validation = validateSchoolContentInput(draft);
    if (!validation.valid) {
      setErrors(validation.errors);
      setSaveError(
        'Periksa kembali kolom narasi atau tautan foto yang belum valid.'
      );
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      await onSaveContent(draft);
      setIsDirty(false);
      setSaveSuccess(
        isCloudSynced
          ? 'Perubahan narasi dan foto berhasil disimpan ke Cloud Firestore.'
          : 'Perubahan narasi dan foto berhasil diterapkan pada halaman aplikasi.'
      );
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan perubahan konten sekolah.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-teal-800">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Panel Khusus Administrator Sekolah</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Kelola Narasi &amp; Foto Halaman Sekolah
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Perbarui tajuk Beranda, sambutan Kepala Sekolah, narasi pencegahan, serta unggah foto resmi terbaru untuk mengganti gambar di halaman publik.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Semua ke Bawaan</span>
          </button>
          <button
            type="button"
            onClick={onPreviewBeranda}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Lihat Beranda</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Beranda Hero & School Photo */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              1. Narasi Utama Beranda &amp; Foto Lingkungan Sekolah
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ditampilkan pada bagian atas halaman Beranda dan Ringkasan TPPK.
            </p>
          </div>

          <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="adminHeroEyebrow"
                  className="block text-sm font-medium text-slate-800"
                >
                  Label Tajuk Atas <span className="text-red-600">*</span>
                </label>
                <input
                  id="adminHeroEyebrow"
                  type="text"
                  maxLength={SCHOOL_CONTENT_LIMITS.heroEyebrowMax}
                  value={draft.heroEyebrow}
                  onChange={(e) => updateField('heroEyebrow', e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
                {errors.heroEyebrow && (
                  <p className="text-xs text-red-600">{errors.heroEyebrow}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="adminHeroTitle"
                  className="block text-sm font-medium text-slate-800"
                >
                  Judul Utama Beranda <span className="text-red-600">*</span>
                </label>
                <input
                  id="adminHeroTitle"
                  type="text"
                  maxLength={SCHOOL_CONTENT_LIMITS.heroTitleMax}
                  value={draft.heroTitle}
                  onChange={(e) => updateField('heroTitle', e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
                {errors.heroTitle && (
                  <p className="text-xs text-red-600">{errors.heroTitle}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="adminHeroSubtitle"
                  className="block text-sm font-medium text-slate-800"
                >
                  Narasi Pengantar Beranda <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="adminHeroSubtitle"
                  rows={3}
                  maxLength={SCHOOL_CONTENT_LIMITS.heroSubtitleMax}
                  value={draft.heroSubtitle}
                  onChange={(e) => updateField('heroSubtitle', e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
                {errors.heroSubtitle && (
                  <p className="text-xs text-red-600">{errors.heroSubtitle}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="adminHeroCaption"
                  className="block text-sm font-medium text-slate-800"
                >
                  Keterangan Bawah Foto Sekolah <span className="text-red-600">*</span>
                </label>
                <input
                  id="adminHeroCaption"
                  type="text"
                  maxLength={SCHOOL_CONTENT_LIMITS.heroCaptionMax}
                  value={draft.heroCaption}
                  onChange={(e) => updateField('heroCaption', e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
                {errors.heroCaption && (
                  <p className="text-xs text-red-600">{errors.heroCaption}</p>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-teal-700" />
                  <span>Foto Lingkungan Sekolah (16:9)</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleResetPhoto('schoolPhotoUrl', DEFAULT_SCHOOL_PHOTO_URL)
                  }
                  className="text-xs font-medium text-teal-800 hover:text-teal-900 whitespace-nowrap shrink-0"
                >
                  Reset Foto Bawaan
                </button>
              </div>

              <div className="aspect-video w-full rounded-lg overflow-hidden bg-slate-200 border border-slate-200">
                <img
                  src={draft.schoolPhotoUrl}
                  alt="Pratinjau foto lingkungan sekolah"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="uploadSchoolPhoto"
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
                >
                  <Upload className="w-3.5 h-3.5 text-teal-700" />
                  <span>
                    {uploadingField === 'schoolPhotoUrl'
                      ? 'Memproses foto...'
                      : 'Unggah Foto Baru (JPG/PNG/WebP)'}
                  </span>
                </label>
                <input
                  id="uploadSchoolPhoto"
                  data-testid="upload-school-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handlePhotoUpload('schoolPhotoUrl', e)}
                  className="sr-only"
                />

                <div className="space-y-1">
                  <label
                    htmlFor="schoolPhotoUrlInput"
                    className="block text-xs text-slate-600"
                  >
                    Atau masukkan URL foto HTTPS / aset sekolah
                  </label>
                  <input
                    id="schoolPhotoUrlInput"
                    type="text"
                    value={
                      draft.schoolPhotoUrl.startsWith('data:')
                        ? ''
                        : draft.schoolPhotoUrl
                    }
                    placeholder={
                      draft.schoolPhotoUrl.startsWith('data:')
                        ? 'Menggunakan foto unggahan lokal (otomatis terkompresi)'
                        : 'https://...'
                    }
                    onChange={(e) =>
                      updateField('schoolPhotoUrl', e.target.value)
                    }
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>
                {(uploadErrors.schoolPhotoUrl || errors.schoolPhotoUrl) && (
                  <p className="text-xs text-red-600" role="alert">
                    {uploadErrors.schoolPhotoUrl || errors.schoolPhotoUrl}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Principal Greeting & Portrait */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              2. Sambutan &amp; Foto Kepala Sekolah
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mengubah nama, jabatan, isi sambutan, kutipan komitmen, dan foto potret Kepala Sekolah di Beranda.
            </p>
          </div>

          <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="adminPrincipalName"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Nama Kepala Sekolah <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="adminPrincipalName"
                    type="text"
                    maxLength={SCHOOL_CONTENT_LIMITS.principalNameMax}
                    value={draft.principalName}
                    onChange={(e) =>
                      updateField('principalName', e.target.value)
                    }
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                  {errors.principalName && (
                    <p className="text-xs text-red-600">
                      {errors.principalName}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="adminPrincipalTitle"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Jabatan / Keterangan <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="adminPrincipalTitle"
                    type="text"
                    maxLength={SCHOOL_CONTENT_LIMITS.principalTitleMax}
                    value={draft.principalTitle}
                    onChange={(e) =>
                      updateField('principalTitle', e.target.value)
                    }
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                  {errors.principalTitle && (
                    <p className="text-xs text-red-600">
                      {errors.principalTitle}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="adminGreetingOpening"
                  className="block text-sm font-medium text-slate-800"
                >
                  Salam Pembuka <span className="text-red-600">*</span>
                </label>
                <input
                  id="adminGreetingOpening"
                  type="text"
                  maxLength={SCHOOL_CONTENT_LIMITS.greetingOpeningMax}
                  value={draft.greetingOpening}
                  onChange={(e) =>
                    updateField('greetingOpening', e.target.value)
                  }
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
                {errors.greetingOpening && (
                  <p className="text-xs text-red-600">
                    {errors.greetingOpening}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="adminGreetingBody"
                  className="block text-sm font-medium text-slate-800"
                >
                  Isi Sambutan (pisahkan paragraf dengan baris kosong){' '}
                  <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="adminGreetingBody"
                  rows={6}
                  maxLength={SCHOOL_CONTENT_LIMITS.greetingBodyMax}
                  value={draft.greetingBody}
                  onChange={(e) => updateField('greetingBody', e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
                {errors.greetingBody && (
                  <p className="text-xs text-red-600">{errors.greetingBody}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="adminClosingQuote"
                  className="block text-sm font-medium text-slate-800"
                >
                  Pesan Komitmen Penutup <span className="text-red-600">*</span>
                </label>
                <input
                  id="adminClosingQuote"
                  type="text"
                  maxLength={SCHOOL_CONTENT_LIMITS.closingQuoteMax}
                  value={draft.closingQuote}
                  onChange={(e) => updateField('closingQuote', e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
                {errors.closingQuote && (
                  <p className="text-xs text-red-600">{errors.closingQuote}</p>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-teal-700" />
                  <span>Foto Potret Kepala Sekolah (3:4)</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleResetPhoto(
                      'principalPhotoUrl',
                      DEFAULT_PRINCIPAL_PHOTO_URL
                    )
                  }
                  className="text-xs font-medium text-teal-800 hover:text-teal-900 whitespace-nowrap shrink-0"
                >
                  Reset Foto Bawaan
                </button>
              </div>

              <div className="aspect-[3/4] max-h-72 mx-auto rounded-lg overflow-hidden bg-slate-200 border border-slate-200">
                <img
                  src={draft.principalPhotoUrl}
                  alt="Pratinjau foto Kepala Sekolah"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="uploadPrincipalPhoto"
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
                >
                  <Upload className="w-3.5 h-3.5 text-teal-700" />
                  <span>
                    {uploadingField === 'principalPhotoUrl'
                      ? 'Memproses foto...'
                      : 'Unggah Foto Baru (JPG/PNG/WebP)'}
                  </span>
                </label>
                <input
                  id="uploadPrincipalPhoto"
                  data-testid="upload-principal-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handlePhotoUpload('principalPhotoUrl', e)}
                  className="sr-only"
                />

                <div className="space-y-1">
                  <label
                    htmlFor="principalPhotoUrlInput"
                    className="block text-xs text-slate-600"
                  >
                    Atau masukkan URL foto HTTPS / aset sekolah
                  </label>
                  <input
                    id="principalPhotoUrlInput"
                    type="text"
                    value={
                      draft.principalPhotoUrl.startsWith('data:')
                        ? ''
                        : draft.principalPhotoUrl
                    }
                    placeholder={
                      draft.principalPhotoUrl.startsWith('data:')
                        ? 'Menggunakan foto unggahan lokal (otomatis terkompresi)'
                        : 'https://...'
                    }
                    onChange={(e) =>
                      updateField('principalPhotoUrl', e.target.value)
                    }
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>
                {(uploadErrors.principalPhotoUrl ||
                  errors.principalPhotoUrl) && (
                  <p className="text-xs text-red-600" role="alert">
                    {uploadErrors.principalPhotoUrl || errors.principalPhotoUrl}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Prevention & Counseling Spotlight */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              3. Narasi Pencegahan &amp; Foto Layanan Konseling
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ditampilkan pada kolom sorotan halaman Program Pencegahan &amp; Tim TPPK.
            </p>
          </div>

          <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="adminPreventionTitle"
                  className="block text-sm font-medium text-slate-800"
                >
                  Judul Sorotan Pencegahan{' '}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  id="adminPreventionTitle"
                  type="text"
                  maxLength={SCHOOL_CONTENT_LIMITS.preventionTitleMax}
                  value={draft.preventionTitle}
                  onChange={(e) =>
                    updateField('preventionTitle', e.target.value)
                  }
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
                {errors.preventionTitle && (
                  <p className="text-xs text-red-600">
                    {errors.preventionTitle}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="adminPreventionBody"
                  className="block text-sm font-medium text-slate-800"
                >
                  Narasi Pendekatan Preventif{' '}
                  <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="adminPreventionBody"
                  rows={4}
                  maxLength={SCHOOL_CONTENT_LIMITS.preventionBodyMax}
                  value={draft.preventionBody}
                  onChange={(e) =>
                    updateField('preventionBody', e.target.value)
                  }
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
                {errors.preventionBody && (
                  <p className="text-xs text-red-600">
                    {errors.preventionBody}
                  </p>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-teal-700" />
                  <span>Foto Layanan Konseling (4:3)</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleResetPhoto(
                      'counselingPhotoUrl',
                      DEFAULT_COUNSELING_PHOTO_URL
                    )
                  }
                  className="text-xs font-medium text-teal-800 hover:text-teal-900 whitespace-nowrap shrink-0"
                >
                  Reset Foto Bawaan
                </button>
              </div>

              <div className="aspect-[4/3] w-full rounded-lg overflow-hidden bg-slate-200 border border-slate-200">
                <img
                  src={draft.counselingPhotoUrl}
                  alt="Pratinjau foto layanan konseling"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="uploadCounselingPhoto"
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
                >
                  <Upload className="w-3.5 h-3.5 text-teal-700" />
                  <span>
                    {uploadingField === 'counselingPhotoUrl'
                      ? 'Memproses foto...'
                      : 'Unggah Foto Baru (JPG/PNG/WebP)'}
                  </span>
                </label>
                <input
                  id="uploadCounselingPhoto"
                  data-testid="upload-counseling-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handlePhotoUpload('counselingPhotoUrl', e)}
                  className="sr-only"
                />

                <div className="space-y-1">
                  <label
                    htmlFor="counselingPhotoUrlInput"
                    className="block text-xs text-slate-600"
                  >
                    Atau masukkan URL foto HTTPS / aset sekolah
                  </label>
                  <input
                    id="counselingPhotoUrlInput"
                    type="text"
                    value={
                      draft.counselingPhotoUrl.startsWith('data:')
                        ? ''
                        : draft.counselingPhotoUrl
                    }
                    placeholder={
                      draft.counselingPhotoUrl.startsWith('data:')
                        ? 'Menggunakan foto unggahan lokal (otomatis terkompresi)'
                        : 'https://...'
                    }
                    onChange={(e) =>
                      updateField('counselingPhotoUrl', e.target.value)
                    }
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>
                {(uploadErrors.counselingPhotoUrl ||
                  errors.counselingPhotoUrl) && (
                  <p className="text-xs text-red-600" role="alert">
                    {uploadErrors.counselingPhotoUrl ||
                      errors.counselingPhotoUrl}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Save Bar */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            {saveSuccess && (
              <p className="text-xs font-medium text-emerald-700" role="status">
                {saveSuccess}
              </p>
            )}
            {saveError && (
              <p className="text-xs font-medium text-red-600" role="alert">
                {saveError}
              </p>
            )}
            {!saveSuccess && !saveError && (
              <p className="text-xs text-slate-500">
                {isDirty
                  ? 'Ada perubahan narasi atau foto yang belum disimpan.'
                  : 'Semua perubahan saat ini sudah tersinkronisasi.'}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={saving || uploadingField !== null}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
          </button>
        </section>
      </form>
    </div>
  );
}
