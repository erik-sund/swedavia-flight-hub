import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { getFlights, type Flight } from "@/lib/flights.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Avgång — Swedish airport flight board" },
      { name: "description", content: "Live arrivals and departures for Swedavia airports across Sweden." },
      { property: "og:title", content: "Avgång — Swedish airport flight board" },
      { property: "og:description", content: "Live arrivals and departures for Swedavia airports." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const AIRPORTS = [
  ["ARN", "Stockholm Arlanda"], ["GOT", "Göteborg Landvetter"], ["BMA", "Stockholm Bromma"],
  ["MMX", "Malmö"], ["LLA", "Luleå"], ["UME", "Umeå"], ["OSD", "Åre Östersund"],
  ["VBY", "Visby"], ["KRN", "Kiruna"], ["RNB", "Ronneby"],
] as const;

const hm = (iso: string | null) =>
  iso ? new Date(iso).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Stockholm" }) : "";

function tone(s: string) {
  const x = s.toLowerCase();
  if (/cancel|inställ/.test(x)) return "text-destructive";
  if (/delay|new time|försen/.test(x)) return "text-warn";
  if (/board|gate|final/.test(x)) return "text-board-accent animate-pulse";
  if (/land|depart|arriv/.test(x)) return "text-ok";
  return "text-board-muted";
}

function Index() {
  const [airport, setAirport] = useState("ARN");
  const [mode, setMode] = useState<"departures" | "arrivals">("departures");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [q, setQ] = useState("");
  const { data, isLoading, error } = useQuery({
    queryKey: ["flights", airport, mode, date],
    queryFn: () => getFlights({ data: { airport, mode, date } }),
    refetchInterval: 60_000,
  });
  const list = (data?.flights ?? []).filter((f: Flight) =>
    `${f.flight} ${f.place} ${f.airline}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <main className="min-h-screen bg-background px-4 py-8 md:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-board-accent">Swedavia · Flight info</p>
            <h1 className="mt-2 font-display text-5xl font-bold text-foreground md:text-6xl">
              {mode === "departures" ? "Avgångar" : "Ankomster"}
            </h1>
            <p className="mt-1 text-muted-foreground">{AIRPORTS.find((a) => a[0] === airport)?.[1]}</p>
          </div>
          {data && (
            <span className="rounded-full border border-border px-3 py-1 font-mono text-xs text-muted-foreground">
              {data.live ? "● Live data" : "○ Demo data"}
            </span>
          )}
        </header>

        <div className="mt-8 flex flex-wrap gap-3">
          <div className="flex rounded-lg bg-secondary p-1">
            {(["departures", "arrivals"] as const).map((m) => (
              <button key={m} onClick={() => setMode(m)}
                className={`rounded-md px-4 py-2 text-sm font-semibold capitalize transition ${mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                {m === "departures" ? "↗ Departures" : "↘ Arrivals"}
              </button>
            ))}
          </div>
          <select value={airport} onChange={(e) => setAirport(e.target.value)} className="field">
            {AIRPORTS.map(([c, n]) => <option key={c} value={c}>{c} — {n}</option>)}
          </select>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field" />
          <input placeholder="Search flight, city, airline" value={q} onChange={(e) => setQ(e.target.value)} className="field flex-1 min-w-48" />
        </div>

        <div className="board mt-6 overflow-x-auto">
          <table className="w-full min-w-[720px] font-mono text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-widest text-board-muted">
                <th className="p-4">Time</th><th>Flight</th><th>{mode === "departures" ? "To" : "From"}</th>
                <th>Airline</th><th>Term.</th><th>Gate</th><th className="pr-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && <tr><td colSpan={7} className="p-8 text-center text-board-muted">Loading board…</td></tr>}
              {error && <tr><td colSpan={7} className="p-8 text-center text-destructive">{(error as Error).message}</td></tr>}
              {!isLoading && !error && list.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-board-muted">No flights</td></tr>}
              {list.map((f) => (
                <tr key={f.id} className="border-t border-board-line text-board-fg hover:bg-board-line/40">
                  <td className="p-4">
                    <span className={f.estimated && f.estimated !== f.scheduled ? "line-through text-board-muted" : "text-lg"}>{hm(f.scheduled)}</span>
                    {f.estimated && f.estimated !== f.scheduled && <span className="ml-2 text-lg text-warn">{hm(f.estimated)}</span>}
                  </td>
                  <td className="font-bold text-board-accent">{f.flight}</td>
                  <td className="text-base uppercase">{f.place}</td>
                  <td className="text-board-muted">{f.airline}</td>
                  <td>{f.terminal}</td><td>{f.gate}</td>
                  <td className={`pr-4 uppercase ${tone(f.status)}`}>{f.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
