import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function GET() {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  const users = await prisma.user.findMany({
    select: {
      id: true,
      username: true,
      fullName: true,
      role: true,
      createdAt: true,
    },
    orderBy: [{ role: "asc" }, { fullName: "asc" }],
  });
  return NextResponse.json({ users });
}

export async function POST(req: Request) {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const passwordHash = await bcrypt.hash(body.password || "123456", 10);
    const user = await prisma.user.create({
      data: {
        username: body.username.trim(),
        passwordHash,
        fullName: body.fullName.trim(),
        role: body.role,
      },
      select: { id: true, username: true, fullName: true, role: true },
    });
    return NextResponse.json({ user }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Username sudah dipakai atau data tidak valid" },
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
      fullName?: string;
      role?: string;
      passwordHash?: string;
    } = {
      fullName: body.fullName?.trim(),
      role: body.role,
    };
    if (body.password && body.password.trim().length > 0) {
      updateData.passwordHash = await bcrypt.hash(body.password, 10);
    }

    const user = await prisma.user.update({
      where: { id: body.id },
      data: updateData,
      select: { id: true, username: true, fullName: true, role: true },
    });
    return NextResponse.json({ user });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengubah pengguna" },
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
  if (id === auth.user.id) {
    return NextResponse.json(
      { error: "Tidak dapat menghapus akun sendiri" },
      { status: 400 }
    );
  }
  await prisma.user.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
