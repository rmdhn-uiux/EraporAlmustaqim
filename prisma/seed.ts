import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  DEFAULT_D2_ORAL_COMPONENTS,
  DEFAULT_D2_WRITTEN_SUBJECTS,
} from "../src/lib/default-curriculum";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database E-Rapor Pondok Pesantren Al Mustaqim...");

  // 1. Pengaturan Pondok
  await prisma.schoolSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      nameArabicLine1: "معهد التربية الإسلامية",
      nameArabicLine2: "المستقيم",
      nameLatin: "Pondok Pesantren Al Mustaqim",
      reportTitleArabic: "كشف الدرجات",
      logoPath: "/images/logo-pondok.png",
      cityArabic: "تحريرا بتانجيرانج الجنوبي",
      mudirLabelArabic: "مدير المعهد",
      mudirName: "الأستاذ الحاج أحمد المستقيم",
      waliLabelArabic: "وليّ الأمر",
      digitStyle: "LATIN",
      calculationMode: "WRITTEN_ONLY",
    },
  });

  // 2. Tahun Ajaran & Semester Aktif
  let academicYear = await prisma.academicYear.findFirst({
    where: { isActive: true },
  });
  if (!academicYear) {
    academicYear = await prisma.academicYear.create({
      data: {
        yearLabel: "2026 - 2027 م",
        semesterLabel: "الفصل الدراسي الأوّل",
        issueDateArabic: "20 ديسمبر 2026 م",
        isActive: true,
      },
    });
  }

  // 3. Akun Pengguna (Admin, Wali Kelas, Guru Mapel)
  const adminHash = await bcrypt.hash("admin123", 10);
  const waliHash = await bcrypt.hash("wali123", 10);
  const guruHash = await bcrypt.hash("guru123", 10);

  await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      passwordHash: adminHash,
      fullName: "Admin TU Al Mustaqim",
      role: "ADMIN",
    },
  });

  const waliUser = await prisma.user.upsert({
    where: { username: "wali_d2" },
    update: {},
    create: {
      username: "wali_d2",
      passwordHash: waliHash,
      fullName: "Ustadz Muhammad Fauzi (Wali Kelas D2)",
      role: "WALI_KELAS",
    },
  });

  const guruUser = await prisma.user.upsert({
    where: { username: "guru1" },
    update: {},
    create: {
      username: "guru1",
      passwordHash: guruHash,
      fullName: "Ustadz Abdurrahman (Guru Mapel)",
      role: "GURU_MAPEL",
    },
  });

  // 4. Kelas D2 + Kurikulum Default 29 Mapel & 12 Komponen Lisan
  let classroom = await prisma.classroom.findUnique({ where: { name: "D2" } });
  if (!classroom) {
    classroom = await prisma.classroom.create({
      data: {
        name: "D2",
        arabicName: "D2",
        waliKelasId: waliUser.id,
      },
    });

    for (const s of DEFAULT_D2_WRITTEN_SUBJECTS) {
      await prisma.subject.create({
        data: {
          classroomId: classroom.id,
          orderIndex: s.orderIndex,
          nameArabic: s.nameArabic,
          nameLatin: s.nameLatin,
          teacherId: s.orderIndex <= 10 ? guruUser.id : waliUser.id,
        },
      });
    }

    for (const o of DEFAULT_D2_ORAL_COMPONENTS) {
      await prisma.oralComponent.create({
        data: {
          classroomId: classroom.id,
          groupNameArabic: o.groupNameArabic,
          groupOrder: o.groupOrder,
          nameArabic: o.nameArabic,
          orderIndex: o.orderIndex,
          teacherId: guruUser.id,
        },
      });
    }
  }

  // 4b. Seed Kelas 1 - 6 jika belum ada
  const classes1to6 = [
    { name: "Kelas 1", arabicName: "١" },
    { name: "Kelas 2", arabicName: "٢" },
    { name: "Kelas 3", arabicName: "٣" },
    { name: "Kelas 4", arabicName: "٤" },
    { name: "Kelas 5", arabicName: "٥" },
    { name: "Kelas 6", arabicName: "٦" },
  ];

  for (const preset of classes1to6) {
    const existing = await prisma.classroom.findUnique({
      where: { name: preset.name },
    });
    if (!existing) {
      const cls = await prisma.classroom.create({
        data: {
          name: preset.name,
          arabicName: preset.arabicName,
        },
      });
      await prisma.subject.createMany({
        data: DEFAULT_D2_WRITTEN_SUBJECTS.map((s) => ({
          classroomId: cls.id,
          orderIndex: s.orderIndex,
          nameArabic: s.nameArabic,
          nameLatin: s.nameLatin,
        })),
      });
      await prisma.oralComponent.createMany({
        data: DEFAULT_D2_ORAL_COMPONENTS.map((o) => ({
          classroomId: cls.id,
          groupNameArabic: o.groupNameArabic,
          groupOrder: o.groupOrder,
          nameArabic: o.nameArabic,
          orderIndex: o.orderIndex,
        })),
      });
    }
  }

  // 5. Santri Contoh + Nilai Lengkap (untuk demo & verifikasi langsung)
  const sampleStudents = [
    {
      nis: "2026001",
      fullNameLatin: "Muhammad Fatih Al-Ghazali",
      fullNameArabic: "محمد فاتح الغزالي",
      gender: "L",
      guardianName: "H. Abdullah",
      baseScore: 88,
      sick: 1,
      perm: 0,
      other: 0,
      behavior: "ممتاز",
      diligence: "جيد جداً",
      cleanliness: "ممتاز",
    },
    {
      nis: "2026002",
      fullNameLatin: "Ahmad Zaki Mubarok",
      fullNameArabic: "أحمد زكي مبارك",
      gender: "L",
      guardianName: "Bapak Hasanuddin",
      baseScore: 82,
      sick: 2,
      perm: 1,
      other: 0,
      behavior: "جيد جداً",
      diligence: "جيد",
      cleanliness: "جيد جداً",
    },
    {
      nis: "2026003",
      fullNameLatin: "Umar Faruq Ramadhan",
      fullNameArabic: "عمر فاروق رمضان",
      gender: "L",
      guardianName: "Bapak Sulaiman",
      baseScore: 93,
      sick: 0,
      perm: 1,
      other: 0,
      behavior: "ممتاز",
      diligence: "ممتاز",
      cleanliness: "جيد جداً",
    },
  ];

  const subjects = await prisma.subject.findMany({
    where: { classroomId: classroom.id },
    orderBy: { orderIndex: "asc" },
  });
  const orals = await prisma.oralComponent.findMany({
    where: { classroomId: classroom.id },
    orderBy: [{ groupOrder: "asc" }, { orderIndex: "asc" }],
  });

  for (const st of sampleStudents) {
    let student = await prisma.student.findUnique({ where: { nis: st.nis } });
    if (!student) {
      student = await prisma.student.create({
        data: {
          nis: st.nis,
          fullNameLatin: st.fullNameLatin,
          fullNameArabic: st.fullNameArabic,
          gender: st.gender,
          guardianName: st.guardianName,
          classroomId: classroom.id,
        },
      });

      // Isi nilai tulis contoh
      for (let i = 0; i < subjects.length; i++) {
        const variance = ((i * 7) % 11) - 5; // -5..+5
        const score = Math.max(60, Math.min(100, st.baseScore + variance));
        await prisma.writtenGrade.create({
          data: {
            studentId: student.id,
            subjectId: subjects[i].id,
            academicYearId: academicYear.id,
            score,
          },
        });
      }

      // Isi nilai lisan contoh
      for (let i = 0; i < orals.length; i++) {
        const score = Math.max(70, Math.min(100, st.baseScore + ((i * 3) % 7) - 3));
        await prisma.oralGrade.create({
          data: {
            studentId: student.id,
            oralComponentId: orals[i].id,
            academicYearId: academicYear.id,
            scoreValue: String(score),
          },
        });
      }

      // Isi absensi & kepribadian
      await prisma.studentReportMeta.create({
        data: {
          studentId: student.id,
          academicYearId: academicYear.id,
          sickDays: st.sick,
          permissionDays: st.perm,
          otherDays: st.other,
          behavior: st.behavior,
          diligence: st.diligence,
          cleanliness: st.cleanliness,
        },
      });
    }
  }

  console.log("Seeding selesai!");
  console.log("Akun default:");
  console.log("  Admin      : admin / admin123");
  console.log("  Wali Kelas : wali_d2 / wali123");
  console.log("  Guru Mapel : guru1 / guru123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
