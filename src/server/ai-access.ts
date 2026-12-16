import { aiLockOf, type AiLock, type AiQuota } from "@/lib/ai-limits";
import { prisma } from "@/lib/prisma";
import { isAdminUser } from "@/server/roles";
import { trackAccess } from "@/server/tracks";
import { freshUserFlags } from "@/server/user-flags";

/**
 * Whether the user may use the AI now. Admins: always, no limit. Customers: while any of their
 * tracks is open — a free trial or a paid track plan, both "everything included" (owner,
 * 2026-12-16), so there is no token cap and no per-day limit. `planEndsAt` is when the open track
 * that lasts longest closes, or when the last one closed (then the AI is "expired").
 */
export async function getAiQuota(user: { id: string; email: string }, admin?: boolean, { withUsage = false } = {}): Promise<AiQuota> {
  // The token total is a SUM over all the user's AI calls: only the usage page shows it, so the
  // shell (every page) and checkAi (every AI call) skip it.
  const usage = () => (withUsage ? prisma.aiUsage.aggregate({ where: { userId: user.id }, _sum: { totalTokens: true } }).then((result) => result._sum.totalTokens ?? 0) : Promise.resolve(0));
  if (admin ?? await isAdminUser(user)) return { used: await usage(), limit: null };
  const [access, row] = await Promise.all([trackAccess(user.id), freshUserFlags(user.id)]);
  const paused = row?.aiPaused ?? false;
  const states = Object.values(access);
  const open = states.filter((item) => item.active && item.openUntil).map((item) => item.openUntil!.getTime());
  if (open.length) return { used: await usage(), limit: null, planEndsAt: new Date(Math.max(...open)).toISOString(), paused };
  const ended = states.map((item) => item.endedAt?.getTime() ?? 0).filter(Boolean);
  return { used: 0, limit: 0, planEndsAt: ended.length ? new Date(Math.max(...ended)).toISOString() : null, paused };
}

/**
 * Checked before every AI call: admins always pass; others need an open track (trial or plan) and
 * no admin pause. Plans no longer limit kinds of use per day, so nothing is counted here.
 */
export async function checkAi(user: { id: string; email: string }) {
  const admin = await isAdminUser(user);
  const quota = await getAiQuota(user, admin);
  const blocked: AiLock = aiLockOf(quota, admin, Date.now());
  return { allowed: blocked === null, blocked, quota };
}

/** The allowance and whether the AI is off right now, for the page shell. */
export async function getAiState(user: { id: string; email: string }, admin: boolean) {
  const quota = await getAiQuota(user, admin);
  return { quota, lock: aiLockOf(quota, admin, Date.now()) };
}
