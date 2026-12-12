import { useEffect, useState, type FormEvent } from 'react';
import {
  Calendar,
  HeartHandshake,
  Phone,
  Plus,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import type {
  NewPreventionProgramInput,
  PreventionProgram,
  ProgramCategory,
  ProgramStatus,
  SchoolSiteContent,
  TppkMember,
} from '../types/tppk';
import {
  FIELD_LIMITS,
  SCHOOL_NAME,
  validatePreventionProgramInput,
} from '../utils/tppkLogic';
import { ProgramStatusIndicator } from './StatusText';

interface PreventionAndTeamViewProps {
  programs: PreventionProgram[];
  members: TppkMember[];
  siteContent: SchoolSiteContent;
  onCreateProgram: (input: NewPreventionProgramInput) => Promise<void>;
  onUpdateProgramStatus: (
    programId: string,
    status: ProgramStatus
  ) => Promise<void>;
}

const PROGRAM_CATEGORIES: ProgramCategory[] = [
  'Sosialisasi Anti-Perundungan',
  'Pelatihan Guru & Staf',
  'Konseling & Kesehatan Mental',
  'Parenting & Komite Sekolah',
  'Kampanye Sekolah Aman',
];

export function PreventionAndTeamView({
  programs,
  members,
  siteContent,
  onCreateProgram,
  onUpdateProgramStatus,
}: PreventionAndTeamViewProps) {
  const [activeTab, setActiveTab] = useState<'pencegahan' | 'tim'>('pencegahan');
  const [showAddForm, setShowAddForm] = useState(false);
  const [counselingImgFailed, setCounselingImgFailed] = useState(false);

  useEffect(() => {
    setCounselingImgFailed(false);
  }, [siteContent.counselingPhotoUrl]);

  const [form, setForm] = useState<NewPreventionProgramInput>({
    title: '',
    category: 'Sosialisasi Anti-Perundungan',
    targetAudience: '',
    scheduleDate: new Date().toISOString().slice(0, 10),
    coordinator: '',
    status: 'Terjadwal',
    description: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validatePreventionProgramInput(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await onCreateProgram(form);
      setShowAddForm(false);
      setForm({
        title: '',
        category: 'Sosialisasi Anti-Perundungan',
        targetAudience: '',
        scheduleDate: new Date().toISOString().slice(0, 10),
        coordinator: '',
        status: 'Terjadwal',
        description: '',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation Segmented Control */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Navigasi pencegahan dan tim TPPK"
          className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pencegahan'}
            onClick={() => setActiveTab('pencegahan')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'pencegahan'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Program Pencegahan & Edukasi
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'tim'}
            onClick={() => setActiveTab('tim')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'tim'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Struktur Tim TPPK & SOP
          </button>
        </div>

        {activeTab === 'pencegahan' && (
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
          >
            {showAddForm ? (
              <>
                <X className="w-4 h-4" />
                <span>Tutup Formulir</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>Tambah Program</span>
              </>
            )}
          </button>
        )}
      </div>

      {activeTab === 'pencegahan' ? (
        <div className="space-y-6">
          {showAddForm && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-900">
                Tambah Agenda Pencegahan Kekerasan
              </h2>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="progTitle"
                      className="block text-sm font-medium text-slate-800"
                    >
                      Nama Program <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="progTitle"
                      type="text"
                      value={form.title}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, title: e.target.value }))
                      }
                      maxLength={FIELD_LIMITS.programTitleMax}
                      placeholder="Contoh: Sosialisasi Sahabat Tanpa Bullying Kelas 4"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                    />
                    {errors.title && (
                      <p className="text-xs text-red-600">{errors.title}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="progCategory"
                      className="block text-sm font-medium text-slate-800"
                    >
                      Kategori Program
                    </label>
                    <select
                      id="progCategory"
                      value={form.category}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          category: e.target.value as ProgramCategory,
                        }))
                      }
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                    >
                      {PROGRAM_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="progAudience"
                      className="block text-sm font-medium text-slate-800"
                    >
                      Sasaran Peserta <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="progAudience"
                      type="text"
                      value={form.targetAudience}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          targetAudience: e.target.value,
                        }))
                      }
                      placeholder="Siswa Kelas 1–6"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                    />
                    {errors.targetAudience && (
                      <p className="text-xs text-red-600">{errors.targetAudience}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="progDate"
                      className="block text-sm font-medium text-slate-800"
                    >
                      Tanggal Pelaksanaan
                    </label>
                    <input
                      id="progDate"
                      type="date"
                      value={form.scheduleDate}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          scheduleDate: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-700"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="progCoordinator"
                      className="block text-sm font-medium text-slate-800"
                    >
                      Penanggung Jawab <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="progCoordinator"
                      type="text"
                      value={form.coordinator}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          coordinator: e.target.value,
                        }))
                      }
                      placeholder="Nama guru / anggota TPPK"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                    />
                    {errors.coordinator && (
                      <p className="text-xs text-red-600">{errors.coordinator}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="progDescription"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Deskripsi Kegiatan <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    id="progDescription"
                    rows={3}
                    value={form.description}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Tujuan, metode kegiatan, dan hasil yang diharapkan bagi siswa..."
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                  {errors.description && (
                    <p className="text-xs text-red-600">{errors.description}</p>
                  )}
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60"
                  >
                    {submitting ? 'Menyimpan...' : 'Simpan Program'}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Editorial Spotlight + Program Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="aspect-[4/3] bg-slate-100 relative">
                {!counselingImgFailed ? (
                  <img
                    src={siteContent.counselingPhotoUrl}
                    alt="Pendampingan dan konseling ramah anak di ruang perpustakaan sekolah"
                    referrerPolicy="no-referrer"
                    onError={() => setCounselingImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-2 bg-teal-50">
                    <HeartHandshake className="w-8 h-8 text-teal-700" />
                    <p className="text-xs font-semibold text-slate-800">
                      Layanan Konseling Sahabat Anak
                    </p>
                  </div>
                )}
              </div>
              <div className="p-5 space-y-2">
                <h2 className="text-base font-semibold text-slate-900">
                  {siteContent.preventionTitle}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {siteContent.preventionBody}
                </p>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-4">
              {programs.map((prog) => (
                <article
                  key={prog.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{prog.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Calendar className="w-3.5 h-3.5" />
                          {prog.scheduleDate}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {prog.title}
                      </h3>
                    </div>

                    <div className="shrink-0">
                      <ProgramStatusIndicator status={prog.status} />
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed">
                    {prog.description}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs text-slate-500">
                    <div className="flex flex-wrap items-center gap-2">
                      <span>Sasaran: {prog.targetAudience}</span>
                      <span aria-hidden="true">·</span>
                      <span>Koordinator: {prog.coordinator}</span>
                    </div>
                    <select
                      aria-label={`Ubah status program ${prog.title}`}
                      value={prog.status}
                      onChange={(e) =>
                        onUpdateProgramStatus(
                          prog.id,
                          e.target.value as ProgramStatus
                        )
                      }
                      className="px-2.5 py-1 text-xs text-slate-700 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-700"
                    >
                      <option value="Terjadwal">Terjadwal</option>
                      <option value="Berjalan">Berjalan</option>
                      <option value="Selesai">Selesai</option>
                    </select>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-teal-700" />
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Tim Pencegahan dan Penanganan Kekerasan (TPPK)
                </h2>
                <p className="text-xs text-slate-500">
                  Susunan pelaksana resmi {SCHOOL_NAME} unsur pendidik, tenaga kependidikan, dan komite sekolah
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {members.map((member) => (
                <div key={member.id} className="py-4 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {member.fullName}
                    </h3>
                    <span className="text-xs font-semibold text-teal-800">
                      {member.roleInTeam}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {member.position} · Unsur {member.element}
                  </p>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {member.dutySummary}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-teal-700" />
                <h3 className="text-base font-semibold text-slate-900">
                  SOP Penanganan Cepat
                </h3>
              </div>
              <ol className="space-y-2.5 text-sm text-slate-600 list-decimal list-inside leading-relaxed">
                <li>Penerimaan aduan dan pencatatan kode tiket rahasia (maks. 1x24 jam).</li>
                <li>Verifikasi awal dan pemetaan keamanan korban.</li>
                <li>Pemeriksaan tertutup dan pendampingan psikososial siswa.</li>
                <li>Rekomendasi sanksi edukatif dan pembinaan kepada Kepala Sekolah.</li>
                <li>Pemantauan pemulihan lingkungan belajar berkelanjutan.</li>
              </ol>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
              <div className="flex items-center gap-2 text-slate-900">
                <Phone className="w-4 h-4 text-teal-700" />
                <h3 className="text-sm font-semibold">Layanan Darurat & Rujukan</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Untuk kejadian darurat yang membutuhkan bantuan eksternal segera, koordinasikan juga dengan Layanan SAPA 129 (KemenPPPA) atau UPTD PPA setempat.
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
