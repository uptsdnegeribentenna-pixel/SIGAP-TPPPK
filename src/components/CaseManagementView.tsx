import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Filter, Lock, RotateCcw, Save, Search } from 'lucide-react';
import type {
  ActionType,
  CaseStatus,
  IncidentFilterOptions,
  IncidentReport,
  NewActionLogInput,
  UrgencyLevel,
  ViolenceCategory,
} from '../types/tppk';
import {
  CASE_STATUS_PIPELINE,
  FIELD_LIMITS,
  filterIncidents,
  getNextRecommendedStatus,
  URGENCY_LEVELS,
  validateActionLogInput,
  VIOLENCE_CATEGORIES,
} from '../utils/tppkLogic';
import { CaseStatusIndicator, UrgencyIndicator } from './StatusText';

interface CaseManagementViewProps {
  incidents: IncidentReport[];
  selectedIncidentId: string | null;
  onSelectIncident: (id: string | null) => void;
  onAddActionLog: (
    incidentId: string,
    input: NewActionLogInput
  ) => Promise<void>;
  defaultAuthorName: string;
}

const ACTION_TYPES: ActionType[] = [
  'Triase & Asesmen',
  'Konseling & Pendampingan',
  'Mediasi / Klarifikasi',
  'Keputusan & Sanksi Edukatif',
  'Pemulihan & Monitoring',
];

