"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Eye, EyeOff, KeyRound, Plus, Trash2 } from "lucide-react";

interface UserItem {
  id: string;
  username: string;
  fullName: string;
  arabicName?: string;
  role: string;
  visiblePassword?: string;
}

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin TU",
  WALI_KELAS: "Wali Kelas",
  GURU_MAPEL: "Guru Mapel",
};

export default function UsersPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [form, setForm] = useState({
    username: "",
    fullName: "",
    arabicName: "",
    password: "",
    role: "WALI_KELAS",
  });

  async function loadUsers() {
    const res = await fetch("/api/users");
    if (!res.ok) return;
    const data = await res.json();
    setUsers(data.users || []);
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setForm({
        username: "",
        fullName: "",
        arabicName: "",
        password: "",
        role: "WALI_KELAS",
      });
      loadUsers();
    } else {
      const err = await res.json();
      alert(err.error || "Gagal menambah pengguna");
    }
  }

  async function handleResetPassword(u: UserItem) {
    const nextPass = prompt(`Masukkan password baru untuk ${u.fullName} (${u.username}):`);
    if (!nextPass || !nextPass.trim()) return;
    const res = await fetch("/api/users", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, password: nextPass.trim() }),
    });
    if (res.ok) {
      loadUsers();
      setRevealed((prev) => ({ ...prev, [u.id]: true }));
    } else {
      alert("Gagal mengganti password");
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Hapus akun pengguna ini?")) return;
    const res = await fetch(`/api/users?id=${id}`, { method: "DELETE" });
    if (!res.ok) {
      const err = await res.json();
      alert(err.error || "Gagal menghapus");
    } else {
      loadUsers();
    }
  }

  async function copyCredentials(u: UserItem) {
    const text = `Username: ${u.username}\nPassword: ${u.visiblePassword || "-"}`;
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopiedId(u.id);
      setTimeout(() => setCopiedId(null), 1800);
    } else {
      alert("Gagal menyalin ke clipboard. Salin secara manual.");
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Akun Guru & Staf</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Kelola akun Admin TU, Wali Kelas, dan Guru Mapel. Password akun hanya
          dapat dilihat oleh Admin TU.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Username
          </label>
          <input
            required
            placeholder="mis. wali_kelas1"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Nama Lengkap
          </label>
          <input
            required
            placeholder="Ust. / Ustzh."
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Nama Arab (Opsional)
          </label>
          <input
            dir="rtl"
            placeholder="الأستاذ ..."
            value={form.arabicName}
            onChange={(e) => setForm({ ...form, arabicName: e.target.value })}
            className="input-field font-arabic text-base"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Password
          </label>
          <input
            required
            type="text"
            placeholder="Minimal 6 karakter"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Peran
          </label>
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className="input-field"
          >
            <option value="WALI_KELAS">Wali Kelas</option>
            <option value="GURU_MAPEL">Guru Mapel</option>
            <option value="ADMIN">Admin TU</option>
          </select>
        </div>
        <button type="submit" className="btn-primary w-full">
          <Plus className="w-4 h-4" />
          Tambah Akun
        </button>
      </form>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Username</th>
                <th className="px-4 py-3 text-left font-medium">Nama Lengkap</th>
                <th className="px-4 py-3 text-left font-medium">Peran</th>
                <th className="px-4 py-3 text-left font-medium">
                  Password (Khusus Admin TU)
                </th>
                <th className="px-4 py-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const isShown = Boolean(revealed[u.id]);
                const hasPass = Boolean(u.visiblePassword);
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {u.username}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {u.fullName}
                      </div>
                      {u.arabicName && (
                        <div
                          className="font-arabic text-xs text-slate-500"
                          dir="rtl"
                        >
                          {u.arabicName}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-medium">
                        {ROLE_LABELS[u.role] ?? u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-1.5">
                        <span className="font-mono text-xs bg-slate-100 border border-slate-200 rounded px-2 py-1 min-w-[100px] text-slate-800">
                          {hasPass
                            ? isShown
                              ? u.visiblePassword
                              : "••••••••"
                            : "—"}
                        </span>
                        {hasPass && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setRevealed((prev) => ({
                                  ...prev,
                                  [u.id]: !prev[u.id],
                                }))
                              }
                              className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                              title={
                                isShown
                                  ? "Sembunyikan password"
                                  : "Lihat password"
                              }
                            >
                              {isShown ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => copyCredentials(u)}
                              className="p-1.5 rounded-md text-slate-500 hover:text-emerald-700 hover:bg-emerald-50"
                              title="Salin username & password"
                            >
                              {copiedId === u.id ? (
                                <Check className="w-4 h-4 text-emerald-700" />
                              ) : (
                                <Copy className="w-4 h-4" />
                              )}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleResetPassword(u)}
                        className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 mr-1"
                        title="Ubah password"
                      >
                        <KeyRound className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(u.id)}
                        className="btn-ghost-danger"
                        title="Hapus akun"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
