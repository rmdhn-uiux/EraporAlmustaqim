import { prisma } from "./prisma";
import {
  calculateGradeSummary,
  formatDigits,
  numberToArabicWords,
  parsePredicates,
} from "./arabic-utils";

export interface OralGroupReport {
  groupNameArabic: string;
  items: Array<{
    id: string;
    nameArabic: string;
    scoreValue: string;
    scoreDisplay: string;
  }>;
}

export interface WrittenItemReport {
  orderIndex: number;
  subjectId: string;
  nameArabic: string;
  nameLatin: string;
  score: number | null;
  scoreDisplay: string;
  scoreWordsArabic: string;
}

export interface StudentReportData {
  setting: {
    nameArabicLine1: string;
    nameArabicLine2: string;
    nameLatin: string;
    reportTitleArabic: string;
    logoPath: string;
    cityArabic: string;
    mudirLabelArabic: string;
    mudirName: string;
    waliLabelArabic: string;
    digitStyle: string;
    calculationMode: string;
  };
  academicYear: {
    id: string;
    yearLabel: string;
    yearLabelDisplay: string;
    semesterLabel: string;
    issueDateArabic: string;
    issueDateDisplay: string;
  };
  student: {
    id: string;
    nis: string;
    fullNameLatin: string;
    fullNameArabic: string;
    guardianName: string;
    waliKelasName: string;
    classroomName: string;
    classroomArabicName: string;
  };
  oralGroups: OralGroupReport[];
  writtenItems: WrittenItemReport[];
  summary: {
    total: number | null;
    totalDisplay: string;
    totalWordsArabic: string;
    average: number | null;
    averageDisplay: string;
    averageWordsArabic: string;
    predicateArabic: string;
    predicateLatin: string;
  };
  meta: {
    sickDays: number;
    sickDaysDisplay: string;
    permissionDays: number;
    permissionDaysDisplay: string;
    otherDays: number;
    otherDaysDisplay: string;
    behavior: string;
    diligence: string;
    cleanliness: string;
  };
}

