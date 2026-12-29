"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

interface UserItem {
  id: string;
  username: string;
  fullName: string;
  role: string;
}

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin TU",
  WALI_KELAS: "Wali Kelas",
  GURU_MAPEL: "Guru Mapel",
};

export default function UsersPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [form, setForm] = useState({
    username: "",
    fullName: "",
    password: "",
    role: "GURU_MAPEL",
  });

  async function loadUsers() {
    const res = await fetch("/api/users");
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
      setForm({ username: "", fullName: "", password: "", role: "GURU_MAPEL" });
      loadUsers();
    } else {
      const err = await res.json();
      alert(err.error || "Gagal menambah pengguna");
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

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Pengguna & Guru</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Kelola akun Admin TU, Wali Kelas, dan Guru Mata Pelajaran.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Username
          </label>
          <input
            required
            placeholder="mis. guru_fiqih"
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
            placeholder="Nama ustadz / staff"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Password
          </label>
          <input
            required
            type="password"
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
            <option value="ADMIN">Admin TU</option>
            <option value="WALI_KELAS">Wali Kelas</option>
            <option value="GURU_MAPEL">Guru Mapel</option>
          </select>
        </div>
        <button type="submit" className="btn-primary w-full">
          <Plus className="w-4 h-4" />
          Tambah Akun
        </button>
      </form>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs">
            <tr>
              <th className="px-5 py-3 text-left font-medium">Username</th>
              <th className="px-5 py-3 text-left font-medium">Nama Lengkap</th>
              <th className="px-5 py-3 text-left font-medium">Peran</th>
              <th className="px-5 py-3 text-right font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/70">
                <td className="px-5 py-3 font-mono text-xs text-slate-600">
                  {u.username}
                </td>
                <td className="px-5 py-3 font-medium text-slate-900">
                  {u.fullName}
                </td>
                <td className="px-5 py-3">
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-medium">
                    {ROLE_LABELS[u.role] ?? u.role}
                  </span>
                </td>
                <td className="px-5 py-3 text-right">
                  <button
                    onClick={() => handleDelete(u.id)}
                    className="btn-ghost-danger"
                    title="Hapus akun"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
