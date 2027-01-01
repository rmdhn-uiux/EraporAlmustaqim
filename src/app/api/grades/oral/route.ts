import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertWaliClassroomAccess, requireApiAuth } from "@/lib/auth";

export async function GET(req: Request) {
  const auth = await requireApiAuth();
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

  const componentWhere =
    auth.user.role === "GURU_MAPEL"
      ? { classroomId, teacherId: auth.user.id }
      : { classroomId };

  const [students, components, grades] = await Promise.all([
    prisma.student.findMany({
      where: { classroomId, isActive: true },
      orderBy: { fullNameLatin: "asc" },
    }),
    prisma.oralComponent.findMany({
      where: componentWhere,
      orderBy: [{ groupOrder: "asc" }, { orderIndex: "asc" }],
    }),
    prisma.oralGrade.findMany({
      where: {
        academicYearId: year.id,
        oralComponent: { classroomId },
      },
    }),
  ]);

  const gradeMap = new Map(
    grades.map((g) => [`${g.studentId}_${g.oralComponentId}`, g.scoreValue])
  );

  return NextResponse.json({
    academicYearId: year.id,
    components,
    rows: students.map((s) => ({
      studentId: s.id,
      nis: s.nis,
      fullNameLatin: s.fullNameLatin,
      fullNameArabic: s.fullNameArabic,
      scores: Object.fromEntries(
        components.map((c) => [c.id, gradeMap.get(`${s.id}_${c.id}`) ?? ""])
      ),
    })),
  });
}

export async function POST(req: Request) {
  const auth = await requireApiAuth(["ADMIN", "WALI_KELAS", "GURU_MAPEL"]);
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      academicYearId?: string;
      entries: Array<{
        studentId: string;
        oralComponentId: string;
        scoreValue: string;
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
      body.entries.map((e) => {
        const raw = String(e.scoreValue ?? "").trim();
        const num = raw !== "" ? Number(raw.replace(",", ".")) : NaN;
        const normalized =
          !Number.isNaN(num) && Number.isFinite(num)
            ? String(Math.max(0, Math.min(100, Math.round(num))))
            : raw;
        return prisma.oralGrade.upsert({
          where: {
            studentId_oralComponentId_academicYearId: {
              studentId: e.studentId,
              oralComponentId: e.oralComponentId,
              academicYearId: year.id,
            },
          },
          update: { scoreValue: normalized },
          create: {
            studentId: e.studentId,
            oralComponentId: e.oralComponentId,
            academicYearId: year.id,
            scoreValue: normalized,
          },
        });
      })
    );

    return NextResponse.json({ saved: body.entries.length });
  } catch (err) {
    console.error("Save oral grades error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan nilai ujian lisan" },
      { status: 500 }
    );
  }
}