export async function getStudentReportData(
  studentId: string,
  academicYearId?: string
): Promise<StudentReportData | null> {
  const [setting, student] = await Promise.all([
    prisma.schoolSetting.findUnique({ where: { id: 1 } }),
    prisma.student.findUnique({
      where: { id: studentId },
      include: {
        classroom: {
          include: {
            waliKelas: { select: { fullName: true, arabicName: true } },
            subjects: { orderBy: { orderIndex: "asc" } },
            oralComponents: {
              orderBy: [{ groupOrder: "asc" }, { orderIndex: "asc" }],
            },
          },
        },
      },
    }),
  ]);

  if (!student) return null;

  const year = academicYearId
    ? await prisma.academicYear.findUnique({ where: { id: academicYearId } })
    : await prisma.academicYear.findFirst({
        where: { isActive: true },
        orderBy: { createdAt: "desc" },
      });

  if (!year) return null;

  const [writtenGrades, oralGrades, meta] = await Promise.all([
    prisma.writtenGrade.findMany({
      where: { studentId: student.id, academicYearId: year.id },
    }),
    prisma.oralGrade.findMany({
      where: { studentId: student.id, academicYearId: year.id },
    }),
    prisma.studentReportMeta.findUnique({
      where: {
        studentId_academicYearId: {
          studentId: student.id,
          academicYearId: year.id,
        },
      },
    }),
  ]);

  const digitStyle = setting?.digitStyle ?? "LATIN";
  const calculationMode = setting?.calculationMode ?? "WRITTEN_ONLY";
  const predicates = parsePredicates(setting?.predicatesJson);

  const writtenMap = new Map(writtenGrades.map((g) => [g.subjectId, g.score]));
  const oralMap = new Map(
    oralGrades.map((g) => [g.oralComponentId, g.scoreValue])
  );

  // Kelompokkan komponen lisan sesuai groupOrder
  const oralGroupMap = new Map<string, OralGroupReport>();
  for (const comp of student.classroom.oralComponents) {
    if (!oralGroupMap.has(comp.groupNameArabic)) {
      oralGroupMap.set(comp.groupNameArabic, {
        groupNameArabic: comp.groupNameArabic,
        items: [],
      });
    }
    const rawVal = oralMap.get(comp.id) ?? "";
    const parsedOral = rawVal.trim() !== "" ? Number(rawVal.replace(",", ".")) : NaN;
    const cleanOral =
      !Number.isNaN(parsedOral) && Number.isFinite(parsedOral)
        ? String(Math.round(parsedOral))
        : rawVal;
    oralGroupMap.get(comp.groupNameArabic)!.items.push({
      id: comp.id,
      nameArabic: comp.nameArabic,
      scoreValue: cleanOral,
      scoreDisplay: formatDigits(cleanOral, digitStyle),
    });
  }

  const writtenItems: WrittenItemReport[] = student.classroom.subjects.map(
    (subj, idx) => {
      const rawScore = writtenMap.get(subj.id) ?? null;
      const score = rawScore !== null ? Math.round(rawScore) : null;
      return {
        orderIndex: idx + 1,
        subjectId: subj.id,
        nameArabic: subj.nameArabic,
        nameLatin: subj.nameLatin,
        score,
        scoreDisplay: score !== null ? formatDigits(score, digitStyle) : "",
        scoreWordsArabic: score !== null ? numberToArabicWords(score) : "",
      };
    }
  );

  const calc = calculateGradeSummary(
    writtenItems.map((w) => w.score),
    Array.from(oralGroupMap.values()).flatMap((g) =>
      g.items.map((i) => i.scoreValue)
    ),
    calculationMode,
    predicates
  );

  return {
    setting: {
      nameArabicLine1: setting?.nameArabicLine1 ?? "معهد التربية الإسلامية",
      nameArabicLine2: setting?.nameArabicLine2 ?? "المستقيم",
      nameLatin: setting?.nameLatin ?? "Pondok Pesantren Al Mustaqim",
      reportTitleArabic: setting?.reportTitleArabic ?? "كشف الدرجات",
      logoPath: setting?.logoPath ?? "/images/logo-pondok.png",
      cityArabic: setting?.cityArabic ?? "تحريرا بتانجيرانج الجنوبي",
      mudirLabelArabic: setting?.mudirLabelArabic ?? "مدير المعهد",
      mudirName: setting?.mudirName ?? "",
      waliLabelArabic: setting?.waliLabelArabic ?? "وليّ الأمر",
      digitStyle,
      calculationMode,
    },
    academicYear: {
      id: year.id,
      yearLabel: year.yearLabel,
      yearLabelDisplay: formatDigits(year.yearLabel, digitStyle),
      semesterLabel: year.semesterLabel,
      issueDateArabic: year.issueDateArabic,
      issueDateDisplay: formatDigits(year.issueDateArabic, digitStyle),
    },
    student: {
      id: student.id,
      nis: student.nis,
      fullNameLatin: student.fullNameLatin,
      fullNameArabic: student.fullNameArabic,
      guardianName: student.guardianName,
      waliKelasName:
        student.classroom.waliKelas?.arabicName ||
        student.classroom.waliKelas?.fullName ||
        "",
      classroomName: student.classroom.name,
      classroomArabicName: student.classroom.arabicName,
    },
    oralGroups: Array.from(oralGroupMap.values()),
    writtenItems,
    summary: {
      total: calc.total,
      totalDisplay:
        calc.total !== null ? formatDigits(calc.total, digitStyle) : "",
      totalWordsArabic:
        calc.total !== null ? numberToArabicWords(calc.total) : "",
      average: calc.average,
      averageDisplay:
        calc.average !== null ? formatDigits(calc.average, digitStyle) : "",
      averageWordsArabic:
        calc.average !== null ? numberToArabicWords(calc.average) : "",
      predicateArabic: calc.predicateArabic,
      predicateLatin: calc.predicateLatin,
    },
    meta: {
      sickDays: meta?.sickDays ?? 0,
      sickDaysDisplay: formatDigits(meta?.sickDays ?? 0, digitStyle),
      permissionDays: meta?.permissionDays ?? 0,
      permissionDaysDisplay: formatDigits(meta?.permissionDays ?? 0, digitStyle),
      otherDays: meta?.otherDays ?? 0,
      otherDaysDisplay: formatDigits(meta?.otherDays ?? 0, digitStyle),
      behavior: meta?.behavior ?? "",
      diligence: meta?.diligence ?? "",
      cleanliness: meta?.cleanliness ?? "",
    },
  };
}

export async function getClassroomReportsData(
  classroomId: string,
  academicYearId?: string
): Promise<StudentReportData[]> {
  const students = await prisma.student.findMany({
    where: { classroomId, isActive: true },
    orderBy: [{ fullNameLatin: "asc" }],
    select: { id: true },
  });

  const reports = await Promise.all(
    students.map((s) => getStudentReportData(s.id, academicYearId))
  );
  return reports.filter((r): r is StudentReportData => r !== null);
}
