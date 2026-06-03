import { useEffect, useState, useCallback } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../supabase";
import AdChart from "../components/AdChart";

const STAGE_LABELS: Record<string, string> = {
  source: "Getting started",
  cold: "In our pipeline",
  contacted: "In conversation",
  engaged: "Actively engaged",
  booked: "Strategy booked",
  onboarding: "Onboarding",
  active: "Live & active",
  delivering: "Live & delivering",
};

const TIER_LABELS: Record<string, string> = {
  proof_sprint: "Proof Sprint",
  proof_brand: "Proof Brand",
  authority_brand: "Authority Brand",
};

interface PortalView {
  business_name?: string;
  stage?: string;
  metrics?: {
    leads?: number;
    conversions?: number;
    spend_cents?: number;
    campaigns?: number;
  };
  contract?: {
    tier?: string;
    status?: string;
    mrr_cents?: number;
    starts_at?: string;
    ends_at?: string;
  } | null;
}

interface Asset {
  id: string;
  kind: string;
  title: string | null;
  status: string;
  storage_path: string | null;
  created_at: string;
}

interface MetricDay {
  metric_date: string;
  spend_cents: number;
  leads: number;
}

interface Props {
  session: Session;
  entityId: string;
}

function fmt(cents: number) {
  if (cents >= 100000) return `R${(cents / 100).toFixed(0)}`;
  return `R${(cents / 100).toFixed(2)}`;
}

