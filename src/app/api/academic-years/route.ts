import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const years = await prisma.academicYear.findMany({
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
  });
  return NextResponse.json({ years });
}

export async function POST(req: Request) {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    if (body.isActive) {
      await prisma.academicYear.updateMany({ data: { isActive: false } });
    }
    const year = await prisma.academicYear.create({
      data: {
        yearLabel: body.yearLabel,
        semesterLabel: body.semesterLabel,
        issueDateArabic: body.issueDateArabic,
        isActive: Boolean(body.isActive),
      },
    });
    return NextResponse.json({ year }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gagal menambah tahun ajaran" },
      { status: 400 }
    );
  }
}

export async function PUT(req: Request) {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    if (body.isActive) {
      await prisma.academicYear.updateMany({ data: { isActive: false } });
    }
    const year = await prisma.academicYear.update({
      where: { id: body.id },
      data: {
        yearLabel: body.yearLabel,
        semesterLabel: body.semesterLabel,
        issueDateArabic: body.issueDateArabic,
        isActive: body.isActive,
      },
    });
    return NextResponse.json({ year });
  } catch {
    return NextResponse.json(
      { error: "Gagal memperbarui tahun ajaran" },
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

  await prisma.academicYear.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
