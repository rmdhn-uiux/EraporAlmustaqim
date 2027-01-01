import ExcelJS from "exceljs";
import { prisma } from "./prisma";
import { PERSONALITY_OPTIONS } from "./default-curriculum";

const EMERALD_DARK = "FF0B5334";
const EMERALD_SOFT = "FFE6F4EA";
const AMBER_SOFT = "FFFEF3C7";
const ZEBRA_BG = "FFF8FAFC";
const BORDER_COLOR = "FFCBD5E1";

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: BORDER_COLOR } },
  bottom: { style: "thin", color: { argb: BORDER_COLOR } },
  left: { style: "thin", color: { argb: BORDER_COLOR } },
  right: { style: "thin", color: { argb: BORDER_COLOR } },
};

function styleTitleBlock(
  ws: ExcelJS.Worksheet,
  colCount: number,
  title: string,
  subtitle: string,
  hint: string
) {
  const lastCol = Math.max(colCount, 6);
  ws.mergeCells(1, 1, 1, lastCol);
  ws.mergeCells(2, 1, 2, lastCol);
  ws.mergeCells(3, 1, 3, lastCol);

  const r1 = ws.getCell(1, 1);
  r1.value = title;
  r1.font = { name: "Calibri", size: 14, bold: true, color: { argb: "FFFFFFFF" } };
  r1.fill = { type: "pattern", pattern: "solid", fgColor: { argb: EMERALD_DARK } };
  r1.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.getRow(1).height = 28;

  const r2 = ws.getCell(2, 1);
  r2.value = subtitle;
  r2.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FF0F172A" } };
  r2.fill = { type: "pattern", pattern: "solid", fgColor: { argb: EMERALD_SOFT } };
  r2.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.getRow(2).height = 22;

  const r3 = ws.getCell(3, 1);
  r3.value = hint;
  r3.font = { name: "Calibri", size: 10, italic: true, color: { argb: "FF78350F" } };
  r3.fill = { type: "pattern", pattern: "solid", fgColor: { argb: AMBER_SOFT } };
  r3.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.getRow(3).height = 20;

  ws.getRow(4).height = 8;
}

