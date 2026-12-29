import fs from "fs";
import path from "path";
import ExcelJS from "exceljs";
import { prisma } from "../src/lib/prisma";
import {
  generateClassGradeTemplateExcel,
  importClassGradesFromExcel,
} from "../src/lib/excel-grades";

async function main() {
  const kelas1 = await prisma.classroom.findUnique({
    where: { name: "Kelas 1" },
    include: { subjects: { orderBy: { orderIndex: "asc" }, take: 3 } },
  });
  if (!kelas1) throw new Error("Kelas 1 not found!");

  // Pastikan ada guru pengajar contoh pada mapel pertama agar tampil di template
  const guru = await prisma.user.findUnique({ where: { username: "guru1" } });
  if (guru && kelas1.subjects[0] && !kelas1.subjects[0].teacherId) {
    await prisma.subject.update({
      where: { id: kelas1.subjects[0].id },
      data: { teacherId: guru.id },
    });
  }

  // 1. Generate Template Excel untuk Kelas 1
  const res = await generateClassGradeTemplateExcel(kelas1.id);
  if (!res) throw new Error("Failed to generate template!");

  const outPath = path.join(process.cwd(), res.filename);
  fs.writeFileSync(outPath, res.buffer);
  console.log("Generated:", outPath, `(${res.buffer.length} bytes)`);

  // 2. Verifikasi struktur 4 sheet, baris Nama Mapel & Guru Pengajar
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(res.buffer as unknown as ExcelJS.Buffer);
  console.log(
    "Sheets:",
    wb.worksheets.map((w) => w.name)
  );

  const wsW = wb.getWorksheet("Nilai Ujian Tulis")!;
  console.log("Row 5 (Mapel Arab, col 4):", wsW.getRow(5).getCell(4).value);
  console.log("Row 6 (Mapel Latin, col 4):", wsW.getRow(6).getCell(4).value);
  console.log("Row 7 (Guru Pengajar, col 4):", wsW.getRow(7).getCell(4).value);
  console.log("Row 8 (Santri 1):", wsW.getRow(8).getCell(2).value, wsW.getRow(8).getCell(3).value);

  // 3. Simulasi isi nilai di Excel lalu import kembali (round-trip test)
  wsW.getRow(8).getCell(4).value = 92;
  const wsO = wb.getWorksheet("Nilai Ujian Lisan")!;
  wsO.getRow(8).getCell(4).value = 88;
  const modifiedBuf = Buffer.from(await wb.xlsx.writeBuffer());

  const summary = await importClassGradesFromExcel(modifiedBuf, kelas1.id);
  console.log("Round-trip Import Summary:", summary);

  if (summary.writtenSaved < 1 || summary.oralSaved < 1 || summary.metaSaved < 1) {
    throw new Error("Round-trip import did not save expected grades!");
  }

  // Bersihkan 2 nilai simulasi agar data Kelas 1 tetap bersih sebelum diisi guru
  await prisma.writtenGrade.deleteMany({
    where: { student: { classroomId: kelas1.id } },
  });
  await prisma.oralGrade.deleteMany({
    where: { student: { classroomId: kelas1.id } },
  });
  await prisma.studentReportMeta.deleteMany({
    where: { student: { classroomId: kelas1.id } },
  });
  console.log("EXCEL ROUND-TRIP VERIFICATION: PASS!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
