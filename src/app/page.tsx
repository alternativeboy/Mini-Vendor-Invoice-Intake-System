import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LOGIN_PATH, homePathForRole } from "@/lib/routes";

export default async function RootPage() {
  const session = await auth();
  redirect(session ? homePathForRole(session.user?.role) : LOGIN_PATH);
}
