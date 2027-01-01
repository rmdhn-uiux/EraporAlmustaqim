import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";

export default async function AdminOnlyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    redirect("/");
  }
  return children;
}
