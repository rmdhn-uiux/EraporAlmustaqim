import type { Prisma } from "@prisma/client";

/**
 * Memigrasikan nilai tulis & lisan tahun ajaran aktif saat santri dipindahkan ke kelas lain.
 * Pencocokan dilakukan berdasarkan nama Arab mapel/komponen lisan agar mapel spesifik kelas
 * (mis. Kelas 3 #27 بلوغ المرام vs kelas lain #27 الحديث) tidak tertukar.
 */
export async function migrateStudentGradesToClassroom(
  tx: Prisma.TransactionClient,
  studentIds: string[],
  targetClassroomId: string
): Promise<void> {
  if (studentIds.length === 0) return;

  const activeYear = await tx.academicYear.findFirst({
    where: { isActive: true },
    select: { id: true },
  });
  if (!activeYear) return;

  const [targetSubjects, targetOrals, existingWritten, existingOral] =
    await Promise.all([
      tx.subject.findMany({
        where: { classroomId: targetClassroomId },
        select: { id: true, nameArabic: true },
      }),
      tx.oralComponent.findMany({
        where: { classroomId: targetClassroomId },
        select: { id: true, groupNameArabic: true, nameArabic: true },
      }),
      tx.writtenGrade.findMany({
        where: {
          studentId: { in: studentIds },
          academicYearId: activeYear.id,
          subject: { classroomId: { not: targetClassroomId } },
        },
        include: {
          subject: { select: { nameArabic: true } },
        },
      }),
      tx.oralGrade.findMany({
        where: {
          studentId: { in: studentIds },
          academicYearId: activeYear.id,
          oralComponent: { classroomId: { not: targetClassroomId } },
        },
        include: {
          oralComponent: {
            select: { groupNameArabic: true, nameArabic: true },
          },
        },
      }),
    ]);

  const targetSubjectByArabic = new Map(
    targetSubjects.map((s) => [s.nameArabic.trim(), s.id])
  );
  const targetOralByKey = new Map(
    targetOrals.map((o) => [
      `${o.groupNameArabic.trim()}||${o.nameArabic.trim()}`,
      o.id,
    ])
  );

  for (const g of existingWritten) {
    const newSubjectId = targetSubjectByArabic.get(g.subject.nameArabic.trim());
    if (newSubjectId) {
      await tx.writtenGrade.upsert({
        where: {
          studentId_subjectId_academicYearId: {
            studentId: g.studentId,
            subjectId: newSubjectId,
            academicYearId: activeYear.id,
          },
        },
        update: { score: g.score },
        create: {
          studentId: g.studentId,
          subjectId: newSubjectId,
          academicYearId: activeYear.id,
          score: g.score,
        },
      });
    }
  }
  if (existingWritten.length > 0) {
    await tx.writtenGrade.deleteMany({
      where: { id: { in: existingWritten.map((g) => g.id) } },
    });
  }

  for (const g of existingOral) {
    const key = `${g.oralComponent.groupNameArabic.trim()}||${g.oralComponent.nameArabic.trim()}`;
    const newOralId = targetOralByKey.get(key);
    if (newOralId) {
      await tx.oralGrade.upsert({
        where: {
          studentId_oralComponentId_academicYearId: {
            studentId: g.studentId,
            oralComponentId: newOralId,
            academicYearId: activeYear.id,
          },
        },
        update: { scoreValue: g.scoreValue },
        create: {
          studentId: g.studentId,
          oralComponentId: newOralId,
          academicYearId: activeYear.id,
          scoreValue: g.scoreValue,
        },
      });
    }
  }
  if (existingOral.length > 0) {
    await tx.oralGrade.deleteMany({
      where: { id: { in: existingOral.map((g) => g.id) } },
    });
  }
}
