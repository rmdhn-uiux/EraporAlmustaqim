import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertWaliClassroomAccess, requireApiAuth } from "@/lib/auth";

interface ImportRow {
  nis: string;
  fullNameLatin: string;
  fullNameArabic?: string;
  gender?: string;
  guardianName?: string;
}

export async function POST(req: Request) {
  const auth = await requireApiAuth(["ADMIN", "WALI_KELAS"]);
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      classroomId: string;
      rows: ImportRow[];
    };

    if (!body.classroomId || !Array.isArray(body.rows)) {
      return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
    }
    const denied = await assertWaliClassroomAccess(auth.user, body.classroomId);
    if (denied) return denied;

    let imported = 0;
    let skippedOtherClass = 0;
    for (const row of body.rows) {
      if (!row.nis || !row.fullNameLatin) continue;
      const nis = String(row.nis).trim();

      if (auth.user.role === "WALI_KELAS") {
        const existing = await prisma.student.findUnique({
          where: { nis },
          select: { classroomId: true },
        });
        if (existing && existing.classroomId !== body.classroomId) {
          skippedOtherClass++;
          continue;
        }
      }

      await prisma.student.upsert({
        where: { nis },
        update: {
          fullNameLatin: String(row.fullNameLatin).trim(),
          fullNameArabic: String(
            row.fullNameArabic || row.fullNameLatin
          ).trim(),
          gender: row.gender === "P" ? "P" : "L",
          guardianName: String(row.guardianName || "").trim(),
          classroomId: body.classroomId,
        },
        create: {
          nis,
          fullNameLatin: String(row.fullNameLatin).trim(),
          fullNameArabic: String(
            row.fullNameArabic || row.fullNameLatin
          ).trim(),
          gender: row.gender === "P" ? "P" : "L",
          guardianName: String(row.guardianName || "").trim(),
          classroomId: body.classroomId,
        },
      });
      imported++;
    }

    return NextResponse.json({ imported, skippedOtherClass });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengimpor data santri" },
      { status: 500 }
    );
  }
}