export async function generateClassGradeTemplateExcel(
  classroomId: string,
  academicYearId?: string
): Promise<{ buffer: Buffer; filename: string } | null> {
  const classroom = await prisma.classroom.findUnique({
    where: { id: classroomId },
    include: {
      waliKelas: { select: { fullName: true } },
      students: {
        where: { isActive: true },
        orderBy: { fullNameLatin: "asc" },
      },
      subjects: {
        orderBy: { orderIndex: "asc" },
        include: { teacher: { select: { fullName: true } } },
      },
      oralComponents: {
        orderBy: [{ groupOrder: "asc" }, { orderIndex: "asc" }],
        include: { teacher: { select: { fullName: true } } },
      },
    },
  });

  if (!classroom) return null;

  const year = academicYearId
    ? await prisma.academicYear.findUnique({ where: { id: academicYearId } })
    : await prisma.academicYear.findFirst({
        where: { isActive: true },
        orderBy: { createdAt: "desc" },
      });

  if (!year) return null;

  const [writtenGrades, oralGrades, metas] = await Promise.all([
    prisma.writtenGrade.findMany({
      where: {
        academicYearId: year.id,
        student: { classroomId: classroom.id },
      },
    }),
    prisma.oralGrade.findMany({
      where: {
        academicYearId: year.id,
        student: { classroomId: classroom.id },
      },
    }),
    prisma.studentReportMeta.findMany({
      where: {
        academicYearId: year.id,
        student: { classroomId: classroom.id },
      },
    }),
  ]);

  const writtenMap = new Map(
    writtenGrades.map((g) => [`${g.studentId}_${g.subjectId}`, g.score])
  );
  const oralMap = new Map(
    oralGrades.map((g) => [`${g.studentId}_${g.oralComponentId}`, g.scoreValue])
  );
  const metaMap = new Map(metas.map((m) => [m.studentId, m]));

  const waliName = classroom.waliKelas?.fullName || "Belum diatur";
  const subtitle = `Kelas: ${classroom.name} (${classroom.arabicName})   |   Wali Kelas: ${waliName}   |   Semester: ${year.semesterLabel}   |   Tahun Ajaran: ${year.yearLabel}`;

  const wb = new ExcelJS.Workbook();
  wb.creator = "E-Rapor Pondok Pesantren Al Mustaqim";
  wb.created = new Date();

  // =========================================================================
  // SHEET 1: NILAI UJIAN TULIS
  // =========================================================================
  const wsWritten = wb.addWorksheet("Nilai Ujian Tulis", {
    views: [{ state: "frozen", xSplit: 3, ySplit: 7 }],
  });

  const writtenTotalCols = 3 + classroom.subjects.length;
  styleTitleBlock(
    wsWritten,
    writtenTotalCols,
    "TEMPLATE INPUT NILAI UJIAN TULIS — PONDOK PESANTREN AL MUSTAQIM",
    subtitle,
    "Petunjuk: Isi nilai angka bulat 0–100 (tanpa desimal/koma) pada kolom mata pelajaran. Jangan mengubah kolom NIS (kolom B) dan baris Nama Mapel Arab (baris 5)."
  );

  // Row 5: Nama Mapel (Arab)
  const r5 = wsWritten.getRow(5);
  r5.values = [
    "No",
    "NIS",
    "Nama Santri",
    ...classroom.subjects.map((s) => s.nameArabic),
  ];
  r5.height = 26;
  r5.eachCell((c, colNum) => {
    c.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: EMERALD_DARK } };
    c.alignment = {
      vertical: "middle",
      horizontal: colNum <= 3 ? "center" : "center",
      wrapText: true,
    };
    c.border = THIN_BORDER;
  });

  // Row 6: Nama Mapel (Latin)
  const r6 = wsWritten.getRow(6);
  r6.values = [
    "",
    "",
    "Nama Mapel (Latin) →",
    ...classroom.subjects.map((s) => s.nameLatin || "-"),
  ];
  r6.height = 22;
  r6.eachCell((c, colNum) => {
    c.font = {
      name: "Calibri",
      size: 10,
      bold: colNum === 3,
      color: { argb: "FF0F5132" },
    };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: EMERALD_SOFT } };
    c.alignment = {
      vertical: "middle",
      horizontal: colNum === 3 ? "right" : "center",
      wrapText: true,
    };
    c.border = THIN_BORDER;
  });

  // Row 7: Guru Pengajar
  const r7 = wsWritten.getRow(7);
  r7.values = [
    "",
    "",
    "Guru Pengajar →",
    ...classroom.subjects.map((s) => s.teacher?.fullName || "Belum diatur"),
  ];
  r7.height = 22;
  r7.eachCell((c, colNum) => {
    c.font = {
      name: "Calibri",
      size: 9.5,
      italic: colNum > 3,
      bold: colNum === 3,
      color: { argb: "FF92400E" },
    };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: AMBER_SOFT } };
    c.alignment = {
      vertical: "middle",
      horizontal: colNum === 3 ? "right" : "center",
      wrapText: true,
    };
    c.border = THIN_BORDER;
  });

  // Student Rows (Row 8+)
  classroom.students.forEach((st, idx) => {
    const rowIdx = 8 + idx;
    const row = wsWritten.getRow(rowIdx);
    row.values = [
      idx + 1,
      st.nis,
      st.fullNameLatin,
      ...classroom.subjects.map((s) => {
        const val = writtenMap.get(`${st.id}_${s.id}`);
        return val !== null && val !== undefined ? Math.round(val) : "";
      }),
    ];
    row.height = 21;
    const isEven = idx % 2 === 1;
    row.eachCell({ includeEmpty: true }, (c, colNum) => {
      if (colNum > writtenTotalCols) return;
      c.font = {
        name: "Calibri",
        size: 10.5,
        bold: colNum === 3,
        color: { argb: "FF0F172A" },
      };
      if (isEven) {
        c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: ZEBRA_BG } };
      }
      c.alignment = {
        vertical: "middle",
        horizontal: colNum === 3 ? "left" : "center",
      };
      c.border = THIN_BORDER;
      if (colNum > 3) {
        c.dataValidation = {
          type: "whole",
          operator: "between",
          allowBlank: true,
          formulae: [0, 100],
          showErrorMessage: true,
          errorTitle: "Nilai harus angka bulat",
          error: "Masukkan angka bulat antara 0 sampai 100 (tanpa desimal).",
        };
      }
    });
  });

  wsWritten.getColumn(1).width = 6;
  wsWritten.getColumn(2).width = 16;
  wsWritten.getColumn(2).numFmt = "@";
  wsWritten.getColumn(3).width = 30;
  for (let col = 4; col <= writtenTotalCols; col++) {
    wsWritten.getColumn(col).width = 17;
  }

  // =========================================================================
  // SHEET 2: NILAI UJIAN LISAN
  // =========================================================================
  const wsOral = wb.addWorksheet("Nilai Ujian Lisan", {
    views: [{ state: "frozen", xSplit: 3, ySplit: 7 }],
  });

  const oralTotalCols = 3 + classroom.oralComponents.length;
  styleTitleBlock(
    wsOral,
    oralTotalCols,
    "TEMPLATE INPUT NILAI UJIAN LISAN — PONDOK PESANTREN AL MUSTAQIM",
    subtitle,
    "Petunjuk: Isi nilai angka (0–100) atau predikat pada kolom komponen ujian lisan. Jangan mengubah baris 5 & 6."
  );

  const or5 = wsOral.getRow(5);
  or5.values = [
    "No",
    "NIS",
    "Nama Santri",
    ...classroom.oralComponents.map((o) => o.groupNameArabic),
  ];
  or5.height = 24;
  or5.eachCell((c) => {
    c.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: EMERALD_DARK } };
    c.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    c.border = THIN_BORDER;
  });

  const or6 = wsOral.getRow(6);
  or6.values = [
    "",
    "",
    "Komponen Ujian Lisan →",
    ...classroom.oralComponents.map((o) => o.nameArabic),
  ];
  or6.height = 24;
  or6.eachCell((c, colNum) => {
    c.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FF0F5132" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: EMERALD_SOFT } };
    c.alignment = {
      vertical: "middle",
      horizontal: colNum === 3 ? "right" : "center",
      wrapText: true,
    };
    c.border = THIN_BORDER;
  });

  const or7 = wsOral.getRow(7);
  or7.values = [
    "",
    "",
    "Guru Pengajar →",
    ...classroom.oralComponents.map((o) => o.teacher?.fullName || "Belum diatur"),
  ];
  or7.height = 22;
  or7.eachCell((c, colNum) => {
    c.font = {
      name: "Calibri",
      size: 9.5,
      italic: colNum > 3,
      bold: colNum === 3,
      color: { argb: "FF92400E" },
    };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: AMBER_SOFT } };
    c.alignment = {
      vertical: "middle",
      horizontal: colNum === 3 ? "right" : "center",
      wrapText: true,
    };
    c.border = THIN_BORDER;
  });

  classroom.students.forEach((st, idx) => {
    const row = wsOral.getRow(8 + idx);
    row.values = [
      idx + 1,
      st.nis,
      st.fullNameLatin,
      ...classroom.oralComponents.map((o) => oralMap.get(`${st.id}_${o.id}`) ?? ""),
    ];
    row.height = 21;
    const isEven = idx % 2 === 1;
    row.eachCell({ includeEmpty: true }, (c, colNum) => {
      if (colNum > oralTotalCols) return;
      c.font = { name: "Calibri", size: 10.5, bold: colNum === 3 };
      if (isEven) {
        c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: ZEBRA_BG } };
      }
      c.alignment = {
        vertical: "middle",
        horizontal: colNum === 3 ? "left" : "center",
      };
      c.border = THIN_BORDER;
    });
  });

  wsOral.getColumn(1).width = 6;
  wsOral.getColumn(2).width = 16;
  wsOral.getColumn(2).numFmt = "@";
  wsOral.getColumn(3).width = 30;
  for (let col = 4; col <= oralTotalCols; col++) {
    wsOral.getColumn(col).width = 16;
  }

  // =========================================================================
  // SHEET 3: ABSENSI & KEPRIBADIAN
  // =========================================================================
  const wsMeta = wb.addWorksheet("Absensi & Kepribadian", {
    views: [{ state: "frozen", xSplit: 3, ySplit: 5 }],
  });

  styleTitleBlock(
    wsMeta,
    9,
    "TEMPLATE ABSENSI & KEPRIBADIAN — PONDOK PESANTREN AL MUSTAQIM",
    subtitle,
    "Petunjuk: Isi jumlah hari ketidakhadiran (angka) dan pilih predikat kepribadian (ممتاز / جيد جداً / جيد / مقبول / ناقص)."
  );

  const m5 = wsMeta.getRow(5);
  m5.values = [
    "No",
    "NIS",
    "Nama Santri",
    "Sakit (المرض)",
    "Izin (الإستئذان)",
    "Lainnya (الآخر)",
    "Perilaku (السلوك)",
    "Kerajinan (المواظبة)",
    "Kebersihan (النظافة)",
  ];
  m5.height = 26;
  m5.eachCell((c) => {
    c.font = { name: "Calibri", size: 10.5, bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: EMERALD_DARK } };
    c.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    c.border = THIN_BORDER;
  });

  const personalityList = `"${PERSONALITY_OPTIONS.map((p) => p.arabic).join(",")}"`;

  classroom.students.forEach((st, idx) => {
    const m = metaMap.get(st.id);
    const row = wsMeta.getRow(6 + idx);
    row.values = [
      idx + 1,
      st.nis,
      st.fullNameLatin,
      m?.sickDays ?? 0,
      m?.permissionDays ?? 0,
      m?.otherDays ?? 0,
      m?.behavior ?? "جيد",
      m?.diligence ?? "جيد",
      m?.cleanliness ?? "جيد",
    ];
    row.height = 21;
    const isEven = idx % 2 === 1;
    row.eachCell({ includeEmpty: true }, (c, colNum) => {
      if (colNum > 9) return;
      c.font = { name: "Calibri", size: 10.5, bold: colNum === 3 };
      if (isEven) {
        c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: ZEBRA_BG } };
      }
      c.alignment = {
        vertical: "middle",
        horizontal: colNum === 3 ? "left" : "center",
      };
      c.border = THIN_BORDER;
      if (colNum >= 7 && colNum <= 9) {
        c.dataValidation = {
          type: "list",
          allowBlank: true,
          formulae: [personalityList],
        };
      }
    });
  });

  wsMeta.getColumn(1).width = 6;
  wsMeta.getColumn(2).width = 16;
  wsMeta.getColumn(2).numFmt = "@";
  wsMeta.getColumn(3).width = 30;
  for (let col = 4; col <= 6; col++) wsMeta.getColumn(col).width = 16;
  for (let col = 7; col <= 9; col++) wsMeta.getColumn(col).width = 20;

  // =========================================================================
  // SHEET 4: DAFTAR MAPEL & GURU PENGAJAR (REFERENSI RAPI)
  // =========================================================================
  const wsRef = wb.addWorksheet("Daftar Mapel & Guru");
  styleTitleBlock(
    wsRef,
    6,
    "DAFTAR MATA PELAJARAN & GURU PENGAJAR — " + classroom.name.toUpperCase(),
    subtitle,
    "Ringkasan daftar mata pelajaran Ujian Tulis & Ujian Lisan beserta nama guru pengampu di kelas ini."
  );

  const refH = wsRef.getRow(5);
  refH.values = [
    "No",
    "Jenis Ujian",
    "Kelompok / Urutan",
    "Nama Mapel (Arab)",
    "Nama Mapel (Latin)",
    "Guru Pengajar",
  ];
  refH.height = 25;
  refH.eachCell((c) => {
    c.font = { name: "Calibri", size: 10.5, bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: EMERALD_DARK } };
    c.alignment = { vertical: "middle", horizontal: "center" };
    c.border = THIN_BORDER;
  });

  let refIdx = 1;
  for (const s of classroom.subjects) {
    const r = wsRef.getRow(5 + refIdx);
    r.values = [
      refIdx,
      "Ujian Tulis",
      `Mapel #${s.orderIndex}`,
      s.nameArabic,
      s.nameLatin || "-",
      s.teacher?.fullName || "Belum diatur",
    ];
    r.height = 20;
    r.eachCell((c, colNum) => {
      c.font = { name: "Calibri", size: 10.5 };
      c.alignment = {
        vertical: "middle",
        horizontal: colNum <= 3 ? "center" : colNum === 4 ? "right" : "left",
      };
      c.border = THIN_BORDER;
    });
    refIdx++;
  }

  for (const o of classroom.oralComponents) {
    const r = wsRef.getRow(5 + refIdx);
    r.values = [
      refIdx,
      "Ujian Lisan",
      o.groupNameArabic,
      o.nameArabic,
      "-",
      o.teacher?.fullName || "Belum diatur",
    ];
    r.height = 20;
    r.eachCell((c, colNum) => {
      c.font = { name: "Calibri", size: 10.5 };
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: ZEBRA_BG } };
      c.alignment = {
        vertical: "middle",
        horizontal: colNum <= 3 ? "center" : colNum === 4 ? "right" : "left",
      };
      c.border = THIN_BORDER;
    });
    refIdx++;
  }

  wsRef.getColumn(1).width = 6;
  wsRef.getColumn(2).width = 16;
  wsRef.getColumn(3).width = 20;
  wsRef.getColumn(4).width = 26;
  wsRef.getColumn(5).width = 26;
  wsRef.getColumn(6).width = 30;

  const arrayBuffer = await wb.xlsx.writeBuffer();
  const safeClass = classroom.name.replace(/[^a-zA-Z0-9_-]+/g, "_");
  return {
    buffer: Buffer.from(arrayBuffer),
    filename: `Template_Nilai_${safeClass}.xlsx`,
  };
}

