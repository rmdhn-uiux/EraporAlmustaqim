"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ClipboardCheck,
  Download,
  Save,
  Sparkles,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import { numberToArabicWords } from "@/lib/arabic-utils";
import { PERSONALITY_OPTIONS } from "@/lib/default-curriculum";

interface Classroom {
  id: string;
  name: string;
  arabicName: string;
  _count?: { students: number };
}

interface Subject {
  id: string;
  orderIndex: number;
  nameArabic: string;
  nameLatin: string;
}

interface OralComponent {
  id: string;
  groupNameArabic: string;
  nameArabic: string;
}

interface WrittenRow {
  studentId: string;
  nis: string;
  fullNameLatin: string;
  fullNameArabic: string;
  score: number | null;
}

interface OralRow {
  studentId: string;
  nis: string;
  fullNameLatin: string;
  fullNameArabic: string;
  scores: Record<string, string>;
}

interface MetaRow {
  studentId: string;
  nis: string;
  fullNameLatin: string;
  fullNameArabic: string;
  sickDays: number;
  permissionDays: number;
  otherDays: number;
  behavior: string;
  diligence: string;
  cleanliness: string;
}

function scoreTone(score: number | null) {
  if (score === null) return "text-slate-400";
  if (score >= 80) return "text-emerald-800 bg-emerald-50 border border-emerald-200";
  if (score >= 60) return "text-slate-700 bg-slate-100 border border-slate-200";
  return "text-rose-700 bg-rose-50 border border-rose-200";
}

