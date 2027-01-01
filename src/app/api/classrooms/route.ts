import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import {
  DEFAULT_D2_ORAL_COMPONENTS,
  DEFAULT_D2_WRITTEN_SUBJECTS,
} from "@/lib/default-curriculum";

const PRESET_CLASSES_1_TO_6 = [
  { name: "Kelas 1", arabicName: "١" },
  { name: "Kelas 2", arabicName: "٢" },
  { name: "Kelas 3", arabicName: "٣" },
  { name: "Kelas 4", arabicName: "٤" },
  { name: "Kelas 5", arabicName: "٥" },
  { name: "Kelas 6", arabicName: "٦" },
];

async function populateDefaultCurriculum(classroomId: string) {
  await prisma.subject.createMany({
    data: DEFAULT_D2_WRITTEN_SUBJECTS.map((s) => ({
      classroomId,
      orderIndex: s.orderIndex,
      nameArabic: s.nameArabic,
      nameLatin: s.nameLatin,
    })),
  });
  await prisma.oralComponent.createMany({
    data: DEFAULT_D2_ORAL_COMPONENTS.map((o) => ({
      classroomId,
      groupNameArabic: o.groupNameArabic,
      groupOrder: o.groupOrder,
      nameArabic: o.nameArabic,
      orderIndex: o.orderIndex,
    })),
  });
}

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const where =
    auth.user.role === "WALI_KELAS"
      ? { waliKelasId: auth.user.id }
      : auth.user.role === "GURU_MAPEL"
        ? {
            OR: [
              { subjects: { some: { teacherId: auth.user.id } } },
              { oralComponents: { some: { teacherId: auth.user.id } } },
            ],
          }
        : {};

  const classrooms = await prisma.classroom.findMany({
    where,
    include: {
      waliKelas: {
        select: { id: true, fullName: true, arabicName: true, username: true },
      },
      _count: {
        select: {
          students: { where: { isActive: true } },
          subjects: true,
          oralComponents: true,
        },
      },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ classrooms });
}

export async function POST(req: Request) {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();

    if (body.action === "seed-1-to-6") {
      let created = 0;
      for (const preset of PRESET_CLASSES_1_TO_6) {
        const exists = await prisma.classroom.findUnique({
          where: { name: preset.name },
        });
        if (!exists) {
          const cls = await prisma.classroom.create({
            data: {
              name: preset.name,
              arabicName: preset.arabicName,
            },
          });
          await populateDefaultCurriculum(cls.id);
          created++;
        }
      }
      return NextResponse.json({ created }, { status: 201 });
    }

    const classroom = await prisma.classroom.create({
      data: {
        name: body.name.trim(),
        arabicName: (body.arabicName || body.name).trim(),
        waliKelasId: body.waliKelasId || null,
      },
    });

    if (body.loadDefaultD2) {
      await populateDefaultCurriculum(classroom.id);
    }

    return NextResponse.json({ classroom }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Nama kelas sudah ada atau data tidak valid" },
      { status: 400 }
    );
  }
}

export async function PUT(req: Request) {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const updateData: {
      name?: string;
      arabicName?: string;
      waliKelasId?: string | null;
    } = {
      waliKelasId: body.waliKelasId || null,
    };
    if (typeof body.name === "string" && body.name.trim()) {
      updateData.name = body.name.trim();
    }
    if (typeof body.arabicName === "string" && body.arabicName.trim()) {
      updateData.arabicName = body.arabicName.trim();
    }

    const classroom = await prisma.classroom.update({
      where: { id: body.id },
      data: updateData,
      include: {
        waliKelas: {
        select: { id: true, fullName: true, arabicName: true, username: true },
      },
      },
    });
    return NextResponse.json({ classroom });
  } catch {
    return NextResponse.json(
      { error: "Gagal memperbarui kelas / wali kelas" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: Request) {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID wajib diisi" }, { status: 400 });
  }
  await prisma.classroom.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