export default function Dashboard({ session, entityId }: Props) {
  const [view, setView] = useState<PortalView | null>(null);
  const [queue, setQueue] = useState<Asset[]>([]);
  const [adMetrics, setAdMetrics] = useState<MetricDay[]>([]);
  const [mjrAsset, setMjrAsset] = useState<Asset | null | undefined>(undefined);
  const [mjrUrl, setMjrUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Aggregated portal view from the edge function
      const { data: syncData, error: syncErr } = await supabase.functions.invoke(
        "client-portal-sync",
        { body: { entity_id: entityId } },
      );
      if (syncErr) throw syncErr;
      setView(syncData as PortalView);

      // Assets awaiting review (RLS-scoped to this client's entity)
      const { data: queueData } = await supabase
        .from("assets")
        .select("id, kind, title, status, storage_path, created_at")
        .eq("status", "review")
        .order("created_at", { ascending: false });
      setQueue((queueData as Asset[]) ?? []);

      // Ad metrics for charting (RLS scoped via campaigns.entity_id)
      const { data: metricsData } = await supabase
        .from("ad_metrics")
        .select("metric_date, spend_cents, leads")
        .order("metric_date", { ascending: true });
      setAdMetrics((metricsData as MetricDay[]) ?? []);

      // MJR asset
      const { data: mjrData } = await supabase
        .from("assets")
        .select("id, kind, title, status, storage_path, created_at")
        .eq("kind", "mjr")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      const mjr = (mjrData as Asset) ?? null;
      setMjrAsset(mjr);

      if (mjr?.storage_path) {
        const { data: signedData } = await supabase.storage
          .from("mjrs")
          .createSignedUrl(mjr.storage_path, 3600);
        setMjrUrl(signedData?.signedUrl ?? null);
      }
    } catch (e: unknown) {
      setError(
        e instanceof Error ? e.message : "Failed to load your portal data.",
      );
    } finally {
      setLoading(false);
    }
  }, [entityId]);

  useEffect(() => { load(); }, [load]);

  async function review(id: string, decision: "approved" | "draft") {
    setQueue((q) => q.filter((a) => a.id !== id));
    const { error: updateErr } = await supabase
      .from("assets")
      .update({ status: decision })
      .eq("id", id);
    if (updateErr) {
      // Reconcile: re-add the item back on failure
      load();
    }
  }

  const m = view?.metrics ?? {};
  const stageName = STAGE_LABELS[view?.stage ?? ""] ?? view?.stage ?? "";
  const tierName = TIER_LABELS[view?.contract?.tier ?? ""] ?? view?.contract?.tier ?? "";

  const hasRealData = !loading && view != null;
  const isEmpty = hasRealData && !m.leads && !m.conversions && !m.spend_cents && !m.campaigns;

  return (
    <div className="mx-auto max-w-3xl min-h-screen bg-ink px-4 pb-16 pt-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-8">
        <div>
          <p className="font-mono text-xs tracking-widest text-teal uppercase mb-1">
            Client Portal
          </p>
          <h1 className="font-serif text-3xl text-paper">
            {view?.business_name ?? session.user.email}
          </h1>
          {stageName && (
            <span className="mt-2 inline-block rounded-full bg-ink-50 px-3 py-1 text-xs text-paper-2">
              {stageName}
            </span>
          )}
        </div>
        <button
          onClick={() => supabase.auth.signOut()}
          className="shrink-0 text-xs text-paper-3 underline mt-1"
        >
          Sign out
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-neg/30 bg-neg/10 p-4 text-sm text-neg">
          {error}
          <button onClick={load} className="ml-3 underline">
            Retry
          </button>
        </div>
      )}

      {loading && !view && (
        <div className="flex items-center gap-3 mb-8">
          <span className="h-2 w-2 animate-pulse rounded-full bg-teal" />
          <p className="text-sm text-paper-3">Loading your results…</p>
        </div>
      )}

      {/* KPI cards */}
      <section className="mb-8">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Kpi
            label="Leads"
            value={m.leads ?? 0}
            empty={isEmpty}
            exampleVal={24}
          />
          <Kpi
            label="Conversions"
            value={m.conversions ?? 0}
            empty={isEmpty}
            exampleVal={6}
          />
          <Kpi
            label="Ad spend"
            value={m.spend_cents != null ? fmt(m.spend_cents) : "R0"}
            empty={isEmpty}
            exampleVal="R4 800"
          />
          <Kpi
            label="Campaigns"
            value={m.campaigns ?? 0}
            empty={isEmpty}
            exampleVal={2}
          />
        </div>
        {isEmpty && (
          <p className="mt-3 text-center text-xs text-paper-3 opacity-60">
            Example figures shown — real data appears once your campaigns launch
          </p>
        )}
      </section>

      {/* Ad performance */}
      <section className="mb-8">
        <h2 className="font-serif text-xl text-paper mb-3">Ad performance</h2>
        <AdChart data={adMetrics} />
      </section>

      {/* Plan context */}
      {(view?.contract || hasRealData) && (
        <section className="mb-8">
          <h2 className="font-serif text-xl text-paper mb-3">Your plan</h2>
          <div className="rounded-xl bg-ink-200 p-4">
            {view?.contract ? (
              <div className="flex flex-wrap gap-y-3 gap-x-6">
                <div>
                  <p className="text-xs text-paper-3 uppercase tracking-wide">
                    Tier
                  </p>
                  <p className="mt-1 text-paper font-medium">
                    {tierName || "—"}
                  </p>
                </div>
                {view.contract.mrr_cents != null && (
                  <div>
                    <p className="text-xs text-paper-3 uppercase tracking-wide">
                      Monthly
                    </p>
                    <p className="mt-1 text-teal font-mono">
                      {fmt(view.contract.mrr_cents)}/mo
                    </p>
                  </div>
                )}
                {view.contract.starts_at && (
                  <div>
                    <p className="text-xs text-paper-3 uppercase tracking-wide">
                      Started
                    </p>
                    <p className="mt-1 text-paper-2 text-sm">
                      {view.contract.starts_at}
                    </p>
                  </div>
                )}
                {view.contract.ends_at && (
                  <div>
                    <p className="text-xs text-paper-3 uppercase tracking-wide">
                      Ends
                    </p>
                    <p className="mt-1 text-paper-2 text-sm">
                      {view.contract.ends_at}
                    </p>
                  </div>
                )}
                <div>
                  <p className="text-xs text-paper-3 uppercase tracking-wide">
                    Status
                  </p>
                  <span
                    className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                      view.contract.status === "active"
                        ? "bg-teal/10 text-teal"
                        : "bg-ink-50 text-paper-2"
                    }`}
                  >
                    {view.contract.status ?? "—"}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-paper-3">
                No active contract on file yet.
              </p>
            )}
          </div>
        </section>
      )}

      {/* MJR download */}
      {mjrAsset !== undefined && mjrAsset !== null && (
        <section className="mb-8">
          <h2 className="font-serif text-xl text-paper mb-3">
            Missed Jobs Report
          </h2>
          <div className="flex items-center justify-between rounded-xl bg-ink-200 p-4">
            <div>
              <p className="text-paper text-sm">
                {mjrAsset.title ?? "Latest MJR"}
              </p>
              <p className="text-xs text-paper-3 mt-0.5">
                {mjrAsset.created_at.slice(0, 10)}
              </p>
            </div>
            {mjrUrl ? (
              <a
                href={mjrUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-teal px-4 py-2 text-sm font-medium text-ink hover:opacity-90 transition-opacity"
              >
                Download
              </a>
            ) : (
              <span className="text-xs text-paper-3">Preparing link…</span>
            )}
          </div>
        </section>
      )}

      {/* Content review queue */}
      <section>
        <h2 className="font-serif text-xl text-paper mb-3">
          Content to review
        </h2>
        {loading && queue.length === 0 ? (
          <p className="text-sm text-paper-3">Loading…</p>
        ) : queue.length === 0 ? (
          <div className="rounded-xl bg-ink-200 p-6 text-center">
            <p className="text-sm text-paper-3">Nothing to review right now.</p>
            <p className="text-xs text-paper-3 mt-1 opacity-60">
              We'll notify you when content is ready for your approval.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {queue.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between rounded-xl bg-ink-200 p-4 gap-4"
              >
                <div className="min-w-0">
                  <p className="text-paper truncate">
                    {a.title ?? a.kind}
                  </p>
                  <p className="text-xs text-paper-3 mt-0.5 capitalize">
                    {a.kind} · {a.created_at.slice(0, 10)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    onClick={() => review(a.id, "approved")}
                    className="rounded-lg bg-teal px-4 py-2 text-sm font-medium text-ink hover:opacity-90 transition-opacity"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => review(a.id, "draft")}
                    className="rounded-lg bg-ink-50 px-4 py-2 text-sm text-paper-2 hover:bg-ink-100 transition-colors"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Kpi({
  label,
  value,
  empty,
  exampleVal,
}: {
  label: string;
  value: string | number;
  empty: boolean;
  exampleVal: string | number;
}) {
  const displayVal = empty ? exampleVal : value;
  return (
    <div className="rounded-xl bg-ink-200 p-4">
      <p className="text-xs uppercase tracking-wide text-paper-3">{label}</p>
      <p
        className={`mt-1 font-mono text-2xl ${empty ? "text-paper-3 opacity-50" : "text-paper"}`}
      >
        {displayVal}
      </p>
      {empty && (
        <p className="text-xs text-paper-3 opacity-40 mt-0.5">example</p>
      )}
    </div>
  );
}
