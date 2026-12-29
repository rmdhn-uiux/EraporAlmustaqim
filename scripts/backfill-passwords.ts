import { PrismaClient } from "@prisma/client";
import { encryptPassword } from "../src/lib/crypto";

const prisma = new PrismaClient();

const KNOWN_PASSWORDS: Record<string, string> = {
  admin: "admin123",
  guru1: "guru123",
  wali_kelas1: "wali123",
  wali_kelas2: "wali123",
  wali_kelas3: "wali123",
  wali_kelas4: "wali123",
  wali_kelas5: "wali123",
  wali_kelas6: "wali123",
};

async function main() {
  const users = await prisma.user.findMany();
  let updated = 0;
  for (const u of users) {
    if (!u.passwordEncrypted && KNOWN_PASSWORDS[u.username]) {
      await prisma.user.update({
        where: { id: u.id },
        data: { passwordEncrypted: encryptPassword(KNOWN_PASSWORDS[u.username]) },
      });
      updated++;
    }
  }
  console.log(`Backfilled encrypted password for ${updated} existing users.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
