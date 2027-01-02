import fs from "fs";
import path from "path";
import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  ITableCellBorders,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";
import { formatArabicClassLabel, formatDigits } from "./arabic-utils";
import type { StudentReportData } from "./report-data";

// F4 / Folio dimensions in twips (exact match to Rapot D2.docx: 210mm x 330mm)
const F4_WIDTH = 11907;
const F4_HEIGHT = 18711;
const PAGE_MARGIN = 720; // 0.5 inch = 12.7mm
const CONTENT_WIDTH = F4_WIDTH - PAGE_MARGIN * 2; // 10467 twips

const SOLID_BORDER = {
  style: BorderStyle.SINGLE,
  size: 6,
  color: "000000",
};

const ALL_BORDERS = {
  top: SOLID_BORDER,
  bottom: SOLID_BORDER,
  left: SOLID_BORDER,
  right: SOLID_BORDER,
};

const NO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
};

function arPara(
  text: string,
  opts?: {
    bold?: boolean;
    size?: number; // half-points (e.g. 22 = 11pt)
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spaceBefore?: number;
    spaceAfter?: number;
    underline?: boolean;
  }
): Paragraph {
  return new Paragraph({
    bidirectional: true,
    alignment: opts?.align ?? AlignmentType.CENTER,
    spacing: {
      before: opts?.spaceBefore ?? 20,
      after: opts?.spaceAfter ?? 20,
      line: 240,
    },
    children: [
      new TextRun({
        text,
        bold: opts?.bold ?? false,
        size: opts?.size ?? 20,
        font: {
          name: "Calibri",
          cs: "Calibri",
        },
        rightToLeft: true,
        underline: opts?.underline ? {} : undefined,
      }),
    ],
  });
}

function cell(
  children: Paragraph[],
  opts?: {
    width?: number;
    columnSpan?: number;
    rowSpan?: number;
    borders?: ITableCellBorders;
    shadingFill?: string;
    margins?: { top?: number; bottom?: number; left?: number; right?: number };
  }
): TableCell {
  return new TableCell({
    width: opts?.width
      ? { size: opts.width, type: WidthType.DXA }
      : undefined,
    columnSpan: opts?.columnSpan,
    rowSpan: opts?.rowSpan,
    verticalAlign: VerticalAlign.CENTER,
    borders: opts?.borders ?? ALL_BORDERS,
    shading: opts?.shadingFill ? { fill: opts.shadingFill } : undefined,
    margins: opts?.margins ?? { top: 35, bottom: 35, left: 60, right: 60 },
    children,
  });
}

function loadLogoBuffer(logoPath: string): Buffer | null {
  try {
    const cleanRel = logoPath.replace(/^\/+/, "");
    const absPath = path.join(process.cwd(), "public", cleanRel);
    if (fs.existsSync(absPath)) {
      return fs.readFileSync(absPath);
    }
  } catch {
    // ignore missing logo
  }
  return null;
}

