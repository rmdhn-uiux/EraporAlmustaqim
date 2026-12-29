import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const WALI_CLASSES = [
  {
    className: "Kelas 1",
    username: "wali_kelas1",
    fullName: "Ustzh. Tufah Hatul Azizah",
    arabicName: "الأستاذة تفاحة العزيزة",
  },
  {
    className: "Kelas 2",
    username: "wali_kelas2",
    fullName: "Ust. Afandy Muharrom",
    arabicName: "الأستاذ أفندي محرّم",
  },
  {
    className: "Kelas 3",
    username: "wali_kelas3",
    fullName: "Ust. Ramadhan Anton",
    arabicName: "الأستاذ رمضان أنطون",
  },
  {
    className: "Kelas 4",
    username: "wali_kelas4",
    fullName: "Ust. Fikri Fachrul Rozi",
    arabicName: "الأستاذ فكري فخر الرازي",
  },
  {
    className: "Kelas 5",
    username: "wali_kelas5",
    fullName: "Ust. Rahmat Wahyudin",
    arabicName: "الأستاذ رحمة وحي الدين",
  },
  {
    className: "Kelas 6",
    username: "wali_kelas6",
    fullName: "Ust. Suhendri",
    arabicName: "الأستاذ سوهندري",
  },
];

async function main() {
  const defaultHash = await bcrypt.hash("wali123", 10);

  // Update Mudir name sesuai template terbaru: الأستاذ رملى
  await prisma.schoolSetting.upsert({
    where: { id: 1 },
    update: { mudirName: "الأستاذ رملى" },
    create: { id: 1, mudirName: "الأستاذ رملى" },
  });

  for (const w of WALI_CLASSES) {
    const user = await prisma.user.upsert({
      where: { username: w.username },
      update: {
        fullName: w.fullName,
        arabicName: w.arabicName,
        role: "WALI_KELAS",
      },
      create: {
        username: w.username,
        passwordHash: defaultHash,
        fullName: w.fullName,
        arabicName: w.arabicName,
        role: "WALI_KELAS",
      },
    });

    const cls = await prisma.classroom.findUnique({
      where: { name: w.className },
    });
    if (cls) {
      await prisma.classroom.update({
        where: { id: cls.id },
        data: { waliKelasId: user.id },
      });
      console.log(
        `${w.className} -> ${user.fullName} | Arab: ${user.arabicName} (${user.username})`
      );
    }
  }

  console.log("Semua Wali Kelas 1-6 dan Mudir (الأستاذ رملى) berhasil diperbarui!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
