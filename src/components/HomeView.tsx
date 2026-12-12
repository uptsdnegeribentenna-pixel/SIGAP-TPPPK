import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Edit3,
  FilePlus2,
  HeartHandshake,
  LayoutDashboard,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type {
  IncidentReport,
  PreventionProgram,
  SchoolSiteContent,
  TppkMember,
} from '../types/tppk';
import {
  computeDashboardMetrics,
  SCHOOL_NAME,
  splitParagraphs,
} from '../utils/tppkLogic';

interface HomeViewProps {
  incidents: IncidentReport[];
  programs: PreventionProgram[];
  members: TppkMember[];
  siteContent: SchoolSiteContent;
  canEditContent: boolean;
  onOpenAdminContentEditor: () => void;
  onNavigateReport: () => void;
  onNavigateTrack: () => void;
  onNavigateDashboard: () => void;
  onNavigatePrevention: () => void;
}

export function HomeView({
  incidents,
  programs,
  members,
  siteContent,
  canEditContent,
  onOpenAdminContentEditor,
  onNavigateReport,
  onNavigateTrack,
  onNavigateDashboard,
  onNavigatePrevention,
}: HomeViewProps) {
  const [schoolImgFailed, setSchoolImgFailed] = useState(false);
  const [principalImgFailed, setPrincipalImgFailed] = useState(false);

  useEffect(() => {
    setSchoolImgFailed(false);
  }, [siteContent.schoolPhotoUrl]);

  useEffect(() => {
    setPrincipalImgFailed(false);
  }, [siteContent.principalPhotoUrl]);

  const metrics = computeDashboardMetrics(incidents, programs);
  const paragraphs = splitParagraphs(siteContent.greetingBody);

  return (
    <div className="space-y-8">
      {/* Beranda Hero Section */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs font-medium text-teal-800 tracking-wide">
                {siteContent.heroEyebrow}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight text-balance">
                {siteContent.heroTitle}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                {siteContent.heroSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onNavigateReport}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 transition-colors whitespace-nowrap shrink-0"
              >
                <FilePlus2 className="w-4 h-4 shrink-0" />
                <span>Buat Laporan Kekerasan</span>
              </button>
              <button
                type="button"
                onClick={onNavigateTrack}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                <Search className="w-4 h-4 shrink-0" />
                <span>Lacak Tiket</span>
              </button>
              <button
                type="button"
                onClick={onNavigateDashboard}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-teal-800 hover:text-teal-900 transition-colors whitespace-nowrap shrink-0"
              >
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                <span>Ringkasan Data TPPK</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-56 bg-slate-100 border-t lg:border-t-0 lg:border-l border-slate-200">
            {!schoolImgFailed ? (
              <img
                src={siteContent.schoolPhotoUrl}
                alt="Lingkungan halaman UPT SD Negeri 029 Bentenna yang aman dan asri"
                referrerPolicy="no-referrer"
                onError={() => setSchoolImgFailed(true)}
                className="w-full h-full lg:h-full object-cover"
              />
            ) : (
              <div className="w-full h-full min-h-56 bg-gradient-to-br from-teal-50 to-slate-100 flex flex-col items-center justify-center p-6 text-center gap-2">
                <ShieldCheck className="w-10 h-10 text-teal-700" />
                <p className="text-sm font-semibold text-slate-800">{SCHOOL_NAME}</p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-transparent p-4 pt-10">
              <p className="text-xs font-medium text-white">
                {siteContent.heroCaption}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Sambutan Kepala Sekolah */}
      <section
        aria-labelledby="sambutan-kepsek-heading"
        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="px-6 sm:px-8 py-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-teal-800">
              Pesan Pimpinan Satuan Pendidikan
            </p>
            <h2
              id="sambutan-kepsek-heading"
              className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5"
            >
              Sambutan Kepala Sekolah
            </h2>
          </div>

          {canEditContent && (
            <button
              type="button"
              onClick={onOpenAdminContentEditor}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Kelola Narasi &amp; Foto</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Portrait Column */}
          <div className="lg:col-span-4 bg-slate-50 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col">
            <div className="flex-1 min-h-80 w-full bg-slate-100 overflow-hidden">
              {!principalImgFailed ? (
                <img
                  src={siteContent.principalPhotoUrl}
                  alt={`Potret ${siteContent.principalName}`}
                  referrerPolicy="no-referrer"
                  onError={() => setPrincipalImgFailed(true)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-2 bg-slate-100">
                  <Users className="w-10 h-10 text-teal-700" />
                  <p className="text-sm font-semibold text-slate-800">
                    {siteContent.principalName}
                  </p>
                </div>
              )}
            </div>

            <div className="p-5 border-t border-slate-200 space-y-1 shrink-0">
              <p className="text-sm font-bold text-slate-900">
                {siteContent.principalName}
              </p>
              <p className="text-xs text-slate-600">
                {siteContent.principalTitle}
              </p>
            </div>
          </div>

          {/* Welcome Prose Column */}
          <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p className="text-base font-semibold text-slate-900">
                {siteContent.greetingOpening}
              </p>

              <div className="space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed max-w-3xl">
                {paragraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </div>

            <div className="pt-5 border-t border-slate-100 space-y-4">
              <p className="text-sm font-medium italic text-teal-900 bg-slate-50 border border-slate-200 rounded-lg px-4 py-3">
                &ldquo;{siteContent.closingQuote}&rdquo;
              </p>

              <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
                <div>
                  <p className="font-semibold text-slate-900 text-sm">
                    {siteContent.principalName}
                  </p>
                  <p>{SCHOOL_NAME}</p>
                </div>
                <p>
                  Tim TPPK Aktif:{' '}
                  <span className="font-semibold text-slate-800 tabular-nums">
                    {members.length}
                  </span>{' '}
                  personel
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Pillars of School Safety Commitment */}
      <section aria-label="Pilar komitmen sekolah aman">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-teal-800">
                <HeartHandshake className="w-5 h-5 shrink-0" />
                <h3 className="text-base font-semibold text-slate-900">
                  01. Pencegahan Dini
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Menumbuhkan budaya disiplin positif, kelas inklusif, dan sosialisasi anti-perundungan bersama guru dan orang tua.
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigatePrevention}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 self-start"
            >
              <span>
                Lihat {metrics.activeProgramsCount} Program Pencegahan
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-teal-800">
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <h3 className="text-base font-semibold text-slate-900">
                  02. Pelaporan Aman &amp; Rahasia
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Pelapor dapat merahasiakan identitasnya dan menerima kode tiket serta PIN untuk memantau perkembangan kasus.
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateReport}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 self-start"
            >
              <span>Sampaikan Laporan Sekarang</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-teal-800">
                <LayoutDashboard className="w-5 h-5 shrink-0" />
                <h3 className="text-base font-semibold text-slate-900">
                  03. Penanganan &amp; Pemulihan
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Penanganan terukur melalui triase, pendampingan psikososial, mediasi edukatif, dan pemulihan berkelanjutan.
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateDashboard}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 self-start"
            >
              <span>
                Pantau Ringkasan ({metrics.totalReports} Laporan)
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

