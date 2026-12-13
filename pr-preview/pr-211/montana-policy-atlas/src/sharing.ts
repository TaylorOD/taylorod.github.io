import { bills, defaultView, districtIds, districts, estimate, priorities, stages, type Priority, type Stage, type View } from "./data";
import { guideTopics, type GuideTopic } from "./guide-data";

export const publicRoot = "https://www.taylordorsett.com/montana-policy-atlas/";

export function shareCard(view: View) {
  if (view.tool === "guide") {
    const topic = view.topic ?? "power";
    const scope = view.scope ?? "policy";
    const entry = guideTopics[topic];
    return {
      slug: `guide-${topic}-${scope}`,
      title: `${entry.label} · Montana data-center ${scope === "project" ? "project review" : "briefing"}`,
      text: entry.title + " " + entry[scope],
    };
  }
  const district = districts[view.district];
  const place = `Montana HD ${view.district} · ${district.city}`;
  const bill = bills.find(b => b.id === view.bill);
  if (bill) return {
    slug: bill.id.toLowerCase().replace(" ", "-"),
    title: bill.id + " · " + bill.title,
    text: `2025 Montana Legislature. ${stages[bill.stage]}. ${bill.outcome}.`,
  };
  if (view.section === "bills" || view.priority !== "all" || view.stage !== "all") {
    const filters = [priorities[view.priority], stages[view.stage]].join(" · ");
    const count = bills.filter(b => (view.priority === "all" || view.priority === b.priority) && (view.stage === "all" || view.stage === b.stage)).length;
    return {
      slug: `hd-${view.district}-${view.priority}-${view.stage}`,
      title: place + " · Related bills",
      text: `${filters}. ${count} matching statewide ${count === 1 ? "measure" : "measures"} in the atlas’s 2025 Montana legislative records.`,
    };
  }
  const vehicle = estimate("vehicle", district.geo);
  return {
    slug: "hd-" + view.district,
    title: place,
    text: `An estimated ${vehicle.pct.toFixed(1)}% of district households had no vehicle available (2020–24 Census estimates). Explore vehicle access, electric heating and related Montana bills.`,
  };
}

export function* previewViews(): Generator<View> {
  for (const district of districtIds) {
    yield { ...defaultView, district };
    for (const priority of Object.keys(priorities) as Priority[]) {
      for (const stage of Object.keys(stages) as Stage[]) {
        yield { district, priority, stage, section: "bills" };
      }
    }
  }
  for (const bill of bills) yield { ...defaultView, bill: bill.id, section: "bills" };
  for (const topic of Object.keys(guideTopics) as GuideTopic[]) {
    for (const scope of ["project", "policy"] as const) yield { ...defaultView, tool: "guide", topic, scope };
  }
}

export function sharePayload(view: View) {
  const card = shareCard(view);
  const root = /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
    ? new URL("./", location.href) : new URL(publicRoot);
  const url = new URL("share/" + card.slug + ".html", root);
  // The preview path identifies the subject. Preserve the reader’s full return context too.
  const state = new URLSearchParams();
  for (const [key, value] of Object.entries(view)) if (value !== undefined) state.set(key, value);
  url.search = state.toString();
  const context = view.bill && view.tool !== "guide"
    ? ` From the HD ${view.district} brief (${priorities[view.priority]}, ${stages[view.stage]}).` : "";
  return { title: card.title, text: card.text + context, url: url.href };
}
