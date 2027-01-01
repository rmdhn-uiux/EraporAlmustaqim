import fs from "fs";
import { prisma } from "../src/lib/prisma";
import { getStudentReportData } from "../src/lib/report-data";
import { generateReportsPdfBuffer } from "../src/lib/pdf-generator";

async function main() {
  const student = await prisma.student.findFirst({
    where: { writtenGrades: { some: { score: { gt: 0 } } } },
    orderBy: { fullNameLatin: "asc" },
  });
  if (!student) throw new Error("No graded student found!");

  const report = await getStudentReportData(student.id);
  if (!report) throw new Error("Failed to load report data!");

  const pdfBuf = await generateReportsPdfBuffer([report]);
  const outPath =
    "C:\\Users\\Anton\\.gemini\\antigravity\\brain\\72503f4e-c0f7-425f-8bcf-be9bbdee6da1\\scratch\\sample-rapot-verified.pdf";
  fs.writeFileSync(outPath, pdfBuf);
  console.log(
    "PDF VERIFICATION PASS:",
    outPath,
    `(${pdfBuf.length} bytes, header=${pdfBuf.subarray(0, 5).toString("ascii")})`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