export function CaseManagementView({
  incidents,
  selectedIncidentId,
  onSelectIncident,
  onAddActionLog,
  defaultAuthorName,
}: CaseManagementViewProps) {
  const [filters, setFilters] = useState<IncidentFilterOptions>({
    search: '',
    status: 'Semua',
    category: 'Semua',
    urgency: 'Semua',
  });

  const selectedIncident =
    incidents.find((inc) => inc.id === selectedIncidentId) ?? null;

  const [actionType, setActionType] = useState<ActionType>('Triase & Asesmen');
  const [statusAfter, setStatusAfter] = useState<CaseStatus>('Verifikasi & Triase');
  const [authorName, setAuthorName] = useState(defaultAuthorName);
  const [assignedToName, setAssignedToName] = useState('');
  const [recoveryPlan, setRecoveryPlan] = useState('');
  const [notes, setNotes] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');

  useEffect(() => {
    if (selectedIncident) {
      setStatusAfter(getNextRecommendedStatus(selectedIncident.status));
      setAssignedToName(
        selectedIncident.assignedToName === 'Menunggu Triase TPPK'
          ? defaultAuthorName
          : selectedIncident.assignedToName
      );
      setRecoveryPlan(selectedIncident.recoveryPlan || '');
      setAuthorName(defaultAuthorName);
      setNotes('');
      setFormErrors({});
      setSaveSuccess('');
    }
  }, [selectedIncident, defaultAuthorName]);

  const filtered = filterIncidents(incidents, filters);

  const handleSaveAction = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedIncident) return;
    setSaveSuccess('');

    const payload: NewActionLogInput = {
      authorName,
      actionType,
      notes,
      statusAfter,
      assignedToName,
      recoveryPlan,
    };

    const validation = validateActionLogInput(payload);
    if (!validation.valid) {
      setFormErrors(validation.errors);
      return;
    }

    setFormErrors({});
    setSaving(true);
    try {
      await onAddActionLog(selectedIncident.id, payload);
      setNotes('');
      setSaveSuccess('Tindak lanjut dan status kasus berhasil diperbarui.');
    } finally {
      setSaving(false);
    }
  };

  if (selectedIncident) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectIncident(null)}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Daftar Kasus</span>
          </button>

          <div className="flex items-center gap-4">
            <UrgencyIndicator urgency={selectedIncident.urgency} />
            <CaseStatusIndicator status={selectedIncident.status} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Case Dossier */}
          <div className="lg:col-span-7 space-y-6">
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {selectedIncident.ticketCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>PIN: {selectedIncident.trackingPin}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedIncident.category}</span>
                </div>
                <h1 className="text-xl font-bold text-slate-900">
                  {selectedIncident.title}
                </h1>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {selectedIncident.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Korban / Terdampak</p>
                  <p className="font-medium text-slate-900 mt-0.5">
                    {selectedIncident.victimInfo}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Pihak Terduga</p>
                  <p className="font-medium text-slate-900 mt-0.5">
                    {selectedIncident.allegedPerpetratorInfo || 'Dalam penelusuran'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Lokasi & Tanggal Kejadian</p>
                  <p className="font-medium text-slate-900 mt-0.5 tabular-nums">
                    {selectedIncident.location} · {selectedIncident.incidentDate}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Pelapor</p>
                  <p className="font-medium text-slate-900 mt-0.5 inline-flex items-center gap-1.5">
                    {selectedIncident.isConfidential && (
                      <Lock className="w-3.5 h-3.5 text-teal-700" />
                    )}
                    <span>
                      {selectedIncident.reporterName} (
                      {selectedIncident.reporterRole === 'Siswa'
                        ? 'Murid'
                        : selectedIncident.reporterRole}
                      )
                    </span>
                  </p>
                </div>
              </div>
            </section>

            {/* Action History */}
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-900">
                Log Penanganan & Pendampingan ({selectedIncident.actionLogs.length})
              </h2>

              {selectedIncident.actionLogs.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Belum ada catatan tindak lanjut. Gunakan formulir di samping untuk mencatat asesmen awal.
                </p>
              ) : (
                <div className="space-y-3">
                  {selectedIncident.actionLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-slate-900">
                          {log.actionType} → {log.statusAfter}
                        </span>
                        <span className="font-mono tabular-nums">
                          {log.createdAtIso.slice(0, 10)}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {log.notes}
                      </p>
                      <p className="text-xs text-slate-500">
                        Dicatat oleh: {log.authorName}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* TPPK Action Form */}
          <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-900">
                Catat Tindak Lanjut TPPK
              </h2>
              <p className="text-xs text-slate-500">
                Perbarui tahapan penanganan, petugas pendamping, dan rencana pemulihan korban.
              </p>
            </div>

            <form onSubmit={handleSaveAction} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="actionType"
                  className="block text-sm font-medium text-slate-800"
                >
                  Jenis Tindakan
                </label>
                <select
                  id="actionType"
                  value={actionType}
                  onChange={(e) => setActionType(e.target.value as ActionType)}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                >
                  {ACTION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="statusAfter"
                  className="block text-sm font-medium text-slate-800"
                >
                  Tahap Status Berikutnya
                </label>
                <select
                  id="statusAfter"
                  value={statusAfter}
                  onChange={(e) => setStatusAfter(e.target.value as CaseStatus)}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                >
                  {CASE_STATUS_PIPELINE.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="assignedToName"
                  className="block text-sm font-medium text-slate-800"
                >
                  Koordinator / Pendamping Kasus
                </label>
                <input
                  id="assignedToName"
                  type="text"
                  value={assignedToName}
                  onChange={(e) => setAssignedToName(e.target.value)}
                  maxLength={FIELD_LIMITS.assignedToMax}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="authorName"
                  className="block text-sm font-medium text-slate-800"
                >
                  Nama Petugas Pencatat <span className="text-red-600">*</span>
                </label>
                <input
                  id="authorName"
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  maxLength={FIELD_LIMITS.reporterNameMax}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
                {formErrors.authorName && (
                  <p className="text-xs text-red-600" role="alert">
                    {formErrors.authorName}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="recoveryPlan"
                  className="block text-sm font-medium text-slate-800"
                >
                  Rencana Pemulihan & Pengawasan
                </label>
                <textarea
                  id="recoveryPlan"
                  rows={2}
                  value={recoveryPlan}
                  onChange={(e) => setRecoveryPlan(e.target.value)}
                  maxLength={FIELD_LIMITS.recoveryPlanMax}
                  placeholder="Langkah pemulihan psikologis, edukasi empati, atau koordinasi orang tua"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="actionNotes"
                  className="block text-sm font-medium text-slate-800"
                >
                  Catatan Tindak Lanjut <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="actionNotes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  maxLength={FIELD_LIMITS.logNotesMax}
                  placeholder="Tuliskan hasil klarifikasi, sesi konseling, atau kesepakatan yang dicapai..."
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
                {formErrors.notes && (
                  <p className="text-xs text-red-600" role="alert">
                    {formErrors.notes}
                  </p>
                )}
              </div>

              {saveSuccess && (
                <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                  {saveSuccess}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Menyimpan...' : 'Simpan Tindak Lanjut'}</span>
              </button>
            </form>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Manajemen & Penanggulangan Kasus TPPK
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Pantau seluruh laporan kekerasan, tetapkan pendamping, dan catat tindakan pemulihan.
            </p>
          </div>
          <p className="text-xs font-medium text-slate-600 tabular-nums">
            Menampilkan {filtered.length} dari {incidents.length} laporan
          </p>
        </div>

        {/* Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 pt-2">
          <div className="lg:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Cari kode tiket, judul, atau lokasi"
              value={filters.search}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, search: e.target.value }))
              }
              placeholder="Cari kode tiket, judul, lokasi..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Filter status penanganan"
              value={filters.status}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  status: e.target.value as CaseStatus | 'Semua',
                }))
              }
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="Semua">Semua Status</option>
              {CASE_STATUS_PIPELINE.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Filter kategori kekerasan"
              value={filters.category}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  category: e.target.value as ViolenceCategory | 'Semua',
                }))
              }
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="Semua">Semua Kategori</option>
              {VIOLENCE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2 flex items-center gap-2">
            <select
              aria-label="Filter tingkat urgensi"
              value={filters.urgency}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  urgency: e.target.value as UrgencyLevel | 'Semua',
                }))
              }
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="Semua">Urgensi</option>
              {URGENCY_LEVELS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>

            {(filters.search ||
              filters.status !== 'Semua' ||
              filters.category !== 'Semua' ||
              filters.urgency !== 'Semua') && (
              <button
                type="button"
                aria-label="Reset filter kasus"
                onClick={() =>
                  setFilters({
                    search: '',
                    status: 'Semua',
                    category: 'Semua',
                    urgency: 'Semua',
                  })
                }
                className="p-2 text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* High-Density Case Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Filter className="w-6 h-6 text-slate-400 mx-auto" />
            <p className="text-sm font-medium text-slate-800">
              Tidak ada laporan yang cocok dengan kriteria filter
            </p>
            <button
              type="button"
              onClick={() =>
                setFilters({
                  search: '',
                  status: 'Semua',
                  category: 'Semua',
                  urgency: 'Semua',
                })
              }
              className="text-xs font-semibold text-teal-700 hover:text-teal-800"
            >
              Tampilkan Semua Laporan
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 whitespace-nowrap">Tiket</th>
                  <th className="py-3 px-4">Ringkasan & Korban</th>
                  <th className="py-3 px-4 whitespace-nowrap">Kategori</th>
                  <th className="py-3 px-4 whitespace-nowrap">Urgensi</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Tanggal</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((inc) => (
                  <tr
                    key={inc.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap">
                      {inc.ticketCode}
                    </td>
                    <td className="py-3 px-4 min-w-60">
                      <button
                        type="button"
                        onClick={() => onSelectIncident(inc.id)}
                        className="text-left font-medium text-slate-900 hover:text-teal-700 transition-colors line-clamp-1"
                      >
                        {inc.title}
                      </button>
                      <p className="text-xs text-slate-500">
                        {inc.victimInfo} · {inc.location}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {inc.category}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <UrgencyIndicator urgency={inc.urgency} />
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <CaseStatusIndicator status={inc.status} />
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {inc.incidentDate}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectIncident(inc.id)}
                        aria-label={`Kelola kasus ${inc.ticketCode}`}
                        className="px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 rounded-md hover:bg-teal-100 transition-colors whitespace-nowrap shrink-0"
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
