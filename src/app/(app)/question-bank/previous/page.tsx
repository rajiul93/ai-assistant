import { BANK_HOME, BankBreadcrumb, PREVIOUS } from "@/components/question-bank/bank-nav";
import { CategoryGrid } from "@/components/question-bank/bank-folders";
import { requireUser } from "@/lib/auth";
import { listBankCategories } from "@/server/actions/question-bank";

export const metadata = { title: "বিগত বছরের প্রশ্ন — প্রশ্ন ব্যাংক" };

/** বিগত বছরের প্রশ্ন: one card per exam/category. */
export default async function BankPreviousPage() {
  await requireUser();
  const { categories, canEdit } = await listBankCategories();
  // Same compact layout as General (owner, 2026-12-17): no big heading, "+ Category" at the
  // breadcrumb's right end, one short row per category on phones.
  return <div>
    <h1 className="sr-only">বিগত বছরের প্রশ্ন</h1>
    <CategoryGrid categories={categories} canEdit={canEdit} header={<BankBreadcrumb trail={[BANK_HOME, { label: PREVIOUS.label }]} />} />
  </div>;
}
