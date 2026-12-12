import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, FilePlus2, Search, ShieldCheck } from 'lucide-react';
import type { IncidentReport, PreventionProgram, SchoolSiteContent } from '../types/tppk';
import { computeDashboardMetrics, SCHOOL_NAME } from '../utils/tppkLogic';
import { CaseStatusIndicator, UrgencyIndicator } from './StatusText';

interface DashboardViewProps {
  incidents: IncidentReport[];
  programs: PreventionProgram[];
  siteContent: SchoolSiteContent;
  isLoading: boolean;
  onNavigateReport: () => void;
  onNavigateTrack: () => void;
  onNavigateCases: () => void;
  onOpenIncident: (incidentId: string) => void;
}

export function DashboardView({
  incidents,
  programs,
  siteContent,
  isLoading,
  onNavigateReport,
  onNavigateTrack,
  onNavigateCases,
  onOpenIncident,
}: DashboardViewProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    setHeroImgFailed(false);
  }, [siteContent.schoolPhotoUrl]);

  const metrics = computeDashboardMetrics(incidents, programs);
  const recentIncidents = incidents.slice(0, 5);
  const maxCategoryCount = Math.max(
    1,
    ...metrics.byCategory.map((item) => item.count)
  );

  return (
    <div className="space-y-8">
      {/* Hero Split — Balanced 2-Column Editorial Overview */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs font-medium text-teal-800 tracking-wide">
                {SCHOOL_NAME} · Tim Pencegahan dan Penanganan Kekerasan
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight text-balance">
                Lingkungan Belajar Aman, Ramah Anak, dan Bebas Kekerasan
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                Portal terpadu bagi siswa, orang tua, pendidik, dan komite sekolah untuk melaporkan insiden secara aman, memantau progres penanganan TPPK, serta mengelola program pencegahan di sekolah.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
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
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-600 transition-colors whitespace-nowrap shrink-0"
              >
                <Search className="w-4 h-4 shrink-0" />
                <span>Lacak Tiket Laporan</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-56 bg-slate-100 border-t lg:border-t-0 lg:border-l border-slate-200">
            {!heroImgFailed ? (
              <img
                src={siteContent.schoolPhotoUrl}
                alt="Halaman sekolah yang asri dan aman di UPT SD Negeri 029 Bentenna"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full lg:h-full object-cover"
              />
            ) : (
              <div className="w-full h-full min-h-56 bg-gradient-to-br from-teal-50 to-slate-100 flex flex-col items-center justify-center p-6 text-center gap-2">
                <ShieldCheck className="w-10 h-10 text-teal-700" />
                <p className="text-sm font-semibold text-slate-800">{SCHOOL_NAME}</p>
                <p className="text-xs text-slate-600">Komitmen Sekolah Ramah Anak</p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-transparent p-4 pt-10">
              <p className="text-xs font-medium text-white drop-shadow-sm">
                {siteContent.heroCaption}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column KPI Strip */}
      <section aria-label="Ringkasan indikator penanganan">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-28 bg-white border border-slate-200 rounded-xl p-5 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
              <p className="text-xs font-medium text-slate-500">Total Laporan Tercatat</p>
              <p
                data-testid="kpi-total-reports"
                className="text-3xl font-bold text-slate-900 tabular-nums"
              >
                {metrics.totalReports}
              </p>
              <p className="text-xs text-slate-500">Seluruh pengaduan masuk tahun ajaran berjalan</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
              <p className="text-xs font-medium text-slate-500">Kasus Dalam Penanganan</p>
              <p
                data-testid="kpi-active-cases"
                className="text-3xl font-bold text-amber-700 tabular-nums"
              >
                {metrics.activeCases}
              </p>
              <p className="text-xs text-slate-500">
                <span className="tabular-nums font-medium text-red-700">
                  {metrics.urgentCases}
                </span>{' '}
                kasus berprioritas tinggi atau darurat
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
              <p className="text-xs font-medium text-slate-500">Kasus Selesai & Pemulihan</p>
              <p
                data-testid="kpi-resolved-cases"
                className="text-3xl font-bold text-emerald-700 tabular-nums"
              >
                {metrics.resolvedCases}
              </p>
              <p className="text-xs text-slate-500">
                Tingkat penyelesaian{' '}
                <span className="tabular-nums font-medium text-slate-800">
                  {metrics.resolutionRatePercent}%
                </span>
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
              <p className="text-xs font-medium text-slate-500">Program Pencegahan Aktif</p>
              <p
                data-testid="kpi-active-programs"
                className="text-3xl font-bold text-teal-700 tabular-nums"
              >
                {metrics.activeProgramsCount}
              </p>
              <p className="text-xs text-slate-500">
                Dari total{' '}
                <span className="tabular-nums font-medium text-slate-800">
                  {programs.length}
                </span>{' '}
                agenda edukasi sekolah
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Analytical Breakdown & Recent Priority Reports */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Distribusi Kategori Kekerasan
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Klasifikasi laporan menurut 6 bentuk kekerasan di sekolah
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
            {metrics.byCategory.map((item) => {
              const widthPct =
                item.count === 0 ? 0 : Math.round((item.count / maxCategoryCount) * 100);
              return (
                <div key={item.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{item.category}</span>
                    <span
                      className={`font-mono tabular-nums ${
                        item.count === 0 ? 'text-slate-400' : 'text-slate-700 font-medium'
                      }`}
                    >
                      {item.count} kasus
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-teal-700 rounded-full transition-all duration-200"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-teal-700" />
              <span>Tahap pemulihan mendampingi korban & pelaku</span>
            </span>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Laporan Masuk Terbaru
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Klik baris laporan untuk melihat kronologi dan mencatat tindak lanjut TPPK
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateCases}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
            >
              <span>Kelola Semua</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentIncidents.length === 0 ? (
            <div className="py-10 text-center space-y-3 border border-dashed border-slate-200 rounded-lg">
              <p className="text-sm font-medium text-slate-700">
                Belum ada laporan tercatat pada tampilan ini
              </p>
              <button
                type="button"
                onClick={onNavigateReport}
                className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800"
              >
                Buat Laporan Pertama
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentIncidents.map((inc) => (
                <div key={inc.id} className="py-3.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-medium text-slate-700 tabular-nums whitespace-nowrap">
                        {inc.ticketCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="whitespace-nowrap">{inc.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums whitespace-nowrap">{inc.incidentDate}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <UrgencyIndicator urgency={inc.urgency} />
                      <CaseStatusIndicator status={inc.status} />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => onOpenIncident(inc.id)}
                        className="text-left text-sm font-semibold text-slate-900 hover:text-teal-700 transition-colors line-clamp-1"
                      >
                        {inc.title}
                      </button>
                      <p className="text-xs text-slate-500 truncate">
                        Lokasi: {inc.location} · Korban: {inc.victimInfo}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenIncident(inc.id)}
                      aria-label={`Buka detail laporan ${inc.ticketCode}`}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
                    >
                      Tindak Lanjut
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
