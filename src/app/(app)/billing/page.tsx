import { BillingView } from "@/components/billing/billing-view";
import { isTrack } from "@/lib/tracks";
import { getBillingOverview } from "@/server/actions/billing";

const results = ["success", "pending", "failed", "cancelled"] as const;

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ payment?: string; track?: string }> }) {
  const [overview, { payment, track }] = await Promise.all([getBillingOverview(), searchParams]);
  return <BillingView overview={overview} paymentResult={results.find((value) => value === payment)} initialTrack={isTrack(track) ? track : undefined} />;
}
