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
  const existingYear = await prisma.academicYear.findFirst({
    where: { isActive: true },
  });
  if (!existingYear) {
    await prisma.academicYear.create({
      data: {
        yearLabel: "2026 - 2027 م",
        semesterLabel: "الفصل الدراسي الأوّل",
        issueDateArabic: "20 ديسمبر 2026 م",
        isActive: true,
      },
    });
  }

  // 3. Akun Pengguna Default (Admin, Wali Kelas 1, Guru Mapel)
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

  const waliKelas1 = await prisma.user.upsert({
    where: { username: "wali_kelas1" },
    update: {},
    create: {
      username: "wali_kelas1",
      passwordHash: waliHash,
      fullName: "Ustadz Hasan Al-Banna",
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

  // 4. Seed Kelas 1 - 6 dengan kurikulum default 29 mapel tulis & 12 komponen lisan
  const classes1to6 = [
    { name: "Kelas 1", arabicName: "١", waliId: waliKelas1.id },
    { name: "Kelas 2", arabicName: "٢", waliId: null },
    { name: "Kelas 3", arabicName: "٣", waliId: null },
    { name: "Kelas 4", arabicName: "٤", waliId: null },
    { name: "Kelas 5", arabicName: "٥", waliId: null },
    { name: "Kelas 6", arabicName: "٦", waliId: null },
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
          waliKelasId: preset.waliId,
        },
      });
      await prisma.subject.createMany({
        data: DEFAULT_D2_WRITTEN_SUBJECTS.map((s) => {
          const isKelas3Hadits =
            preset.name === "Kelas 3" && s.nameArabic === "الحديث";
          return {
            classroomId: cls.id,
            orderIndex: s.orderIndex,
            nameArabic: isKelas3Hadits ? "بلوغ المرام" : s.nameArabic,
            nameLatin: isKelas3Hadits ? "Bulughul Maram" : s.nameLatin,
            teacherId: s.orderIndex === 1 ? guruUser.id : null,
          };
        }),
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

  console.log("Seeding selesai!");
  console.log("Akun default:");
  console.log("  Admin        : admin / admin123");
  console.log("  Wali Kelas 1 : wali_kelas1 / wali123");
  console.log("  Guru Mapel   : guru1 / guru123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
