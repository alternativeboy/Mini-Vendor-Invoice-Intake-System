import NextAuth from "next-auth";
import type { Provider } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
import { isDevLoginEnabled, isEntraConfigured } from "@/lib/auth-providers";
import { getVendorByEmail } from "@/lib/vendors";
import { LOGIN_PATH } from "@/lib/routes";

const providers: Provider[] = [];

if (isEntraConfigured()) {
  providers.push(
    MicrosoftEntraID({
      clientId: process.env.AUTH_MICROSOFT_ENTRA_ID_ID,
      clientSecret: process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET,
      issuer: process.env.AUTH_MICROSOFT_ENTRA_ID_ISSUER,
    }),
  );
}

// Dev-only: log in as any seeded Vendor by email, no password. Lets ticket #1
// prove out the auth-gated portal before a real Entra ID app is registered.
if (isDevLoginEnabled()) {
  providers.push(
    Credentials({
      id: "dev-login",
      name: "Dev vendor login (no password)",
      credentials: {
        email: { label: "Vendor email", type: "email" },
      },
      async authorize(credentials) {
        const email = credentials?.email;
        if (typeof email !== "string") return null;

        const vendor = await getVendorByEmail(email);
        if (!vendor) return null;

        return { id: vendor.id, email: vendor.email, name: vendor.name };
      },
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  pages: {
    signIn: LOGIN_PATH,
  },
  session: { strategy: "jwt" },
  trustHost: true,
});
