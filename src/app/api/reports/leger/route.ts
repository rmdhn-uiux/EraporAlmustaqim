import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { assertWaliClassroomAccess, requireApiAuth } from "@/lib/auth";
import { getClassroomReportsData } from "@/lib/report-data";

export async function GET(req: Request) {
  const auth = await requireApiAuth(["ADMIN", "WALI_KELAS", "GURU_MAPEL"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const classroomId = searchParams.get("classroomId");
  const academicYearId = searchParams.get("academicYearId") || undefined;
  const format = searchParams.get("format");

  if (!classroomId) {
    return NextResponse.json(
      { error: "classroomId wajib diisi" },
      { status: 400 }
    );
  }
  const denied = await assertWaliClassroomAccess(auth.user, classroomId);
  if (denied) return denied;

  const reports = await getClassroomReportsData(classroomId, academicYearId);

  // Hitung peringkat kelas berdasarkan rata-rata (descending)
  const ranked = [...reports]
    .map((r) => ({
      studentId: r.student.id,
      nis: r.student.nis,
      fullNameLatin: r.student.fullNameLatin,
      fullNameArabic: r.student.fullNameArabic,
      classroomName: r.student.classroomName,
      total: r.summary.total,
      average: r.summary.average,
      predicateArabic: r.summary.predicateArabic,
      predicateLatin: r.summary.predicateLatin,
      sickDays: r.meta.sickDays,
      permissionDays: r.meta.permissionDays,
      otherDays: r.meta.otherDays,
      writtenItems: r.writtenItems,
    }))
    .sort((a, b) => (b.average ?? -1) - (a.average ?? -1))
    .map((row, idx) => ({ ...row, rank: row.average !== null ? idx + 1 : null }));

  if (format === "xlsx") {
    const excelRows = ranked.map((r) => {
      const base: Record<string, string | number> = {
        Peringkat: r.rank ?? "-",
        NIS: r.nis,
        "Nama Santri": r.fullNameLatin,
        "الاسم الكامل": r.fullNameArabic,
      };
      for (const w of r.writtenItems) {
        base[w.nameArabic] = w.score ?? "";
      }
      base["Total"] = r.total ?? "";
      base["Rata-rata"] = r.average ?? "";
      base["Predikat"] = r.predicateArabic;
      base["Sakit"] = r.sickDays;
      base["Izin"] = r.permissionDays;
      base["Lainnya"] = r.otherDays;
      return base;
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(excelRows);
    XLSX.utils.book_append_sheet(wb, ws, "Leger Nilai");
    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;

    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="Leger-Kelas.xlsx"`,
      },
    });
  }

  return NextResponse.json({ leger: ranked });
}
