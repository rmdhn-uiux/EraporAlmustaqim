"use client";

import Link from "next/link";
import { ArrowLeft, Download, Printer } from "lucide-react";

interface PrintToolbarProps {
  title: string;
  docxDownloadUrl: string;
  docxLabel?: string;
  pdfDownloadUrl?: string;
}

export function PrintToolbar({
  title,
  docxDownloadUrl,
  docxLabel = "Download Word (.docx)",
  pdfDownloadUrl,
}: PrintToolbarProps) {
  return (
    <div className="no-print sticky top-0 z-20 bg-slate-900 text-white px-6 py-3 flex flex-wrap items-center justify-between gap-3 shadow-md">
      <div className="flex items-center gap-3">
        <Link
          href="/reports"
          className="inline-flex items-center gap-1.5 text-sm text-slate-300 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </Link>
        <span className="text-slate-600">|</span>
        <span className="text-sm font-semibold">{title}</span>
        <span className="text-xs bg-emerald-700/80 text-emerald-100 px-2 py-0.5 rounded">
          Kertas F4 / Folio (210 × 330 mm)
        </span>
      </div>

      <div className="flex items-center gap-2">
        {pdfDownloadUrl && (
          <a
            href={pdfDownloadUrl}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-sm font-medium"
          >
            <Download className="w-4 h-4" />
            Download PDF
          </a>
        )}
        <a
          href={docxDownloadUrl}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm font-medium"
        >
          <Download className="w-4 h-4" />
          {docxLabel}
        </a>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-600 hover:bg-slate-800 text-sm font-medium"
        >
          <Printer className="w-4 h-4" />
          Cetak F4
        </button>
      </div>
    </div>
  );
}