export default function GradesPage() {
  const [tab, setTab] = useState<"written" | "oral" | "meta">("written");
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [classroomId, setClassroomId] = useState("");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectId, setSubjectId] = useState("");

  const [writtenRows, setWrittenRows] = useState<WrittenRow[]>([]);
  const [oralComponents, setOralComponents] = useState<OralComponent[]>([]);
  const [oralGroup, setOralGroup] = useState<string>("");
  const [oralRows, setOralRows] = useState<OralRow[]>([]);
  const [metaRows, setMetaRows] = useState<MetaRow[]>([]);

  const [quickFillVal, setQuickFillVal] = useState<string>("80");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [userRole, setUserRole] = useState<string>("ADMIN");
  const excelInputRef = useRef<HTMLInputElement>(null);

  function confirmDiscardIfDirty(): boolean {
    if (!dirty) return true;
    return confirm("Ada perubahan nilai yang belum disimpan. Tetap berpindah?");
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedClass = params.get("classroomId");

    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.user?.role) setUserRole(d.user.role);
      });

    fetch("/api/classrooms")
      .then((r) => r.json())
      .then((d) => {
        const list: Classroom[] = d.classrooms || [];
        setClassrooms(list);
        if (requestedClass && list.some((c) => c.id === requestedClass)) {
          setClassroomId(requestedClass);
        } else if (list.length > 0) {
          setClassroomId(list[0].id);
        }
      });
  }, []);

  useEffect(() => {
    if (!classroomId) return;
    const controller = new AbortController();
    setMessage(null);
    setDirty(false);
    fetch(`/api/classrooms/${classroomId}/curriculum`, {
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((d) => {
        const subjs = d.classroom?.subjects || [];
        setSubjects(subjs);
        if (subjs.length > 0) setSubjectId(subjs[0].id);
        else setSubjectId("");
      })
      .catch(() => {});
    return () => controller.abort();
  }, [classroomId]);

  useEffect(() => {
    if (!classroomId) return;
    const controller = new AbortController();
    setDirty(false);
    if (tab === "written" && subjectId) {
      fetch(
        `/api/grades/written?classroomId=${classroomId}&subjectId=${subjectId}`,
        { signal: controller.signal }
      )
        .then((r) => r.json())
        .then((d) => setWrittenRows(d.rows || []))
        .catch(() => {});
    } else if (tab === "oral") {
      fetch(`/api/grades/oral?classroomId=${classroomId}`, {
        signal: controller.signal,
      })
        .then((r) => r.json())
        .then((d) => {
          const comps: OralComponent[] = d.components || [];
          setOralComponents(comps);
          setOralRows(d.rows || []);
          const groups = Array.from(
            new Set(comps.map((c) => c.groupNameArabic))
          );
          if (groups.length > 0) setOralGroup(groups[0]);
        })
        .catch(() => {});
    } else if (tab === "meta" && userRole !== "GURU_MAPEL") {
      fetch(`/api/grades/meta?classroomId=${classroomId}`, {
        signal: controller.signal,
      })
        .then((r) => r.json())
        .then((d) => setMetaRows(d.rows || []))
        .catch(() => {});
    }
    return () => controller.abort();
  }, [tab, classroomId, subjectId, userRole, reloadTick]);

  async function handleImportExcel(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !classroomId) return;
    setImporting(true);
    setMessage(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("classroomId", classroomId);
      const res = await fetch("/api/grades/import", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (res.ok) {
        const clearedTotal =
          (data.writtenCleared || 0) + (data.oralCleared || 0);
        const clearedNote =
          clearedTotal > 0 ? `, ${clearedTotal} nilai kosong dihapus` : "";
        setMessage({
          type: "success",
          text: `Import Excel berhasil (${data.matchedStudents} santri): ${data.writtenSaved} nilai tulis, ${data.oralSaved} nilai lisan, ${data.metaSaved} absensi tersimpan${clearedNote}.`,
        });
        setReloadTick((t) => t + 1);
      } else {
        setMessage({
          type: "error",
          text: data.error || "Gagal mengimpor file Excel.",
        });
      }
    } catch {
      setMessage({
        type: "error",
        text: "Terjadi kesalahan saat mengunggah file Excel.",
      });
    } finally {
      setImporting(false);
      if (excelInputRef.current) excelInputRef.current.value = "";
    }
  }

  function fillEmptyWritten() {
    const parsed = quickFillVal.trim() === "" ? NaN : Number(quickFillVal);
    const num = Math.max(
      0,
      Math.min(100, Math.round(Number.isNaN(parsed) ? 80 : parsed))
    );
    setWrittenRows((prev) =>
      prev.map((r) => (r.score === null ? { ...r, score: num } : r))
    );
    setDirty(true);
  }

  async function saveWritten() {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/grades/written", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId,
          entries: writtenRows.map((r) => ({
            studentId: r.studentId,
            score: r.score,
          })),
        }),
      });
      if (res.ok) {
        setDirty(false);
        setMessage({
          type: "success",
          text: "Nilai ujian tulis berhasil disimpan.",
        });
      } else {
        const err = await res.json().catch(() => ({}));
        setMessage({
          type: "error",
          text: err.error || "Gagal menyimpan nilai.",
        });
      }
    } catch {
      setMessage({
        type: "error",
        text: "Gagal terhubung ke server saat menyimpan nilai.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function saveOral() {
    setSaving(true);
    setMessage(null);
    try {
      const entries: Array<{
        studentId: string;
        oralComponentId: string;
        scoreValue: string;
      }> = [];
      for (const row of oralRows) {
        for (const comp of oralComponents) {
          entries.push({
            studentId: row.studentId,
            oralComponentId: comp.id,
            scoreValue: row.scores[comp.id] ?? "",
          });
        }
      }
      const res = await fetch("/api/grades/oral", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entries }),
      });
      if (res.ok) {
        setDirty(false);
        setMessage({
          type: "success",
          text: "Nilai ujian lisan berhasil disimpan.",
        });
        setReloadTick((t) => t + 1);
      } else {
        const err = await res.json().catch(() => ({}));
        setMessage({
          type: "error",
          text: err.error || "Gagal menyimpan nilai ujian lisan.",
        });
      }
    } catch {
      setMessage({
        type: "error",
        text: "Gagal terhubung ke server saat menyimpan nilai lisan.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function saveMeta() {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/grades/meta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entries: metaRows }),
      });
      if (res.ok) {
        setDirty(false);
        setMessage({
          type: "success",
          text: "Absensi & kepribadian berhasil disimpan.",
        });
      } else {
        const err = await res.json().catch(() => ({}));
        setMessage({
          type: "error",
          text: err.error || "Gagal menyimpan data absensi & kepribadian.",
        });
      }
    } catch {
      setMessage({
        type: "error",
        text: "Gagal terhubung ke server saat menyimpan data.",
      });
    } finally {
      setSaving(false);
    }
  }

  const oralGroups = Array.from(
    new Set(oralComponents.map((c) => c.groupNameArabic))
  );
  const visibleOralComponents =
    oralGroup === "ALL" || !oralGroup
      ? oralComponents
      : oralComponents.filter((c) => c.groupNameArabic === oralGroup);

  const currentEmpty =
    (tab === "written" && writtenRows.length === 0) ||
    (tab === "oral" && oralRows.length === 0) ||
    (tab === "meta" && metaRows.length === 0);

  const filledWrittenCount = writtenRows.filter((r) => r.score !== null).length;
  const writtenPct =
    writtenRows.length > 0
      ? Math.round((filledWrittenCount / writtenRows.length) * 100)
      : 0;
  const currentSubject = subjects.find((s) => s.id === subjectId);

  return (
    <div className="space-y-5 pb-16">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Input Nilai Santri
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Pilih kelas di bawah, lalu isi nilai Ujian Tulis (terbilang Arab
            otomatis), Ujian Lisan, atau Absensi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {classroomId && userRole !== "GURU_MAPEL" && (
            <>
              <a
                href={`/api/grades/template?classroomId=${classroomId}`}
                className="btn-secondary text-xs"
              >
                <Download className="w-4 h-4 text-emerald-700" />
                Template Excel{" "}
                {classrooms.find((c) => c.id === classroomId)?.name || ""}
              </a>
              <label
                className={`btn-secondary text-xs cursor-pointer ${
                  importing ? "opacity-60 pointer-events-none" : ""
                }`}
              >
                <Upload className="w-4 h-4 text-slate-600" />
                {importing ? "Mengimpor..." : "Import Nilai Excel"}
                <input
                  ref={excelInputRef}
                  type="file"
                  accept=".xlsx"
                  onChange={handleImportExcel}
                  className="hidden"
                />
              </label>
            </>
          )}
          {userRole !== "GURU_MAPEL" && (
            <Link href="/reports" className="btn-secondary text-xs">
              <ClipboardCheck className="w-4 h-4 text-emerald-700" />
              Leger & Cetak →
            </Link>
          )}
        </div>
      </div>

      {/* Interactive Kelas 1-6 Pill Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {classrooms.map((c) => {
          const active = classroomId === c.id;
          return (
            <button
              key={c.id}
              onClick={() => {
                if (c.id !== classroomId && confirmDiscardIfDirty()) {
                  setClassroomId(c.id);
                }
              }}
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

      {/* Mode Tabs & Subject / Oral Group Toolbar */}
      <div className="card p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 gap-1">
            {[
              { id: "written", label: "Ujian Tulis (التحريري)" },
              { id: "oral", label: "Ujian Lisan (الشفهي)" },
              ...(userRole !== "GURU_MAPEL"
                ? [{ id: "meta", label: "Absensi & Kepribadian" }]
                : []),
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as "written" | "oral" | "meta")}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                  tab === t.id
                    ? "bg-white text-emerald-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "oral" && oralGroups.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs text-slate-500 mr-1">Kelompok:</span>
              {oralGroups.map((g) => (
                <button
                  key={g}
                  onClick={() => setOralGroup(g)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-arabic font-bold transition-all ${
                    oralGroup === g
                      ? "bg-emerald-700 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {g}
                </button>
              ))}
              <button
                onClick={() => setOralGroup("ALL")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  oralGroup === "ALL"
                    ? "bg-emerald-700 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                Semua ({oralComponents.length})
              </button>
            </div>
          )}
        </div>

        {/* Written Exam Subject Selector + Live Completion Bar + Quick Fill */}
        {tab === "written" && (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
              <div className="flex-1 max-w-sm">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Mata Pelajaran Ujian Tulis ({subjects.length} Mapel)
                </label>
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="input-field font-medium"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.orderIndex}. {s.nameArabic}
                      {s.nameLatin ? ` — ${s.nameLatin}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              {writtenRows.length > 0 && (
                <div className="min-w-[180px]">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-500">Terisi:</span>
                    <span className="font-bold text-slate-800 tabular-nums">
                      {filledWrittenCount} / {writtenRows.length} ({writtenPct}
                      %)
                    </span>
                  </div>
                  <div className="w-44 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                      style={{ width: `${writtenPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {writtenRows.length > 0 && filledWrittenCount < writtenRows.length && (
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg">
                <Wand2 className="w-4 h-4 text-slate-500 shrink-0" />
                <span className="text-xs text-slate-700 font-medium">
                  Isi yang kosong:
                </span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={quickFillVal}
                  onChange={(e) => setQuickFillVal(e.target.value)}
                  className="w-16 text-center rounded-md border border-slate-300 bg-white py-1 text-xs font-semibold"
                />
                <button
                  type="button"
                  onClick={fillEmptyWritten}
                  className="px-2.5 py-1 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium transition-colors"
                >
                  Terapkan
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {message && (
        <div
          className={`flex items-center justify-between gap-2 px-4 py-3 rounded-xl border text-sm font-medium animate-enter ${
            message.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-800"
              : "bg-emerald-50 border-emerald-200 text-emerald-900"
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === "success" && (
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            )}
            <span>{message.text}</span>
          </div>
          <button onClick={() => setMessage(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Empty State */}
      {currentEmpty ? (
        <div className="card p-12 text-center space-y-3">
          <p className="text-base font-bold text-slate-800">
            Belum ada santri terdaftar di kelas ini
          </p>
          <p className="text-sm text-slate-500">
            Tambahkan data santri terlebih dahulu sebelum mengisi nilai rapor.
          </p>
          {userRole !== "GURU_MAPEL" && (
            <div className="pt-2">
              <Link href="/students" className="btn-primary">
                Buka Data Santri →
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className="card overflow-hidden">
          {/* TAB 1: WRITTEN */}
          {tab === "written" && (
            <div>
              {currentSubject && (
                <div className="px-5 py-3 bg-emerald-950/[0.03] border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    <span>
                      Tekan <strong>Enter</strong> setelah mengetik angka untuk
                      pindah cepat ke baris santri berikutnya.
                    </span>
                  </div>
                  <span className="font-arabic font-bold text-base text-emerald-900">
                    {currentSubject.nameArabic}
                  </span>
                </div>
              )}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs">
                    <tr>
                      <th className="px-4 py-3 text-left w-12 font-semibold">
                        No
                      </th>
                      <th className="px-4 py-3 text-left font-semibold">NIS</th>
                      <th className="px-4 py-3 text-left font-semibold">
                        Nama Santri
                      </th>
                      <th className="px-4 py-3 text-center w-36 font-semibold">
                        Nilai Angka (رقم)
                      </th>
                      <th className="px-5 py-3 text-right font-arabic font-semibold text-sm">
                        كتابة (Terbilang Otomatis)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {writtenRows.map((row, idx) => (
                      <tr
                        key={row.studentId}
                        className="hover:bg-emerald-50/30 transition-colors"
                      >
                        <td className="px-4 py-2.5 text-slate-400 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs text-slate-500">
                          {row.nis}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="font-semibold text-slate-900">
                            {row.fullNameLatin}
                          </div>
                          {row.fullNameArabic !== row.fullNameLatin && (
                            <div
                              className="text-xs font-arabic text-slate-500"
                              dir="rtl"
                            >
                              {row.fullNameArabic}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <input
                            data-score-idx={idx}
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={100}
                            step={1}
                            placeholder="0–100"
                            value={row.score ?? ""}
                            onKeyDown={(e) => {
                              if (e.key === "." || e.key === "," || e.key === "e" || e.key === "E" || e.key === "-") {
                                e.preventDefault();
                                return;
                              }
                              if (e.key === "Enter") {
                                e.preventDefault();
                                const next = document.querySelector<HTMLInputElement>(
                                  `input[data-score-idx="${idx + 1}"]`
                                );
                                next?.focus();
                                next?.select();
                              }
                            }}
                            onChange={(e) => {
                              const raw = e.target.value.replace(/[^0-9]/g, "");
                              const val =
                                raw === ""
                                  ? null
                                  : Math.max(0, Math.min(100, parseInt(raw, 10)));
                              setDirty(true);
                              setWrittenRows((prev) =>
                                prev.map((r) =>
                                  r.studentId === row.studentId
                                    ? { ...r, score: val }
                                    : r
                                )
                              );
                            }}
                            className="w-24 text-center rounded-xl border border-slate-300 py-1.5 font-bold text-slate-900 tabular-nums focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-500/15"
                          />
                        </td>
                        <td className="px-5 py-2.5 text-right" dir="rtl">
                          {row.score !== null ? (
                            <span
                              className={`inline-block px-3 py-1 rounded-lg font-arabic font-bold text-sm ${scoreTone(
                                row.score
                              )}`}
                            >
                              {numberToArabicWords(row.score)}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400 font-sans">
                              Belum diisi
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: ORAL */}
          {tab === "oral" && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold sticky left-0 bg-slate-50 min-w-[210px]">
                      Nama Santri
                    </th>
                    {visibleOralComponents.map((c) => (
                      <th
                        key={c.id}
                        className="px-3 py-2.5 text-center min-w-[104px]"
                      >
                        {oralGroup === "ALL" && (
                          <div className="text-[11px] text-emerald-700 font-arabic">
                            {c.groupNameArabic}
                          </div>
                        )}
                        <div className="font-arabic text-base font-bold">
                          {c.nameArabic}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {oralRows.map((row) => (
                    <tr
                      key={row.studentId}
                      className="hover:bg-emerald-50/30 transition-colors"
                    >
                      <td className="px-4 py-2.5 sticky left-0 bg-white">
                        <div className="font-semibold text-slate-900 text-sm">
                          {row.fullNameLatin}
                        </div>
                        <div className="text-xs text-slate-400 font-mono">
                          {row.nis}
                        </div>
                      </td>
                      {visibleOralComponents.map((c) => (
                        <td key={c.id} className="px-2 py-2 text-center">
                          <input
                            type="text"
                            value={row.scores[c.id] ?? ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDirty(true);
                              setOralRows((prev) =>
                                prev.map((r) =>
                                  r.studentId === row.studentId
                                    ? {
                                        ...r,
                                        scores: { ...r.scores, [c.id]: val },
                                      }
                                    : r
                                )
                              );
                            }}
                            placeholder="0–100"
                            className="w-20 text-center rounded-xl border border-slate-300 py-1.5 text-sm font-semibold tabular-nums focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-500/15"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 3: META */}
          {tab === "meta" && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">
                      Nama Santri
                    </th>
                    <th className="px-3 py-3 text-center font-semibold">
                      Sakit (المرض)
                    </th>
                    <th className="px-3 py-3 text-center font-semibold">
                      Izin (الإستئذان)
                    </th>
                    <th className="px-3 py-3 text-center font-semibold">
                      Lainnya (الآخر)
                    </th>
                    <th className="px-3 py-3 text-center font-semibold">
                      Perilaku (السلوك)
                    </th>
                    <th className="px-3 py-3 text-center font-semibold">
                      Kerajinan (المواظبة)
                    </th>
                    <th className="px-3 py-3 text-center font-semibold">
                      Kebersihan (النظافة)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {metaRows.map((row) => (
                    <tr
                      key={row.studentId}
                      className="hover:bg-emerald-50/30 transition-colors"
                    >
                      <td className="px-4 py-2.5">
                        <div className="font-semibold text-slate-900">
                          {row.fullNameLatin}
                        </div>
                        <div className="text-xs font-mono text-slate-400">
                          {row.nis}
                        </div>
                      </td>
                      {(["sickDays", "permissionDays", "otherDays"] as const).map(
                        (field) => (
                          <td key={field} className="px-2 py-2 text-center">
                            <input
                              type="number"
                              min={0}
                              step={1}
                              value={row[field]}
                              onKeyDown={(e) => {
                                if (e.key === "." || e.key === "," || e.key === "-" || e.key === "e" || e.key === "E") {
                                  e.preventDefault();
                                }
                              }}
                              onChange={(e) => {
                                const raw = e.target.value.replace(/[^0-9]/g, "");
                                const val = raw === "" ? 0 : parseInt(raw, 10);
                                setDirty(true);
                                setMetaRows((prev) =>
                                  prev.map((r) =>
                                    r.studentId === row.studentId
                                      ? { ...r, [field]: val }
                                      : r
                                  )
                                );
                              }}
                              className="w-16 text-center rounded-xl border border-slate-300 py-1.5 font-semibold tabular-nums focus:outline-none focus:border-emerald-600"
                            />
                          </td>
                        )
                      )}
                      {(["behavior", "diligence", "cleanliness"] as const).map(
                        (field) => (
                          <td key={field} className="px-2 py-2 text-center">
                            <select
                              value={row[field]}
                              onChange={(e) => {
                                const val = e.target.value;
                                setDirty(true);
                                setMetaRows((prev) =>
                                  prev.map((r) =>
                                    r.studentId === row.studentId
                                      ? { ...r, [field]: val }
                                      : r
                                  )
                                );
                              }}
                              className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-sm font-arabic bg-white focus:outline-none focus:border-emerald-600"
                            >
                              {PERSONALITY_OPTIONS.map((opt) => (
                                <option key={opt.arabic} value={opt.arabic}>
                                  {opt.arabic} — {opt.latin}
                                </option>
                              ))}
                            </select>
                          </td>
                        )
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Sticky Bottom Save Bar */}
          <div className="px-5 py-4 border-t border-slate-200 bg-slate-50/90 flex items-center justify-between gap-3">
            <span className="text-xs">
              {dirty ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                  Ada perubahan nilai yang belum disimpan
                </span>
              ) : (
                <span className="text-slate-500">
                  Semua perubahan sudah tersimpan di database.
                </span>
              )}
            </span>
            <button
              onClick={
                tab === "written"
                  ? saveWritten
                  : tab === "oral"
                    ? saveOral
                    : saveMeta
              }
              disabled={saving}
              className="btn-primary"
            >
              <Save className="w-4 h-4" />
              {saving ? "Menyimpan..." : "Simpan Nilai Sekarang"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
