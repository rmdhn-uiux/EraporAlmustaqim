import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { decryptPassword, encryptPassword } from "@/lib/crypto";

export async function GET() {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  const users = await prisma.user.findMany({
    select: {
      id: true,
      username: true,
      fullName: true,
      arabicName: true,
      role: true,
      passwordEncrypted: true,
      createdAt: true,
    },
    orderBy: [{ role: "asc" }, { fullName: "asc" }],
  });

  // Hanya ADMIN TU yang dapat melihat password akun
  return NextResponse.json({
    users: users.map((u) => ({
      id: u.id,
      username: u.username,
      fullName: u.fullName,
      arabicName: u.arabicName,
      role: u.role,
      visiblePassword: decryptPassword(u.passwordEncrypted),
      createdAt: u.createdAt,
    })),
  });
}

export async function POST(req: Request) {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const rawPassword = String(body.password || "123456");
    const passwordHash = await bcrypt.hash(rawPassword, 10);
    const passwordEncrypted = encryptPassword(rawPassword);

    const user = await prisma.user.create({
      data: {
        username: body.username.trim(),
        passwordHash,
        passwordEncrypted,
        fullName: body.fullName.trim(),
        arabicName: (body.arabicName || "").trim(),
        role: body.role,
      },
      select: {
        id: true,
        username: true,
        fullName: true,
        arabicName: true,
        role: true,
      },
    });
    return NextResponse.json(
      { user: { ...user, visiblePassword: rawPassword } },
      { status: 201 }
    );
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
      arabicName?: string;
      role?: string;
      passwordHash?: string;
      passwordEncrypted?: string;
    } = {};
    if (typeof body.fullName === "string") {
      updateData.fullName = body.fullName.trim();
    }
    if (typeof body.arabicName === "string") {
      updateData.arabicName = body.arabicName.trim();
    }
    if (typeof body.role === "string") {
      updateData.role = body.role;
    }
    if (body.password && String(body.password).trim().length > 0) {
      const rawPassword = String(body.password).trim();
      updateData.passwordHash = await bcrypt.hash(rawPassword, 10);
      updateData.passwordEncrypted = encryptPassword(rawPassword);
    }

    const user = await prisma.user.update({
      where: { id: body.id },
      data: updateData,
      select: {
        id: true,
        username: true,
        fullName: true,
        arabicName: true,
        role: true,
        passwordEncrypted: true,
      },
    });
    return NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        arabicName: user.arabicName,
        role: user.role,
        visiblePassword: decryptPassword(user.passwordEncrypted),
      },
    });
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
