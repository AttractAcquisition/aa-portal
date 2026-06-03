interface MetricDay {
  metric_date: string;
  spend_cents: number;
  leads: number;
}

const W = 300;
const H = 72;
const PAD = 6;

function normalize(values: number[]): Array<[number, number]> {
  const max = Math.max(...values, 1);
  return values.map((v, i) => [
    PAD + (i / Math.max(values.length - 1, 1)) * (W - PAD * 2),
    PAD + (1 - v / max) * (H - PAD * 2),
  ]);
}

function polyline(pts: Array<[number, number]>): string {
  return pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
}

function area(pts: Array<[number, number]>): string {
  if (pts.length === 0) return "";
  const bottom = H - PAD;
  const first = pts[0];
  const last = pts[pts.length - 1];
  const body = pts.map(([x, y]) => `L${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return `M${first[0].toFixed(1)},${bottom} ${body} L${last[0].toFixed(1)},${bottom} Z`;
}

export default function AdChart({ data }: { data: MetricDay[] }) {
  const hasData = data.length > 1 && data.some((d) => d.spend_cents > 0);

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl bg-ink-200 p-8 text-center">
        <svg width="48" height="32" viewBox="0 0 48 32" className="mb-3 opacity-30">
          <polyline
            points="2,28 10,18 18,22 28,10 38,14 46,4"
            fill="none"
            stroke="#00E5C3"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <p className="text-sm text-paper-3">No ad performance data yet</p>
        <p className="mt-1 text-xs text-paper-3 opacity-60">
          Charts appear once your campaigns are running
        </p>
      </div>
    );
  }

  const spendPts = normalize(data.map((d) => d.spend_cents / 100));
  const leadPts = normalize(data.map((d) => d.leads));
  const totalSpend = data.reduce((a, d) => a + d.spend_cents, 0) / 100;
  const totalLeads = data.reduce((a, d) => a + d.leads, 0);
  const firstDate = data[0]?.metric_date ?? "";
  const lastDate = data[data.length - 1]?.metric_date ?? "";

  return (
    <div className="rounded-xl bg-ink-200 p-4">
      <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-paper-3">
        <span>
          <span className="text-teal font-medium">R{totalSpend.toFixed(0)}</span> total spend
        </span>
        <span>
          <span className="text-warn font-medium">{totalLeads}</span> leads
        </span>
        {firstDate && (
          <span className="ml-auto opacity-60">
            {firstDate.slice(5)} → {lastDate.slice(5)}
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00E5C3" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#00E5C3" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area(spendPts)} fill="url(#spendGrad)" />
        <polyline
          points={polyline(spendPts)}
          fill="none"
          stroke="#00E5C3"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {data.some((d) => d.leads > 0) && (
          <polyline
            points={polyline(leadPts)}
            fill="none"
            stroke="#F2C14E"
            strokeWidth="1.5"
            strokeDasharray="3 3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>

      <div className="mt-2 flex gap-4 text-xs text-paper-3">
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-teal inline-block" />
          Spend
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded inline-block" style={{ background: "#F2C14E" }} />
          Leads
        </span>
      </div>
    </div>
  );
}
