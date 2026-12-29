import fs from "fs";
import path from "path";
import JSZip from "jszip";
import { prisma } from "../src/lib/prisma";
import { getStudentReportData } from "../src/lib/report-data";
import { generateStudentReportDocx } from "../src/lib/docx-generator";

async function main() {
  const student = await prisma.student.findFirst({ orderBy: { nis: "asc" } });
  if (!student) throw new Error("No seeded student found!");

  const reportData = await getStudentReportData(student.id);
  if (!reportData) throw new Error("Failed to build StudentReportData!");

  const docxBuf = await generateStudentReportDocx(reportData);
  const outPath = path.join(process.cwd(), "sample-rapot-verified.docx");
  fs.writeFileSync(outPath, docxBuf);

  // Verify OOXML structure inside generated .docx
  const zip = await JSZip.loadAsync(docxBuf);
  const docXml = await zip.file("word/document.xml")?.async("string");
  if (!docXml) throw new Error("word/document.xml missing!");

  const hasF4 = docXml.includes('w:w="11907"') && docXml.includes('w:h="18711"');
  const hasTitle = docXml.includes("كشف الدرجات");
  const hasStudentName = docXml.includes(reportData.student.fullNameArabic);
  const hasMedia = Object.keys(zip.files).some((k) =>
    k.startsWith("word/media/")
  );

  console.log("DOCX Verification Results:");
  console.log("  Output file :", outPath, `(${docxBuf.length} bytes)`);
  console.log("  F4 PageSize :", hasF4 ? "PASS (11907 x 18711)" : "FAIL");
  console.log("  Arabic Title:", hasTitle ? "PASS" : "FAIL");
  console.log("  Student Name:", hasStudentName ? "PASS" : "FAIL");
  console.log("  Pondok Logo :", hasMedia ? "PASS" : "FAIL");

  if (!hasF4 || !hasTitle || !hasStudentName || !hasMedia) {
    process.exit(1);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