function isUncachedFormulaOrError(val: ExcelJS.CellValue): boolean {
  if (!val || typeof val !== "object") return false;
  if ("error" in val) return true;
  if (("formula" in val || "sharedFormula" in val) && (!("result" in val) || val.result === undefined || val.result === null)) {
    return true;
  }
  return false;
}

function normalizeNumericString(raw: string): string {
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";
  let out = "";
  for (const ch of raw.trim()) {
    const idx = arabicDigits.indexOf(ch);
    if (idx !== -1) out += String(idx);
    else if (ch === "٫" || ch === ",") out += ".";
    else out += ch;
  }
  return out;
}

function cellText(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "object" && "error" in val) return "";
  if (typeof val === "object" && "result" in val) {
    return val.result !== undefined && val.result !== null
      ? String(val.result).trim()
      : "";
  }
  if (typeof val === "object" && ("formula" in val || "sharedFormula" in val)) {
    return "";
  }
  if (typeof val === "object" && "richText" in val) {
    return val.richText.map((t) => t.text).join("").trim();
  }
  return String(val).trim();
}

export interface ImportExcelSummary {
  writtenSaved: number;
  writtenCleared: number;
  oralSaved: number;
  oralCleared: number;
  metaSaved: number;
  matchedStudents: number;
}

