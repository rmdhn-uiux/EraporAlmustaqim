import { NextResponse } from "next/server";
import { assertWaliClassroomAccess, requireApiAuth } from "@/lib/auth";
import { importClassGradesFromExcel } from "@/lib/excel-grades";

export async function POST(req: Request) {
  const auth = await requireApiAuth(["ADMIN", "WALI_KELAS", "GURU_MAPEL"]);
  if (auth.error) return auth.error;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const classroomId = String(formData.get("classroomId") || "");
    const academicYearId = formData.get("academicYearId")
      ? String(formData.get("academicYearId"))
      : undefined;

    if (!classroomId || !(file instanceof File)) {
      return NextResponse.json(
        { error: "File Excel dan classroomId wajib disertakan." },
        { status: 400 }
      );
    }
    const denied = await assertWaliClassroomAccess(auth.user, classroomId);
    if (denied) return denied;

    const buf = Buffer.from(await file.arrayBuffer());
    const summary = await importClassGradesFromExcel(
      buf,
      classroomId,
      academicYearId
    );

    return NextResponse.json(summary);
  } catch (err) {
    console.error("Import Excel grades error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal membaca atau mengimpor file Excel nilai.",
      },
      { status: 500 }
    );
  }
}
