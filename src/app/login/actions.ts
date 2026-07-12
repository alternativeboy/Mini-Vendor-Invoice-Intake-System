"use server";

import { signIn } from "@/auth";
import { resolveAccountByEmail } from "@/lib/account-lookup";
import { VENDOR_HOME_PATH, homePathForRole } from "@/lib/routes";

export async function devLoginAction(formData: FormData) {
  const email = formData.get("email");
  const account = typeof email === "string" ? await resolveAccountByEmail(email) : null;
  await signIn("dev-login", { email, redirectTo: homePathForRole(account?.role) });
}

export async function entraLoginAction() {
  await signIn("microsoft-entra-id", { redirectTo: VENDOR_HOME_PATH });
}
