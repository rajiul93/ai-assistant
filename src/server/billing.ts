import type { PaymentMethod } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { addCommissionForPayment } from "@/server/affiliate";
import { trackAccess } from "@/server/tracks";
import { userError } from "@/lib/user-error";

const DAY_MS = 24 * 60 * 60 * 1000;

export type PlanStatus = {
  /** Ever had access (a trial or a bought plan). */
  hasPlan: boolean;
  /** Some track is open now (trial or plan). */
  active: boolean;
  /** When the open access ends, or when the last access ended. */
  endsAt: Date | null;
  /** Whole days until it ends (0 once it has). */
  daysLeft: number;
};

/**
 * One line for the profile and usage pages: across the user's tracks, whether anything is open
 * and until when (the track that stays open longest). Details per track: `trackAccess`.
 */
export async function getPlanStatus(userId: string): Promise<PlanStatus> {
  const states = Object.values(await trackAccess(userId));
  const open = states.filter((item) => item.active && item.openUntil).map((item) => item.openUntil!.getTime());
  const ended = states.map((item) => item.endedAt?.getTime() ?? 0).filter(Boolean);
  const hasPlan = open.length > 0 || ended.length > 0;
  if (!open.length) return { hasPlan, active: false, endsAt: ended.length ? new Date(Math.max(...ended)) : null, daysLeft: 0 };
  const endsAt = new Date(Math.max(...open));
  return { hasPlan, active: true, endsAt, daysLeft: Math.max(0, Math.ceil((endsAt.getTime() - Date.now()) / DAY_MS)) };
}

export function listPaymentAccounts() {
  return prisma.paymentAccount.findMany({ where: { enabled: true }, orderBy: { method: "asc" } });
}

export const methodLabels: Record<PaymentMethod, string> = { BKASH: "bKash", NAGAD: "Nagad", SSLCOMMERZ: "SSLCommerz" };

/**
 * Approves a pending payment and opens its track for its days. Runs in one transaction and only
 * moves a PENDING payment, so approving twice (two admins, a double click) can't add the days
 * twice. The days start after whatever of the same track is still running — its paid days and its
 * free week — so buying early never loses any. The track is added to the user's menu if missing
 * (without a trial: they bought it).
 */
export async function approvePayment(paymentId: string, reviewer: string, note?: string) {
  return prisma.$transaction(async (tx) => {
    const moved = await tx.payment.updateMany({
      where: { id: paymentId, status: "PENDING" },
      data: { status: "APPROVED", reviewedAt: new Date(), reviewedBy: reviewer, adminNote: note || null },
    });
    if (!moved.count) throw userError("এই payment আগেই দেখা হয়ে গেছে।");
    const payment = await tx.payment.findUniqueOrThrow({ where: { id: paymentId } });
    // A payment from before track plans counts as the job track, as entitlements without a track do.
    const track = payment.track ?? "JOB";
    const now = Date.now();
    const [running, row] = await Promise.all([
      tx.entitlement.findMany({ where: { userId: payment.userId, endsAt: { gt: new Date(now) } }, select: { track: true, endsAt: true } }),
      tx.userTrack.findUnique({ where: { userId_track: { userId: payment.userId, track } }, select: { trialEndsAt: true } }),
    ]);
    const sameTrack = running.filter((item) => (item.track ?? "JOB") === track).map((item) => item.endsAt.getTime());
    const startsAt = new Date(Math.max(now, row?.trialEndsAt?.getTime() ?? 0, ...sameTrack));
    const endsAt = new Date(startsAt.getTime() + payment.durationDays * DAY_MS);
    await tx.entitlement.create({ data: { userId: payment.userId, paymentId: payment.id, track, tokens: 0, trackIds: [], allTracks: false, startsAt, endsAt } });
    if (!row) await tx.userTrack.createMany({ data: [{ userId: payment.userId, track, trialEndsAt: null }], skipDuplicates: true });
    // The affiliate who brought this customer earns in the same transaction (docs/affiliate-plan.md).
    await addCommissionForPayment(tx, payment);
    return { startsAt, endsAt };
  });
}

export async function rejectPayment(paymentId: string, reviewer: string, note?: string) {
  const moved = await prisma.payment.updateMany({
    where: { id: paymentId, status: "PENDING" },
    data: { status: "REJECTED", reviewedAt: new Date(), reviewedBy: reviewer, adminNote: note || null },
  });
  if (!moved.count) throw userError("এই payment আগেই দেখা হয়ে গেছে।");
}

/**
 * Ends a user's paid plans now: every running or upcoming period ends at this moment. The payment
 * and entitlement records stay (marked cancelled) for the history. A running free trial is not a
 * plan and is left alone.
 */
export async function cancelSubscription(userId: string, by: string) {
  const now = new Date();
  return prisma.$transaction(async (tx) => {
    const open = await tx.entitlement.findMany({ where: { userId, endsAt: { gt: now } } });
    if (!open.length) throw userError("এই user-এর কোনো চালু plan নেই।");
    for (const item of open) {
      await tx.entitlement.update({ where: { id: item.id }, data: { endsAt: now, startsAt: item.startsAt > now ? now : item.startsAt, canceledAt: now, canceledBy: by } });
    }
    return { canceled: open.length };
  });
}
