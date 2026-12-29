import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { getStudentReportData } from "@/lib/report-data";
import { generateStudentReportDocx } from "@/lib/docx-generator";

export async function GET(
  req: Request,
  context: { params: Promise<{ studentId: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "WALI_KELAS"]);
  if (auth.error) return auth.error;

  const { studentId } = await context.params;
  const { searchParams } = new URL(req.url);
  const academicYearId = searchParams.get("academicYearId") || undefined;

  const data = await getStudentReportData(studentId, academicYearId);
  if (!data) {
    return NextResponse.json(
      { error: "Data rapor santri tidak ditemukan" },
      { status: 404 }
    );
  }

  const buffer = await generateStudentReportDocx(data);
  const safeName = data.student.fullNameLatin
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .slice(0, 50);
  const filename = `Rapot_${data.student.classroomName}_${safeName}.docx`;

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
