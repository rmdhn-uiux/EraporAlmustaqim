import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getClassroomReportsData } from "@/lib/report-data";
import { ReportSheetF4 } from "@/components/ReportSheetF4";
import { PrintToolbar } from "@/components/PrintToolbar";

export default async function PrintClassReportsPage({
  params,
  searchParams,
}: {
  params: Promise<{ classroomId: string }>;
  searchParams: Promise<{ academicYearId?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const { classroomId } = await params;
  const { academicYearId } = await searchParams;

  if (user.role === "GURU_MAPEL") {
    return (
      <div className="p-8 text-center text-slate-600">
        Akses ditolak: Cetak rapor hanya tersedia untuk Admin TU dan Wali Kelas.
      </div>
    );
  }

  if (user.role === "WALI_KELAS") {
    const cls = await prisma.classroom.findUnique({
      where: { id: classroomId },
      select: { waliKelasId: true },
    });
    if (!cls || cls.waliKelasId !== user.id) {
      return (
        <div className="p-8 text-center text-slate-600">
          Akses ditolak: Anda hanya dapat mencetak rapor kelas yang Anda ampu.
        </div>
      );
    }
  }

  const reports = await getClassroomReportsData(classroomId, academicYearId);

  if (reports.length === 0) {
    return (
      <div className="p-8 text-center text-slate-600">
        Belum ada santri aktif di kelas ini.
      </div>
    );
  }

  const className = reports[0].student.classroomName;
  const query = academicYearId ? `?academicYearId=${academicYearId}` : "";

  return (
    <div className="min-h-screen bg-slate-200 print:bg-white">
      <PrintToolbar
        title={`Cetak Massal ${className} (${reports.length} Santri)`}
        pdfDownloadUrl={`/api/reports/pdf/class/${classroomId}${query}`}
        docxDownloadUrl={`/api/reports/docx/class/${classroomId}${query}`}
        docxLabel="Download Semua Word (.zip)"
      />
      <div className="py-6 space-y-6 print:py-0 print:space-y-0">
        {reports.map((report) => (
          <ReportSheetF4 key={report.student.id} data={report} />
        ))}
      </div>
    </div>
  );
}
