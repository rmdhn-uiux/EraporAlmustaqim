import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertWaliClassroomAccess, requireApiAuth } from "@/lib/auth";
import {
  DEFAULT_D2_ORAL_COMPONENTS,
  DEFAULT_D2_WRITTEN_SUBJECTS,
} from "@/lib/default-curriculum";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const denied = await assertWaliClassroomAccess(auth.user, id);
  if (denied) return denied;

  const subjectWhere =
    auth.user.role === "GURU_MAPEL" ? { teacherId: auth.user.id } : {};

  const classroom = await prisma.classroom.findUnique({
    where: { id },
    include: {
      subjects: {
        where: subjectWhere,
        orderBy: { orderIndex: "asc" },
        include: { teacher: { select: { id: true, fullName: true } } },
      },
      oralComponents: {
        where: subjectWhere,
        orderBy: [{ groupOrder: "asc" }, { orderIndex: "asc" }],
        include: { teacher: { select: { id: true, fullName: true } } },
      },
    },
  });

  if (!classroom) {
    return NextResponse.json({ error: "Kelas tidak ditemukan" }, { status: 404 });
  }

  return NextResponse.json({ classroom });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const denied = await assertWaliClassroomAccess(auth.user, id);
  if (denied) return denied;
  const body = await req.json();

  if (body.action === "load-d2-preset") {
    await prisma.subject.deleteMany({ where: { classroomId: id } });
    await prisma.oralComponent.deleteMany({ where: { classroomId: id } });

    await prisma.subject.createMany({
      data: DEFAULT_D2_WRITTEN_SUBJECTS.map((s) => ({
        classroomId: id,
        orderIndex: s.orderIndex,
        nameArabic: s.nameArabic,
        nameLatin: s.nameLatin,
      })),
    });
    await prisma.oralComponent.createMany({
      data: DEFAULT_D2_ORAL_COMPONENTS.map((o) => ({
        classroomId: id,
        groupNameArabic: o.groupNameArabic,
        groupOrder: o.groupOrder,
        nameArabic: o.nameArabic,
        orderIndex: o.orderIndex,
      })),
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "copy-from" && body.sourceClassroomId) {
    const [srcSubjects, srcOrals] = await Promise.all([
      prisma.subject.findMany({
        where: { classroomId: body.sourceClassroomId },
        orderBy: { orderIndex: "asc" },
      }),
      prisma.oralComponent.findMany({
        where: { classroomId: body.sourceClassroomId },
        orderBy: [{ groupOrder: "asc" }, { orderIndex: "asc" }],
      }),
    ]);

    await prisma.subject.deleteMany({ where: { classroomId: id } });
    await prisma.oralComponent.deleteMany({ where: { classroomId: id } });

    if (srcSubjects.length > 0) {
      await prisma.subject.createMany({
        data: srcSubjects.map((s) => ({
          classroomId: id,
          orderIndex: s.orderIndex,
          nameArabic: s.nameArabic,
          nameLatin: s.nameLatin,
          teacherId: s.teacherId,
        })),
      });
    }
    if (srcOrals.length > 0) {
      await prisma.oralComponent.createMany({
        data: srcOrals.map((o) => ({
          classroomId: id,
          groupNameArabic: o.groupNameArabic,
          groupOrder: o.groupOrder,
          nameArabic: o.nameArabic,
          orderIndex: o.orderIndex,
          teacherId: o.teacherId,
        })),
      });
    }
    return NextResponse.json({ ok: true });
  }

  if (body.type === "subject") {
    const count = await prisma.subject.count({ where: { classroomId: id } });
    const subject = await prisma.subject.create({
      data: {
        classroomId: id,
        orderIndex: body.orderIndex ?? count + 1,
        nameArabic: body.nameArabic.trim(),
        nameLatin: (body.nameLatin || "").trim(),
        teacherId: body.teacherId || null,
      },
    });
    return NextResponse.json({ subject }, { status: 201 });
  }

  if (body.type === "oral") {
    const count = await prisma.oralComponent.count({
      where: { classroomId: id, groupNameArabic: body.groupNameArabic },
    });
    const oral = await prisma.oralComponent.create({
      data: {
        classroomId: id,
        groupNameArabic: body.groupNameArabic.trim(),
        groupOrder: Number(body.groupOrder ?? 1),
        nameArabic: body.nameArabic.trim(),
        orderIndex: body.orderIndex ?? count + 1,
        teacherId: body.teacherId || null,
      },
    });
    return NextResponse.json({ oral }, { status: 201 });
  }

  return NextResponse.json({ error: "Aksi tidak dikenali" }, { status: 400 });
}

export async function PUT(req: Request) {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  const body = await req.json();

  if (body.type === "subject") {
    const subject = await prisma.subject.update({
      where: { id: body.id },
      data: {
        orderIndex: Number(body.orderIndex),
        nameArabic: body.nameArabic.trim(),
        nameLatin: (body.nameLatin || "").trim(),
        teacherId: body.teacherId || null,
      },
    });
    return NextResponse.json({ subject });
  }

  if (body.type === "oral") {
    const oral = await prisma.oralComponent.update({
      where: { id: body.id },
      data: {
        groupNameArabic: body.groupNameArabic.trim(),
        groupOrder: Number(body.groupOrder ?? 1),
        nameArabic: body.nameArabic.trim(),
        orderIndex: Number(body.orderIndex ?? 1),
        teacherId: body.teacherId || null,
      },
    });
    return NextResponse.json({ oral });
  }

  return NextResponse.json({ error: "Tipe tidak valid" }, { status: 400 });
}

export async function DELETE(req: Request) {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const itemId = searchParams.get("itemId");

  if (!itemId) {
    return NextResponse.json({ error: "itemId wajib diisi" }, { status: 400 });
  }

  if (type === "subject") {
    await prisma.subject.delete({ where: { id: itemId } });
    return NextResponse.json({ ok: true });
  }

  if (type === "oral") {
    await prisma.oralComponent.delete({ where: { id: itemId } });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Tipe tidak valid" }, { status: 400 });
}
