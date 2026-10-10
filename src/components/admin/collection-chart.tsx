const fmt = (v: number) => `${new Intl.NumberFormat("fr-FR").format(v)} F`;
const month = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("fr-FR", {month: "short", timeZone: "UTC"});
const SERIES = [{key: "expected", label: "Attendu", color: "#1557FF"}, {key: "collected", label: "Encaissé", color: "#10C978"}] as const;

/** Grouped bars: expected vs collected per month. Hover/focus shows the values; a table follows for screen readers. */
export function CollectionChart({data}: {data: {month: string; expected: number; collected: number}[]}) {
  const max = Math.max(1, ...data.flatMap(d => [d.expected, d.collected]));
  return <figure>
    <div className="flex flex-wrap gap-4 text-sm text-slate-600" aria-hidden="true">{SERIES.map(s => <span key={s.key} className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm" style={{background: s.color}}/>{s.label}</span>)}</div>
    <div className="relative mt-4 h-56 border-b border-slate-200" aria-hidden="true">
      {[.25, .5, .75, 1].map(f => <div key={f} className="absolute inset-x-0 border-t border-dashed border-slate-100" style={{bottom: `${f * 100}%`}}/>)}
      <div className="relative flex h-full items-end justify-around gap-2">{data.map(d => <div key={d.month} tabIndex={0} className="group relative flex h-full flex-1 items-end justify-center gap-[2px] rounded-md outline-none hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-brand-blue">
        {SERIES.map(s => <div key={s.key} className="w-[min(22px,35%)] rounded-t-[4px]" style={{height: `${(d[s.key] / max) * 100}%`, minHeight: d[s.key] ? 2 : 0, background: s.color}}/>)}
        <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden w-max -translate-x-1/2 rounded-xl border border-brand-line bg-white px-3 py-2 text-xs shadow-lg group-hover:block group-focus-visible:block">
          <b className="capitalize">{month(d.month)}</b>{SERIES.map(s => <div key={s.key} className="mt-1 flex items-center gap-2"><span className="h-2 w-2 rounded-sm" style={{background: s.color}}/>{s.label} <b className="ml-auto pl-3">{fmt(d[s.key])}</b></div>)}
        </div>
      </div>)}</div>
    </div>
    <div className="mt-2 flex justify-around text-xs capitalize text-slate-500" aria-hidden="true">{data.map(d => <span key={d.month} className="flex-1 text-center">{month(d.month)}</span>)}</div>
    <table className="sr-only"><caption>Loyers attendus et encaissés sur 6 mois</caption><thead><tr><th>Mois</th><th>Attendu</th><th>Encaissé</th></tr></thead>
      <tbody>{data.map(d => <tr key={d.month}><td>{month(d.month)}</td><td>{fmt(d.expected)}</td><td>{fmt(d.collected)}</td></tr>)}</tbody></table>
  </figure>;
}
