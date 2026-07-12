import type { DefaultSession } from "@auth/core/types";

export type AppRole = "vendor" | "approver" | "ap-clerk" | "auditor";

declare module "@auth/core/types" {
  interface User {
    role: AppRole;
    doaLevel?: number;
  }

  interface Session {
    user: {
      role: AppRole;
      doaLevel?: number;
    } & DefaultSession["user"];
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    role?: AppRole;
    doaLevel?: number;
  }
}
