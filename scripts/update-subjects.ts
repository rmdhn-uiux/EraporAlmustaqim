import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // 1. جرومية -> الآجرومية (semua kelas)
  const r1 = await prisma.subject.updateMany({
    where: { nameArabic: "جرومية" },
    data: { nameArabic: "الآجرومية", nameLatin: "Al-Ajurumiyyah" },
  });

  // 2. سفينة النجا -> متن سفينة النجاة (semua kelas)
  const r2 = await prisma.subject.updateMany({
    where: { nameArabic: "سفينة النجا" },
    data: { nameArabic: "متن سفينة النجاة", nameLatin: "Matan Safinatun Najah" },
  });

  // 3. Khusus Kelas 3: الحديث -> بلوغ المرام
  const kelas3 = await prisma.classroom.findUnique({
    where: { name: "Kelas 3" },
    select: { id: true },
  });

  let r3Count = 0;
  if (kelas3) {
    const r3 = await prisma.subject.updateMany({
      where: { classroomId: kelas3.id, nameArabic: "الحديث" },
      data: { nameArabic: "بلوغ المرام", nameLatin: "Bulughul Maram" },
    });
    r3Count = r3.count;
  }

  console.log(`Updated الآجرومية       : ${r1.count} kelas`);
  console.log(`Updated متن سفينة النجاة : ${r2.count} kelas`);
  console.log(`Updated بلوغ المرام (K3) : ${r3Count} baris`);

  // Verifikasi hasil per kelas
  const classes = await prisma.classroom.findMany({
    orderBy: { name: "asc" },
    include: {
      subjects: {
        where: { orderIndex: { in: [9, 17, 27] } },
        orderBy: { orderIndex: "asc" },
      },
    },
  });
  for (const c of classes) {
    const list = c.subjects.map((s) => `#${s.orderIndex}:${s.nameArabic}`).join(" | ");
    console.log(`  ${c.name}: ${list}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
