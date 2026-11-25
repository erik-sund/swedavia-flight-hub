import { createServerFn } from "@tanstack/react-start";

export type Flight = {
  id: string; flight: string; airline: string; place: string;
  scheduled: string; estimated: string | null; terminal: string; gate: string; status: string;
};

type Input = { airport: string; mode: "arrivals" | "departures"; date: string };

const pick = (o: any, ...k: string[]) => k.reduce((a, x) => (a == null ? a : a[x]), o);

function demo(mode: Input["mode"], date: string): Flight[] {
  const places = ["London", "Copenhagen", "Oslo", "Helsinki", "Frankfurt", "Amsterdam", "Paris", "Luleå", "Malmö", "Berlin", "Reykjavik", "New York"];
  const airlines = ["SAS", "Norwegian", "Lufthansa", "KLM", "Finnair", "Air France", "BRA"];
  const statuses = ["On time", "Boarding", "Delayed", "Landed", "Gate closed", "Cancelled"];
  return places.map((p, i) => {
    const t = new Date(`${date}T${String(6 + i).padStart(2, "0")}:${i % 2 ? "35" : "10"}:00`);
    const s = statuses[i % statuses.length]!;
    return {
      id: String(i), flight: `${["SK", "DY", "LH", "KL", "AY", "AF", "TF"][i % 7]}${400 + i * 37}`,
      airline: airlines[i % airlines.length]!, place: p, scheduled: t.toISOString(),
      estimated: s === "Delayed" ? new Date(t.getTime() + 40 * 60000).toISOString() : null,
      terminal: String(2 + (i % 4)), gate: mode === "departures" ? `F${30 + i}` : "", status: s,
    };
  });
}

export const getFlights = createServerFn({ method: "GET" })
  .inputValidator((d: Input) => d)
  .handler(async ({ data }): Promise<{ flights: Flight[]; live: boolean }> => {
    const key = process.env["SWEDAVIA_API_KEY"];
    if (!key) return { flights: demo(data.mode, data.date), live: false };
    const res = await fetch(`https://api.swedavia.se/flightinfo/v2/${data.airport}/${data.mode}/${data.date}`, {
      headers: { "Ocp-Apim-Subscription-Key": key, Accept: "application/json" },
    });
    if (!res.ok) throw new Error(`Swedavia API error ${res.status}`);
    const json: any = await res.json();
    const arr = data.mode === "arrivals";
    const flights: Flight[] = (json.flights ?? []).map((f: any, i: number) => {
      const time = arr ? f.arrivalTime : f.departureTime;
      return {
        id: `${f.flightId}-${i}`, flight: f.flightId ?? "",
        airline: pick(f, "airlineOperator", "name") ?? "",
        place: (arr ? f.departureAirportEnglish : f.arrivalAirportEnglish) ?? "",
        scheduled: time?.scheduledUtc ?? "", estimated: time?.estimatedUtc ?? null,
        terminal: pick(f, "locationAndStatus", "terminal") ?? "",
        gate: pick(f, "locationAndStatus", "gate") ?? "",
        status: pick(f, "locationAndStatus", "flightLegStatusEnglish") ?? "",
      };
    });
    flights.sort((a, b) => a.scheduled.localeCompare(b.scheduled));
    return { flights, live: true };
  });
