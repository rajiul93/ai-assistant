import { AppShell } from "@/components/app-shell";
import { LiveProvider } from "@/components/collaboration/live-provider";
import { requireUser } from "@/lib/auth";
import { DEFAULT_QUICK_ITEMS } from "@/lib/quick-items";
import { prisma } from "@/lib/prisma";
import { getAiState } from "@/server/ai-access";
import { permissionsOf, roleOf } from "@/server/roles";
import { freshUserFlags } from "@/server/user-flags";
import { tracksOf } from "@/server/tracks";
import { redirect } from "next/navigation";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const role = await roleOf(user);
  const admin = role !== "USER";
  const permissions = await permissionsOf(user);
  const tracks = await tracksOf(user, admin);
  // A customer who hasn't picked admission or job yet starts on /welcome (owner, 2026-12-16).
  if (!tracks.length) redirect("/welcome");
  const [ai, pendingPayments, flags] = await Promise.all([
    getAiState(user, admin),
    // The waiting-payments badge only for those who review payments.
    permissions.includes("billing") ? prisma.payment.count({ where: { status: "PENDING" } }) : 0,
    freshUserFlags(user.id),
  ]);
  // Live counts (bell, Messages badge) for every signed-in page: socket.io if configured, else polling.
  return <LiveProvider><AppShell userName={flags?.name || user.name || user.email} userImage={user.image} aiLock={ai.lock} admin={admin} permissions={permissions} pendingPayments={pendingPayments} quickItems={flags?.quickItems ?? DEFAULT_QUICK_ITEMS} tracks={tracks}>{children}</AppShell></LiveProvider>;
}
