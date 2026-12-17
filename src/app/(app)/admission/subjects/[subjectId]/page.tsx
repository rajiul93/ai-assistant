import { notFound } from "next/navigation";
import { ADMISSION_SUBJECTS, BankBreadcrumb } from "@/components/question-bank/bank-nav";
import { ChapterGrid } from "@/components/question-bank/bank-folders";
import { requireUser } from "@/lib/auth";
import { getBankSubject } from "@/server/actions/question-bank-general";

/** One subject's chapters, for the admission track (same data as /question-bank/general/[subjectId]). */
export default async function AdmissionSubjectPage(props: PageProps<"/admission/subjects/[subjectId]">) {
  await requireUser();
  const subject = await getBankSubject((await props.params).subjectId);
  if (!subject) notFound();
  return <div className="space-y-4">
    <BankBreadcrumb trail={[{ label: "অ্যাডমিশন" }, ADMISSION_SUBJECTS, { label: subject.name }]} />
    <h1 className="text-2xl font-semibold tracking-tight">{subject.name}</h1>
    <ChapterGrid subjectId={subject.id} chapters={subject.chapters} others={subject.others} canEdit={subject.canEdit} base={ADMISSION_SUBJECTS.href} />
  </div>;
}