export async function generateStudentReportDocx(
  data: StudentReportData
): Promise<Buffer> {
  const logoBuf = loadLogoBuffer(data.setting.logoPath);
  const digitStyle = data.setting.digitStyle;

  // 1. KOP RAPOR (Header 2 kolom RTL)
  const rightHeaderChildren: Paragraph[] = [];
  if (logoBuf) {
    rightHeaderChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 40 },
        children: [
          new ImageRun({
            data: logoBuf,
            transformation: { width: 68, height: 68 },
            type: "png",
          }),
        ],
      })
    );
  }
  rightHeaderChildren.push(
    arPara(data.setting.nameArabicLine1, {
      bold: true,
      size: 30,
      spaceBefore: 0,
      spaceAfter: 20,
    }),
    arPara(data.setting.nameArabicLine2, {
      bold: true,
      size: 30,
      spaceBefore: 0,
      spaceAfter: 20,
    })
  );

  const leftHeaderChildren: Paragraph[] = [
    arPara(data.setting.reportTitleArabic, {
      bold: true,
      size: 46,
      spaceBefore: 40,
      spaceAfter: 40,
    }),
    arPara(data.academicYear.semesterLabel, {
      bold: true,
      size: 28,
      underline: true,
      spaceBefore: 20,
      spaceAfter: 40,
    }),
    arPara(`العام الدراسي ${data.academicYear.yearLabelDisplay}`, {
      bold: true,
      size: 26,
      spaceBefore: 20,
      spaceAfter: 20,
    }),
  ];

  const headerTable = new Table({
    visuallyRightToLeft: true,
    layout: TableLayoutType.FIXED,
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          cell(rightHeaderChildren, {
            width: Math.floor(CONTENT_WIDTH * 0.5),
            borders: NO_BORDERS,
            margins: { top: 0, bottom: 20, left: 40, right: 40 },
          }),
          cell(leftHeaderChildren, {
            width: CONTENT_WIDTH - Math.floor(CONTENT_WIDTH * 0.5),
            borders: NO_BORDERS,
            margins: { top: 0, bottom: 20, left: 40, right: 40 },
          }),
        ],
      }),
    ],
  });

  // Garis pemisah ganda bawah kop
  const doubleLinePara = new Paragraph({
    spacing: { before: 20, after: 80 },
    border: {
      bottom: {
        style: BorderStyle.DOUBLE,
        size: 12,
        color: "000000",
      },
    },
    children: [],
  });

  // 2. IDENTITAS SANTRI
  const identityTable = new Table({
    visuallyRightToLeft: true,
    layout: TableLayoutType.FIXED,
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          cell(
            [
              arPara(`الإسم الكامل  :  ${data.student.fullNameArabic}`, {
                bold: true,
                size: 22,
                align: AlignmentType.RIGHT,
              }),
            ],
            {
              width: Math.floor(CONTENT_WIDTH * 0.65),
              borders: NO_BORDERS,
              margins: { top: 20, bottom: 60, left: 40, right: 40 },
            }
          ),
          cell(
            [
              arPara(
                `الفصل  :  ${formatArabicClassLabel(data.student.classroomArabicName, digitStyle)}`,
                {
                  bold: true,
                  size: 22,
                  align: AlignmentType.RIGHT,
                }
              ),
            ],
            {
              width: CONTENT_WIDTH - Math.floor(CONTENT_WIDTH * 0.65),
              borders: NO_BORDERS,
              margins: { top: 20, bottom: 60, left: 40, right: 40 },
            }
          ),
        ],
      }),
    ],
  });

  // 3. BAGIAN UJIAN LISAN (مواد الإمتحان الشفهي)
  const oralHeaderTable = new Table({
    visuallyRightToLeft: true,
    layout: TableLayoutType.FIXED,
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    rows: [
      new TableRow({
        children: [
          cell([arPara("مواد الإمتحان الشفهي", { bold: true, size: 22 })], {
            width: CONTENT_WIDTH,
            shadingFill: "F3F4F6",
          }),
        ],
      }),
    ],
  });

  const groupColW = 1500;
  const oralItemsTotalW = CONTENT_WIDTH - groupColW;

  const oralGroupTables: Table[] = data.oralGroups.map((group) => {
    const count = Math.max(group.items.length, 1);
    const eachW = Math.floor(oralItemsTotalW / count);
    const widths = group.items.map((_, idx) =>
      idx === count - 1 ? oralItemsTotalW - eachW * (count - 1) : eachW
    );

    return new Table({
      visuallyRightToLeft: true,
      layout: TableLayoutType.FIXED,
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      rows: [
        new TableRow({
          children: [
            cell([arPara(group.groupNameArabic, { bold: true, size: 20 })], {
              width: groupColW,
              rowSpan: 2,
            }),
            ...group.items.map((item, idx) =>
              cell([arPara(item.nameArabic, { size: 18 })], {
                width: widths[idx],
              })
            ),
          ],
        }),
        new TableRow({
          children: group.items.map((item, idx) =>
            cell([arPara(item.scoreDisplay || " ", { bold: true, size: 19 })], {
              width: widths[idx],
            })
          ),
        }),
      ],
    });
  });

  // 4. BAGIAN UJIAN TULIS (مواد الإمتحان التحريري) - Tabel 2 Kolom Berdampingan
  const halfW = Math.floor(CONTENT_WIDTH / 2); // 5233
  const rightHalfW = halfW;
  const leftHalfW = CONTENT_WIDTH - halfW; // 5234

  // Proporsi per sisi: الرقم (700) | المواد الدراسية (2033) | رقم (800) | كتابة (1700)
  const wNo = 700;
  const wSubj = 2033;
  const wNum = 800;
  const wWordR = rightHalfW - wNo - wSubj - wNum;
  const wWordL = leftHalfW - wNo - wSubj - wNum;

  const totalSubjects = data.writtenItems.length;
  // Total slot = jumlah mapel + 3 baris rekap di sisi kiri
  const rowsPerSide = Math.max(Math.ceil((totalSubjects + 3) / 2), 4);
  const rightItems = data.writtenItems.slice(0, rowsPerSide);
  const leftItems = data.writtenItems.slice(rowsPerSide);

  const writtenRows: TableRow[] = [
    // Judul blok ujian tulis
    new TableRow({
      children: [
        cell([arPara("مواد الإمتحان التحريري", { bold: true, size: 22 })], {
          width: CONTENT_WIDTH,
          columnSpan: 8,
          shadingFill: "F3F4F6",
        }),
      ],
    }),
    // Header tingkat 1
    new TableRow({
      children: [
        cell([arPara("الرقم", { bold: true, size: 17 })], {
          width: wNo,
          rowSpan: 2,
          margins: { top: 35, bottom: 35, left: 20, right: 20 },
        }),
        cell([arPara("المواد الدراسية", { bold: true, size: 19 })], {
          width: wSubj,
          rowSpan: 2,
        }),
        cell([arPara("الدرجة المكتسبة", { bold: true, size: 18 })], {
          width: wNum + wWordR,
          columnSpan: 2,
        }),
        cell([arPara("الرقم", { bold: true, size: 17 })], {
          width: wNo,
          rowSpan: 2,
          margins: { top: 35, bottom: 35, left: 20, right: 20 },
        }),
        cell([arPara("المواد الدراسية", { bold: true, size: 19 })], {
          width: wSubj,
          rowSpan: 2,
        }),
        cell([arPara("الدرجة المكتسبة", { bold: true, size: 18 })], {
          width: wNum + wWordL,
          columnSpan: 2,
        }),
      ],
    }),
    // Header tingkat 2 (رقم | كتابة)
    new TableRow({
      children: [
        cell([arPara("رقم", { bold: true, size: 18 })], { width: wNum }),
        cell([arPara("كتابة", { bold: true, size: 18 })], { width: wWordR }),
        cell([arPara("رقم", { bold: true, size: 18 })], { width: wNum }),
        cell([arPara("كتابة", { bold: true, size: 18 })], { width: wWordL }),
      ],
    }),
  ];

  // Baris isi mapel + 3 baris rekap di sisi kiri paling bawah
  const summaryStartRow = rowsPerSide - 3;

  for (let i = 0; i < rowsPerSide; i++) {
    const rItem = rightItems[i];
    const rowCells: TableCell[] = [];

    // Sisi Kanan
    if (rItem) {
      rowCells.push(
        cell([arPara(formatDigits(rItem.orderIndex, digitStyle), { size: 18 })], {
          width: wNo,
        }),
        cell(
          [
            arPara(rItem.nameArabic, {
              size: 18,
              align: AlignmentType.RIGHT,
            }),
          ],
          { width: wSubj }
        ),
        cell([arPara(rItem.scoreDisplay, { bold: true, size: 18 })], {
          width: wNum,
        }),
        cell([arPara(rItem.scoreWordsArabic, { size: 16 })], { width: wWordR })
      );
    } else {
      rowCells.push(
        cell([arPara("", { size: 18 })], { width: wNo }),
        cell([arPara("", { size: 18 })], { width: wSubj }),
        cell([arPara("", { size: 18 })], { width: wNum }),
        cell([arPara("", { size: 16 })], { width: wWordR })
      );
    }

    // Sisi Kiri (mapel lanjutan atau 3 baris rekap)
    if (i < summaryStartRow) {
      const lItem = leftItems[i];
      if (lItem) {
        rowCells.push(
          cell(
            [arPara(formatDigits(lItem.orderIndex, digitStyle), { size: 18 })],
            { width: wNo }
          ),
          cell(
            [
              arPara(lItem.nameArabic, {
                size: 18,
                align: AlignmentType.RIGHT,
              }),
            ],
            { width: wSubj }
          ),
          cell([arPara(lItem.scoreDisplay, { bold: true, size: 18 })], {
            width: wNum,
          }),
          cell([arPara(lItem.scoreWordsArabic, { size: 16 })], {
            width: wWordL,
          })
        );
      } else {
        rowCells.push(
          cell([arPara("", { size: 18 })], { width: wNo }),
          cell([arPara("", { size: 18 })], { width: wSubj }),
          cell([arPara("", { size: 18 })], { width: wNum }),
          cell([arPara("", { size: 16 })], { width: wWordL })
        );
      }
    } else if (i === summaryStartRow) {
      // Baris Total (النتائج الإجمالية)
      rowCells.push(
        cell(
          [
            arPara("النتائج الإجمالية", {
              bold: true,
              size: 18,
              align: AlignmentType.CENTER,
            }),
          ],
          { width: wNo + wSubj, columnSpan: 2 }
        ),
        cell(
          [
            arPara(`:  ${data.summary.totalDisplay}`, {
              bold: true,
              size: 18,
              align: AlignmentType.RIGHT,
            }),
          ],
          { width: wNum }
        ),
        cell([arPara(data.summary.totalWordsArabic, { size: 16 })], {
          width: wWordL,
        })
      );
    } else if (i === summaryStartRow + 1) {
      // Baris Rata-rata (المعدلة لجميع النتائج)
      rowCells.push(
        cell(
          [
            arPara("المعدلة لجميع النتائج", {
              bold: true,
              size: 18,
              align: AlignmentType.CENTER,
            }),
          ],
          { width: wNo + wSubj, columnSpan: 2 }
        ),
        cell(
          [
            arPara(`:  ${data.summary.averageDisplay}`, {
              bold: true,
              size: 18,
              align: AlignmentType.RIGHT,
            }),
          ],
          { width: wNum }
        ),
        cell([arPara(data.summary.averageWordsArabic, { size: 16 })], {
          width: wWordL,
        })
      );
    } else {
      // Baris Predikat (تقدير الدرجات)
      rowCells.push(
        cell(
          [
            arPara("تقدير الدرجات", {
              bold: true,
              size: 18,
              align: AlignmentType.CENTER,
            }),
          ],
          { width: wNo + wSubj, columnSpan: 2 }
        ),
        cell(
          [
            arPara(`:  ${data.summary.predicateArabic}`, {
              bold: true,
              size: 20,
              align: AlignmentType.RIGHT,
            }),
          ],
          { width: wNum + wWordL, columnSpan: 2 }
        )
      );
    }

    writtenRows.push(new TableRow({ children: rowCells }));
  }

  const writtenTable = new Table({
    visuallyRightToLeft: true,
    layout: TableLayoutType.FIXED,
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    rows: writtenRows,
  });

  // 5. BLOK KEHADIRAN & KEPRIBADIAN (sejajar dengan tabel Ujian Tulis; kolom nilai kepribadian di-merge)
  const metaLabelW = Math.floor((wNo + wSubj) / 2); // ~1366
  const metaKeyW = wNo + wSubj - metaLabelW; // ~1367
  const metaCol3R = Math.floor((rightHalfW - wNo - wSubj) / 2); // ~1250
  const metaCol4R = rightHalfW - wNo - wSubj - metaCol3R; // ~1250
  const metaValL = leftHalfW - wNo - wSubj; // ~2501 (merged 2 kolom nilai kepribadian)

  const metaTable = new Table({
    visuallyRightToLeft: true,
    layout: TableLayoutType.FIXED,
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    rows: [
      new TableRow({
        children: [
          cell([arPara("أيام الغيابة", { bold: true, size: 19 })], {
            width: metaLabelW,
            rowSpan: 3,
          }),
          cell([arPara("المرض", { size: 18 })], { width: metaKeyW }),
          cell(
            [
              arPara(`:  ${data.meta.sickDaysDisplay}`, {
                bold: true,
                size: 18,
                align: AlignmentType.RIGHT,
              }),
            ],
            { width: metaCol3R }
          ),
          cell([arPara("أيّام", { size: 18 })], { width: metaCol4R }),
          cell([arPara("تقييم الشخصيّة", { bold: true, size: 19 })], {
            width: metaLabelW,
            rowSpan: 3,
          }),
          cell([arPara("السلوك", { size: 18 })], { width: metaKeyW }),
          cell(
            [
              arPara(`:  ${data.meta.behavior}`, {
                bold: true,
                size: 18,
                align: AlignmentType.RIGHT,
              }),
            ],
            { width: metaValL }
          ),
        ],
      }),
      new TableRow({
        children: [
          cell([arPara("الإستئذان", { size: 18 })], { width: metaKeyW }),
          cell(
            [
              arPara(`:  ${data.meta.permissionDaysDisplay}`, {
                bold: true,
                size: 18,
                align: AlignmentType.RIGHT,
              }),
            ],
            { width: metaCol3R }
          ),
          cell([arPara("أيّام", { size: 18 })], { width: metaCol4R }),
          cell([arPara("المواظبة", { size: 18 })], { width: metaKeyW }),
          cell(
            [
              arPara(`:  ${data.meta.diligence}`, {
                bold: true,
                size: 18,
                align: AlignmentType.RIGHT,
              }),
            ],
            { width: metaValL }
          ),
        ],
      }),
      new TableRow({
        children: [
          cell([arPara("الآخر", { size: 18 })], { width: metaKeyW }),
          cell(
            [
              arPara(`:  ${data.meta.otherDaysDisplay}`, {
                bold: true,
                size: 18,
                align: AlignmentType.RIGHT,
              }),
            ],
            { width: metaCol3R }
          ),
          cell([arPara("أيّام", { size: 18 })], { width: metaCol4R }),
          cell([arPara("النظافة", { size: 18 })], { width: metaKeyW }),
          cell(
            [
              arPara(`:  ${data.meta.cleanliness}`, {
                bold: true,
                size: 18,
                align: AlignmentType.RIGHT,
              }),
            ],
            { width: metaValL }
          ),
        ],
      }),
    ],
  });

  // 6. FOOTER & 3 TANDA TANGAN (وليّ الفصل | وليّ الأمر + مدير المعهد di tengah bawah)
  const datePara = arPara(
    `${data.setting.cityArabic} : ${data.academicYear.issueDateDisplay}`,
    {
      size: 20,
      align: AlignmentType.RIGHT,
      spaceBefore: 120,
      spaceAfter: 10,
    }
  );

  const witnessPara = arPara("يشهد عليها:", {
    size: 20,
    align: AlignmentType.CENTER,
    spaceBefore: 10,
    spaceAfter: 30,
  });

  const waliKelasDisplay = data.student.waliKelasName
    ? `( ${data.student.waliKelasName} )`
    : "(                              )";
  // وليّ الأمر dikosongkan sesuai template terbaru
  const waliAmrDisplay = "(                              )";
  const mudirDisplay = data.setting.mudirName || "الأستاذ رملى";

  const signatureTable = new Table({
    visuallyRightToLeft: true,
    layout: TableLayoutType.FIXED,
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          cell(
            [
              arPara("وليّ الفصل", { bold: true, size: 21 }),
              arPara("", { size: 20, spaceBefore: 260 }),
              arPara(waliKelasDisplay, { bold: true, size: 20 }),
            ],
            {
              width: rightHalfW,
              borders: NO_BORDERS,
            }
          ),
          cell(
            [
              arPara(data.setting.waliLabelArabic, { bold: true, size: 21 }),
              arPara("", { size: 20, spaceBefore: 260 }),
              arPara(waliAmrDisplay, { bold: true, size: 20 }),
            ],
            {
              width: leftHalfW,
              borders: NO_BORDERS,
            }
          ),
        ],
      }),
    ],
  });

  const mudirTitlePara = arPara(data.setting.mudirLabelArabic, {
    bold: true,
    size: 21,
    align: AlignmentType.CENTER,
    spaceBefore: 60,
    spaceAfter: 20,
  });

  const mudirNamePara = arPara(mudirDisplay, {
    bold: true,
    size: 21,
    align: AlignmentType.CENTER,
    spaceBefore: 260,
    spaceAfter: 20,
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: F4_WIDTH,
              height: F4_HEIGHT,
            },
            margin: {
              top: PAGE_MARGIN,
              bottom: PAGE_MARGIN,
              left: PAGE_MARGIN,
              right: PAGE_MARGIN,
            },
          },
        },
        children: [
          headerTable,
          doubleLinePara,
          identityTable,
          oralHeaderTable,
          ...oralGroupTables,
          writtenTable,
          metaTable,
          datePara,
          witnessPara,
          signatureTable,
          mudirTitlePara,
          mudirNamePara,
        ],
      },
    ],
  });

  return Buffer.from(await Packer.toBuffer(doc));
}
