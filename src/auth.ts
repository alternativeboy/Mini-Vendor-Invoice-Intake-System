import NextAuth from "next-auth";
import type { Provider } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
import { resolveAccountByEmail } from "@/lib/account-lookup";
import { isDevLoginEnabled, isEntraConfigured } from "@/lib/auth-providers";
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

// Dev-only: log in as any seeded Vendor or Approver by email, no password.
// Lets ticket #1 (and now #4) prove out the auth-gated portal before a real
// Entra ID app is registered.
if (isDevLoginEnabled()) {
  providers.push(
    Credentials({
      id: "dev-login",
      name: "Dev login (no password)",
      credentials: {
        email: { label: "Email", type: "email" },
      },
      async authorize(credentials) {
        const email = credentials?.email;
        if (typeof email !== "string") return null;

        const account = await resolveAccountByEmail(email);
        if (!account) return null;

        if (account.role === "approver") {
          return {
            id: account.id,
            email: account.email,
            name: account.name,
            role: "approver",
            doaLevel: account.doaLevel,
          };
        }

        return {
          id: account.id,
          email: account.email,
          name: account.name,
          role: account.role,
        };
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
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.doaLevel = user.doaLevel;
      }
      return token;
    },
    session({ session, token }) {
      if (token.role) {
        session.user.role = token.role;
      }
      session.user.doaLevel = token.doaLevel;
      return session;
    },
  },
});
