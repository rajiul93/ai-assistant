import { AiUsageView, CustomerUsageView, usagePeriods } from "@/components/usage/ai-usage-view";
import { OpenAiBalance, type CostsView } from "@/components/usage/openai-balance";
import { requireUser } from "@/lib/auth";
import { now, startOfDay } from "@/lib/dayjs";
import { prisma } from "@/lib/prisma";
import { getAiQuota } from "@/server/ai-access";
import { getPlanStatus } from "@/server/billing";
import { getAiUsage } from "@/server/queries";
import { getOpenAiCosts } from "@/server/openai-costs";
import { can, isAdminUser, isSuperAdminEmail } from "@/server/roles";

/** The owner's OpenAI money: top-ups entered on the page and costs from OpenAI since the first one (and the last 30 days). */
async function ownerBalance() {
  // Before the AiCredit migration runs the table is missing; the rest of the page still works.
  const credits = await prisma.aiCredit.findMany({ orderBy: { addedAt: "desc" } }).catch(() => null);
  if (!credits) return <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">OpenAI balance দেখাতে database-এ <code>AiCredit</code> টেবিল লাগবে — migration <code>20261022000000_ai_credit</code> চালানো হয়নি।</p>;
  const monthAgo = new Date(Date.now() - 29 * 86_400_000);
  const earliest = credits.at(-1)?.addedAt;
  const result = await getOpenAiCosts(earliest && earliest < monthAgo ? earliest : monthAgo);
  const costs: CostsView = result.ok ? { ok: true, days: result.costs.days.map((day) => ({ day: day.day.toISOString(), usd: day.usd })) } : result;
  return <OpenAiBalance credits={credits.map((credit) => ({ id: credit.id, amountCents: credit.amountCents, addedAt: credit.addedAt.toISOString(), note: credit.note }))} costs={costs} today={new Date().toISOString().slice(0, 10)} />;
}

export default async function UsagePage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const user = await requireUser();
  // Everyone's usage is admin data: only the super admin and sub super admins (the Customers
  // permission) see it (owner, 2026-12-16). Others, plain admins too, get only their own totals.
  if (!(await can(user, "customers"))) {
    const [quota, plan, requests, failed, staff] = await Promise.all([
      getAiQuota(user, undefined, { withUsage: true }),
      getPlanStatus(user.id),
      prisma.aiUsage.count({ where: { userId: user.id } }),
      prisma.aiUsage.count({ where: { userId: user.id, status: { not: "ok" } } }),
      isAdminUser(user),
    ]);
    return <CustomerUsageView quota={quota} requests={requests} failed={failed} hadPlan={plan.hasPlan} staff={staff} />;
  }
  const requested = (await searchParams).period;
  const period = usagePeriods.find((item) => item.key === requested)?.key ?? "30d";
  const from = period === "all" ? null : startOfDay(now().subtract(period === "7d" ? 6 : 29, "day")).toDate();
  const [usage, quota, balance] = await Promise.all([getAiUsage({ from }), getAiQuota(user, undefined, { withUsage: true }), isSuperAdminEmail(user.email) ? ownerBalance() : null]);
  return <AiUsageView usage={usage} period={period} admin quota={quota} balance={balance} />;
}
