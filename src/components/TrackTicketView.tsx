import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Lock, Search, ShieldCheck } from 'lucide-react';
import type { IncidentReport } from '../types/tppk';
import {
  CASE_STATUS_PIPELINE,
  findTicketByCodeAndPin,
  SCHOOL_NAME,
} from '../utils/tppkLogic';
import { CaseStatusIndicator, UrgencyIndicator } from './StatusText';

interface TrackTicketViewProps {
  incidents: IncidentReport[];
  initialTicketCode?: string;
  initialPin?: string;
}

export function TrackTicketView({
  incidents,
  initialTicketCode = '',
  initialPin = '',
}: TrackTicketViewProps) {
  const [ticketCode, setTicketCode] = useState(initialTicketCode);
  const [pin, setPin] = useState(initialPin);
  const [matchedIncident, setMatchedIncident] = useState<IncidentReport | null>(
    () => findTicketByCodeAndPin(incidents, initialTicketCode, initialPin)
  );
  const [hasSearched, setHasSearched] = useState(
    Boolean(initialTicketCode && initialPin)
  );
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (initialTicketCode && initialPin) {
      setTicketCode(initialTicketCode);
      setPin(initialPin);
      setMatchedIncident(
        findTicketByCodeAndPin(incidents, initialTicketCode, initialPin)
      );
      setHasSearched(true);
    }
  }, [incidents, initialTicketCode, initialPin]);

  const handleTrack = (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!ticketCode.trim() || !pin.trim()) {
      setFormError('Masukkan Kode Tiket dan PIN Pelacakan terlebih dahulu.');
      return;
    }

    const found = findTicketByCodeAndPin(incidents, ticketCode, pin);
    setMatchedIncident(found);
    setHasSearched(true);
  };

  const handleQuickDemo = (sample: IncidentReport) => {
    setTicketCode(sample.ticketCode);
    setPin(sample.trackingPin);
    setFormError('');
    setMatchedIncident(sample);
    setHasSearched(true);
  };

  const currentStageIndex = matchedIncident
    ? CASE_STATUS_PIPELINE.indexOf(matchedIncident.status)
    : -1;

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Lacak Progres Penanganan Laporan
          </h1>
          <p className="text-sm text-slate-600">
            Masukkan Kode Tiket dan PIN 6 digit yang diberikan saat pengiriman laporan di {SCHOOL_NAME}.
          </p>
        </div>

        <form
          onSubmit={handleTrack}
          className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
        >
          <div className="sm:col-span-5 space-y-1.5">
            <label
              htmlFor="trackTicketCode"
              className="block text-sm font-medium text-slate-800"
            >
              Kode Tiket
            </label>
            <input
              id="trackTicketCode"
              type="text"
              value={ticketCode}
              onChange={(e) => setTicketCode(e.target.value)}
              placeholder="TPPK-2026-0001"
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>

          <div className="sm:col-span-4 space-y-1.5">
            <label
              htmlFor="trackPin"
              className="block text-sm font-medium text-slate-800"
            >
              PIN Pelacakan
            </label>
            <input
              id="trackPin"
              type="text"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="6 digit angka"
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="w-4 h-4" />
              <span>Periksa Status</span>
            </button>
          </div>
        </form>

        {formError && (
          <p className="text-xs text-red-600" role="alert">
            {formError}
          </p>
        )}

        {incidents.length > 0 && (
          <div className="pt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Contoh tiket aktif:</span>
            {incidents.slice(0, 3).map((inc) => (
              <button
                key={inc.id}
                type="button"
                onClick={() => handleQuickDemo(inc)}
                className="px-2.5 py-1 font-mono text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors"
              >
                {inc.ticketCode}
              </button>
            ))}
          </div>
        )}
      </section>

      {hasSearched && !matchedIncident && (
        <section className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
          <p className="text-base font-semibold text-slate-900">
            Tiket tidak ditemukan atau PIN tidak sesuai
          </p>
          <p className="text-sm text-slate-600">
            Pastikan format kode tiket (misal TPPK-2026-0001) dan 6 digit PIN sudah benar.
          </p>
        </section>
      )}

      {matchedIncident && (
        <section
          data-testid="tracked-ticket-result"
          className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-100">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {matchedIncident.ticketCode}
                </span>
                <span aria-hidden="true">·</span>
                <span>{matchedIncident.category}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  Kejadian {matchedIncident.incidentDate}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {matchedIncident.title}
              </h2>
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-teal-700" />
                <span>
                  Pelapor:{' '}
                  {matchedIncident.isConfidential
                    ? 'Identitas Dilindungi (Rahasia)'
                    : matchedIncident.reporterName}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 shrink-0">
              <UrgencyIndicator urgency={matchedIncident.urgency} />
              <CaseStatusIndicator status={matchedIncident.status} />
            </div>
          </div>

          {/* 5-Stage Progress Pipeline */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Tahapan Penanganan TPPK (Permendikbudristek 46/2023)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              {CASE_STATUS_PIPELINE.map((stage, idx) => {
                const isDone = idx <= currentStageIndex;
                const isCurrent = idx === currentStageIndex;
                return (
                  <div
                    key={stage}
                    className={`p-3 rounded-lg border text-xs space-y-1 ${
                      isCurrent
                        ? 'border-teal-700 bg-teal-50/70 text-teal-900'
                        : isDone
                        ? 'border-emerald-200 bg-emerald-50/40 text-emerald-900'
                        : 'border-slate-200 bg-slate-50 text-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono tabular-nums font-semibold">
                        0{idx + 1}
                      </span>
                      {isDone && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" />
                      )}
                    </div>
                    <p className="font-medium leading-snug">{stage}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Case Metadata & Recovery Plan */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Petugas Penangan & Lokasi
              </h3>
              <p className="text-sm text-slate-600">
                <span className="font-medium text-slate-800">Penanggung jawab:</span>{' '}
                {matchedIncident.assignedToName || 'Tim TPPK Sekolah'}
              </p>
              <p className="text-sm text-slate-600">
                <span className="font-medium text-slate-800">Lokasi kejadian:</span>{' '}
                {matchedIncident.location}
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Rencana Pendampingan & Pemulihan
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {matchedIncident.recoveryPlan ||
                  'Tim TPPK sedang menyusun asesmen awal dan rencana pendampingan bagi siswa terdampak.'}
              </p>
            </div>
          </div>

          {/* Timeline Logs */}
          <div className="space-y-4 pt-2 border-t border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">
              Riwayat Tindak Lanjut
            </h3>
            {matchedIncident.actionLogs.length === 0 ? (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-600 flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0" />
                <span>
                  Laporan telah masuk ke antrean triase TPPK dan akan segera ditindaklanjuti.
                </span>
              </div>
            ) : (
              <div className="space-y-3">
                {matchedIncident.actionLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-800">
                        {log.actionType} · Status: {log.statusAfter}
                      </span>
                      <span className="font-mono tabular-nums">
                        {log.createdAtIso.slice(0, 10)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {log.notes}
                    </p>
                    <p className="text-xs text-slate-500">
                      Petugas: {log.authorName}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
