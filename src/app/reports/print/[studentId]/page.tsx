import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStudentReportData } from "@/lib/report-data";
import { ReportSheetF4 } from "@/components/ReportSheetF4";
import { PrintToolbar } from "@/components/PrintToolbar";

export default async function PrintStudentReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ studentId: string }>;
  searchParams: Promise<{ academicYearId?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const { studentId } = await params;
  const { academicYearId } = await searchParams;

  if (user.role === "GURU_MAPEL") {
    return (
      <div className="p-8 text-center text-slate-600">
        Akses ditolak: Cetak rapor hanya tersedia untuk Admin TU dan Wali Kelas.
      </div>
    );
  }

  if (user.role === "WALI_KELAS") {
    const st = await prisma.student.findUnique({
      where: { id: studentId },
      select: { classroom: { select: { waliKelasId: true } } },
    });
    if (!st || st.classroom.waliKelasId !== user.id) {
      return (
        <div className="p-8 text-center text-slate-600">
          Akses ditolak: Anda hanya dapat mencetak rapor santri di kelas yang
          Anda ampu.
        </div>
      );
    }
  }

  const data = await getStudentReportData(studentId, academicYearId);

  if (!data) {
    return (
      <div className="p-8 text-center text-slate-600">
        Data rapor santri tidak ditemukan.
      </div>
    );
  }

  const query = academicYearId ? `?academicYearId=${academicYearId}` : "";

  return (
    <div className="min-h-screen bg-slate-200 print:bg-white">
      <PrintToolbar
        title={`Rapor: ${data.student.fullNameLatin} (${data.student.classroomName})`}
        pdfDownloadUrl={`/api/reports/pdf/${studentId}${query}`}
        docxDownloadUrl={`/api/reports/docx/${studentId}${query}`}
      />
      <div className="py-6 print:py-0">
        <ReportSheetF4 data={data} />
      </div>
    </div>
  );
}
