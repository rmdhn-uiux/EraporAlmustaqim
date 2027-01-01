import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { migrateStudentGradesToClassroom } from "@/lib/student-move";

export async function POST(req: Request) {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      studentIds?: string[];
      targetClassroomId?: string;
    };

    const studentIds = Array.isArray(body.studentIds)
      ? body.studentIds.filter(Boolean)
      : [];
    const targetClassroomId = String(body.targetClassroomId || "").trim();

    if (studentIds.length === 0 || !targetClassroomId) {
      return NextResponse.json(
        { error: "Pilih minimal satu santri dan kelas tujuan." },
        { status: 400 }
      );
    }

    const targetClass = await prisma.classroom.findUnique({
      where: { id: targetClassroomId },
      select: { id: true, name: true },
    });

    if (!targetClass) {
      return NextResponse.json(
        { error: "Kelas tujuan tidak ditemukan." },
        { status: 404 }
      );
    }

    const res = await prisma.$transaction(async (tx) => {
      await migrateStudentGradesToClassroom(tx, studentIds, targetClass.id);
      return tx.student.updateMany({
        where: { id: { in: studentIds } },
        data: { classroomId: targetClass.id },
      });
    });

    return NextResponse.json({
      moved: res.count,
      targetClassName: targetClass.name,
    });
  } catch (err) {
    console.error("Move students error:", err);
    return NextResponse.json(
      { error: "Gagal memindahkan kelas santri." },
      { status: 500 }
    );
  }
}
