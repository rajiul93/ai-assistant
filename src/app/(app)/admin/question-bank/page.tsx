import { notFound } from "next/navigation";
import { BankUpload } from "@/components/question-bank/bank-upload";
import { requireUser } from "@/lib/auth";
import { listAllBankSets } from "@/server/actions/question-bank";
import { can } from "@/server/roles";

export const metadata = { title: "প্রশ্ন ব্যাংক আপলোড — Medhabi BD" };

export default async function BankUploadPage() {
  const me = await requireUser();
  if (!(await can(me, "question_bank"))) notFound();
  return <BankUpload sets={await listAllBankSets()} />;
}
