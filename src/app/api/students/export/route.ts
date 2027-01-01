import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { assertWaliClassroomAccess, requireApiAuth } from "@/lib/auth";

const HEADER_FILL = "FF065F46"; // emerald-800
const ZEBRA_FILL = "FFF8FAFC"; // slate-50
const BORDER_COLOR = "FFCBD5E1"; // slate-300

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: BORDER_COLOR } },
  left: { style: "thin", color: { argb: BORDER_COLOR } },
  bottom: { style: "thin", color: { argb: BORDER_COLOR } },
  right: { style: "thin", color: { argb: BORDER_COLOR } },
};

interface ExportStudentRow {
  classroomName: string;
  nis: string;
  fullNameLatin: string;
  fullNameArabic: string;
  gender: string;
  guardianName: string;
}

function sanitizeSheetName(name: string): string {
  const cleaned = name.replace(/[\\/*?:[\]]/g, " ").trim();
  return (cleaned || "Santri").slice(0, 31);
}

function populateSheet(
  ws: ExcelJS.Worksheet,
  title: string,
  rows: ExportStudentRow[]
) {
  ws.views = [{ state: "frozen", ySplit: 4 }];

  // Baris 1: Judul
  ws.mergeCells("A1:G1");
  const titleCell = ws.getCell("A1");
  titleCell.value = `DATA SANTRI — ${title.toUpperCase()}`;
  titleCell.font = {
    name: "Calibri",
    size: 13,
    bold: true,
    color: { argb: "FF0F172A" },
  };
  titleCell.alignment = { vertical: "middle", horizontal: "left" };
  ws.getRow(1).height = 24;

  // Baris 2: Subjudul
  ws.mergeCells("A2:G2");
  const subCell = ws.getCell("A2");
  subCell.value = `Pondok Pesantren Al Mustaqim • Total: ${rows.length} santri aktif`;
  subCell.font = {
    name: "Calibri",
    size: 10,
    italic: true,
    color: { argb: "FF475569" },
  };
  ws.getRow(2).height = 18;

  // Baris 4: Header tabel
  const headerRow = ws.getRow(4);
  headerRow.values = [
    "No",
    "Kelas",
    "NIS",
    "Nama Santri (Latin)",
    "الاسم الكامل (Nama Arab)",
    "L/P",
    "Orang Tua / Wali",
  ];
  headerRow.height = 26;
  headerRow.eachCell((cell, colNum) => {
    cell.font = {
      name: "Calibri",
      size: 11,
      bold: true,
      color: { argb: "FFFFFFFF" },
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: HEADER_FILL },
    };
    cell.alignment = {
      vertical: "middle",
      horizontal: colNum === 5 ? "right" : colNum === 4 || colNum === 7 ? "left" : "center",
    };
    cell.border = THIN_BORDER;
  });

  // Baris 5+: Data santri
  rows.forEach((st, idx) => {
    const r = ws.getRow(5 + idx);
    r.values = [
      idx + 1,
      st.classroomName,
      st.nis,
      st.fullNameLatin,
      st.fullNameArabic || st.fullNameLatin,
      st.gender,
      st.guardianName || "",
    ];
    r.height = 22;
    const isEven = idx % 2 === 1;

    r.eachCell({ includeEmpty: true }, (cell, colNum) => {
      if (colNum > 7) return;
      cell.font = {
        name: "Calibri",
        size: colNum === 5 ? 12 : 10.5,
        bold: colNum === 4 || colNum === 5,
        color: { argb: "FF0F172A" },
      };
      if (isEven) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: ZEBRA_FILL },
        };
      }
      if (colNum === 3) {
        cell.numFmt = "@";
      }
      cell.alignment = {
        vertical: "middle",
        horizontal:
          colNum === 5
            ? "right"
            : colNum === 4 || colNum === 7
              ? "left"
              : "center",
        readingOrder: colNum === 5 ? "rtl" : "ltr",
      };
      cell.border = THIN_BORDER;
    });
  });

  ws.getColumn(1).width = 6;
  ws.getColumn(2).width = 13;
  ws.getColumn(3).width = 16;
  ws.getColumn(4).width = 30;
  ws.getColumn(5).width = 32;
  ws.getColumn(6).width = 7;
  ws.getColumn(7).width = 24;
}

export async function GET(req: Request) {
  const auth = await requireApiAuth(["ADMIN", "WALI_KELAS"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const classroomId = searchParams.get("classroomId") || "";

  if (classroomId) {
    const denied = await assertWaliClassroomAccess(auth.user, classroomId);
    if (denied) return denied;
  }

  const classroomWhere: Record<string, unknown> = {};
  if (classroomId) {
    classroomWhere.id = classroomId;
  }
  if (auth.user.role === "WALI_KELAS") {
    classroomWhere.waliKelasId = auth.user.id;
  }

  const classrooms = await prisma.classroom.findMany({
    where: classroomWhere,
    include: {
      students: {
        where: { isActive: true },
        orderBy: { fullNameLatin: "asc" },
      },
    },
    orderBy: { name: "asc" },
  });

  if (classrooms.length === 0) {
    return NextResponse.json(
      { error: "Kelas tidak ditemukan" },
      { status: 404 }
    );
  }

  const wb = new ExcelJS.Workbook();
  wb.creator = "E-Rapor Pondok Pesantren Al Mustaqim";
  wb.created = new Date();

  const allRows: ExportStudentRow[] = classrooms.flatMap((c) =>
    c.students.map((s) => ({
      classroomName: c.name,
      nis: s.nis,
      fullNameLatin: s.fullNameLatin,
      fullNameArabic: s.fullNameArabic,
      gender: s.gender,
      guardianName: s.guardianName,
    }))
  );

  if (classrooms.length > 1) {
    const wsAll = wb.addWorksheet("Semua Kelas");
    populateSheet(wsAll, "Semua Kelas", allRows);

    for (const c of classrooms) {
      const ws = wb.addWorksheet(sanitizeSheetName(c.name));
      populateSheet(
        ws,
        c.name,
        c.students.map((s) => ({
          classroomName: c.name,
          nis: s.nis,
          fullNameLatin: s.fullNameLatin,
          fullNameArabic: s.fullNameArabic,
          gender: s.gender,
          guardianName: s.guardianName,
        }))
      );
    }
  } else {
    const cls = classrooms[0];
    const ws = wb.addWorksheet(sanitizeSheetName(cls.name));
    populateSheet(ws, cls.name, allRows);
  }

  const arrayBuffer = await wb.xlsx.writeBuffer();
  const safeName =
    classrooms.length === 1
      ? classrooms[0].name.replace(/[^a-zA-Z0-9_-]+/g, "_")
      : "Semua_Kelas";
  const filename = `Data_Santri_${safeName}.xlsx`;

  return new NextResponse(new Uint8Array(arrayBuffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
