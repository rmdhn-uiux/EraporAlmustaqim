"use client";

import { useEffect, useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  ArrowRightLeft,
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";

interface Classroom {
  id: string;
  name: string;
  arabicName: string;
  _count?: { students: number };
}

interface Student {
  id: string;
  nis: string;
  fullNameLatin: string;
  fullNameArabic: string;
  gender: string;
  guardianName: string;
  classroomId: string;
  classroom: { id: string; name: string };
}

export default function StudentsPage() {
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [filterClass, setFilterClass] = useState("");
  const [search, setSearch] = useState("");
  const [students, setStudents] = useState<Student[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [form, setForm] = useState({
    nis: "",
    fullNameLatin: "",
    fullNameArabic: "",
    gender: "L",
    guardianName: "",
    classroomId: "",
  });
  const [statusMsg, setStatusMsg] = useState("");
  const [userRole, setUserRole] = useState<string>("");
  const [arabicDrafts, setArabicDrafts] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [targetClassId, setTargetClassId] = useState("");
  const [moving, setMoving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  function syncArabicDrafts(list: Student[]) {
    const map: Record<string, string> = {};
    for (const s of list) {
      map[s.id] = s.fullNameArabic || "";
    }
    setArabicDrafts(map);
  }

  async function loadAll(cId?: string) {
    const q = cId ? `?classroomId=${cId}` : "";
    const [cRes, sRes] = await Promise.all([
      fetch("/api/classrooms").then((r) => r.json()),
      fetch(`/api/students${q}`).then((r) => r.json()),
    ]);
    setClassrooms(cRes.classrooms || []);
    const list: Student[] = sRes.students || [];
    setStudents(list);
    syncArabicDrafts(list);
  }

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { user?: { role?: string } } | null) => {
        if (d?.user?.role) setUserRole(d.user.role);
      })
      .catch(() => {});

    fetch("/api/classrooms")
      .then((r) => r.json())
      .then((d) => {
        const list: Classroom[] = d.classrooms || [];
        setClassrooms(list);
        if (list.length > 0) {
          setFilterClass(list[0].id);
          setForm((f) => ({ ...f, classroomId: list[0].id }));
          fetch(`/api/students?classroomId=${list[0].id}`)
            .then((r) => r.json())
            .then((sd) => {
              const sList: Student[] = sd.students || [];
              setStudents(sList);
              syncArabicDrafts(sList);
            });
        } else {
          fetch("/api/students")
            .then((r) => r.json())
            .then((sd) => {
              const sList: Student[] = sd.students || [];
              setStudents(sList);
              syncArabicDrafts(sList);
            });
        }
      });
  }, []);

  function selectClassFilter(id: string) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setFilterClass(id);
    setSelectedIds([]);
    const q = id ? `?classroomId=${id}` : "";
    fetch(`/api/students${q}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((d) => {
        const sList: Student[] = d.students || [];
        setStudents(sList);
        syncArabicDrafts(sList);
      })
      .catch(() => {});
  }

  async function moveStudents(ids: string[], destinationClassId: string) {
    if (ids.length === 0 || !destinationClassId) return;
    setMoving(true);
    const res = await fetch("/api/students/move", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentIds: ids,
        targetClassroomId: destinationClassId,
      }),
    });
    const data = await res.json();
    setMoving(false);
    if (res.ok) {
      setSelectedIds([]);
      setTargetClassId("");
      setStatusMsg(
        `${data.moved} santri berhasil dipindahkan ke ${data.targetClassName}.`
      );
      loadAll(filterClass);
    } else {
      alert(data.error || "Gagal memindahkan kelas santri.");
    }
  }

  async function saveStudentArabicName(st: Student, nextArabic: string) {
    const trimmed = nextArabic.trim();
    if (!trimmed || trimmed === st.fullNameArabic) return;
    const res = await fetch("/api/students", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: st.id,
        nis: st.nis,
        fullNameLatin: st.fullNameLatin,
        fullNameArabic: trimmed,
        gender: st.gender,
        guardianName: st.guardianName,
        classroomId: st.classroomId,
      }),
    });
    if (res.ok) {
      setStudents((prev) =>
        prev.map((item) =>
          item.id === st.id ? { ...item, fullNameArabic: trimmed } : item
        )
      );
      setStatusMsg(`Ejaan Arab "${st.fullNameLatin}" tersimpan.`);
    } else {
      setArabicDrafts((prev) => ({ ...prev, [st.id]: st.fullNameArabic }));
      alert("Gagal menyimpan ejaan Arab santri.");
    }
  }

  function openCreate() {
    setEditing(null);
    setForm({
      nis: "",
      fullNameLatin: "",
      fullNameArabic: "",
      gender: "L",
      guardianName: "",
      classroomId: filterClass || classrooms[0]?.id || "",
    });
    setShowForm(true);
  }

  function openEdit(st: Student) {
    setEditing(st);
    setForm({
      nis: st.nis,
      fullNameLatin: st.fullNameLatin,
      fullNameArabic: st.fullNameArabic,
      gender: st.gender,
      guardianName: st.guardianName,
      classroomId: st.classroomId,
    });
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const method = editing ? "PUT" : "POST";
    const payload = editing ? { ...form, id: editing.id } : form;
    const res = await fetch("/api/students", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setShowForm(false);
      setStatusMsg(
        editing ? "Biodata santri diperbarui." : "Santri baru ditambahkan."
      );
      loadAll(filterClass);
    } else {
      const err = await res.json();
      alert(err.error || "Gagal menyimpan santri");
    }
  }

  async function handleDelete(st: Student) {
    if (!confirm(`Hapus santri ${st.fullNameLatin} beserta seluruh nilainya?`))
      return;
    const res = await fetch(`/api/students?id=${st.id}`, { method: "DELETE" });
    if (res.ok) {
      setStatusMsg(`${st.fullNameLatin} dihapus.`);
      loadAll(filterClass);
    } else {
      const err = await res.json().catch(() => ({}));
      alert(err.error || "Gagal menghapus santri.");
    }
  }

  function downloadTemplate() {
    const ws = XLSX.utils.json_to_sheet([
      {
        nis: "2026010",
        fullNameLatin: "Abdullah Azzam",
        fullNameArabic: "عبد الله عزام",
        gender: "L",
        guardianName: "Bapak Ahmad",
      },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template Santri");
    XLSX.writeFile(wb, "Template_Import_Santri.xlsx");
  }

  async function handleImportExcel(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!filterClass) {
      alert("Pilih salah satu kelas terlebih dahulu sebelum mengimpor Excel santri.");
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    const targetClass = filterClass;
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf);
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet);

    const res = await fetch("/api/students/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ classroomId: targetClass, rows }),
    });
    const data = await res.json();
    if (res.ok) {
      const skipNote =
        data.skippedOtherClass > 0
          ? ` (${data.skippedOtherClass} NIS milik kelas lain dilewati)`
          : "";
      setStatusMsg(
        `${data.imported} santri berhasil diimpor dari Excel.${skipNote}`
      );
      loadAll(filterClass);
    } else {
      alert(data.error || "Gagal import Excel");
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  const totalAllClasses = classrooms.reduce(
    (acc, c) => acc + (c._count?.students ?? 0),
    0
  );

  const filtered = students.filter(
    (s) =>
      !search ||
      s.fullNameLatin.toLowerCase().includes(search.toLowerCase()) ||
      s.fullNameArabic.includes(search) ||
      s.nis.includes(search) ||
      s.guardianName.toLowerCase().includes(search.toLowerCase())
  );

  const canMoveClass = userRole === "ADMIN" && classrooms.length > 1;
  const visibleSelectedIds = selectedIds.filter((id) =>
    filtered.some((s) => s.id === id)
  );
  const allFilteredSelected =
    filtered.length > 0 &&
    filtered.every((s) => visibleSelectedIds.includes(s.id));

  function toggleSelectAll() {
    if (allFilteredSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((s) => s.id));
    }
  }

  function toggleSelectOne(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Data Santri</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola biodata santri Kelas 1–6 (nama Latin, penulisan Arab di
            rapor, dan nama orang tua/wali).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {filterClass && (
            <a
              href={`/api/students/export?classroomId=${filterClass}`}
              className="btn-secondary"
              title="Download data santri kelas ini beserta nama Arabnya (.xlsx)"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              Download {classrooms.find((c) => c.id === filterClass)?.name || "Kelas"}
            </a>
          )}
          {classrooms.length > 0 && (classrooms.length > 1 || !filterClass) && (
            <a
              href="/api/students/export"
              className="btn-secondary"
              title="Download data santri semua kelas beserta nama Arabnya (.xlsx)"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              Download Semua Kelas
            </a>
          )}
          <button onClick={downloadTemplate} className="btn-secondary">
            <Download className="w-4 h-4" />
            Template Import
          </button>
          <label className="btn-secondary cursor-pointer">
            <Upload className="w-4 h-4" />
            Import Excel
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleImportExcel}
              className="hidden"
            />
          </label>
          <button onClick={openCreate} className="btn-primary">
            <Plus className="w-4 h-4" />
            Tambah Santri
          </button>
        </div>
      </div>

      {/* Interactive Class Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {classrooms.length > 1 && (
          <button
            onClick={() => selectClassFilter("")}
            className={`class-pill ${
              filterClass === "" ? "class-pill-active" : "class-pill-inactive"
            }`}
          >
            <span>Semua Kelas</span>
            <span
              className={`text-xs ${
                filterClass === "" ? "text-emerald-100" : "text-slate-400"
              }`}
            >
              ({totalAllClasses})
            </span>
          </button>
        )}

        {classrooms.map((c) => {
          const active = filterClass === c.id;
          return (
            <button
              key={c.id}
              onClick={() => selectClassFilter(c.id)}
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

      {statusMsg && (
        <div className="flex items-center justify-between gap-2 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-medium animate-enter">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            <span>{statusMsg}</span>
          </div>
          <button onClick={() => setStatusMsg("")}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Create/Edit Drawer */}
      {showForm && (
        <form onSubmit={handleSave} className="card p-6 space-y-4 animate-enter">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-bold text-slate-900 text-base">
              {editing ? "Edit Biodata Santri" : "Tambah Santri Baru"}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                NIS / NISN
              </label>
              <input
                required
                value={form.nis}
                onChange={(e) => setForm({ ...form, nis: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Lengkap (Latin)
              </label>
              <input
                required
                value={form.fullNameLatin}
                onChange={(e) =>
                  setForm({ ...form, fullNameLatin: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Tercetak di Rapor (الإسم الكامل)
              </label>
              <input
                required
                dir="rtl"
                placeholder="Bisa diisi tulisan Arab atau Latin"
                value={form.fullNameArabic}
                onChange={(e) =>
                  setForm({ ...form, fullNameArabic: e.target.value })
                }
                className="input-field font-arabic text-base"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kelas
              </label>
              <select
                required
                value={form.classroomId}
                onChange={(e) =>
                  setForm({ ...form, classroomId: e.target.value })
                }
                className="input-field"
              >
                {classrooms.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jenis Kelamin
              </label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="input-field"
              >
                <option value="L">Putra (Laki-laki)</option>
                <option value="P">Putri (Perempuan)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Orang Tua / Wali Santri
              </label>
              <input
                value={form.guardianName}
                onChange={(e) =>
                  setForm({ ...form, guardianName: e.target.value })
                }
                className="input-field"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="btn-secondary"
            >
              Batal
            </button>
            <button type="submit" className="btn-primary">
              Simpan Data Santri
            </button>
          </div>
        </form>
      )}

      {/* Search & Count Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-medium text-slate-500">
          Menampilkan{" "}
          <strong className="text-slate-800">{filtered.length}</strong> santri
        </p>
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama santri, NIS, atau nama wali..."
            className="input-field pl-10"
          />
        </div>
      </div>

      {/* Bulk Move Class Bar (when >= 1 student selected) */}
      {canMoveClass && visibleSelectedIds.length > 0 && (
        <div className="card px-4 py-3 bg-emerald-50/70 border-emerald-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-emerald-950 font-medium">
            <ArrowRightLeft className="w-4 h-4 text-emerald-700" />
            <span>
              <strong>{visibleSelectedIds.length}</strong> santri dipilih
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={targetClassId}
              onChange={(e) => setTargetClassId(e.target.value)}
              className="input-field w-auto min-w-[160px] py-1.5"
            >
              <option value="">Pilih kelas tujuan...</option>
              {classrooms.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!targetClassId || moving}
              onClick={() => {
                const targetName =
                  classrooms.find((c) => c.id === targetClassId)?.name || "";
                if (
                  confirm(
                    `Pindahkan ${visibleSelectedIds.length} santri terpilih ke ${targetName}?`
                  )
                ) {
                  moveStudents(visibleSelectedIds, targetClassId);
                }
              }}
              className="btn-primary py-1.5 text-xs"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              {moving ? "Memindahkan..." : "Pindahkan Kelas"}
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="btn-secondary py-1.5 text-xs"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs">
              <tr>
                {canMoveClass && (
                  <th className="px-3 py-3.5 text-center w-10">
                    <input
                      type="checkbox"
                      aria-label="Pilih semua santri"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAll}
                      className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                    />
                  </th>
                )}
                <th className="px-4 py-3.5 text-left font-semibold">Santri</th>
                <th className="px-4 py-3.5 text-left font-semibold">
                  NIS / NISN
                </th>
                <th className="px-4 py-3.5 text-center font-semibold">L/P</th>
                <th className="px-4 py-3.5 text-center font-semibold">Kelas</th>
                <th className="px-4 py-3.5 text-left font-semibold">
                  Orang Tua / Wali
                </th>
                <th className="px-4 py-3.5 text-right font-arabic font-semibold text-sm min-w-[230px]">
                  الإسم الكامل (Cek &amp; Edit Arab)
                </th>
                <th className="px-4 py-3.5 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={canMoveClass ? 8 : 7}
                    className="px-4 py-12 text-center text-slate-400"
                  >
                    Tidak ada santri ditemukan.
                  </td>
                </tr>
              ) : (
                filtered.map((st) => {
                  const initials = st.fullNameLatin
                    .split(" ")
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join("")
                    .toUpperCase();
                  const isChecked = selectedIds.includes(st.id);

                  return (
                    <tr
                      key={st.id}
                      className={`transition-colors ${
                        isChecked
                          ? "bg-emerald-50/50"
                          : "hover:bg-emerald-50/30"
                      }`}
                    >
                      {canMoveClass && (
                        <td className="px-3 py-3 text-center">
                          <input
                            type="checkbox"
                            aria-label={`Pilih ${st.fullNameLatin}`}
                            checked={isChecked}
                            onChange={() => toggleSelectOne(st.id)}
                            className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                          />
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center shrink-0">
                            {initials}
                          </div>
                          <span className="font-semibold text-slate-900">
                            {st.fullNameLatin}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">
                        {st.nis}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-medium">
                          {st.gender === "P" ? "Putri" : "Putra"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        {canMoveClass ? (
                          <select
                            aria-label={`Pindahkan kelas ${st.fullNameLatin}`}
                            value={st.classroomId}
                            disabled={moving}
                            onChange={(e) => {
                              const nextId = e.target.value;
                              if (nextId !== st.classroomId) {
                                moveStudents([st.id], nextId);
                              }
                            }}
                            className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-white px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-600"
                          >
                            {classrooms.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="inline-block px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-semibold whitespace-nowrap">
                            {st.classroom.name}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {st.guardianName || (
                          <span className="text-slate-400 text-xs">—</span>
                        )}
                      </td>
                      <td className="px-4 py-2">
                        <input
                          dir="rtl"
                          aria-label={`Nama Arab ${st.fullNameLatin}`}
                          value={arabicDrafts[st.id] ?? st.fullNameArabic}
                          onChange={(e) =>
                            setArabicDrafts((prev) => ({
                              ...prev,
                              [st.id]: e.target.value,
                            }))
                          }
                          onBlur={(e) =>
                            saveStudentArabicName(st, e.target.value)
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              (e.target as HTMLInputElement).blur();
                            }
                          }}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-arabic text-base text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                        />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          onClick={() => openEdit(st)}
                          className="p-2 rounded-lg text-slate-400 hover:text-emerald-800 hover:bg-emerald-50 transition-colors"
                          title="Edit Biodata"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(st)}
                          className="btn-ghost-danger ml-0.5"
                          title="Hapus Santri"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