export async function importClassGradesFromExcel(
  fileBuffer: Buffer,
  classroomId: string,
  academicYearId?: string
): Promise<ImportExcelSummary> {
  const classroom = await prisma.classroom.findUnique({
    where: { id: classroomId },
    include: {
      students: { where: { isActive: true } },
      subjects: { orderBy: { orderIndex: "asc" } },
      oralComponents: { orderBy: [{ groupOrder: "asc" }, { orderIndex: "asc" }] },
    },
  });

  if (!classroom) throw new Error("Kelas tidak ditemukan.");

  const year = academicYearId
    ? await prisma.academicYear.findUnique({ where: { id: academicYearId } })
    : await prisma.academicYear.findFirst({
        where: { isActive: true },
        orderBy: { createdAt: "desc" },
      });

  if (!year) throw new Error("Tahun ajaran aktif tidak ditemukan.");

  const studentByNis = new Map(classroom.students.map((s) => [s.nis.trim(), s]));
  const studentByNisNoZero = new Map(
    classroom.students.map((s) => [s.nis.trim().replace(/^0+/, ""), s])
  );
  const studentByName = new Map(
    classroom.students.map((s) => [s.fullNameLatin.trim().toLowerCase(), s])
  );
  const subjectByArabic = new Map(
    classroom.subjects.map((s) => [s.nameArabic.trim(), s])
  );
  const oralByKey = new Map(
    classroom.oralComponents.map((o) => [
      `${o.groupNameArabic.trim()}::${o.nameArabic.trim()}`,
      o,
    ])
  );

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(fileBuffer as unknown as ExcelJS.Buffer);

  const matchedStudentIds = new Set<string>();
  const writtenOps: Array<{ studentId: string; subjectId: string; score: number }> = [];
  const writtenClearBySubject = new Map<string, string[]>();
  const oralOps: Array<{
    studentId: string;
    oralComponentId: string;
    scoreValue: string;
  }> = [];
  const oralClearByComponent = new Map<string, string[]>();
  const metaOps: Array<{
    studentId: string;
    sickDays: number;
    permissionDays: number;
    otherDays: number;
    behavior: string;
    diligence: string;
    cleanliness: string;
  }> = [];

  function findStudent(nisStr: string, nameStr: string) {
    if (nisStr && studentByNis.has(nisStr)) return studentByNis.get(nisStr)!;
    const stripped = nisStr.replace(/^0+/, "");
    if (stripped && studentByNisNoZero.has(stripped)) {
      return studentByNisNoZero.get(stripped)!;
    }
    if (nameStr && studentByName.has(nameStr.toLowerCase())) {
      return studentByName.get(nameStr.toLowerCase())!;
    }
    return null;
  }

  // 1. Parse Sheet "Nilai Ujian Tulis"
  const RESERVED_NON_WRITTEN = new Set([
    "Nilai Ujian Lisan",
    "Absensi & Kepribadian",
    "Daftar Mapel & Guru",
  ]);
  const fallbackSheet =
    wb.worksheets[0] && !RESERVED_NON_WRITTEN.has(wb.worksheets[0].name)
      ? wb.worksheets[0]
      : undefined;
  const wsWritten = wb.getWorksheet("Nilai Ujian Tulis") || fallbackSheet;
  if (wsWritten) {
    const headerRow = wsWritten.getRow(5);
    const colToSubject = new Map<number, string>();
    headerRow.eachCell((cell, colNum) => {
      if (colNum <= 3) return;
      const arabicName = cellText(cell.value);
      const subj = subjectByArabic.get(arabicName);
      if (subj) colToSubject.set(colNum, subj.id);
    });

    for (let r = 8; r <= wsWritten.rowCount; r++) {
      const row = wsWritten.getRow(r);
      const nis = cellText(row.getCell(2).value);
      const name = cellText(row.getCell(3).value);
      const st = findStudent(nis, name);
      if (!st) continue;
      matchedStudentIds.add(st.id);

      for (const [colNum, subjectId] of colToSubject.entries()) {
        const cellVal = row.getCell(colNum).value;
        if (isUncachedFormulaOrError(cellVal)) continue;
        const raw = cellText(cellVal);
        if (raw === "") {
          const list = writtenClearBySubject.get(subjectId) ?? [];
          list.push(st.id);
          writtenClearBySubject.set(subjectId, list);
          continue;
        }
        const parsed = Number(normalizeNumericString(raw));
        if (!Number.isNaN(parsed) && Number.isFinite(parsed)) {
          writtenOps.push({
            studentId: st.id,
            subjectId,
            score: Math.max(0, Math.min(100, Math.round(parsed))),
          });
        }
      }
    }
  }

  // 2. Parse Sheet "Nilai Ujian Lisan"
  const wsOral = wb.getWorksheet("Nilai Ujian Lisan");
  if (wsOral) {
    const groupRow = wsOral.getRow(5);
    const compRow = wsOral.getRow(6);
    const colToOral = new Map<number, string>();
    compRow.eachCell((cell, colNum) => {
      if (colNum <= 3) return;
      const grp = cellText(groupRow.getCell(colNum).value);
      const comp = cellText(cell.value);
      const found = oralByKey.get(`${grp}::${comp}`);
      if (found) colToOral.set(colNum, found.id);
    });

    for (let r = 8; r <= wsOral.rowCount; r++) {
      const row = wsOral.getRow(r);
      const nis = cellText(row.getCell(2).value);
      const name = cellText(row.getCell(3).value);
      const st = findStudent(nis, name);
      if (!st) continue;
      matchedStudentIds.add(st.id);

      for (const [colNum, oralComponentId] of colToOral.entries()) {
        const cellVal = row.getCell(colNum).value;
        if (isUncachedFormulaOrError(cellVal)) continue;
        const raw = cellText(cellVal);
        if (raw === "") {
          const list = oralClearByComponent.get(oralComponentId) ?? [];
          list.push(st.id);
          oralClearByComponent.set(oralComponentId, list);
          continue;
        }
        const numCandidate = Number(normalizeNumericString(raw));
        const normalizedOral =
          !Number.isNaN(numCandidate) && Number.isFinite(numCandidate)
            ? String(Math.max(0, Math.min(100, Math.round(numCandidate))))
            : raw;
        oralOps.push({
          studentId: st.id,
          oralComponentId,
          scoreValue: normalizedOral,
        });
      }
    }
  }

  // 3. Parse Sheet "Absensi & Kepribadian"
  const wsMeta = wb.getWorksheet("Absensi & Kepribadian");
  if (wsMeta) {
    for (let r = 6; r <= wsMeta.rowCount; r++) {
      const row = wsMeta.getRow(r);
      const nis = cellText(row.getCell(2).value);
      const name = cellText(row.getCell(3).value);
      const st = findStudent(nis, name);
      if (!st) continue;
      matchedStudentIds.add(st.id);

      metaOps.push({
        studentId: st.id,
        sickDays: Math.max(
          0,
          Math.round(Number(normalizeNumericString(cellText(row.getCell(4).value))) || 0)
        ),
        permissionDays: Math.max(
          0,
          Math.round(Number(normalizeNumericString(cellText(row.getCell(5).value))) || 0)
        ),
        otherDays: Math.max(
          0,
          Math.round(Number(normalizeNumericString(cellText(row.getCell(6).value))) || 0)
        ),
        behavior: cellText(row.getCell(7).value) || "جيد",
        diligence: cellText(row.getCell(8).value) || "جيد",
        cleanliness: cellText(row.getCell(9).value) || "جيد",
      });
    }
  }

  // Simpan ke SQLite dalam satu transaksi atomik agar konsisten
  let writtenCleared = 0;
  let oralCleared = 0;

  await prisma.$transaction(
    async (tx) => {
      for (const op of writtenOps) {
        await tx.writtenGrade.upsert({
          where: {
            studentId_subjectId_academicYearId: {
              studentId: op.studentId,
              subjectId: op.subjectId,
              academicYearId: year.id,
            },
          },
          update: { score: op.score },
          create: {
            studentId: op.studentId,
            subjectId: op.subjectId,
            academicYearId: year.id,
            score: op.score,
          },
        });
      }

      for (const op of oralOps) {
        await tx.oralGrade.upsert({
          where: {
            studentId_oralComponentId_academicYearId: {
              studentId: op.studentId,
              oralComponentId: op.oralComponentId,
              academicYearId: year.id,
            },
          },
          update: { scoreValue: op.scoreValue },
          create: {
            studentId: op.studentId,
            oralComponentId: op.oralComponentId,
            academicYearId: year.id,
            scoreValue: op.scoreValue,
          },
        });
      }

      for (const op of metaOps) {
        await tx.studentReportMeta.upsert({
          where: {
            studentId_academicYearId: {
              studentId: op.studentId,
              academicYearId: year.id,
            },
          },
          update: {
            sickDays: op.sickDays,
            permissionDays: op.permissionDays,
            otherDays: op.otherDays,
            behavior: op.behavior,
            diligence: op.diligence,
            cleanliness: op.cleanliness,
          },
          create: {
            studentId: op.studentId,
            academicYearId: year.id,
            sickDays: op.sickDays,
            permissionDays: op.permissionDays,
            otherDays: op.otherDays,
            behavior: op.behavior,
            diligence: op.diligence,
            cleanliness: op.cleanliness,
          },
        });
      }

      // Hapus nilai lama untuk sel yang dikosongkan di Excel
      for (const [subjectId, studentIds] of writtenClearBySubject.entries()) {
        const res = await tx.writtenGrade.deleteMany({
          where: {
            academicYearId: year.id,
            subjectId,
            studentId: { in: studentIds },
          },
        });
        writtenCleared += res.count;
      }

      for (const [oralComponentId, studentIds] of oralClearByComponent.entries()) {
        const res = await tx.oralGrade.deleteMany({
          where: {
            academicYearId: year.id,
            oralComponentId,
            studentId: { in: studentIds },
          },
        });
        oralCleared += res.count;
      }
    },
    { timeout: 30000 }
  );

  return {
    writtenSaved: writtenOps.length,
    writtenCleared,
    oralSaved: oralOps.length,
    oralCleared,
    metaSaved: metaOps.length,
    matchedStudents: matchedStudentIds.size,
  };
}
