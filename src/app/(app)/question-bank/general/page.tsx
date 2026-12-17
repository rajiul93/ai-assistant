import { BANK_HOME, BankBreadcrumb, GENERAL } from "@/components/question-bank/bank-nav";
import { SubjectGrid } from "@/components/question-bank/bank-folders";
import { requireUser } from "@/lib/auth";
import { listBankSubjects } from "@/server/actions/question-bank-general";

export const metadata = { title: "General — প্রশ্ন ব্যাংক" };

/** General: one card per subject. */
export default async function BankGeneralPage() {
  await requireUser();
  const { subjects, canEdit } = await listBankSubjects();
  // No big "General" heading (owner, 2026-12-17): the breadcrumb already says it, and staff's
  // "+ Subject" sits at its right end, so the subjects start near the top on a phone.
  return <div>
    <h1 className="sr-only">General</h1>
    <SubjectGrid subjects={subjects} canEdit={canEdit} header={<BankBreadcrumb trail={[BANK_HOME, { label: GENERAL.label }]} />} />
  </div>;
}
