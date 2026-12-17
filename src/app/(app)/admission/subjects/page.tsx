import { ADMISSION_SUBJECTS, BankBreadcrumb } from "@/components/question-bank/bank-nav";
import { SubjectGrid } from "@/components/question-bank/bank-folders";
import { requireUser } from "@/lib/auth";
import { listBankSubjects } from "@/server/actions/question-bank-general";

export const metadata = { title: "বিষয়ভিত্তিক পড়া — অ্যাডমিশন" };

/**
 * The admission track's বিষয়ভিত্তিক পড়া: the same subjects, chapters and lessons as the job
 * track's (/question-bank/general) — owner, 2026-12-17: both study the same, no separate content.
 * Staff add and edit here too; it is one shared bank.
 */
export default async function AdmissionSubjectsPage() {
  await requireUser();
  const { subjects, canEdit } = await listBankSubjects();
  return <div>
    <h1 className="sr-only">বিষয়ভিত্তিক পড়া</h1>
    <SubjectGrid subjects={subjects} canEdit={canEdit} base={ADMISSION_SUBJECTS.href} header={<BankBreadcrumb trail={[{ label: "অ্যাডমিশন" }, { label: ADMISSION_SUBJECTS.label }]} />} />
  </div>;
}
