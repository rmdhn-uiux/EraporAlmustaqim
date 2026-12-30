import { NextResponse } from "next/server";
import { assertWaliClassroomAccess, requireApiAuth } from "@/lib/auth";
import { generateClassGradeTemplateExcel } from "@/lib/excel-grades";

export async function GET(req: Request) {
  const auth = await requireApiAuth(["ADMIN", "WALI_KELAS", "GURU_MAPEL"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const classroomId = searchParams.get("classroomId");
  const academicYearId = searchParams.get("academicYearId") || undefined;

  if (!classroomId) {
    return NextResponse.json(
      { error: "classroomId wajib diisi" },
      { status: 400 }
    );
  }
  const denied = await assertWaliClassroomAccess(auth.user, classroomId);
  if (denied) return denied;

  const result = await generateClassGradeTemplateExcel(
    classroomId,
    academicYearId
  );

  if (!result) {
    return NextResponse.json(
      { error: "Kelas atau tahun ajaran aktif tidak ditemukan" },
      { status: 404 }
    );
  }

  return new NextResponse(new Uint8Array(result.buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${result.filename}"`,
    },
  });
}
