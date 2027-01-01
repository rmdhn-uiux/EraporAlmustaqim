import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";

export type UserRole = "ADMIN" | "WALI_KELAS" | "GURU_MAPEL";

export interface SessionUser {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
}

const COOKIE_NAME = "erapor_session";
const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "al-mustaqim-erapor-secret-key-2026"
);

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(SECRET);
}

export async function verifySessionToken(
  token: string
): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return {
      id: String(payload.id),
      username: String(payload.username),
      fullName: String(payload.fullName),
      role: payload.role as UserRole,
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: payload.id },
    select: { id: true, username: true, fullName: true, role: true },
  });
  if (!dbUser) return null;

  return {
    id: dbUser.id,
    username: dbUser.username,
    fullName: dbUser.fullName,
    role: dbUser.role as UserRole,
  };
}

export async function setSessionCookie(user: SessionUser) {
  const token = await createSessionToken(user);
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    // Default false agar login tetap bekerja lewat HTTP di jaringan LAN lokal;
    // set COOKIE_SECURE="true" saat deploy di balik HTTPS.
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function requireApiAuth(
  allowedRoles?: UserRole[]
): Promise<
  { user: SessionUser; error: null } | { user: null; error: NextResponse }
> {
  const user = await getSessionUser();
  if (!user) {
    return {
      user: null,
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      user: null,
      error: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return { user, error: null };
}

/**
 * Pastikan WALI_KELAS hanya bisa mengakses/mengubah kelas yang diampunya.
 */
export async function assertWaliClassroomAccess(
  user: SessionUser,
  classroomId: string
): Promise<NextResponse | null> {
  if (user.role !== "WALI_KELAS") return null;
  const cls = await prisma.classroom.findUnique({
    where: { id: classroomId },
    select: { waliKelasId: true },
  });
  if (!cls || cls.waliKelasId !== user.id) {
    return NextResponse.json(
      { error: "Anda hanya memiliki akses ke kelas yang Anda ampu" },
      { status: 403 }
    );
  }
  return null;
}
