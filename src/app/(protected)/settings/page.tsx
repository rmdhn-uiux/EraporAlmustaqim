"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Plus, Save, Trash2, X } from "lucide-react";

interface Setting {
  nameArabicLine1: string;
  nameArabicLine2: string;
  nameLatin: string;
  reportTitleArabic: string;
  cityArabic: string;
  mudirLabelArabic: string;
  mudirName: string;
  waliLabelArabic: string;
  digitStyle: string;
  calculationMode: string;
  predicatesJson: string;
}

interface AcademicYear {
  id: string;
  yearLabel: string;
  semesterLabel: string;
  issueDateArabic: string;
  isActive: boolean;
}

export default function SettingsPage() {
  const [setting, setSetting] = useState<Setting | null>(null);
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [newYear, setNewYear] = useState({
    yearLabel: "2026 - 2027 م",
    semesterLabel: "الفصل الدراسي الثاني",
    issueDateArabic: "20 يونيو 2027 م",
    isActive: false,
  });
  const [savedMsg, setSavedMsg] = useState("");

  async function loadAll() {
    const [sRes, yRes] = await Promise.all([
      fetch("/api/settings").then((r) => r.json()),
      fetch("/api/academic-years").then((r) => r.json()),
    ]);
    setSetting(sRes.setting);
    setYears(yRes.years || []);
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function saveSetting(e: React.FormEvent) {
    e.preventDefault();
    if (!setting) return;
    setSavedMsg("");
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(setting),
    });
    if (res.ok) setSavedMsg("Pengaturan pondok tersimpan.");
  }

  async function addAcademicYear(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/academic-years", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newYear),
    });
    loadAll();
  }

  async function activateYear(y: AcademicYear) {
    await fetch("/api/academic-years", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...y, isActive: true }),
    });
    loadAll();
  }

  async function deleteYear(id: string) {
    if (!confirm("Hapus tahun ajaran ini?")) return;
    await fetch(`/api/academic-years?id=${id}`, { method: "DELETE" });
    loadAll();
  }

  if (!setting) {
    return <div className="p-6 text-sm text-slate-500">Memuat pengaturan...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Pengaturan Pondok</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Identitas kop rapor, format angka Arab/Latin, rumus nilai, dan
          semester aktif.
        </p>
      </div>

      {savedMsg && (
        <div className="flex items-center justify-between gap-2 px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            <span>{savedMsg}</span>
          </div>
          <button onClick={() => setSavedMsg("")}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <form onSubmit={saveSetting} className="card p-6 space-y-5">
        <h2 className="font-semibold text-slate-900 text-sm border-b border-slate-200 pb-3">
          Identitas Kop & Aturan Penilaian
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Ma&apos;had Baris 1 (Arab)
            </label>
            <input
              dir="rtl"
              value={setting.nameArabicLine1}
              onChange={(e) =>
                setSetting({ ...setting, nameArabicLine1: e.target.value })
              }
              className="input-field font-arabic text-base"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Ma&apos;had Baris 2 (Arab)
            </label>
            <input
              dir="rtl"
              value={setting.nameArabicLine2}
              onChange={(e) =>
                setSetting({ ...setting, nameArabicLine2: e.target.value })
              }
              className="input-field font-arabic text-base"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Judul Rapor (Arab)
            </label>
            <input
              dir="rtl"
              value={setting.reportTitleArabic}
              onChange={(e) =>
                setSetting({ ...setting, reportTitleArabic: e.target.value })
              }
              className="input-field font-arabic text-base"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Kota Cetak (Arab)
            </label>
            <input
              dir="rtl"
              value={setting.cityArabic}
              onChange={(e) =>
                setSetting({ ...setting, cityArabic: e.target.value })
              }
              className="input-field font-arabic text-base"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Mudir Ma&apos;had (مدير المعهد)
            </label>
            <input
              dir="rtl"
              value={setting.mudirName}
              onChange={(e) =>
                setSetting({ ...setting, mudirName: e.target.value })
              }
              className="input-field font-arabic text-base"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Format Angka di Rapor
            </label>
            <select
              value={setting.digitStyle}
              onChange={(e) =>
                setSetting({ ...setting, digitStyle: e.target.value })
              }
              className="input-field"
            >
              <option value="LATIN">Angka Latin (0–9)</option>
              <option value="ARABIC_EASTERN">Angka Arab-Timur (٠–٩)</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Rumus Total & Rata-rata Rapor
            </label>
            <select
              value={setting.calculationMode}
              onChange={(e) =>
                setSetting({ ...setting, calculationMode: e.target.value })
              }
              className="input-field"
            >
              <option value="WRITTEN_ONLY">
                Hanya dari Ujian Tulis (التحريري)
              </option>
              <option value="INCLUDE_ORAL">
                Gabungan Ujian Tulis + Ujian Lisan (yang bernilai angka)
              </option>
            </select>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button type="submit" className="btn-primary">
            <Save className="w-4 h-4" />
            Simpan Pengaturan
          </button>
        </div>
      </form>

      <div className="card p-6 space-y-5">
        <h2 className="font-semibold text-slate-900 text-sm border-b border-slate-200 pb-3">
          Tahun Ajaran & Semester
        </h2>

        <form
          onSubmit={addAcademicYear}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tahun Ajaran
            </label>
            <input
              required
              dir="rtl"
              value={newYear.yearLabel}
              onChange={(e) =>
                setNewYear({ ...newYear, yearLabel: e.target.value })
              }
              className="input-field font-arabic"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Semester (Arab)
            </label>
            <input
              required
              dir="rtl"
              value={newYear.semesterLabel}
              onChange={(e) =>
                setNewYear({ ...newYear, semesterLabel: e.target.value })
              }
              className="input-field font-arabic"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tanggal Cetak Rapor
            </label>
            <input
              required
              dir="rtl"
              value={newYear.issueDateArabic}
              onChange={(e) =>
                setNewYear({ ...newYear, issueDateArabic: e.target.value })
              }
              className="input-field font-arabic"
            />
          </div>
          <button type="submit" className="btn-secondary w-full">
            <Plus className="w-4 h-4" />
            Tambah Semester
          </button>
        </form>

        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
          {years.map((y) => (
            <div
              key={y.id}
              className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm"
            >
              <div>
                <span className="font-arabic font-bold text-base text-slate-900">
                  {y.semesterLabel}
                </span>
                <span className="font-arabic text-slate-600 ml-2">
                  ({y.yearLabel})
                </span>
                <span className="text-xs text-slate-500 ml-3">
                  Tanggal: {y.issueDateArabic}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {y.isActive ? (
                  <span className="px-2.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-xs font-semibold">
                    Aktif
                  </span>
                ) : (
                  <button
                    onClick={() => activateYear(y)}
                    className="btn-secondary py-1 px-2.5 text-xs"
                  >
                    Aktifkan
                  </button>
                )}
                {!y.isActive && (
                  <button
                    onClick={() => deleteYear(y.id)}
                    className="btn-ghost-danger"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
