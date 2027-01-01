import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";

export default async function ReportsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "WALI_KELAS")) {
    redirect("/");
  }
  return children;
}
