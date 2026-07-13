import type { Viewer } from "./current-viewer";

/**
 * Server-side Role gate for Server Actions: narrows the current Viewer to the
 * expected Role or throws. This is the enforcement point that keeps, e.g., an
 * AP Clerk from calling Approve/Reject/Override and an Approver from calling
 * Escalate — not just the hidden UI (ticket #6, AC "rejected server-side").
 */
export function requireRole<R extends Viewer["role"]>(
  viewer: Viewer | null,
  role: R,
  message: string,
): Extract<Viewer, { role: R }> {
  if (viewer?.role !== role) {
    throw new Error(message);
  }
  return viewer as Extract<Viewer, { role: R }>;
}
