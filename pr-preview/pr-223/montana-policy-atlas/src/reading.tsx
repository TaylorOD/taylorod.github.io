import { renderToStaticMarkup } from "react-dom/server";
import {
  bills,
  districtIds,
  districts,
  estimate,
  metrics,
  source,
  stages,
} from "./data";
import { guideTopics } from "./guide-data";

const labels = {
  vehicle: "Households without a vehicle",
  transit: "Workers commuting by public transit",
  heat: "Occupied homes using electric heat",
};

export function renderReadingEdition() {
  return renderToStaticMarkup(
    <main className="reading">
      <p className="eyebrow">
        Independent Montana policy resource · Taylor Dorsett
      </p>
      <h1>Montana Policy Atlas</h1>
      <p>
        Explore energy and transportation in all 100 Montana House districts.
        Use the statewide records below to prepare a briefing on bills or data
        centers.
      </p>
      <p>
        <a href="#reading-districts">District figures</a> ·{" "}
        <a href="#reading-bills">Related bills</a> ·{" "}
        <a href="#reading-guide">Data-center guide</a>
      </p>
      <h2 id="reading-districts">District figures</h2>
      <p>
        2020–24 American Community Survey estimates. Margins of error are in
        percentage points at the 90% confidence level.
      </p>
      <p>
        <strong>Montana statewide:</strong> 4.7% of households had no vehicle
        available.{" "}
        <a href={source("vehicle", "0400000US30")}>Census table B08201</a>
      </p>
      {districtIds.map((id) => (
        <details key={id}>
          <summary>
            HD {id} · {districts[id].city}
          </summary>
          {(Object.keys(metrics) as (keyof typeof metrics)[]).map((key) => {
            const geo = districts[id].geo,
              value = estimate(key, geo);
            return (
              <p key={key}>
                <strong>{labels[key]}</strong> {value.pct.toFixed(1)}% ±
                {value.moe.toFixed(1)} · HD {id} ·{" "}
                <a href={source(key, geo)}>ACS {metrics[key]}</a>
              </p>
            );
          })}
        </details>
      ))}
      <h2 id="reading-bills">2025 statewide legislative records</h2>
      {bills.map((bill) => (
        <article key={bill.id}>
          <h3>
            {bill.id} · {bill.title}
          </h3>
          <p>
            {stages[bill.stage]} · {bill.outcome}
          </p>
          <p>
            {bill.summary} <a href={bill.history}>Action history</a>
          </p>
        </article>
      ))}
      <h2 id="reading-guide">Montana data-center guide</h2>
      {Object.values(guideTopics).map((topic) => (
        <article key={topic.label}>
          <h3>{topic.title}</h3>
          <p>{topic.background}</p>
          <p>
            <strong>Statewide briefing.</strong> {topic.policy}
          </p>
          <p>
            <strong>Project review.</strong> {topic.project}
          </p>
          <p>
            {topic.record} <a href={topic.url}>{topic.evidence}</a>
          </p>
        </article>
      ))}
    </main>,
  );
}
