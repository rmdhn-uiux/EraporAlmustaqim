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

  const components = await prisma.oralComponent.findMany({
    where: componentWhere,
    orderBy: [{ groupOrder: "asc" }, { orderIndex: "asc" }],
  });

  if (auth.user.role === "GURU_MAPEL" && components.length === 0) {
    return NextResponse.json(
      { error: "Anda tidak mengampu komponen ujian lisan di kelas ini" },
      { status: 403 }
    );
  }

  const [students, grades] = await Promise.all([
    prisma.student.findMany({
      where: { classroomId, isActive: true },
      orderBy: { fullNameLatin: "asc" },
    }),
    prisma.oralGrade.findMany({
      where: {
        academicYearId: year.id,
        oralComponentId: { in: components.map((c) => c.id) },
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

    if (!Array.isArray(body.entries) || body.entries.length === 0) {
      return NextResponse.json({ saved: 0 });
    }

    // Validasi kepemilikan komponen lisan & santri
    const compIds = Array.from(
      new Set(body.entries.map((e) => e.oralComponentId))
    );
    const studentIds = Array.from(new Set(body.entries.map((e) => e.studentId)));

    const [comps, students] = await Promise.all([
      prisma.oralComponent.findMany({
        where: { id: { in: compIds } },
        select: {
          id: true,
          classroomId: true,
          teacherId: true,
          classroom: { select: { waliKelasId: true } },
        },
      }),
      prisma.student.findMany({
        where: { id: { in: studentIds } },
        select: { id: true, classroomId: true },
      }),
    ]);

    const compMap = new Map(comps.map((c) => [c.id, c]));
    const studentClassMap = new Map(students.map((s) => [s.id, s.classroomId]));

    for (const e of body.entries) {
      const comp = compMap.get(e.oralComponentId);
      const stClassId = studentClassMap.get(e.studentId);
      if (!comp || !stClassId || stClassId !== comp.classroomId) {
        return NextResponse.json(
          { error: "Data santri atau komponen lisan tidak cocok dengan kelasnya" },
          { status: 400 }
        );
      }
      if (
        auth.user.role === "WALI_KELAS" &&
        comp.classroom.waliKelasId !== auth.user.id
      ) {
        return NextResponse.json(
          { error: "Anda hanya memiliki akses ke kelas yang Anda ampu" },
          { status: 403 }
        );
      }
      if (
        auth.user.role === "GURU_MAPEL" &&
        comp.teacherId !== auth.user.id
      ) {
        return NextResponse.json(
          { error: "Anda tidak memiliki akses ke komponen ujian lisan ini" },
          { status: 403 }
        );
      }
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
