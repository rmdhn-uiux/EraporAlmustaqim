import { formatArabicClassLabel, formatDigits } from "@/lib/arabic-utils";
import type { StudentReportData } from "@/lib/report-data";

interface ReportSheetF4Props {
  data: StudentReportData;
}

export function ReportSheetF4({ data }: ReportSheetF4Props) {
  const digitStyle = data.setting.digitStyle;
  const totalSubjects = data.writtenItems.length;
  const rowsPerSide = Math.max(Math.ceil((totalSubjects + 3) / 2), 4);
  const rightItems = data.writtenItems.slice(0, rowsPerSide);
  const leftItems = data.writtenItems.slice(rowsPerSide);
  const summaryStartRow = rowsPerSide - 3;

  return (
    <div
      dir="rtl"
      className="f4-sheet shadow-lg border border-slate-200 text-black leading-snug"
    >
      {/* 1. KOP RAPOR */}
      <div className="grid grid-cols-2 items-center pb-2 border-b-[4px] border-double border-black">
        {/* Kanan: Logo & Nama Ma'had */}
        <div className="flex flex-col items-center text-center">
          <img
            src={data.setting.logoPath}
            alt="Logo Pondok"
            className="w-[74px] h-[74px] object-contain mb-1"
          />
          <div className="text-[22px] font-bold leading-tight">
            {data.setting.nameArabicLine1}
          </div>
          <div className="text-[22px] font-bold leading-tight">
            {data.setting.nameArabicLine2}
          </div>
        </div>

        {/* Kiri: Judul, Semester, Tahun Ajaran */}
        <div className="flex flex-col items-center text-center">
          <div className="text-[36px] font-bold leading-tight">
            {data.setting.reportTitleArabic}
          </div>
          <div className="text-[21px] font-bold border-b-2 border-black px-4 pb-0.5 mt-1">
            {data.academicYear.semesterLabel}
          </div>
          <div className="text-[20px] font-bold mt-1.5">
            العام الدراسي {data.academicYear.yearLabelDisplay}
          </div>
        </div>
      </div>

      {/* 2. IDENTITAS SANTRI */}
      <div className="grid grid-cols-12 py-2 text-[16.5px] font-bold">
        <div className="col-span-8 flex gap-2">
          <span>الإسم الكامل :</span>
          <span>{data.student.fullNameArabic}</span>
        </div>
        <div className="col-span-4 flex gap-2">
          <span>الفصل :</span>
          <span>
            {formatArabicClassLabel(data.student.classroomArabicName, digitStyle)}
          </span>
        </div>
      </div>

      {/* 3. UJIAN LISAN (مواد الإمتحان الشفهي) */}
      <div className="border border-black">
        <div className="bg-slate-100 text-center font-bold text-[16.5px] py-1 border-b border-black">
          مواد الإمتحان الشفهي
        </div>

        {data.oralGroups.map((group, gIdx) => (
          <table
            key={group.groupNameArabic + gIdx}
            className="w-full border-collapse table-fixed text-center text-[14.5px]"
          >
            <tbody>
              <tr>
                <td
                  rowSpan={2}
                  className="w-[15%] font-bold border-b border-l border-black py-1 px-1 text-[15.5px]"
                >
                  {group.groupNameArabic}
                </td>
                {group.items.map((item) => (
                  <td
                    key={item.id}
                    className="border-b border-l last:border-l-0 border-black py-1 px-1 font-medium"
                  >
                    {item.nameArabic}
                  </td>
                ))}
              </tr>
              <tr>
                {group.items.map((item) => (
                  <td
                    key={item.id}
                    className="border-b border-l last:border-l-0 border-black py-1 px-1 font-bold h-[26px]"
                  >
                    {item.scoreDisplay || "\u00A0"}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        ))}

        {/* 4. UJIAN TULIS (مواد الإمتحان التحريري) */}
        <div className="bg-slate-100 text-center font-bold text-[16.5px] py-1 border-b border-black">
          مواد الإمتحان التحريري
        </div>

        <table className="w-full border-collapse table-fixed text-[14px]">
          <thead>
            <tr className="text-center font-bold">
              <th
                rowSpan={2}
                className="w-[6%] border-b border-l border-black py-1"
              >
                الرقم
              </th>
              <th
                rowSpan={2}
                className="w-[20%] border-b border-l border-black py-1"
              >
                المواد الدراسية
              </th>
              <th
                colSpan={2}
                className="w-[24%] border-b border-l border-black py-0.5"
              >
                الدرجة المكتسبة
              </th>
              <th
                rowSpan={2}
                className="w-[6%] border-b border-l border-black py-1"
              >
                الرقم
              </th>
              <th
                rowSpan={2}
                className="w-[20%] border-b border-l border-black py-1"
              >
                المواد الدراسية
              </th>
              <th colSpan={2} className="w-[24%] border-b border-black py-0.5">
                الدرجة المكتسبة
              </th>
            </tr>
            <tr className="text-center font-bold">
              <th className="w-[8%] border-b border-l border-black py-0.5">
                رقم
              </th>
              <th className="w-[16%] border-b border-l border-black py-0.5">
                كتابة
              </th>
              <th className="w-[8%] border-b border-l border-black py-0.5">
                رقم
              </th>
              <th className="w-[16%] border-b border-black py-0.5">كتابة</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rowsPerSide }).map((_, i) => {
              const rItem = rightItems[i];
              const lItem = i < summaryStartRow ? leftItems[i] : null;
              return (
                <tr key={i} className="h-[25px]">
                  {/* Sisi Kanan */}
                  <td className="border-b border-l border-black text-center px-1">
                    {rItem ? formatDigits(rItem.orderIndex, digitStyle) : ""}
                  </td>
                  <td className="border-b border-l border-black text-right px-1.5 truncate">
                    {rItem ? rItem.nameArabic : ""}
                  </td>
                  <td className="border-b border-l border-black text-center font-bold px-1">
                    {rItem ? rItem.scoreDisplay : ""}
                  </td>
                  <td className="border-b border-l border-black text-center text-[12.5px] leading-tight px-1">
                    {rItem ? rItem.scoreWordsArabic : ""}
                  </td>

                  {/* Sisi Kiri */}
                  {i < summaryStartRow ? (
                    <>
                      <td className="border-b border-l border-black text-center px-1">
                        {lItem
                          ? formatDigits(lItem.orderIndex, digitStyle)
                          : ""}
                      </td>
                      <td className="border-b border-l border-black text-right px-1.5 truncate">
                        {lItem ? lItem.nameArabic : ""}
                      </td>
                      <td className="border-b border-l border-black text-center font-bold px-1">
                        {lItem ? lItem.scoreDisplay : ""}
                      </td>
                      <td className="border-b border-black text-center text-[12.5px] leading-tight px-1">
                        {lItem ? lItem.scoreWordsArabic : ""}
                      </td>
                    </>
                  ) : i === summaryStartRow ? (
                    <>
                      <td
                        colSpan={2}
                        className="border-b border-l border-black text-center font-bold px-1.5"
                      >
                        النتائج الإجمالية
                      </td>
                      <td className="border-b border-l border-black px-1.5 font-bold">
                        <div className="flex items-center justify-between">
                          <span>:</span>
                          <span className="flex-1 text-center">
                            {data.summary.totalDisplay}
                          </span>
                        </div>
                      </td>
                      <td className="border-b border-black text-center text-[12.5px] leading-tight px-1">
                        {data.summary.totalWordsArabic}
                      </td>
                    </>
                  ) : i === summaryStartRow + 1 ? (
                    <>
                      <td
                        colSpan={2}
                        className="border-b border-l border-black text-center font-bold px-1.5"
                      >
                        المعدلة لجميع النتائج
                      </td>
                      <td className="border-b border-l border-black px-1.5 font-bold">
                        <div className="flex items-center justify-between">
                          <span>:</span>
                          <span className="flex-1 text-center">
                            {data.summary.averageDisplay}
                          </span>
                        </div>
                      </td>
                      <td className="border-b border-black text-center text-[12.5px] leading-tight px-1">
                        {data.summary.averageWordsArabic}
                      </td>
                    </>
                  ) : (
                    <>
                      <td
                        colSpan={2}
                        className="border-b border-l border-black text-center font-bold px-1.5"
                      >
                        تقدير الدرجات
                      </td>
                      <td
                        colSpan={2}
                        className="border-b border-black font-bold text-[15.5px] px-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span>:</span>
                          <span className="flex-1 text-center">
                            {data.summary.predicateArabic}
                          </span>
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* 5. KEHADIRAN & KEPRIBADIAN (8 kolom sejajar dengan tabel Ujian Tulis) */}
        <table className="w-full border-collapse table-fixed text-[14.5px]">
          <tbody>
            <tr className="h-[26px]">
              <td
                rowSpan={3}
                className="w-[13%] border-l border-black text-center font-bold px-1"
              >
                أيام الغيابة
              </td>
              <td className="w-[13%] border-b border-l border-black text-center px-1.5">
                المرض
              </td>
              <td className="w-[12%] border-b border-l border-black px-1.5">
                <div className="flex items-center justify-between">
                  <span>:</span>
                  <span className="flex-1 text-center font-bold">
                    {data.meta.sickDaysDisplay}
                  </span>
                </div>
              </td>
              <td className="w-[12%] border-b border-l border-black text-center px-1">
                أيّام
              </td>
              <td
                rowSpan={3}
                className="w-[13%] border-l border-black text-center font-bold px-1"
              >
                تقييم الشخصيّة
              </td>
              <td className="w-[13%] border-b border-l border-black text-center px-1.5">
                السلوك
              </td>
              <td className="w-[24%] border-b border-black px-1.5 font-bold">
                <div className="flex items-center justify-between">
                  <span className="font-normal">:</span>
                  <span className="flex-1 text-center">
                    {data.meta.behavior}
                  </span>
                </div>
              </td>
            </tr>
            <tr className="h-[26px]">
              <td className="border-b border-l border-black text-center px-1.5">
                الإستئذان
              </td>
              <td className="border-b border-l border-black px-1.5">
                <div className="flex items-center justify-between">
                  <span>:</span>
                  <span className="flex-1 text-center font-bold">
                    {data.meta.permissionDaysDisplay}
                  </span>
                </div>
              </td>
              <td className="border-b border-l border-black text-center px-1">
                أيّام
              </td>
              <td className="border-b border-l border-black text-center px-1.5">
                المواظبة
              </td>
              <td className="border-b border-black px-1.5 font-bold">
                <div className="flex items-center justify-between">
                  <span className="font-normal">:</span>
                  <span className="flex-1 text-center">
                    {data.meta.diligence}
                  </span>
                </div>
              </td>
            </tr>
            <tr className="h-[26px]">
              <td className="border-l border-black text-center px-1.5">الآخر</td>
              <td className="border-l border-black px-1.5">
                <div className="flex items-center justify-between">
                  <span>:</span>
                  <span className="flex-1 text-center font-bold">
                    {data.meta.otherDaysDisplay}
                  </span>
                </div>
              </td>
              <td className="border-l border-black text-center px-1">أيّام</td>
              <td className="border-l border-black text-center px-1.5">
                النظافة
              </td>
              <td className="px-1.5 font-bold">
                <div className="flex items-center justify-between">
                  <span className="font-normal">:</span>
                  <span className="flex-1 text-center">
                    {data.meta.cleanliness}
                  </span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* 6. FOOTER & 3 TANDA TANGAN (وليّ الفصل | وليّ الأمر + مدير المعهد di tengah bawah) */}
      <div className="mt-2.5 text-[15px]">
        <div className="text-right">
          {data.setting.cityArabic} : {data.academicYear.issueDateDisplay}
        </div>
        <div className="text-center mt-0.5">يشهد عليها:</div>

        <div className="grid grid-cols-2 text-center mt-1">
          <div>
            <div className="font-bold">وليّ الفصل</div>
            <div className="mt-10 font-bold">
              ( {data.student.waliKelasName || "\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0"} )
            </div>
          </div>
          <div>
            <div className="font-bold">{data.setting.waliLabelArabic}</div>
            <div className="mt-10 font-bold">
              (&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;)
            </div>
          </div>
        </div>

        <div className="text-center mt-1">
          <div className="font-bold">{data.setting.mudirLabelArabic}</div>
          <div className="mt-10 font-bold">
            {data.setting.mudirName || "الأستاذ رملى"}
          </div>
        </div>
      </div>
    </div>
  );
}
