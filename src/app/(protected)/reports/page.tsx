"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ClipboardEdit,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  Search,
} from "lucide-react";

interface Classroom {
  id: string;
  name: string;
  arabicName: string;
  _count?: { students: number };
}

interface AcademicYear {
  id: string;
  yearLabel: string;
  semesterLabel: string;
  isActive: boolean;
}

interface LegerRow {
  rank: number | null;
  studentId: string;
  nis: string;
  fullNameLatin: string;
  fullNameArabic: string;
  total: number | null;
  average: number | null;
  predicateArabic: string;
  predicateLatin: string;
  sickDays: number;
  permissionDays: number;
  otherDays: number;
}

function rankBadge(rank: number | null) {
  if (rank === null) {
    return <span className="text-slate-400 text-xs">—</span>;
  }
  if (rank <= 3) {
    return (
      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-xs">
        {rank}
      </span>
    );
  }
  return (
    <span className="text-slate-600 font-medium tabular-nums">#{rank}</span>
  );
}

export default function ReportsPage() {
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [classroomId, setClassroomId] = useState("");
  const [academicYearId, setAcademicYearId] = useState("");
  const [search, setSearch] = useState("");
  const [leger, setLeger] = useState<LegerRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/classrooms").then((r) => r.json()),
      fetch("/api/academic-years").then((r) => r.json()),
    ]).then(([cData, yData]) => {
      const cList = cData.classrooms || [];
      const yList = yData.years || [];
      setClassrooms(cList);
      setYears(yList);
      if (cList.length > 0) setClassroomId(cList[0].id);
      const activeY = yList.find((y: AcademicYear) => y.isActive) || yList[0];
      if (activeY) setAcademicYearId(activeY.id);
    });
  }, []);

  useEffect(() => {
    if (!classroomId || !academicYearId) return;
    const controller = new AbortController();
    setLoading(true);
    fetch(
      `/api/reports/leger?classroomId=${classroomId}&academicYearId=${academicYearId}`,
      { signal: controller.signal }
    )
      .then((r) => (r.ok ? r.json() : { leger: [] }))
      .then((d) => {
        setLeger(d.leger || []);
        setLoading(false);
      })
      .catch((err) => {
        if (err?.name !== "AbortError") {
          setLeger([]);
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [classroomId, academicYearId]);

  const query = academicYearId ? `?academicYearId=${academicYearId}` : "";
  const selectedClass = classrooms.find((c) => c.id === classroomId);

  const gradedStudents = leger.filter((r) => r.average !== null);
  const classAvg =
    gradedStudents.length > 0
      ? (
          gradedStudents.reduce((acc, r) => acc + (r.average ?? 0), 0) /
          gradedStudents.length
        ).toFixed(1)
      : null;
  const topStudent = gradedStudents[0] ?? null;

  const filtered = leger.filter(
    (r) =>
      !search ||
      r.fullNameLatin.toLowerCase().includes(search.toLowerCase()) ||
      r.fullNameArabic.includes(search) ||
      r.nis.includes(search)
  );

  return (
    <div className="space-y-5">
      {/* Page Header & Bulk Export Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Leger & Cetak Rapor F4
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Rekap peringkat kelas serta cetak rapor Bahasa Arab ukuran F4 /
            Folio (PDF maupun Microsoft Word).
          </p>
        </div>

        {classroomId && leger.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <a
              href={`/api/reports/leger?classroomId=${classroomId}&academicYearId=${academicYearId}&format=xlsx`}
              className="btn-secondary"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              Export Leger (.xlsx)
            </a>
            <a
              href={`/api/reports/docx/class/${classroomId}${query}`}
              className="btn-secondary"
            >
              <Download className="w-4 h-4 text-slate-600" />
              Word 1 Kelas (.zip)
            </a>
            <Link
              href={`/reports/print/class/${classroomId}${query}`}
              target="_blank"
              className="btn-secondary"
            >
              <Printer className="w-4 h-4" />
              Preview / Cetak F4
            </Link>
            <a
              href={`/api/reports/pdf/class/${classroomId}${query}`}
              className="btn-primary"
            >
              <Download className="w-4 h-4" />
              Download PDF 1 Kelas
            </a>
          </div>
        )}
      </div>

      {/* Interactive Kelas 1-6 Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {classrooms.map((c) => {
          const active = classroomId === c.id;
          return (
            <button
              key={c.id}
              onClick={() => setClassroomId(c.id)}
              className={`class-pill ${
                active ? "class-pill-active" : "class-pill-inactive"
              }`}
            >
              <span>{c.name}</span>
              {c._count && (
                <span
                  className={`text-xs ${
                    active ? "text-emerald-100" : "text-slate-400"
                  }`}
                >
                  ({c._count.students})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Clean Harmonious Summary Strip for Selected Class */}
      {!loading && leger.length > 0 && (
        <div className="card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          <div className="p-4">
            <p className="text-xs text-slate-500">Santri {selectedClass?.name}</p>
            <p className="text-lg font-bold text-slate-900 mt-0.5 tabular-nums">
              {leger.length} Santri
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-slate-500">Nilai Masuk</p>
            <p className="text-lg font-bold text-slate-900 mt-0.5 tabular-nums">
              {gradedStudents.length} / {leger.length}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-slate-500">Rata-rata Kelas</p>
            <p className="text-lg font-bold text-slate-900 mt-0.5 tabular-nums">
              {classAvg ?? "—"}
            </p>
          </div>
          <div className="p-4 min-w-0">
            <p className="text-xs text-slate-500">Peringkat #1</p>
            <p className="text-sm font-bold text-slate-900 mt-1 truncate">
              {topStudent ? topStudent.fullNameLatin : "—"}
            </p>
          </div>
        </div>
      )}

      {/* Simple Guidance Callout if Class Has 0 Grades Yet */}
      {!loading && leger.length > 0 && gradedStudents.length === 0 && (
        <div className="rounded-xl bg-slate-100/80 border border-slate-200 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-slate-700">
            <AlertCircle className="w-4 h-4 text-slate-500 shrink-0" />
            <span>
              Nilai {selectedClass?.name} belum diisi. Anda tetap bisa preview
              rapor kosong atau langsung mulai input nilai.
            </span>
          </div>
          <Link
            href={`/grades?classroomId=${classroomId}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium transition-colors shrink-0"
          >
            <ClipboardEdit className="w-3.5 h-3.5" />
            Input Nilai {selectedClass?.name} →
          </Link>
        </div>
      )}

      {/* Semester & Search Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={academicYearId}
          onChange={(e) => setAcademicYearId(e.target.value)}
          className="input-field w-auto min-w-[260px]"
        >
          {years.map((y) => (
            <option key={y.id} value={y.id}>
              {y.semesterLabel} ({y.yearLabel}){y.isActive ? " — Aktif" : ""}
            </option>
          ))}
        </select>

        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama santri atau NIS..."
            className="input-field pl-10"
          />
        </div>
      </div>

      {/* Leger Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs">
              <tr>
                <th className="px-4 py-3.5 text-center w-16 font-semibold">
                  Rank
                </th>
                <th className="px-4 py-3.5 text-left font-semibold">
                  Nama Santri & NIS
                </th>
                <th className="px-4 py-3.5 text-right font-semibold">
                  Total Nilai
                </th>
                <th className="px-4 py-3.5 text-right font-semibold">
                  Rata-rata
                </th>
                <th className="px-4 py-3.5 text-center font-semibold">
                  Predikat (تقدير)
                </th>
                <th className="px-4 py-3.5 text-center font-semibold">
                  Absensi (S/I/L)
                </th>
                <th className="px-5 py-3.5 text-right font-semibold">
                  Output Rapor F4
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-slate-400"
                  >
                    Memuat data leger kelas...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-slate-400"
                  >
                    {leger.length === 0
                      ? "Belum ada santri di kelas ini."
                      : "Tidak ditemukan santri dengan kata kunci tersebut."}
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr
                    key={row.studentId}
                    className="hover:bg-emerald-50/30 transition-colors"
                  >
                    <td className="px-4 py-3 text-center">
                      {rankBadge(row.rank)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">
                        {row.fullNameLatin}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                        <span className="font-mono">{row.nis}</span>
                        {row.fullNameArabic !== row.fullNameLatin && (
                          <>
                            <span>•</span>
                            <span className="font-arabic text-slate-500">
                              {row.fullNameArabic}
                            </span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium text-slate-700">
                      {row.total ?? (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900 tabular-nums">
                      {row.average ?? (
                        <span className="text-xs font-normal text-slate-400">
                          —
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {row.predicateArabic ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 font-arabic font-bold text-sm">
                          {row.predicateArabic}
                        </span>
                      ) : (
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-xs">
                          Belum dinilai
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center text-xs text-slate-500 tabular-nums">
                      {row.sickDays} / {row.permissionDays} / {row.otherDays}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1.5">
                        <a
                          href={`/api/reports/pdf/${row.studentId}${query}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-700 text-emerald-800 hover:text-white text-xs font-semibold transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          PDF
                        </a>
                        <a
                          href={`/api/reports/docx/${row.studentId}${query}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Word
                        </a>
                        <Link
                          href={`/reports/print/${row.studentId}${query}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-medium transition-colors"
                          title="Preview & Cetak F4"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Preview
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
