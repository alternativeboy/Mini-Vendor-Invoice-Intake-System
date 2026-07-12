import { redirect } from "next/navigation";
import { getCurrentViewer } from "@/lib/current-viewer";
import { LOGIN_PATH, homePathForRole } from "@/lib/routes";

export default async function RootPage() {
  const viewer = await getCurrentViewer();
  redirect(viewer ? homePathForRole(viewer.role) : LOGIN_PATH);
}
