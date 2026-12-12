import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileCheck2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { CaseStatus, ProgramStatus, UrgencyLevel } from '../types/tppk';

export function CaseStatusIndicator({ status }: { status: CaseStatus }) {
  switch (status) {
    case 'Diterima':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span>{status}</span>
        </span>
      );
    case 'Verifikasi & Triase':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
          <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>{status}</span>
        </span>
      );
    case 'Pemeriksaan & Pendampingan':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 whitespace-nowrap">
          <ShieldCheck className="w-3.5 h-3.5 text-sky-600 shrink-0" />
          <span>{status}</span>
        </span>
      );
    case 'Rekomendasi & Sanksi':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 whitespace-nowrap">
          <FileCheck2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
          <span>{status}</span>
        </span>
      );
    case 'Pemulihan & Selesai':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>{status}</span>
        </span>
      );
  }
}

export function UrgencyIndicator({ urgency }: { urgency: UrgencyLevel }) {
  switch (urgency) {
    case 'Darurat':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap">
          <ShieldAlert className="w-3.5 h-3.5 text-red-600 shrink-0" />
          <span>Darurat</span>
        </span>
      );
    case 'Tinggi':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
          <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>Tinggi</span>
        </span>
      );
    case 'Sedang':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 whitespace-nowrap">
          <span>Sedang</span>
        </span>
      );
    case 'Rendah':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
          <span>Rendah</span>
        </span>
      );
  }
}

export function ProgramStatusIndicator({ status }: { status: ProgramStatus }) {
  switch (status) {
    case 'Berjalan':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 whitespace-nowrap">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>Berjalan</span>
        </span>
      );
    case 'Terjadwal':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>Terjadwal</span>
        </span>
      );
    case 'Selesai':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>Selesai</span>
        </span>
      );
  }
}
