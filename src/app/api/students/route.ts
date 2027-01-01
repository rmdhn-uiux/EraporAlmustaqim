import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertWaliClassroomAccess, requireApiAuth } from "@/lib/auth";
import { migrateStudentGradesToClassroom } from "@/lib/student-move";

export async function GET(req: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const classroomId = searchParams.get("classroomId");

  const where: Record<string, unknown> = {};
  if (classroomId) where.classroomId = classroomId;

  if (auth.user.role === "WALI_KELAS") {
    where.classroom = { waliKelasId: auth.user.id };
  } else if (auth.user.role === "GURU_MAPEL") {
    where.classroom = {
      OR: [
        { subjects: { some: { teacherId: auth.user.id } } },
        { oralComponents: { some: { teacherId: auth.user.id } } },
      ],
    };
  }

  const students = await prisma.student.findMany({
    where,
    include: {
      classroom: { select: { id: true, name: true, arabicName: true } },
    },
    orderBy: [{ classroom: { name: "asc" } }, { fullNameLatin: "asc" }],
  });

  return NextResponse.json({ students });
}

export async function POST(req: Request) {
  const auth = await requireApiAuth(["ADMIN", "WALI_KELAS"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const denied = await assertWaliClassroomAccess(auth.user, body.classroomId);
    if (denied) return denied;

    const student = await prisma.student.create({
      data: {
        nis: String(body.nis).trim(),
        fullNameLatin: body.fullNameLatin.trim(),
        fullNameArabic: (body.fullNameArabic || body.fullNameLatin).trim(),
        gender: body.gender || "L",
        guardianName: (body.guardianName || "").trim(),
        classroomId: body.classroomId,
      },
    });
    return NextResponse.json({ student }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "NIS sudah terdaftar atau data tidak valid" },
      { status: 400 }
    );
  }
}

export async function PUT(req: Request) {
  const auth = await requireApiAuth(["ADMIN", "WALI_KELAS"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const existing = await prisma.student.findUnique({
      where: { id: body.id },
      select: { id: true, classroomId: true },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Santri tidak ditemukan" },
        { status: 404 }
      );
    }

    const deniedSource = await assertWaliClassroomAccess(
      auth.user,
      existing.classroomId
    );
    if (deniedSource) return deniedSource;

    const deniedTarget = await assertWaliClassroomAccess(
      auth.user,
      body.classroomId
    );
    if (deniedTarget) return deniedTarget;

    const student = await prisma.$transaction(async (tx) => {
      if (existing.classroomId !== body.classroomId) {
        await migrateStudentGradesToClassroom(
          tx,
          [existing.id],
          body.classroomId
        );
      }
      return tx.student.update({
        where: { id: body.id },
        data: {
          nis: String(body.nis).trim(),
          fullNameLatin: body.fullNameLatin.trim(),
          fullNameArabic: (body.fullNameArabic || body.fullNameLatin).trim(),
          gender: body.gender || "L",
          guardianName: (body.guardianName || "").trim(),
          classroomId: body.classroomId,
        },
      });
    });
    return NextResponse.json({ student });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengubah data santri" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: Request) {
  const auth = await requireApiAuth(["ADMIN", "WALI_KELAS"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID wajib diisi" }, { status: 400 });
  }
  if (auth.user.role === "WALI_KELAS") {
    const existing = await prisma.student.findUnique({
      where: { id },
      select: { classroomId: true },
    });
    if (existing) {
      const denied = await assertWaliClassroomAccess(
        auth.user,
        existing.classroomId
      );
      if (denied) return denied;
    }
  }
  await prisma.student.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
