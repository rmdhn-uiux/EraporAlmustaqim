import fs from "fs";
import os from "os";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import { formatArabicClassLabel, formatDigits } from "./arabic-utils";
import type { StudentReportData } from "./report-data";

const execFileAsync = promisify(execFile);

const BROWSER_CANDIDATES = [
  process.env.PDF_BROWSER_PATH,
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
].filter((p): p is string => Boolean(p));

function findBrowserExecutable(): string {
  for (const p of BROWSER_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error(
    "Browser Edge/Chrome tidak ditemukan di komputer ini untuk membuat PDF."
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function loadLogoDataUri(logoPath: string): string {
  try {
    const cleanRel = logoPath.replace(/^\/+/, "");
    const absPath = path.join(process.cwd(), "public", cleanRel);
    if (fs.existsSync(absPath)) {
      const b64 = fs.readFileSync(absPath).toString("base64");
      return `data:image/png;base64,${b64}`;
    }
  } catch {
    // ignore missing logo
  }
  return "";
}

function renderSheetHtml(data: StudentReportData, logoDataUri: string): string {
  const digitStyle = data.setting.digitStyle;
  const totalSubjects = data.writtenItems.length;
  const rowsPerSide = Math.max(Math.ceil((totalSubjects + 3) / 2), 4);
  const rightItems = data.writtenItems.slice(0, rowsPerSide);
  const leftItems = data.writtenItems.slice(rowsPerSide);
  const summaryStartRow = rowsPerSide - 3;

  const oralTablesHtml = data.oralGroups
    .map((group) => {
      const headers = group.items
        .map((item) => `<td class="cell-oral-h">${escapeHtml(item.nameArabic)}</td>`)
        .join("");
      const scores = group.items
        .map(
          (item) =>
            `<td class="cell-oral-v">${escapeHtml(item.scoreDisplay) || "&nbsp;"}</td>`
        )
        .join("");
      return `
      <table class="tbl tbl-oral">
        <tbody>
          <tr>
            <td rowspan="2" class="cell-oral-group">${escapeHtml(group.groupNameArabic)}</td>
            ${headers}
          </tr>
          <tr>${scores}</tr>
        </tbody>
      </table>`;
    })
    .join("");

  let writtenRowsHtml = "";
  for (let i = 0; i < rowsPerSide; i++) {
    const r = rightItems[i];
    const l = i < summaryStartRow ? leftItems[i] : null;

    const rightCells = `
      <td class="c-center">${r ? escapeHtml(formatDigits(r.orderIndex, digitStyle)) : ""}</td>
      <td class="c-right">${r ? escapeHtml(r.nameArabic) : ""}</td>
      <td class="c-center bold">${r ? escapeHtml(r.scoreDisplay) : ""}</td>
      <td class="c-center c-words">${r ? escapeHtml(r.scoreWordsArabic) : ""}</td>
    `;

    let leftCells = "";
    if (i < summaryStartRow) {
      leftCells = `
        <td class="c-center">${l ? escapeHtml(formatDigits(l.orderIndex, digitStyle)) : ""}</td>
        <td class="c-right">${l ? escapeHtml(l.nameArabic) : ""}</td>
        <td class="c-center bold">${l ? escapeHtml(l.scoreDisplay) : ""}</td>
        <td class="c-center c-words no-bl">${l ? escapeHtml(l.scoreWordsArabic) : ""}</td>
      `;
    } else if (i === summaryStartRow) {
      leftCells = `
        <td colspan="2" class="c-center bold">النتائج الإجمالية</td>
        <td class="bold"><div class="colon-cell"><span>:</span><span class="colon-val">${escapeHtml(data.summary.totalDisplay)}</span></div></td>
        <td class="c-center c-words no-bl">${escapeHtml(data.summary.totalWordsArabic)}</td>
      `;
    } else if (i === summaryStartRow + 1) {
      leftCells = `
        <td colspan="2" class="c-center bold">المعدلة لجميع النتائج</td>
        <td class="bold"><div class="colon-cell"><span>:</span><span class="colon-val">${escapeHtml(data.summary.averageDisplay)}</span></div></td>
        <td class="c-center c-words no-bl">${escapeHtml(data.summary.averageWordsArabic)}</td>
      `;
    } else {
      leftCells = `
        <td colspan="2" class="c-center bold">تقدير الدرجات</td>
        <td colspan="2" class="bold c-pred no-bl"><div class="colon-cell"><span>:</span><span class="colon-val">${escapeHtml(data.summary.predicateArabic)}</span></div></td>
      `;
    }

    writtenRowsHtml += `<tr class="row-written">${rightCells}${leftCells}</tr>`;
  }

  const waliDisplay = data.student.waliKelasName
    ? `( ${escapeHtml(data.student.waliKelasName)} )`
    : "(&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;)";

  return `
  <section class="f4-page" dir="rtl">
    <div class="kop">
      <div class="kop-col">
        ${logoDataUri ? `<img src="${logoDataUri}" class="logo" alt="Logo" />` : ""}
        <div class="mahad-name">${escapeHtml(data.setting.nameArabicLine1)}</div>
        <div class="mahad-name">${escapeHtml(data.setting.nameArabicLine2)}</div>
      </div>
      <div class="kop-col">
        <div class="report-title">${escapeHtml(data.setting.reportTitleArabic)}</div>
        <div class="semester">${escapeHtml(data.academicYear.semesterLabel)}</div>
        <div class="year">العام الدراسي ${escapeHtml(data.academicYear.yearLabelDisplay)}</div>
      </div>
    </div>

    <div class="identity">
      <div class="id-name"><span>الإسم الكامل :</span> <span>${escapeHtml(data.student.fullNameArabic)}</span></div>
      <div class="id-class"><span>الفصل :</span> <span>${escapeHtml(formatArabicClassLabel(data.student.classroomArabicName, digitStyle))}</span></div>
    </div>

    <div class="main-box">
      <div class="sec-title">مواد الإمتحان الشفهي</div>
      ${oralTablesHtml}

      <div class="sec-title">مواد الإمتحان التحريري</div>
      <table class="tbl tbl-written">
        <thead>
          <tr>
            <th rowspan="2" style="width:6%">الرقم</th>
            <th rowspan="2" style="width:20%">المواد الدراسية</th>
            <th colspan="2" style="width:24%">الدرجة المكتسبة</th>
            <th rowspan="2" style="width:6%">الرقم</th>
            <th rowspan="2" style="width:20%">المواد الدراسية</th>
            <th colspan="2" style="width:24%" class="no-bl">الدرجة المكتسبة</th>
          </tr>
          <tr>
            <th style="width:8%">رقم</th>
            <th style="width:16%">كتابة</th>
            <th style="width:8%">رقم</th>
            <th style="width:16%" class="no-bl">كتابة</th>
          </tr>
        </thead>
        <tbody>${writtenRowsHtml}</tbody>
      </table>

      <table class="tbl tbl-meta">
        <tbody>
          <tr>
            <td rowspan="3" style="width:13%" class="c-center bold no-bb">أيام الغيابة</td>
            <td style="width:13%" class="c-center">المرض</td>
            <td style="width:12%"><div class="colon-cell"><span>:</span><span class="colon-val bold">${escapeHtml(data.meta.sickDaysDisplay)}</span></div></td>
            <td style="width:12%" class="c-center">أيّام</td>
            <td rowspan="3" style="width:13%" class="c-center bold no-bb">تقييم الشخصيّة</td>
            <td style="width:13%" class="c-center">السلوك</td>
            <td style="width:24%" class="no-bl"><div class="colon-cell"><span>:</span><span class="colon-val bold">${escapeHtml(data.meta.behavior)}</span></div></td>
          </tr>
          <tr>
            <td class="c-center">الإستئذان</td>
            <td><div class="colon-cell"><span>:</span><span class="colon-val bold">${escapeHtml(data.meta.permissionDaysDisplay)}</span></div></td>
            <td class="c-center">أيّام</td>
            <td class="c-center">المواظبة</td>
            <td class="no-bl"><div class="colon-cell"><span>:</span><span class="colon-val bold">${escapeHtml(data.meta.diligence)}</span></div></td>
          </tr>
          <tr>
            <td class="c-center no-bb">الآخر</td>
            <td class="no-bb"><div class="colon-cell"><span>:</span><span class="colon-val bold">${escapeHtml(data.meta.otherDaysDisplay)}</span></div></td>
            <td class="c-center no-bb">أيّام</td>
            <td class="c-center no-bb">النظافة</td>
            <td class="no-bb no-bl"><div class="colon-cell"><span>:</span><span class="colon-val bold">${escapeHtml(data.meta.cleanliness)}</span></div></td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="footer">
      <div class="date-line">${escapeHtml(data.setting.cityArabic)} : ${escapeHtml(data.academicYear.issueDateDisplay)}</div>
      <div class="witness">يشهد عليها:</div>
      <div class="sig-row">
        <div class="sig-col">
          <div class="bold">وليّ الفصل</div>
          <div class="sig-name bold">${waliDisplay}</div>
        </div>
        <div class="sig-col">
          <div class="bold">${escapeHtml(data.setting.waliLabelArabic)}</div>
          <div class="sig-name bold">(&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;)</div>
        </div>
      </div>
      <div class="sig-center">
        <div class="bold">${escapeHtml(data.setting.mudirLabelArabic)}</div>
        <div class="sig-name bold">${escapeHtml(data.setting.mudirName || "الأستاذ رملى")}</div>
      </div>
    </div>
  </section>`;
}

function buildFullHtmlDocument(reports: StudentReportData[]): string {
  const logoDataUri =
    reports.length > 0 ? loadLogoDataUri(reports[0].setting.logoPath) : "";
  const pages = reports.map((r) => renderSheetHtml(r, logoDataUri)).join("\n");

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<style>
  @page {
    size: 210mm 330mm;
    margin: 12.7mm;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: #fff;
    color: #000;
    font-family: "Calibri", "Carlito", "Segoe UI", sans-serif;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .f4-page {
    width: 100%;
    page-break-after: always;
    break-after: page;
  }
  .f4-page:last-child {
    page-break-after: auto;
    break-after: auto;
  }
  .bold { font-weight: 700; }
  .kop {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: center;
    padding-bottom: 8px;
    border-bottom: 4px double #000;
  }
  .kop-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  .logo {
    width: 74px;
    height: 74px;
    object-fit: contain;
    margin-bottom: 4px;
  }
  .mahad-name { font-size: 22px; font-weight: 700; line-height: 1.2; }
  .report-title { font-size: 36px; font-weight: 700; line-height: 1.15; }
  .semester {
    font-size: 21px;
    font-weight: 700;
    border-bottom: 2px solid #000;
    padding: 0 16px 2px;
    margin-top: 4px;
  }
  .year { font-size: 20px; font-weight: 700; margin-top: 6px; }
  .identity {
    display: flex;
    justify-content: space-between;
    padding: 8px 2px;
    font-size: 16.5px;
    font-weight: 700;
  }
  .id-name { width: 66%; }
  .id-class { width: 34%; }
  .main-box { border: 1px solid #000; }
  .sec-title {
    background: #f1f5f9;
    text-align: center;
    font-weight: 700;
    font-size: 16.5px;
    padding: 4px 0;
    border-bottom: 1px solid #000;
  }
  .tbl {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }
  .tbl th, .tbl td {
    border-bottom: 1px solid #000;
    border-left: 1px solid #000;
    padding: 2px 4px;
  }
  .tbl th:last-child, .tbl td:last-child, .no-bl { border-left: none !important; }
  .no-bb { border-bottom: none !important; }
  .tbl-oral { text-align: center; font-size: 14.5px; }
  .cell-oral-group { width: 15%; font-weight: 700; font-size: 15.5px; }
  .cell-oral-h { font-weight: 500; }
  .cell-oral-v { font-weight: 700; height: 26px; }
  .tbl-written { font-size: 14px; }
  .tbl-written th { text-align: center; font-weight: 700; padding: 3px 2px; }
  .row-written { height: 25px; }
  .c-center { text-align: center; }
  .c-right { text-align: right; padding-right: 6px !important; }
  .c-words { font-size: 12.5px; line-height: 1.15; }
  .c-pred { font-size: 15.5px; }
  .colon-cell { display: flex; align-items: center; justify-content: space-between; padding: 0 2px; }
  .colon-val { flex: 1; text-align: center; }
  .tbl-meta { font-size: 14.5px; }
  .tbl-meta tr { height: 26px; }
  .footer { margin-top: 10px; font-size: 15px; }
  .date-line { text-align: right; }
  .witness { text-align: center; margin-top: 2px; }
  .sig-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    text-align: center;
    margin-top: 4px;
  }
  .sig-center { text-align: center; margin-top: 4px; }
  .sig-name { margin-top: 40px; }
</style>
</head>
<body>
${pages}
</body>
</html>`;
}

export async function generateReportsPdfBuffer(
  reports: StudentReportData[]
): Promise<Buffer> {
  if (reports.length === 0) {
    throw new Error("Tidak ada data rapor untuk dibuatkan PDF.");
  }

  const browserPath = findBrowserExecutable();
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const tmpDir = os.tmpdir();
  const htmlPath = path.join(tmpDir, `erapor-${stamp}.html`);
  const pdfPath = path.join(tmpDir, `erapor-${stamp}.pdf`);
  const profileDir = path.join(tmpDir, `erapor-profile-${stamp}`);

  try {
    fs.writeFileSync(htmlPath, buildFullHtmlDocument(reports), "utf8");
    const fileUrl = `file:///${htmlPath.replace(/\\/g, "/")}`;

    await execFileAsync(
      browserPath,
      [
        "--headless=new",
        "--disable-gpu",
        "--disable-dev-shm-usage",
        "--no-sandbox",
        "--no-first-run",
        "--no-default-browser-check",
        `--user-data-dir=${profileDir}`,
        "--no-pdf-header-footer",
        `--print-to-pdf=${pdfPath}`,
        fileUrl,
      ],
      { timeout: 60000 }
    );

    if (!fs.existsSync(pdfPath)) {
      throw new Error("File PDF gagal dibuat oleh browser headless.");
    }
    return fs.readFileSync(pdfPath);
  } finally {
    try {
      if (fs.existsSync(htmlPath)) fs.unlinkSync(htmlPath);
    } catch {
      // ignore cleanup error
    }
    try {
      if (fs.existsSync(pdfPath)) fs.unlinkSync(pdfPath);
    } catch {
      // ignore cleanup error
    }
    try {
      if (fs.existsSync(profileDir)) {
        fs.rmSync(profileDir, { recursive: true, force: true });
      }
    } catch {
      // ignore cleanup error
    }
  }
}
