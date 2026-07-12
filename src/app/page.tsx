import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DEFAULT_AUTHENTICATED_PATH, LOGIN_PATH } from "@/lib/routes";

export default async function RootPage() {
  const session = await auth();
  redirect(session ? DEFAULT_AUTHENTICATED_PATH : LOGIN_PATH);
}
