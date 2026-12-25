import { NotificationsView } from "@/components/collaboration/notifications-view";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Notifications — Medhabi BD" };

export default async function NotificationsPage() {
  await requireUser();
  return <NotificationsView />;
}
