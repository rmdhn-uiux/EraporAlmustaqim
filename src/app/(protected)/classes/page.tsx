"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  Layers,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";

interface UserOption {
  id: string;
  username: string;
  fullName: string;
  arabicName?: string;
  role: string;
}

interface Classroom {
  id: string;
  name: string;
  arabicName: string;
  waliKelasId: string | null;
  waliKelas?: {
    id: string;
    fullName: string;
    arabicName?: string;
    username?: string;
  } | null;
  _count: { students: number; subjects: number; oralComponents: number };
}

interface Subject {
  id: string;
  orderIndex: number;
  nameArabic: string;
  nameLatin: string;
  teacherId: string | null;
}

interface OralComponent {
  id: string;
  groupNameArabic: string;
  groupOrder: number;
  nameArabic: string;
  orderIndex: number;
  teacherId: string | null;
}

export default function ClassesPage() {
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [orals, setOrals] = useState<OralComponent[]>([]);
  const [currTab, setCurrTab] = useState<"written" | "oral">("written");
  const [currSearch, setCurrSearch] = useState("");
  const [savingWaliFor, setSavingWaliFor] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [panel, setPanel] = useState<"none" | "wali" | "class">("none");

  const [newClass, setNewClass] = useState({
    name: "",
    arabicName: "",
    waliKelasId: "",
    loadDefaultD2: true,
  });

  const [newWali, setNewWali] = useState({
    fullName: "",
    arabicName: "",
    username: "",
    password: "",
    classroomId: "",
  });

  const [arabicDrafts, setArabicDrafts] = useState<Record<string, string>>({});

  const [newSubj, setNewSubj] = useState({
    nameArabic: "",
    nameLatin: "",
  });

  const [newOral, setNewOral] = useState({
    groupNameArabic: "اللغة العربية",
    groupOrder: 1,
    nameArabic: "",
  });

  function notify(msg: string) {
    setErrorMsg("");
    setStatusMsg(msg);
  }

  async function loadClassrooms() {
    const [cRes, uRes] = await Promise.all([
      fetch("/api/classrooms").then((r) => r.json()),
      fetch("/api/users").then((r) => r.json()),
    ]);
    const list: Classroom[] = cRes.classrooms || [];
    setClassrooms(list);
    setUsers(uRes.users || []);
    const drafts: Record<string, string> = {};
    for (const c of list) {
      if (c.waliKelas) {
        drafts[c.waliKelas.id] = c.waliKelas.arabicName || "";
      }
    }
    setArabicDrafts(drafts);
    if (!selectedId && list.length > 0) {
      setSelectedId(list[0].id);
    }
  }

  async function loadCurriculum(id: string) {
    if (!id) return;
    const res = await fetch(`/api/classrooms/${id}/curriculum`);
    const data = await res.json();
    setSubjects(data.classroom?.subjects || []);
    setOrals(data.classroom?.oralComponents || []);
  }

  useEffect(() => {
    loadClassrooms();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedId) loadCurriculum(selectedId);
  }, [selectedId]);

  const hasAll1To6 = [1, 2, 3, 4, 5, 6].every((n) =>
    classrooms.some((c) => c.name === `Kelas ${n}`)
  );

  async function seedClasses1To6() {
    const res = await fetch("/api/classrooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "seed-1-to-6" }),
    });
    const data = await res.json();
    if (res.ok) {
      notify(
        data.created > 0
          ? `${data.created} kelas baru (Kelas 1–6) ditambahkan dengan kurikulum default.`
          : "Seluruh Kelas 1–6 sudah tersedia."
      );
      await loadClassrooms();
    }
  }

  async function createClassroom(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    const res = await fetch("/api/classrooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newClass),
    });
    if (res.ok) {
      const data = await res.json();
      setNewClass({
        name: "",
        arabicName: "",
        waliKelasId: "",
        loadDefaultD2: true,
      });
      setPanel("none");
      notify(`Kelas ${data.classroom.name} berhasil ditambahkan.`);
      await loadClassrooms();
      setSelectedId(data.classroom.id);
    } else {
      const err = await res.json();
      setErrorMsg(err.error || "Gagal menambah kelas.");
    }
  }

  async function assignWaliKelas(classroomId: string, waliKelasId: string) {
    setSavingWaliFor(classroomId);
    const res = await fetch("/api/classrooms", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: classroomId,
        waliKelasId: waliKelasId || null,
      }),
    });
    setSavingWaliFor(null);
    if (res.ok) {
      const data = await res.json();
      notify(
        `Wali kelas ${data.classroom.name} diperbarui: ${
          data.classroom.waliKelas?.fullName || "Belum diatur"
        }.`
      );
      await loadClassrooms();
    } else {
      setErrorMsg("Gagal memperbarui wali kelas.");
    }
  }

  async function createAndAssignWali(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    const userRes = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: newWali.fullName,
        arabicName: newWali.arabicName,
        username: newWali.username,
        password: newWali.password,
        role: "WALI_KELAS",
      }),
    });

    if (!userRes.ok) {
      const err = await userRes.json();
      setErrorMsg(err.error || "Gagal membuat akun wali kelas.");
      return;
    }

    const { user: createdUser } = await userRes.json();

    if (newWali.classroomId) {
      const assignRes = await fetch("/api/classrooms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: newWali.classroomId,
          waliKelasId: createdUser.id,
        }),
      });
      if (!assignRes.ok) {
        setErrorMsg(
          `Akun "${createdUser.fullName}" dibuat, tetapi gagal menugaskannya ke kelas.`
        );
        await loadClassrooms();
        return;
      }
    }

    const assigned = Boolean(newWali.classroomId);
    setNewWali({
      fullName: "",
      arabicName: "",
      username: "",
      password: "",
      classroomId: "",
    });
    setPanel("none");
    notify(
      `Wali kelas "${createdUser.fullName}" berhasil dibuat${
        assigned ? " dan ditugaskan ke kelas." : "."
      }`
    );
    await loadClassrooms();
  }

  async function saveWaliArabicName(userId: string, arabicName: string) {
    const res = await fetch("/api/users", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: userId, arabicName }),
    });
    if (res.ok) {
      notify("Ejaan Arab nama wali kelas berhasil disimpan.");
      await loadClassrooms();
    } else {
      setErrorMsg("Gagal menyimpan nama Arab wali kelas.");
    }
  }

  async function deleteClassroom(c: Classroom) {
    if (
      !confirm(
        `Hapus ${c.name}? Semua santri (${c._count.students}) dan kurikulum di kelas ini ikut terhapus.`
      )
    )
      return;
    const res = await fetch(`/api/classrooms?id=${c.id}`, { method: "DELETE" });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setErrorMsg(err.error || `Gagal menghapus ${c.name}.`);
      return;
    }
    const remaining = classrooms.filter((item) => item.id !== c.id);
    if (selectedId === c.id) {
      setSelectedId(remaining[0]?.id || "");
    }
    notify(`${c.name} telah dihapus.`);
    await loadClassrooms();
  }

  async function addSubject(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId) return;
    const res = await fetch(`/api/classrooms/${selectedId}/curriculum`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "subject", ...newSubj }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setErrorMsg(err.error || "Gagal menambah mata pelajaran.");
      return;
    }
    setNewSubj({ nameArabic: "", nameLatin: "" });
    loadCurriculum(selectedId);
    loadClassrooms();
  }

  async function addOral(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId) return;
    const res = await fetch(`/api/classrooms/${selectedId}/curriculum`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "oral", ...newOral }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setErrorMsg(err.error || "Gagal menambah komponen ujian lisan.");
      return;
    }
    setNewOral({ ...newOral, nameArabic: "" });
    loadCurriculum(selectedId);
    loadClassrooms();
  }

  async function updateTeacher(
    type: "subject" | "oral",
    item: Subject | OralComponent,
    teacherId: string
  ) {
    if (!selectedId) return;
    const payload =
      type === "subject"
        ? {
            type: "subject",
            id: item.id,
            orderIndex: (item as Subject).orderIndex,
            nameArabic: item.nameArabic,
            nameLatin: (item as Subject).nameLatin,
            teacherId: teacherId || null,
          }
        : {
            type: "oral",
            id: item.id,
            groupNameArabic: (item as OralComponent).groupNameArabic,
            groupOrder: (item as OralComponent).groupOrder,
            nameArabic: item.nameArabic,
            orderIndex: (item as OralComponent).orderIndex,
            teacherId: teacherId || null,
          };

    const res = await fetch(`/api/classrooms/${selectedId}/curriculum`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setErrorMsg(err.error || "Gagal memperbarui guru pengajar.");
      return;
    }
    notify(`Guru pengajar untuk ${item.nameArabic} diperbarui.`);
    loadCurriculum(selectedId);
  }

  async function deleteItem(type: "subject" | "oral", itemId: string) {
    if (!selectedId) return;
    const res = await fetch(
      `/api/classrooms/${selectedId}/curriculum?type=${type}&itemId=${itemId}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setErrorMsg(err.error || "Gagal menghapus item kurikulum.");
      return;
    }
    loadCurriculum(selectedId);
    loadClassrooms();
  }

  async function loadPresetD2() {
    if (
      !selectedId ||
      !confirm("Ganti kurikulum kelas ini dengan preset 29 mapel tulis & 12 lisan?")
    )
      return;
    const res = await fetch(`/api/classrooms/${selectedId}/curriculum`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "load-d2-preset" }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setErrorMsg(err.error || "Gagal memuat kurikulum preset.");
      return;
    }
    notify("Kurikulum preset D2 (29 mapel) berhasil dimuat.");
    loadCurriculum(selectedId);
    loadClassrooms();
  }

  async function copyFromClass(sourceClassroomId: string) {
    if (!selectedId || !sourceClassroomId) return;
    if (!confirm("Salin kurikulum dari kelas tersebut dan timpa yang ada sekarang?"))
      return;
    const res = await fetch(`/api/classrooms/${selectedId}/curriculum`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "copy-from", sourceClassroomId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setErrorMsg(err.error || "Gagal menyalin kurikulum.");
      return;
    }
    notify("Kurikulum berhasil disalin.");
    loadCurriculum(selectedId);
    loadClassrooms();
  }

  const selectedClass = classrooms.find((c) => c.id === selectedId);
  const waliCandidates = users.filter(
    (u) => u.role === "WALI_KELAS" || u.role === "ADMIN"
  );

  const filteredSubjects = subjects.filter(
    (s) =>
      !currSearch ||
      s.nameArabic.includes(currSearch) ||
      s.nameLatin.toLowerCase().includes(currSearch.toLowerCase())
  );

  const filteredOrals = orals.filter(
    (o) =>
      !currSearch ||
      o.nameArabic.includes(currSearch) ||
      o.groupNameArabic.includes(currSearch)
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Kelas & Wali Kelas
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Tugaskan wali kelas untuk Kelas 1–6 dan sesuaikan daftar mapel tiap
            kelas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!hasAll1To6 && (
            <button onClick={seedClasses1To6} className="btn-secondary">
              <Layers className="w-4 h-4" />
              Buat Kelas 1–6
            </button>
          )}
          <button
            onClick={() => setPanel(panel === "class" ? "none" : "class")}
            className="btn-secondary"
          >
            <Plus className="w-4 h-4" />
            Tambah Kelas
          </button>
          <button
            onClick={() => setPanel(panel === "wali" ? "none" : "wali")}
            className="btn-primary"
          >
            <UserPlus className="w-4 h-4" />
            Tambah Wali Kelas
          </button>
        </div>
      </div>

      {/* Feedback Banners */}
      {statusMsg && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
            <span>{statusMsg}</span>
          </div>
          <button
            onClick={() => setStatusMsg("")}
            className="text-emerald-700 hover:text-emerald-950"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm">
          <span>{errorMsg}</span>
          <button onClick={() => setErrorMsg("")}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Drawer Form: Tambah Wali Kelas */}
      {panel === "wali" && (
        <form onSubmit={createAndAssignWali} className="card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-900 text-sm">
                Tambah Akun Wali Kelas Baru
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Akun langsung mendapat akses Wali Kelas dan dapat langsung
                ditugaskan ke kelas pilihan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPanel("none")}
              className="p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Lengkap
              </label>
              <input
                required
                placeholder="Mis. Ust. Ahmad"
                value={newWali.fullName}
                onChange={(e) =>
                  setNewWali({ ...newWali, fullName: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Arab (وليّ الفصل)
              </label>
              <input
                dir="rtl"
                placeholder="الأستاذ أحمد"
                value={newWali.arabicName}
                onChange={(e) =>
                  setNewWali({ ...newWali, arabicName: e.target.value })
                }
                className="input-field font-arabic text-base"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Username Login
              </label>
              <input
                required
                placeholder="Mis. wali_kelas2"
                value={newWali.username}
                onChange={(e) =>
                  setNewWali({ ...newWali, username: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Password Login
              </label>
              <input
                required
                type="password"
                placeholder="Minimal 6 karakter"
                value={newWali.password}
                onChange={(e) =>
                  setNewWali({ ...newWali, password: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tugaskan ke Kelas
              </label>
              <select
                value={newWali.classroomId}
                onChange={(e) =>
                  setNewWali({ ...newWali, classroomId: e.target.value })
                }
                className="input-field"
              >
                <option value="">Nanti saja</option>
                {classrooms.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.arabicName})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setPanel("none")}
              className="btn-secondary"
            >
              Batal
            </button>
            <button type="submit" className="btn-primary">
              Simpan Wali Kelas
            </button>
          </div>
        </form>
      )}

      {/* Drawer Form: Tambah Kelas */}
      {panel === "class" && (
        <form onSubmit={createClassroom} className="card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900 text-sm">
              Tambah Kelas Baru
            </h2>
            <button
              type="button"
              onClick={() => setPanel("none")}
              className="p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Kelas
              </label>
              <input
                required
                placeholder="Mis. Kelas 1A atau D3"
                value={newClass.name}
                onChange={(e) =>
                  setNewClass({ ...newClass, name: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Label di Rapor (Arab)
              </label>
              <input
                placeholder="Mis. ١ أ"
                value={newClass.arabicName}
                onChange={(e) =>
                  setNewClass({ ...newClass, arabicName: e.target.value })
                }
                className="input-field font-arabic"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Wali Kelas (Opsional)
              </label>
              <select
                value={newClass.waliKelasId}
                onChange={(e) =>
                  setNewClass({ ...newClass, waliKelasId: e.target.value })
                }
                className="input-field"
              >
                <option value="">Belum diatur</option>
                {waliCandidates.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={newClass.loadDefaultD2}
                onChange={(e) =>
                  setNewClass({ ...newClass, loadDefaultD2: e.target.checked })
                }
                className="rounded border-slate-300 text-[#047857] focus:ring-[#047857]"
              />
              Isi otomatis 29 mapel tulis & 12 komponen lisan
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPanel("none")}
                className="btn-secondary"
              >
                Batal
              </button>
              <button type="submit" className="btn-primary">
                Simpan Kelas
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Operational Table: Daftar Kelas & Wali Kelas */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 text-xs">
              <tr>
                <th className="px-4 py-3 font-medium">Kelas</th>
                <th className="px-4 py-3 font-medium min-w-[210px]">
                  Wali Kelas
                </th>
                <th className="px-4 py-3 font-medium min-w-[230px]">
                  Nama Arab Wali Kelas (وليّ الفصل)
                </th>
                <th className="px-3 py-3 font-medium text-right">Santri</th>
                <th className="px-4 py-3 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {classrooms.map((c) => {
                const isSelected = selectedId === c.id;
                return (
                  <tr
                    key={c.id}
                    className={`transition-colors ${
                      isSelected ? "bg-emerald-50/50" : "hover:bg-slate-50/80"
                    }`}
                  >
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                      <span>{c.name}</span>
                      <span className="ml-2 text-xs font-arabic text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                        {c.arabicName}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <select
                        aria-label={`Wali kelas ${c.name}`}
                        value={c.waliKelasId || ""}
                        disabled={savingWaliFor === c.id}
                        onChange={(e) => assignWaliKelas(c.id, e.target.value)}
                        className={`w-full max-w-[220px] rounded-lg border px-2.5 py-1.5 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20 ${
                          c.waliKelasId
                            ? "border-slate-300 text-slate-800"
                            : "border-amber-300 bg-amber-50/40 text-amber-900"
                        }`}
                      >
                        <option value="">Belum diatur</option>
                        {waliCandidates.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.fullName}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2.5">
                      {c.waliKelas ? (
                        <input
                          dir="rtl"
                          aria-label={`Nama Arab wali kelas ${c.name}`}
                          value={arabicDrafts[c.waliKelas.id] ?? ""}
                          onChange={(e) =>
                            setArabicDrafts((prev) => ({
                              ...prev,
                              [c.waliKelas!.id]: e.target.value,
                            }))
                          }
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (val !== (c.waliKelas?.arabicName || "")) {
                              saveWaliArabicName(c.waliKelas!.id, val);
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              (e.target as HTMLInputElement).blur();
                            }
                          }}
                          placeholder="Ketik nama Arab lalu Enter..."
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-arabic text-base text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                        />
                      ) : (
                        <span className="text-xs text-slate-400">
                          Pilih wali kelas dulu
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-slate-700">
                      {c._count.students}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={`/api/grades/template?classroomId=${c.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border bg-white text-emerald-800 border-emerald-200 hover:bg-emerald-50 transition-colors"
                          title={`Download Template Excel Nilai ${c.name}`}
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          Template Excel
                        </a>
                        <button
                          onClick={() => setSelectedId(c.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                            isSelected
                              ? "bg-[#047857] text-white border-[#047857]"
                              : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                          }`}
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          Kurikulum
                        </button>
                        <button
                          onClick={() => deleteClassroom(c)}
                          className="btn-ghost-danger"
                          title={`Hapus ${c.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Focused Curriculum Editor for Selected Class */}
      {selectedClass && (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <h2 className="font-semibold text-slate-900 text-sm">
                Kurikulum {selectedClass.name}
              </h2>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs">
                <button
                  onClick={() => setCurrTab("written")}
                  className={`px-3 py-1 rounded-md font-medium transition-colors ${
                    currTab === "written"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Ujian Tulis ({subjects.length})
                </button>
                <button
                  onClick={() => setCurrTab("oral")}
                  className={`px-3 py-1 rounded-md font-medium transition-colors ${
                    currTab === "oral"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Ujian Lisan ({orals.length})
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {classrooms.length > 1 && (
                <div className="inline-flex items-center gap-1.5">
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) copyFromClass(e.target.value);
                      e.target.value = "";
                    }}
                    className="border border-slate-300 rounded-md px-2 py-1 text-xs bg-white text-slate-700"
                  >
                    <option value="">Salin dari kelas lain...</option>
                    {classrooms
                      .filter((c) => c.id !== selectedId)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}
              <button
                onClick={loadPresetD2}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Preset Mapel (29)
              </button>
            </div>
          </div>

          {/* Add + Search Toolbar */}
          <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            {currTab === "written" ? (
              <form
                onSubmit={addSubject}
                className="flex flex-wrap items-center gap-2 flex-1"
              >
                <input
                  required
                  dir="rtl"
                  placeholder="Tambah mapel Arab..."
                  value={newSubj.nameArabic}
                  onChange={(e) =>
                    setNewSubj({ ...newSubj, nameArabic: e.target.value })
                  }
                  className="input-field font-arabic w-48"
                />
                <input
                  placeholder="Nama Latin (opsional)"
                  value={newSubj.nameLatin}
                  onChange={(e) =>
                    setNewSubj({ ...newSubj, nameLatin: e.target.value })
                  }
                  className="input-field w-44"
                />
                <button type="submit" className="btn-primary py-2 text-xs">
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Mapel
                </button>
              </form>
            ) : (
              <form
                onSubmit={addOral}
                className="flex flex-wrap items-center gap-2 flex-1"
              >
                <input
                  required
                  dir="rtl"
                  placeholder="Kelompok (mis. الفقه)"
                  value={newOral.groupNameArabic}
                  onChange={(e) =>
                    setNewOral({ ...newOral, groupNameArabic: e.target.value })
                  }
                  className="input-field font-arabic w-40"
                />
                <input
                  required
                  dir="rtl"
                  placeholder="Komponen (mis. التجويد)"
                  value={newOral.nameArabic}
                  onChange={(e) =>
                    setNewOral({ ...newOral, nameArabic: e.target.value })
                  }
                  className="input-field font-arabic w-44"
                />
                <button type="submit" className="btn-primary py-2 text-xs">
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Komponen
                </button>
              </form>
            )}

            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={currSearch}
                onChange={(e) => setCurrSearch(e.target.value)}
                placeholder="Cari mapel..."
                className="input-field pl-8 py-1.5 text-xs"
              />
            </div>
          </div>

          {/* List */}
          <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto">
            {currTab === "written" ? (
              filteredSubjects.length > 0 ? (
                filteredSubjects.map((s) => (
                  <div
                    key={s.id}
                    className="px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm hover:bg-slate-50/70"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs text-slate-400 w-6 tabular-nums">
                        {s.orderIndex}.
                      </span>
                      <span className="font-arabic font-bold text-base text-slate-900">
                        {s.nameArabic}
                      </span>
                      {s.nameLatin && (
                        <span className="text-xs text-slate-500">
                          {s.nameLatin}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Guru pengajar ${s.nameArabic}`}
                        value={s.teacherId || ""}
                        onChange={(e) =>
                          updateTeacher("subject", s, e.target.value)
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 focus:outline-none focus:border-emerald-600"
                      >
                        <option value="">Guru: Belum diatur</option>
                        {users.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.fullName}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => deleteItem("subject", s.id)}
                        className="btn-ghost-danger"
                        title="Hapus mapel"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="px-5 py-8 text-center text-sm text-slate-400">
                  Tidak ada mapel yang cocok.
                </div>
              )
            ) : filteredOrals.length > 0 ? (
              filteredOrals.map((o) => (
                <div
                  key={o.id}
                  className="px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm hover:bg-slate-50/70"
                >
                  <div className="flex items-center gap-3">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-arabic text-xs font-bold">
                      {o.groupNameArabic}
                    </span>
                    <span className="font-arabic text-base text-slate-900">
                      {o.nameArabic}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Guru pengajar ${o.nameArabic}`}
                      value={o.teacherId || ""}
                      onChange={(e) =>
                        updateTeacher("oral", o, e.target.value)
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 focus:outline-none focus:border-emerald-600"
                    >
                      <option value="">Guru: Belum diatur</option>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.fullName}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => deleteItem("oral", o.id)}
                      className="btn-ghost-danger"
                      title="Hapus komponen"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="px-5 py-8 text-center text-sm text-slate-400">
                Tidak ada komponen ujian lisan yang cocok.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
