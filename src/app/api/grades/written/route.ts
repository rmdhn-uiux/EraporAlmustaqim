import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertWaliClassroomAccess, requireApiAuth } from "@/lib/auth";

export async function GET(req: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const classroomId = searchParams.get("classroomId");
  const subjectId = searchParams.get("subjectId");
  const academicYearId = searchParams.get("academicYearId");

  if (!classroomId || !subjectId) {
    return NextResponse.json(
      { error: "classroomId dan subjectId wajib diisi" },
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

  const [students, grades] = await Promise.all([
    prisma.student.findMany({
      where: { classroomId, isActive: true },
      orderBy: { fullNameLatin: "asc" },
    }),
    prisma.writtenGrade.findMany({
      where: { subjectId, academicYearId: year.id },
    }),
  ]);

  const gradeMap = new Map(grades.map((g) => [g.studentId, g.score]));

  return NextResponse.json({
    academicYearId: year.id,
    rows: students.map((s) => ({
      studentId: s.id,
      nis: s.nis,
      fullNameLatin: s.fullNameLatin,
      fullNameArabic: s.fullNameArabic,
      score: gradeMap.get(s.id) ?? null,
    })),
  });
}

export async function POST(req: Request) {
  const auth = await requireApiAuth(["ADMIN", "WALI_KELAS", "GURU_MAPEL"]);
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      subjectId: string;
      academicYearId?: string;
      entries: Array<{ studentId: string; score: number | null }>;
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

    // Jika WALI_KELAS atau GURU_MAPEL, pastikan akses sesuai kelas/mapel
    const subj = await prisma.subject.findUnique({
      where: { id: body.subjectId },
      select: { classroomId: true, teacherId: true },
    });
    if (!subj) {
      return NextResponse.json(
        { error: "Mata pelajaran tidak ditemukan" },
        { status: 404 }
      );
    }
    if (auth.user.role === "WALI_KELAS") {
      const deniedPost = await assertWaliClassroomAccess(
        auth.user,
        subj.classroomId
      );
      if (deniedPost) return deniedPost;
    }
    if (auth.user.role === "GURU_MAPEL" && subj.teacherId !== auth.user.id) {
      return NextResponse.json(
        { error: "Anda tidak memiliki akses ke mata pelajaran ini" },
        { status: 403 }
      );
    }

    await prisma.$transaction(
      body.entries.map((e) => {
        const clamped =
          e.score === null || Number.isNaN(Number(e.score))
            ? null
            : Math.max(0, Math.min(100, Math.round(Number(e.score))));
        return prisma.writtenGrade.upsert({
          where: {
            studentId_subjectId_academicYearId: {
              studentId: e.studentId,
              subjectId: body.subjectId,
              academicYearId: year.id,
            },
          },
          update: { score: clamped },
          create: {
            studentId: e.studentId,
            subjectId: body.subjectId,
            academicYearId: year.id,
            score: clamped,
          },
        });
      })
    );

    return NextResponse.json({ saved: body.entries.length });
  } catch (err) {
    console.error("Save written grades error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan nilai ujian tulis" },
      { status: 500 }
    );
  }
}
