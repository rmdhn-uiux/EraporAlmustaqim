import Link from "next/link";
import { ClipboardEdit, Download, FileSpreadsheet, Printer } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export default async function DashboardPage() {
  const user = await getSessionUser();
  const activeYear = await prisma.academicYear.findFirst({
    where: { isActive: true },
  });

  const classroomWhere =
    user?.role === "WALI_KELAS"
      ? { waliKelasId: user.id }
      : user?.role === "GURU_MAPEL"
        ? {
            OR: [
              { subjects: { some: { teacherId: user.id } } },
              { oralComponents: { some: { teacherId: user.id } } },
            ],
          }
        : {};

  const studentWhere =
    user?.role === "WALI_KELAS"
      ? { isActive: true, classroom: { waliKelasId: user.id } }
      : user?.role === "GURU_MAPEL"
        ? { isActive: true, classroom: classroomWhere }
        : { isActive: true };

  const [studentCount, classrooms, writtenCountsByClass] = await Promise.all([
    prisma.student.count({ where: studentWhere }),
    prisma.classroom.findMany({
      where: classroomWhere,
      include: {
        waliKelas: { select: { fullName: true } },
        _count: {
          select: {
            students: { where: { isActive: true } },
            subjects: true,
            oralComponents: true,
          },
        },
      },
      orderBy: { name: "asc" },
    }),
    activeYear
      ? prisma.writtenGrade.findMany({
          where: {
            academicYearId: activeYear.id,
            score: { not: null },
            student: studentWhere,
          },
          select: {
            student: { select: { classroomId: true } },
          },
        })
      : Promise.resolve([]),
  ]);

  const filledMap = new Map<string, number>();
  for (const g of writtenCountsByClass) {
    const cid = g.student.classroomId;
    filledMap.set(cid, (filledMap.get(cid) ?? 0) + 1);
  }

  const assignedWaliCount = classrooms.filter((c) => c.waliKelas).length;
  const isAdmin = user?.role === "ADMIN";
  const canAccessReports =
    user?.role === "ADMIN" || user?.role === "WALI_KELAS";

  return (
    <div className="space-y-6">
      {/* Simple, Clear Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Assalamu&apos;alaikum, {user?.fullName}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {activeYear
              ? `Periode aktif: ${activeYear.semesterLabel} (${activeYear.yearLabel})`
              : "Ringkasan data santri dan kesiapan rapor"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canAccessReports && (
            <Link href="/reports" className="btn-secondary">
              <FileSpreadsheet className="w-4 h-4" />
              Leger & Cetak
            </Link>
          )}
          <Link href="/grades" className="btn-primary">
            <ClipboardEdit className="w-4 h-4" />
            Input Nilai
          </Link>
        </div>
      </div>

      {/* Harmonious 3-Stat Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-5">
          <p className="text-xs font-medium text-slate-500">
            {isAdmin ? "Total Santri Aktif" : "Santri di Kelas Anda"}
          </p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {studentCount}
          </p>
          {user?.role !== "GURU_MAPEL" && (
            <Link
              href="/students"
              className="inline-block text-xs font-medium text-emerald-700 hover:underline mt-2"
            >
              Lihat data santri →
            </Link>
          )}
        </div>

        <div className="card p-5">
          <p className="text-xs font-medium text-slate-500">
            {isAdmin ? "Wali Kelas Terisi" : "Kelas yang Diampu"}
          </p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {isAdmin ? (
              <>
                {assignedWaliCount}{" "}
                <span className="text-base font-normal text-slate-400">
                  / {classrooms.length} kelas
                </span>
              </>
            ) : classrooms.length > 0 ? (
              classrooms.map((c) => c.name).join(", ")
            ) : (
              "Belum diatur"
            )}
          </p>
          {isAdmin ? (
            <Link
              href="/classes"
              className="inline-block text-xs font-medium text-emerald-700 hover:underline mt-2"
            >
              Atur kelas & wali kelas →
            </Link>
          ) : (
            <Link
              href="/grades"
              className="inline-block text-xs font-medium text-emerald-700 hover:underline mt-2"
            >
              Mulai input nilai →
            </Link>
          )}
        </div>

        <div className="card p-5">
          <p className="text-xs font-medium text-slate-500">
            Format Output Rapor
          </p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            Word & PDF F4
          </p>
          {canAccessReports ? (
            <Link
              href="/reports"
              className="inline-block text-xs font-medium text-emerald-700 hover:underline mt-2"
            >
              Buka halaman cetak →
            </Link>
          ) : (
            <span className="inline-block text-xs text-slate-400 mt-2">
              Dikelola oleh Admin TU & Wali Kelas
            </span>
          )}
        </div>
      </div>

      {/* Clean Class Cards (scoped strictly to user's classes) */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-700">
          {isAdmin ? "Daftar Kelas & Progres Nilai" : "Progres Nilai Kelas Anda"}
        </h2>

        {classrooms.length === 0 ? (
          <div className="card p-8 text-center text-sm text-slate-500">
            Belum ada kelas yang ditugaskan ke akun Anda. Hubungi Admin TU.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {classrooms.map((c) => {
              const totalExpected = c._count.students * c._count.subjects;
              const filled = filledMap.get(c.id) ?? 0;
              const pct =
                totalExpected > 0
                  ? Math.min(100, Math.round((filled / totalExpected) * 100))
                  : 0;

              return (
                <div
                  key={c.id}
                  className="card p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 font-arabic font-bold text-base flex items-center justify-center">
                          {c.arabicName}
                        </span>
                        <div>
                          <h3 className="font-bold text-slate-900 text-sm">
                            {c.name}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {c._count.students} santri • {c._count.subjects}{" "}
                            mapel
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-slate-600 tabular-nums">
                        {pct}%
                      </span>
                    </div>

                    <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <p className="text-xs text-slate-500 truncate">
                      Wali:{" "}
                      {c.waliKelas ? (
                        <span className="font-medium text-slate-700">
                          {c.waliKelas.fullName}
                        </span>
                      ) : isAdmin ? (
                        <Link
                          href="/classes"
                          className="text-amber-700 font-medium hover:underline"
                        >
                          Belum diatur
                        </Link>
                      ) : (
                        <span className="text-slate-400">Belum diatur</span>
                      )}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center gap-1.5">
                    <Link
                      href={`/grades?classroomId=${c.id}`}
                      className="flex-1 text-center px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold transition-colors"
                    >
                      Input Nilai
                    </Link>
                    {canAccessReports && c._count.students > 0 && (
                      <>
                        <a
                          href={`/api/reports/pdf/class/${c.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          PDF
                        </a>
                        <Link
                          href={`/reports/print/class/${c.id}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-medium transition-colors"
                          title="Preview & Cetak F4"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
