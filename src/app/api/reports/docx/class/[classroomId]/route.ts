import { NextResponse } from "next/server";
import JSZip from "jszip";
import { assertWaliClassroomAccess, requireApiAuth } from "@/lib/auth";
import { getClassroomReportsData } from "@/lib/report-data";
import { generateStudentReportDocx } from "@/lib/docx-generator";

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

  const zip = new JSZip();
  for (const r of reports) {
    const buf = await generateStudentReportDocx(r);
    const safeName = r.student.fullNameLatin
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .slice(0, 50);
    zip.file(`Rapot_${r.student.classroomName}_${r.student.nis}_${safeName}.docx`, buf);
  }

  const zipBuf = await zip.generateAsync({ type: "nodebuffer" });
  const className = reports[0].student.classroomName.replace(/[^a-zA-Z0-9_-]+/g, "_");

  return new NextResponse(new Uint8Array(zipBuf), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="Rapot_Kelas_${className}.zip"`,
    },
  });
}
