import { notFound } from "next/navigation";
import { ContentAdmin } from "@/components/admin/content-admin";
import { requireUser } from "@/lib/auth";
import { getSiteContent } from "@/server/actions/site-content";
import { can } from "@/server/roles";

export const metadata = { title: "Content management — Medhabi BD" };

/** Links and text staff set for everyone (the `content` permission). */
export default async function ContentAdminPage() {
  const me = await requireUser();
  if (!(await can(me, "content"))) notFound();
  return <ContentAdmin spots={await getSiteContent()} />;
}
