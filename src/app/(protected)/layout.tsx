import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/AppShell";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const activeYear = await prisma.academicYear.findFirst({
    where: { isActive: true },
  });

  const activeYearLabel = activeYear
    ? `${activeYear.semesterLabel} • ${activeYear.yearLabel}`
    : "Belum diatur";

  return (
    <AppShell user={user} activeYearLabel={activeYearLabel}>
      {children}
    </AppShell>
  );
}
