import { redirect } from "next/navigation";
import { WelcomeFlow } from "@/components/onboarding/welcome-flow";
import { requireUser } from "@/lib/auth";
import { getBillingOverview } from "@/server/actions/billing";
import { isAdminUser } from "@/server/roles";
import { trackRows } from "@/server/tracks";

export const metadata = { title: "শুরু করো — Medhabi BD" };

/**
 * The first screen after the first sign-in (owner, 2026-12-16): pick admission or job, then that
 * track's plan cards (free week, 1 / 3 / 6 months). Shown until the user has a track; staff never
 * need it. Lives outside the (app) group, whose layout sends track-less customers here.
 */
export default async function WelcomePage() {
  const user = await requireUser();
  if (await isAdminUser(user) || (await trackRows(user.id)).length) redirect("/dashboard");
  return <WelcomeFlow name={user.name?.split(" ")[0] ?? null} overview={await getBillingOverview()} />;
}
