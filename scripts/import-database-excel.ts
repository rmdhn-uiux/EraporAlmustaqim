import path from "path";
import fs from "fs";
import * as XLSX from "xlsx";
import { PrismaClient } from "@prisma/client";
import {
  DEFAULT_D2_ORAL_COMPONENTS,
  DEFAULT_D2_WRITTEN_SUBJECTS,
} from "../src/lib/default-curriculum";

const prisma = new PrismaClient();

function toTitleCase(str: string): string {
  return str
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/(^|[\s'-])([a-z])/g, (_, sep, ch) => sep + ch.toUpperCase());
}

const ARABIC_CLASS_LABELS: Record<number, string> = {
  1: "١",
  2: "٢",
  3: "٣",
  4: "٤",
  5: "٥",
  6: "٦",
};

async function ensureClassroom(gradeNum: number) {
  const name = `Kelas ${gradeNum}`;
  const existing = await prisma.classroom.findUnique({ where: { name } });
  if (existing) return existing;

  const created = await prisma.classroom.create({
    data: {
      name,
      arabicName: ARABIC_CLASS_LABELS[gradeNum] ?? String(gradeNum),
    },
  });
  await prisma.subject.createMany({
    data: DEFAULT_D2_WRITTEN_SUBJECTS.map((s) => ({
      classroomId: created.id,
      orderIndex: s.orderIndex,
      nameArabic: s.nameArabic,
      nameLatin: s.nameLatin,
    })),
  });
  await prisma.oralComponent.createMany({
    data: DEFAULT_D2_ORAL_COMPONENTS.map((o) => ({
      classroomId: created.id,
      groupNameArabic: o.groupNameArabic,
      groupOrder: o.groupOrder,
      nameArabic: o.nameArabic,
      orderIndex: o.orderIndex,
    })),
  });
  return created;
}

async function main() {
  // 1. Hapus kelas D2 (beserta santri dummy-nya via cascade) dan akun wali_d2
  const d2 = await prisma.classroom.findUnique({ where: { name: "D2" } });
  if (d2) {
    await prisma.classroom.delete({ where: { id: d2.id } });
    console.log("Kelas D2 dan data santri dummy berhasil dihapus.");
  } else {
    console.log("Kelas D2 sudah tidak ada.");
  }

  await prisma.user.deleteMany({ where: { username: "wali_d2" } });

  // 2. Import semua file Excel Kelas 1 - 6 dari folder database/
  const dbDir = path.join(process.cwd(), "database");
  const usedNis = new Set<string>();
  let totalImported = 0;

  for (let grade = 1; grade <= 6; grade++) {
    const filePath = path.join(dbDir, `Data Siswa kelas ${grade}.xlsx`);
    if (!fs.existsSync(filePath)) {
      console.warn(`File tidak ditemukan: ${filePath}`);
      continue;
    }

    const classroom = await ensureClassroom(grade);
    // Hapus data santri lama di kelas ini sebelum import ulang agar bersih tanpa duplikat
    await prisma.student.deleteMany({ where: { classroomId: classroom.id } });

    const wb = XLSX.readFile(filePath);
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, {
      header: 1,
      defval: "",
    });

    let countInClass = 0;
    for (let i = 8; i < rows.length; i++) {
      const r = rows[i];
      const rawName = String(r[4] ?? "").trim();
      if (!rawName || rawName.length < 2) continue;

      countInClass++;
      const rawNisLokal = String(r[1] ?? "").trim();
      const rawNisn = String(r[2] ?? "").trim();
      const rawGender = String(r[7] ?? "").trim().toLowerCase();
      const rawFather = String(r[23] ?? "").trim();
      const rawMother = String(r[27] ?? "").trim();

      // Pilih NIS unik: prioritas NISN -> NIS Lokal -> auto K{grade}-{seq}
      let candidateNis = rawNisn || rawNisLokal;
      if (!candidateNis || usedNis.has(candidateNis)) {
        candidateNis = `K${grade}-${String(countInClass).padStart(3, "0")}`;
      }
      usedNis.add(candidateNis);

      const fullNameLatin = toTitleCase(rawName);
      const guardianRaw = rawFather || rawMother;
      const guardianName = guardianRaw ? toTitleCase(guardianRaw) : "";
      const gender = rawGender.includes("perempuan") || rawGender === "p" ? "P" : "L";

      await prisma.student.create({
        data: {
          nis: candidateNis,
          fullNameLatin,
          fullNameArabic: fullNameLatin,
          gender,
          guardianName,
          classroomId: classroom.id,
        },
      });
      totalImported++;
    }

    console.log(`Kelas ${grade}: ${countInClass} santri berhasil diimpor.`);
  }

  console.log(`\nSelesai! Total santri diimpor: ${totalImported} santri (Kelas 1 - 6).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
