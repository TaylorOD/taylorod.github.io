import estimates from "./estimates.json";
import missoulaMap from "./maps/hd100.svg";
import bozemanMap from "./maps/hd65.svg";

export const districts = {
  "100": {
    city: "Missoula",
    geo: "620L900US30100",
    map: missoulaMap,
    brief:
      "For a transit partner, start with HB 764 and the county’s role in expanding service. For an energy briefing, compare local reliance on electric heat with proposals for utility bill credits.",
  },
  "65": {
    city: "Bozeman",
    geo: "620L900US30065",
    map: bozemanMap,
    brief:
      "Bozeman’s Brian Close sponsored HB 764, the transit expansion law. Local vehicle estimates have a wide margin of error. Electric heating offers a second starting point for an affordability briefing.",
  },
} as const;
export type District = keyof typeof districts;
export const priorities = {
  all: "All priorities",
  transit: "Transit",
  affordability: "Energy affordability",
} as const;
export const stages = {
  all: "All stages",
  introduced: "Introduced",
  passed: "Passed",
  enacted: "Enacted",
} as const;
export type Priority = keyof typeof priorities;
export type Stage = keyof typeof stages;
export type View = { district: District; priority: Priority; stage: Stage; section?: "bills"; bill?: string };
export const defaultView: View = {
  district: "100",
  priority: "all",
  stage: "all",
};
export function readView(hash: string): View {
  const params = new URLSearchParams(hash.slice(1));
  function pick<T extends string>(
    name: string,
    choices: Record<T, unknown>,
    fallback: T,
  ): T {
    const value = params.get(name);
    return value && Object.hasOwn(choices, value) ? (value as T) : fallback;
  }
  const priority = pick("priority", priorities, "all");
  const stage = pick("stage", stages, "all");
  const bill = bills.find(b => b.id === params.get("bill") && (priority === "all" || b.priority === priority) && (stage === "all" || b.stage === stage));
  return {
    district: pick("district", districts, "100"),
    priority, stage,
    ...(params.get("section") === "bills" || bill ? {section: "bills" as const} : {}),
    ...(bill ? {bill:bill.id} : {}),
  };
}
export function viewUrl(view: View) {
  const url = new URL(window.location.href);
  url.hash = new URLSearchParams(Object.entries(view).filter(([, value]) => value !== undefined)).toString();
  return url;
}

export const stateGeo = "0400000US30";
export const metrics = {
  vehicle: "B08201",
  transit: "B08301",
  heat: "B25040",
} as const;
export type Metric = keyof typeof metrics;
export type Geography = keyof typeof estimates;
export function source(metric: Metric, geo: Geography) {
  return (
    "https://data.census.gov/table/ACSDT5Y2024." + metrics[metric] + "?g=" + geo
  );
}
export function estimate(metric: Metric, geo: Geography) {
  const [count, countMoe, total, totalMoe] = estimates[geo][metric];
  const share = count / total;
  // ACS derived proportion, 90% MOE. Use the ratio formula if the radicand is negative.
  const squared = countMoe ** 2 - (share * totalMoe) ** 2;
  const moe =
    (Math.sqrt(
      squared >= 0 ? squared : countMoe ** 2 + (share * totalMoe) ** 2,
    ) /
      total) *
    100;
  return { count, total, pct: share * 100, moe };
}
type Measure = {
  id: string;
  title: string;
  priority: Exclude<Priority, "all">;
  stage: Exclude<Stage, "all">;
  outcome: string;
  summary: string;
  record: string;
  history: string;
};
const tracker =
  "https://projects.montanafreepress.org/capitol-tracker-2025/bills/";
const legislature = "https://bills.legmt.gov/#/laws/bill/2/";
export const bills: Measure[] = [
  {
    id: "HB 764",
    title: "Expanding local transit districts",
    priority: "transit",
    stage: "enacted",
    outcome: "Signed May 8, 2025",
    summary:
      "County commissions can initiate the process to create or expand an urban transportation district. This gives a transit partner a concrete starting point for a service-area discussion.",
    record: legislature + "LC3179?open_tab=sum",
    history: tracker + "hb-764/",
  },
  {
    id: "SB 188",
    title: "Bill credits for shared solar",
    priority: "affordability",
    stage: "passed",
    outcome: "Veto sustained July 14, 2025",
    summary:
      "Both chambers approved subscriber credits for power from shared solar facilities. The governor vetoed the bill and the override failed. These proposed credits never took effect under this bill.",
    record: "https://gov.mt.gov/_docs/governor/SB_188_Final_Veto_Letter.pdf",
    history: tracker + "sb-188/",
  },
  {
    id: "HB 670",
    title: "Unused power credits for energy assistance",
    priority: "affordability",
    stage: "introduced",
    outcome: "Died in process May 20, 2025",
    summary:
      "The proposal would have transferred unused customer-generated electricity credits to low-income energy assistance. A House committee tabled it before a floor vote.",
    record: legislature + "LC4353?open_tab=sum",
    history: tracker + "hb-670/",
  },
  {
    id: "SJ 19",
    title: "Studying passenger transportation",
    priority: "transit",
    stage: "passed",
    outcome: "Resolution adopted April 24, 2025",
    summary:
      "This joint resolution requests an interim study of passenger service and public transit. Both chambers adopted the study request. It creates no service or funding entitlement.",
    record: legislature + "LC0665?open_tab=sum",
    history: tracker + "sj-19/",
  },
];
