import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertWaliClassroomAccess, requireApiAuth } from "@/lib/auth";
import { getStudentReportData } from "@/lib/report-data";
import { generateReportsPdfBuffer } from "@/lib/pdf-generator";

export async function GET(
  req: Request,
  context: { params: Promise<{ studentId: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "WALI_KELAS"]);
  if (auth.error) return auth.error;

  const { studentId } = await context.params;
  if (auth.user.role === "WALI_KELAS") {
    const st = await prisma.student.findUnique({
      where: { id: studentId },
      select: { classroomId: true },
    });
    if (!st) {
      return NextResponse.json(
        { error: "Santri tidak ditemukan" },
        { status: 404 }
      );
    }
    const denied = await assertWaliClassroomAccess(auth.user, st.classroomId);
    if (denied) return denied;
  }

  const { searchParams } = new URL(req.url);
  const academicYearId = searchParams.get("academicYearId") || undefined;

  const data = await getStudentReportData(studentId, academicYearId);
  if (!data) {
    return NextResponse.json(
      { error: "Data rapor santri tidak ditemukan" },
      { status: 404 }
    );
  }

  try {
    const pdfBuf = await generateReportsPdfBuffer([data]);
    const safeName = data.student.fullNameLatin
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .slice(0, 50);
    const className = data.student.classroomName.replace(/[^a-zA-Z0-9_-]+/g, "_");

    return new NextResponse(new Uint8Array(pdfBuf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="Rapot_${className}_${safeName}.pdf"`,
      },
    });
  } catch (err) {
    console.error("Generate student PDF error:", err);
    return NextResponse.json(
      { error: "Gagal membuat file PDF santri" },
      { status: 500 }
    );
  }
}
