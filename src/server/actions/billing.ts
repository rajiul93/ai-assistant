"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { can } from "@/server/roles";
import { headers } from "next/headers";
import { normalizeBdPhone } from "@/lib/phone";
import { planName } from "@/lib/pricing";
import { TRACKS } from "@/lib/tracks";
import { approvePayment, listPaymentAccounts, rejectPayment } from "@/server/billing";
import { loadPlans, loadSettings, planForPurchase } from "@/server/pricing";
import { trackAccess } from "@/server/tracks";
import { createSession, gatewayConfigured, newTransactionId } from "@/server/sslcommerz";
import { userError } from "@/lib/user-error";
import { REF_COOKIE } from "@/lib/affiliate";
import { cookies } from "next/headers";
import { claimReferral, creditFor } from "@/server/affiliate";

function revalidateBilling() {
  revalidatePath("/", "layout");
}

/** Payment review: staff with the Billing permission (and the super admin). */
async function requireAdmin() {
  const user = await requireUser();
  if (!(await can(user, "billing"))) throw userError("এটা করতে Billing permission লাগবে।");
  return user;
}

/**
 * Everything the plan cards need (Plans page, /welcome, the purchase inside the chat): the plans on
 * sale with the server's prices, each track's state for this user (trial, paid days), where to
 * pay, and the user's own payments.
 */
export async function getBillingOverview() {
  const user = await requireUser();
  const [plans, settings, accounts, access, payments, me] = await Promise.all([
    loadPlans(),
    loadSettings(),
    listPaymentAccounts(),
    trackAccess(user.id),
    prisma.payment.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20, select: { id: true, track: true, packageName: true, amountBdt: true, method: true, transactionId: true, status: true, source: true, adminNote: true, createdAt: true } }),
    prisma.user.findUnique({ where: { id: user.id }, select: { phone: true } }),
  ]);
  // Affiliate credit (credit payout mode): taken off the next purchase, shown at checkout.
  const credit = await creditFor(user.id, Number.MAX_SAFE_INTEGER);
  return {
    plans,
    tracks: TRACKS.map((track) => access[track]),
    accounts,
    gateway: settings.gatewayEnabled && gatewayConfigured(),
    phone: me?.phone ?? null,
    payments,
    credit,
  };
}

const choiceSchema = z.object({
  planId: z.string().min(1).max(64),
  source: z.enum(["page", "chat", "welcome"]).default("page"),
});

const paymentSchema = choiceSchema.extend({
  method: z.enum(["BKASH", "NAGAD"]),
  // Bangladeshi mobile number: 01XXXXXXXXX (spaces, dashes and +88 are ignored).
  senderNumber: z.string().transform((value) => value.replace(/[\s-]/g, "").replace(/^\+?88/, "")).refine((value) => /^01[3-9]\d{8}$/.test(value), "যে নম্বর থেকে পাঠিয়েছেন সেটা ১১ সংখ্যায় দিন, যেমন 017XXXXXXXX।"),
  transactionId: z.string().trim().toUpperCase().refine((value) => /^[A-Z0-9]{6,20}$/.test(value), "Payment SMS-এর Transaction ID দিন (অক্ষর আর সংখ্যা)।"),
}).strict();

/**
 * The payment row for a choice: the server's plan and price, copied in now. Affiliate credit
 * (credit payout mode) comes off the price; `amountBdt` is what is left to pay.
 */
async function paymentData(userId: string, choice: z.infer<typeof choiceSchema>) {
  const plan = await planForPurchase(choice.planId);
  const creditUsedBdt = await creditFor(userId, plan.priceBdt);
  return {
    track: plan.track,
    planType: null,
    packageName: planName(plan),
    durationDays: plan.days,
    tokens: 0,
    amountBdt: plan.priceBdt - creditUsedBdt,
    creditUsedBdt,
    trackIds: [],
    allTracks: false,
    breakdown: { track: plan.track, planId: plan.id, label: plan.label, days: plan.days, priceBdt: plan.priceBdt },
    source: choice.source,
  };
}

/**
 * A user reports a Send Money payment for the plan they picked. The client sends only the plan's
 * id; the track, price and days are worked out here and kept on the payment, so a later
 * price change never alters it. An admin then approves it.
 */
export async function submitPayment(input: unknown) {
  const user = await requireUser();
  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success) throw userError(parsed.error.issues[0]?.message ?? "Payment-এর তথ্য দেখে আবার দিন।");
  const data = parsed.data;
  const account = await prisma.paymentAccount.findFirst({ where: { method: data.method, enabled: true } });
  if (!account) throw userError("এই payment পদ্ধতি এখন বন্ধ আছে।");
  await claimReferral(user.id, (await cookies()).get(REF_COOKIE)?.value);
  const row = await paymentData(user.id, data);
  if (row.amountBdt <= 0) throw userError("পুরো দামটা রেফারের আয় দিয়েই হয়ে যাচ্ছে — \"রেফারের আয় দিয়ে নাও\" চাপো।");
  try {
    const payment = await prisma.payment.create({
      data: { userId: user.id, ...row, method: data.method, senderNumber: data.senderNumber, transactionId: data.transactionId },
    });
    revalidateBilling();
    return { id: payment.id, amountBdt: payment.amountBdt, label: payment.packageName };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw userError("এই Transaction ID আগেই জমা দেওয়া হয়েছে।");
    }
    throw error;
  }
}

