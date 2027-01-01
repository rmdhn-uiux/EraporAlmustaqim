import { NextResponse } from "next/server";
import { assertWaliClassroomAccess, requireApiAuth } from "@/lib/auth";
import { getClassroomReportsData } from "@/lib/report-data";
import { generateReportsPdfBuffer } from "@/lib/pdf-generator";

export async function GET(
  req: Request,
  context: { params: Promise<{ classroomId: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "WALI_KELAS"]);
  if (auth.error) return auth.error;

  const { classroomId } = await context.params;
  const denied = await assertWaliClassroomAccess(auth.user, classroomId);
  if (denied) return denied;

  const { searchParams } = new URL(req.url);
  const academicYearId = searchParams.get("academicYearId") || undefined;

  const reports = await getClassroomReportsData(classroomId, academicYearId);
  if (reports.length === 0) {
    return NextResponse.json(
      { error: "Belum ada data santri di kelas ini" },
      { status: 404 }
    );
  }

  try {
    const pdfBuf = await generateReportsPdfBuffer(reports);
    const className = reports[0].student.classroomName.replace(
      /[^a-zA-Z0-9_-]+/g,
      "_"
    );

    return new NextResponse(new Uint8Array(pdfBuf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="Rapot_${className}.pdf"`,
      },
    });
  } catch (err) {
    console.error("Generate class PDF error:", err);
    return NextResponse.json(
      { error: "Gagal membuat file PDF kelas" },
      { status: 500 }
    );
  }
}
