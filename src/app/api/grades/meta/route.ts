import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertWaliClassroomAccess, requireApiAuth } from "@/lib/auth";

export async function GET(req: Request) {
  const auth = await requireApiAuth(["ADMIN", "WALI_KELAS"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const classroomId = searchParams.get("classroomId");
  const academicYearId = searchParams.get("academicYearId");

  if (!classroomId) {
    return NextResponse.json(
      { error: "classroomId wajib diisi" },
      { status: 400 }
    );
  }
  const denied = await assertWaliClassroomAccess(auth.user, classroomId);
  if (denied) return denied;

  const year = academicYearId
    ? await prisma.academicYear.findUnique({ where: { id: academicYearId } })
    : await prisma.academicYear.findFirst({ where: { isActive: true } });

  if (!year) {
    return NextResponse.json(
      { error: "Tahun ajaran aktif tidak ditemukan" },
      { status: 404 }
    );
  }

  const [students, metas] = await Promise.all([
    prisma.student.findMany({
      where: { classroomId, isActive: true },
      orderBy: { fullNameLatin: "asc" },
    }),
    prisma.studentReportMeta.findMany({
      where: {
        academicYearId: year.id,
        student: { classroomId },
      },
    }),
  ]);

  const metaMap = new Map(metas.map((m) => [m.studentId, m]));

  return NextResponse.json({
    academicYearId: year.id,
    rows: students.map((s) => {
      const m = metaMap.get(s.id);
      return {
        studentId: s.id,
        nis: s.nis,
        fullNameLatin: s.fullNameLatin,
        fullNameArabic: s.fullNameArabic,
        sickDays: m?.sickDays ?? 0,
        permissionDays: m?.permissionDays ?? 0,
        otherDays: m?.otherDays ?? 0,
        behavior: m?.behavior ?? "جيد",
        diligence: m?.diligence ?? "جيد",
        cleanliness: m?.cleanliness ?? "جيد",
      };
    }),
  });
}

export async function POST(req: Request) {
  const auth = await requireApiAuth(["ADMIN", "WALI_KELAS"]);
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      academicYearId?: string;
      entries: Array<{
        studentId: string;
        sickDays: number;
        permissionDays: number;
        otherDays: number;
        behavior: string;
        diligence: string;
        cleanliness: string;
      }>;
    };

    const year = body.academicYearId
      ? await prisma.academicYear.findUnique({
          where: { id: body.academicYearId },
        })
      : await prisma.academicYear.findFirst({ where: { isActive: true } });

    if (!year) {
      return NextResponse.json(
        { error: "Tahun ajaran aktif tidak ditemukan" },
        { status: 404 }
      );
    }

    await prisma.$transaction(
      body.entries.map((e) =>
        prisma.studentReportMeta.upsert({
          where: {
            studentId_academicYearId: {
              studentId: e.studentId,
              academicYearId: year.id,
            },
          },
          update: {
            sickDays: Math.max(0, Number(e.sickDays) || 0),
            permissionDays: Math.max(0, Number(e.permissionDays) || 0),
            otherDays: Math.max(0, Number(e.otherDays) || 0),
            behavior: e.behavior || "",
            diligence: e.diligence || "",
            cleanliness: e.cleanliness || "",
          },
          create: {
            studentId: e.studentId,
            academicYearId: year.id,
            sickDays: Math.max(0, Number(e.sickDays) || 0),
            permissionDays: Math.max(0, Number(e.permissionDays) || 0),
            otherDays: Math.max(0, Number(e.otherDays) || 0),
            behavior: e.behavior || "",
            diligence: e.diligence || "",
            cleanliness: e.cleanliness || "",
          },
        })
      )
    );

    return NextResponse.json({ saved: body.entries.length });
  } catch (err) {
    console.error("Save report meta error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan absensi & kepribadian" },
      { status: 500 }
    );
  }
}
