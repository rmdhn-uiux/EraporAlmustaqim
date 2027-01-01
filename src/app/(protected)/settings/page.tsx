"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Plus, Save, Trash2, X } from "lucide-react";
import { parsePredicates, type PredicateRule } from "@/lib/arabic-utils";

const PRESET_SCALE_10: PredicateRule[] = [
  { min: 9, labelArabic: "ممتاز", labelLatin: "Mumtaz" },
  { min: 8, labelArabic: "جيد جداً", labelLatin: "Jayyid Jiddan" },
  { min: 7, labelArabic: "جيد", labelLatin: "Jayyid" },
  { min: 5, labelArabic: "مقبول", labelLatin: "Maqbul" },
  { min: 3, labelArabic: "ضعيف", labelLatin: "Dha'if" },
  { min: 0, labelArabic: "راسب", labelLatin: "Rasib" },
];

const PRESET_SCALE_100: PredicateRule[] = [
  { min: 90, labelArabic: "ممتاز", labelLatin: "Mumtaz" },
  { min: 80, labelArabic: "جيد جداً", labelLatin: "Jayyid Jiddan" },
  { min: 70, labelArabic: "جيد", labelLatin: "Jayyid" },
  { min: 50, labelArabic: "مقبول", labelLatin: "Maqbul" },
  { min: 30, labelArabic: "ضعيف", labelLatin: "Dha'if" },
  { min: 0, labelArabic: "راسب", labelLatin: "Rasib" },
];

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
  const router = useRouter();
  const [setting, setSetting] = useState<Setting | null>(null);
  const [loadError, setLoadError] = useState("");
  const [predicates, setPredicates] = useState<PredicateRule[]>(PRESET_SCALE_10);
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [newYear, setNewYear] = useState({
    yearLabel: "2026 - 2027 م",
    semesterLabel: "الفصل الدراسي الثاني",
    issueDateArabic: "20 يونيو 2027 م",
    isActive: false,
  });
  const [savedMsg, setSavedMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  async function loadAll() {
    try {
      setLoadError("");
      const [sRes, yRes] = await Promise.all([
        fetch("/api/settings"),
        fetch("/api/academic-years"),
      ]);
      if (!sRes.ok || !yRes.ok) {
        setLoadError("Gagal memuat pengaturan pondok. Coba muat ulang halaman.");
        return;
      }
      const [sData, yData] = await Promise.all([sRes.json(), yRes.json()]);
      setSetting(sData.setting);
      setPredicates(parsePredicates(sData.setting?.predicatesJson));
      setYears(yData.years || []);
    } catch {
      setLoadError("Tidak dapat terhubung ke server.");
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function saveSetting(e: React.FormEvent) {
    e.preventDefault();
    if (!setting) return;
    setSavedMsg("");
    setErrorMsg("");
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...setting,
          predicatesJson: JSON.stringify(predicates),
        }),
      });
      if (res.ok) {
        setSavedMsg("Pengaturan pondok tersimpan.");
      } else {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err.error || "Gagal menyimpan pengaturan pondok.");
      }
    } catch {
      setErrorMsg("Terjadi kesalahan koneksi saat menyimpan.");
    }
  }

  async function addAcademicYear(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    try {
      const res = await fetch("/api/academic-years", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newYear),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err.error || "Gagal menambah tahun ajaran.");
        return;
      }
      setSavedMsg("Tahun ajaran baru ditambahkan.");
      await loadAll();
      if (newYear.isActive) router.refresh();
    } catch {
      setErrorMsg("Gagal menambah tahun ajaran.");
    }
  }

  async function activateYear(y: AcademicYear) {
    setErrorMsg("");
    try {
      const res = await fetch("/api/academic-years", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...y, isActive: true }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err.error || "Gagal mengaktifkan tahun ajaran.");
        return;
      }
      setSavedMsg(`Semester "${y.semesterLabel} (${y.yearLabel})" diaktifkan.`);
      await loadAll();
      router.refresh();
    } catch {
      setErrorMsg("Gagal mengaktifkan tahun ajaran.");
    }
  }

  async function deleteYear(id: string) {
    if (!confirm("Hapus tahun ajaran ini?")) return;
    setErrorMsg("");
    try {
      const res = await fetch(`/api/academic-years?id=${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err.error || "Gagal menghapus tahun ajaran.");
        return;
      }
      setSavedMsg("Tahun ajaran dihapus.");
      await loadAll();
      router.refresh();
    } catch {
      setErrorMsg("Gagal menghapus tahun ajaran.");
    }
  }

  if (loadError) {
    return (
      <div className="p-6 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
        {loadError}
      </div>
    );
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

      {errorMsg && (
        <div className="flex items-center justify-between gap-2 px-4 py-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          <span>{errorMsg}</span>
          <button onClick={() => setErrorMsg("")}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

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
          <div className="md:col-span-2 pt-3 border-t border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-slate-800">
                  Standar Predikat (تقدير الدرجات) — Berdasarkan Rata-rata Mapel
                  yang Diikuti
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Rata-rata dihitung hanya dari mata pelajaran yang memiliki
                  nilai.
                </p>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setPredicates(PRESET_SCALE_10)}
                  className="btn-secondary py-1 px-2.5 text-xs"
                >
                  Preset Skala 0–10
                </button>
                <button
                  type="button"
                  onClick={() => setPredicates(PRESET_SCALE_100)}
                  className="btn-secondary py-1 px-2.5 text-xs"
                >
                  Preset Skala 0–100
                </button>
              </div>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium w-32">
                      Rata-rata Minimal
                    </th>
                    <th className="px-3 py-2 text-right font-arabic font-medium">
                      Predikat Arab
                    </th>
                    <th className="px-3 py-2 text-left font-medium">
                      Keterangan Latin
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {predicates.map((p, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          step="0.1"
                          value={p.min}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            setPredicates((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, min: val } : item
                              )
                            );
                          }}
                          className="input-field py-1 w-24 text-center font-semibold"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          dir="rtl"
                          value={p.labelArabic}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPredicates((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, labelArabic: val } : item
                              )
                            );
                          }}
                          className="input-field py-1 font-arabic text-base text-right"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          value={p.labelLatin}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPredicates((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, labelLatin: val } : item
                              )
                            );
                          }}
                          className="input-field py-1"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