const onlineSchema = choiceSchema.extend({
  phone: z.string().transform((value) => normalizeBdPhone(value)).refine((value): value is string => Boolean(value), "আপনার মোবাইল নম্বর দিন, যেমন 017XXXXXXXX।"),
}).strict();

/**
 * Starts an online payment through SSLCommerz: a pending payment with our own transaction id, then
 * the gateway's page to send the customer to. It is approved only when SSLCommerz confirms it.
 */
export async function startOnlinePayment(input: unknown) {
  const user = await requireUser();
  const parsed = onlineSchema.safeParse(input);
  if (!parsed.success) throw userError(parsed.error.issues[0]?.message ?? "তথ্য দেখে আবার দিন।");
  const settings = await loadSettings();
  if (!settings.gatewayEnabled || !gatewayConfigured()) throw userError("Online payment এখন বন্ধ আছে। bKash বা Nagad দিয়ে দিন।");
  await claimReferral(user.id, (await cookies()).get(REF_COOKIE)?.value);
  const data = await paymentData(user.id, parsed.data);
  if (data.amountBdt <= 0) throw userError("পুরো দামটা রেফারের আয় দিয়েই হয়ে যাচ্ছে — \"রেফারের আয় দিয়ে নাও\" চাপো।");
  const tranId = newTransactionId();
  const payment = await prisma.payment.create({ data: { userId: user.id, ...data, method: "SSLCOMMERZ", senderNumber: parsed.data.phone, transactionId: tranId } });
  // Where SSLCommerz sends the customer and its notices back: APP_URL when set, else this request's host.
  const head = await headers();
  const host = head.get("x-forwarded-host") ?? head.get("host");
  const proto = head.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  const appUrl = process.env.APP_URL?.replace(/\/$/, "") || `${proto}://${host}`;
  try {
    const url = await createSession({ tranId, amount: payment.amountBdt, product: payment.packageName, customer: { name: user.name ?? "", email: user.email, phone: parsed.data.phone.replace(/^\+88/, "") }, appUrl });
    return { url };
  } catch (error) {
    await prisma.payment.updateMany({ where: { id: payment.id, status: "PENDING" }, data: { status: "REJECTED", adminNote: "Gateway session খোলা যায়নি", reviewedAt: new Date(), reviewedBy: "sslcommerz" } });
    throw error;
  }
}

/**
 * A plan paid entirely with affiliate credit (credit payout mode): nothing to send, so it is
 * approved at once. Only when the credit covers the whole price.
 */
export async function payWithCredit(input: unknown) {
  const user = await requireUser();
  const choice = choiceSchema.strict().parse(input);
  const row = await paymentData(user.id, choice);
  if (row.amountBdt > 0) throw userError("রেফারের আয় দিয়ে পুরো দাম হচ্ছে না — বাকিটা bKash/Nagad-এ দিন।");
  const payment = await prisma.payment.create({
    data: { userId: user.id, ...row, source: "credit", method: "BKASH", senderNumber: "credit", transactionId: `CREDIT-${newTransactionId()}` },
  });
  await approvePayment(payment.id, "affiliate-credit", "রেফারের আয় দিয়ে কেনা");
  revalidateBilling();
  return { id: payment.id, label: payment.packageName };
}

// ---------- Admin ----------

/** One page of payments, pending ones first; `pending` is the total waiting across all pages. */
export async function listPaymentsForAdmin({ page, limit, status = "PENDING" }: { page: number; limit: number; status?: "PENDING" | "APPROVED" | "REJECTED" | "ALL" }) {
  await requireAdmin();
  const where = status === "ALL" ? {} : { status };
  const [total, pending] = await Promise.all([prisma.payment.count({ where }), prisma.payment.count({ where: { status: "PENDING" } })]);
  const lastPage = Math.max(1, Math.ceil(total / limit));
  const current = Math.min(Math.max(1, page), lastPage);
  const rows = await prisma.payment.findMany({
    where,
    // Pending: oldest first (first come, first served); otherwise newest first.
    orderBy: status === "PENDING" ? [{ createdAt: "asc" }, { id: "asc" }] : [{ status: "asc" }, { createdAt: "desc" }, { id: "asc" }],
    skip: (current - 1) * limit,
    take: limit,
    include: { user: { select: { name: true, email: true } } },
  });
  return { rows, total, pending, page: current };
}

export async function reviewPayment(input: unknown) {
  const admin = await requireAdmin();
  const { paymentId, approve, note } = z.object({ paymentId: z.string().min(1), approve: z.boolean(), note: z.string().trim().max(300).optional() }).parse(input);
  if (approve) await approvePayment(paymentId, admin.email, note);
  else await rejectPayment(paymentId, admin.email, note);
  revalidateBilling();
}

export async function savePaymentAccount(input: unknown) {
  await requireAdmin();
  const data = z.object({
    method: z.enum(["BKASH", "NAGAD"]),
    number: z.string().transform((value) => value.replace(/[\s-]/g, "")).refine((value) => /^(\+?88)?01[3-9]\d{8}$/.test(value), "Enter a valid 11-digit mobile number."),
    accountType: z.string().trim().min(1).max(30),
    enabled: z.boolean(),
  }).parse(input);
  await prisma.paymentAccount.upsert({ where: { method: data.method }, update: data, create: data });
  revalidateBilling();
}
