import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  bills,
  defaultView,
  districts,
  districtIds,
  estimate,
  metrics,
  priorities,
  readView,
  source,
  stages,
  stateGeo,
  viewUrl,
} from "./data";
import type {
  District,
  Geography,
  Metric,
  Priority,
  Stage,
  View,
} from "./data";
import "./style.css";
import { Guide } from "./Guide";

function Icon({
  name,
  size = 18,
}: {
  name: "share" | "down" | "pin" | "bus" | "bolt" | "book" | "check" | "filter";
  size?: number;
}) {
  const paths = {
    share: (
      <>
        <path
          d="m10 13 4-4m-6 6-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0"
          transform="translate(2 1)"
        />
        <path d="m12 8 2-2a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0" />
      </>
    ),
    down: <path d="M12 4v15m-6-6 6 6 6-6" />,
    pin: (
      <>
        <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" />
        <circle cx="12" cy="10" r="2" />
      </>
    ),
    bus: (
      <>
        <rect x="4" y="4" width="16" height="14" rx="3" />
        <path d="M4 11h16m-12 3h1m6 0h1M7 18v2m10-2v2" />
      </>
    ),
    bolt: <path d="m14 2-9 12h6l-1 8 9-13h-6z" />,
    book: (
      <>
        <path d="M4 4h12l4 4v12H4zM15 4v5h5M8 12h8m-8 4h6" />
      </>
    ),
    check: <path d="m4 12 5 5L20 6" />,
    filter: (
      <>
        <path d="M3 7h7m4 0h7M3 17h12m4 0h2" />
        <circle cx="12" cy="7" r="2" />
        <circle cx="17" cy="17" r="2" />
      </>
    ),
  };
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
function Fieldmark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" width="36" height="36">
      <rect x="1" y="1" width="38" height="38" rx="6" fill="#242622" />
      <g fill="none" stroke="#fffaf0" strokeWidth="1.6">
        <path d="m6 26 9-15 5 7 4-5 10 14M8 30l8-13 6 9 3-5 6 9M13 31l4-7 5 7" />
      </g>
    </svg>
  );
}
function External({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}{" "}
      <svg
        className="external-icon"
        aria-hidden="true"
        width="10"
        height="10"
        viewBox="0 0 12 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      >
        <path d="M2 10 10 2M3 2h7v7" />
      </svg>
    </a>
  );
}
function goTo(id: string) {
  const el = document.getElementById(id);
  el?.focus({ preventScroll: true });
  el?.scrollIntoView({ block: "start" });
}
function SourceLine({
  geo,
  label,
  metric,
}: {
  geo: Geography;
  label: string;
  metric: Metric;
}) {
  return (
    <p className="source">
      {label} · 2020–24 ·{" "}
      <External href={source(metric, geo)}>ACS {metrics[metric]}</External>
    </p>
  );
}
function VehicleChart({ district }: { district: District }) {
  const geo = districts[district].geo;
  const selected = estimate("vehicle", geo);
  const limit = 4 * Math.ceil(Math.max(16, selected.pct + selected.moe) / 4);
  return (
    <article className="chart panel">
      <span className="eyebrow">
        <Icon name="bus" size={16} /> Transportation
      </span>
      <h3>Households without a vehicle</h3>
      <p className="desc">Share of all households, compared with Montana.</p>
      <div className="bars">
        {(
          [
            { geo, label: "House District " + district },
            { geo: stateGeo, label: "Montana statewide" },
          ] as const
        ).map(({ geo: g, label }) => {
          const { pct, moe } = estimate("vehicle", g);
          return (
            <div
              className={"bar-row " + (g === stateGeo ? "state" : "")}
              key={g}
            >
              <div className="bar-label">
                <span>{label}</span>
                <b>{pct.toFixed(1)}%</b>
              </div>
              <div className="track" aria-hidden="true">
                <div
                  className="fill"
                  style={{ width: (pct / limit) * 100 + "%" }}
                />
                <div
                  className="whisker"
                  style={{
                    left: (Math.max(0, pct - moe) / limit) * 100 + "%",
                    width:
                      ((pct + moe - Math.max(0, pct - moe)) / limit) * 100 +
                      "%",
                  }}
                />
              </div>
            </div>
          );
        })}
        <div className="ticks" aria-hidden="true">
          {[0, limit / 4, limit / 2, (limit * 3) / 4, limit].map((n) => (
            <span key={n}>{n}%</span>
          ))}
        </div>
      </div>
      <p className="key">
        <i aria-hidden="true" /> Whiskers show 90% margins of error.
      </p>
      <p className="insight">
        {district === "100"
          ? "About one in nine households has no vehicle available. Ask which everyday trips current routes serve."
          : "Vehicle access helps identify households to ask about transit. Check service hours and destinations with local riders."}
      </p>
      <p className="source">
        2020–24 ACS B08201 ·{" "}
        <External href={source("vehicle", geo)}>HD {district}</External> ·{" "}
        <External href={source("vehicle", stateGeo)}>Montana</External>
      </p>
      <details className="method">
        <summary>Chart data and method</summary>
        <p>
          HD {district} has an estimated{" "}
          {selected.count.toLocaleString("en-US")} of{" "}
          {selected.total.toLocaleString("en-US")} households without a vehicle,
          or {selected.pct.toFixed(1)}% ±{selected.moe.toFixed(1)} percentage
          points. Montana’s estimate is 4.7% ±
          {estimate("vehicle", stateGeo).moe.toFixed(1)} points. The ACS
          measures vehicle availability. Route coverage and trip purpose require
          other data.
        </p>
      </details>
    </article>
  );
}
function Indicators({ district }: { district: District }) {
  const geo = districts[district].geo;
  return (
    <article className="indicators panel">
      <span className="eyebrow">
        <Icon name="bolt" size={16} /> Energy &amp; mobility
      </span>
      <h3>Briefing figures</h3>
      {(
        [
          { metric: "transit", title: "Workers commuting by public transit" },
          { metric: "heat", title: "Homes heated primarily by electricity" },
        ] as const
      ).map(({ metric, title }) => {
        const { pct, moe } = estimate(metric, geo);
        return (
          <div className="figure-row" key={metric}>
            <div className="figval">
              {pct.toFixed(1)}
              <small>%</small>
            </div>
            <div>
              <strong>{title}</strong>
              <SourceLine metric={metric} geo={geo} label={"HD " + district} />
              <span className="uncertainty">
                ±{moe.toFixed(1)} percentage points
              </span>
            </div>
          </div>
        );
      })}
      <div className="figure-row wind">
        <div className="figval">
          5.82<small> TWh</small>
        </div>
        <div>
          <strong>Utility-scale wind generation</strong>
          <p className="source">
            Montana statewide · 2024 ·{" "}
            <External href="https://www.eia.gov/electricity/annual/html/epa_03_18.html">
              EIA Table 3.18
            </External>
          </p>
        </div>
      </div>
      <details className="method">
        <summary>District energy data limits</summary>
        <p>
          District wind generation is unavailable in this brief. Electric
          heating measures the fuel used in occupied homes. It cannot tell us
          the source of their electricity or how much households paid.
        </p>
      </details>
    </article>
  );
}
function BillView({
  copyBill,
  copied,
  view,
  change,
}: {
  copyBill: () => void;
  copied: boolean;
  view: View;
  change: (next: Partial<View>) => void;
}) {
  const stageControl = useRef<HTMLSelectElement>(null);
  const filtered = bills.filter(
    (b) =>
      (view.priority === "all" || b.priority === view.priority) &&
      (view.stage === "all" || view.stage === b.stage),
  );
  return (
    <section className="legislation" aria-labelledby="legislation">
      <div className="section-head">
        <div>
          <span className="eyebrow section-label">
            Montana Legislature · 2025 session
          </span>
          <h2 id="legislation" tabIndex={-1}>
            Related bills
          </h2>
        </div>
      </div>
      <p className="desc">
        Four statewide measures selected for these briefs. Choose a partner
        priority to narrow the list.
      </p>
      <div className="filters">
        <div className="priorities" role="group" aria-label="Partner priority">
          {(Object.keys(priorities) as Priority[]).map((p) => (
            <button
              key={p}
              aria-pressed={view.priority === p}
              onClick={() => change({ priority: p })}
            >
              {priorities[p]}
            </button>
          ))}
        </div>
        <label className="stage">
          <Icon name="filter" size={16} />
          <span className="sr">Highest stage reached</span>
          <select
            ref={stageControl}
            value={view.stage}
            onChange={(e) => change({ stage: e.target.value as Stage })}
          >
            {(Object.keys(stages) as Stage[]).map((s) => (
              <option key={s} value={s}>
                {stages[s]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="list-meta">
        <span role="status">
          {filtered.length} {filtered.length === 1 ? "measure" : "measures"}
        </span>
        <span>Highest stage reached</span>
      </div>
      {filtered.length === 0 ? (
        <div className="empty">
          <h3>No matching measures</h3>
          <p>
            This collection has no {view.stage} measure for{" "}
            {priorities[view.priority].toLowerCase()}.
          </p>
          <button
            className="outline"
            onClick={() => {
              change({ stage: "all" });
              stageControl.current?.focus();
            }}
          >
            Show all stages
          </button>
        </div>
      ) : (
        <div className="bill-list">
          {filtered.map((b) => (
            <details
              className="bill"
              id={"bill-" + b.id.replace(" ", "-")}
              key={b.id}
              open={view.bill === b.id}
            >
              <summary
                onClick={(event) => {
                  event.preventDefault();
                  change({
                    section: "bills",
                    bill: view.bill === b.id ? undefined : b.id,
                  });
                }}
              >
                <span className="bill-id">{b.id}</span>
                <span className="bill-main">
                  <strong>{b.title}</strong>
                  <small>
                    {priorities[b.priority]}
                    {b.id === "SJ 19" ? " · Joint resolution" : ""}
                  </small>
                </span>
                <span className="bill-status">
                  <span className={"badge " + b.stage}>{stages[b.stage]}</span>
                  <small>{b.outcome}</small>
                </span>
                <span className="disclose" aria-hidden="true">
                  +
                </span>
              </summary>
              <div className="bill-text">
                <p>{b.summary}</p>
                <button className="outline bill-copy" onClick={copyBill}>
                  {copied ? "Link copied" : "Copy link to this measure"}
                </button>
                <External href={b.record}>
                  {b.id === "SB 188"
                    ? "Governor’s veto letter"
                    : "Official bill record"}
                </External>
                <External href={b.history}>Action history</External>
              </div>
            </details>
          ))}
        </div>
      )}
      <p className="stage-note">
        <b>Reading the stages.</b> Introduced means filed. Passed means both
        chambers agreed. Enacted means the bill became law. The outcome on each
        row records what happened next.
      </p>
    </section>
  );
}
function App() {
  const [view, setView] = useState(() => readView(location.hash));
  const [share, setShare] = useState<"idle" | "copied" | "manual">("idle");
  const copyControl = useRef<HTMLButtonElement>(null);
  const manual = useRef<HTMLInputElement>(null);
  const { district } = view;
  const d = districts[district];
  useEffect(() => {
    function restorePosition() {
      const saved = readView(location.hash);
      if (saved.section === "bills")
        requestAnimationFrame(() =>
          document
            .getElementById(
              saved.bill
                ? "bill-" + saved.bill.replace(" ", "-")
                : "legislation",
            )
            ?.scrollIntoView({ block: "start" }),
        );
    }
    restorePosition();
    const sync = () => {
      restorePosition();
      setView(readView(location.hash));
      setShare("idle");
    };
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);
  useEffect(() => {
    document.title =
      view.tool === "guide"
        ? "Montana data-center guide | Montana Policy Atlas"
        : "HD " + district + " · " + d.city + " | Montana Policy Atlas";
  }, [district, d.city, view.tool]);
  useEffect(() => {
    if (share === "manual") manual.current?.select();
    if (share === "copied") {
      const timer = setTimeout(() => setShare("idle"), 3000);
      return () => clearTimeout(timer);
    }
  }, [share]);
  function change(partial: Partial<View>) {
    const next = { ...view, ...partial };
    if (viewUrl(next).hash !== location.hash)
      history.pushState(null, "", viewUrl(next));
    setView(next);
    setShare("idle");
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(viewUrl(view).href);
      setShare("copied");
    } catch {
      setShare("manual");
    }
  }
  if (view.tool === "guide") return <Guide view={view} change={change} />;
  const reset = () => {
    change({ ...defaultView, section: undefined, bill: undefined });
    goTo("district");
  };
  return (
    <>
      <button
        className="skip"
        onClick={() => {
          change({ section: undefined, bill: undefined });
          goTo("district");
        }}
      >
        Skip to district brief
      </button>
      <header>
        <div className="mast">
          <button
            className="wordmark"
            aria-label="Montana Policy Atlas home"
            onClick={reset}
          >
            <Fieldmark />
            <span>Montana Policy Atlas</span>
          </button>

          <nav aria-label="Sections">
            <button
              onClick={() => {
                change({ section: undefined, bill: undefined });
                goTo("district");
              }}
            >
              District brief
            </button>
            <button
              onClick={() => {
                change({ section: "bills", bill: undefined });
                goTo("legislation");
              }}
            >
              Related bills
            </button>
          </nav>
          <button ref={copyControl} className="outline copy" onClick={copy}>
            <Icon name={share === "copied" ? "check" : "share"} size={16} />
            <span>{share === "copied" ? "Copied" : "Copy view"}</span>
          </button>
          <span className="sr" role="status">
            {share === "copied" ? "Link copied" : ""}
          </span>
        </div>
      </header>
      {share === "manual" && (
        <div className="manual">
          <label>
            Copy this view’s URL{" "}
            <input ref={manual} readOnly value={viewUrl(view).href} />
          </label>
          <button
            onClick={() => {
              setShare("idle");
              copyControl.current?.focus();
            }}
          >
            Close
          </button>
        </div>
      )}
      <main>
        <div className="switch-row available">
          <label htmlFor="district-picker">100 Montana House districts</label>
          <select
            id="district-picker"
            value={district}
            onChange={(e) =>
              change({
                district: e.target.value as District,
                section: undefined,
                bill: undefined,
              })
            }
          >
            {districtIds.map((id) => (
              <option key={id} value={id}>
                HD {id} · {districts[id].city}
              </option>
            ))}
          </select>
          <External href="https://www.legmt.gov/districts/">
            Find my district by address
          </External>
          <a
            className="guide-entry"
            href={
              viewUrl({
                ...view,
                section: undefined,
                bill: undefined,
                tool: "guide",
                scope: "policy",
                topic: "power",
              }).hash
            }
          >
            Montana data-center guide →
          </a>
        </div>
        <section className="hero" aria-labelledby="district">
          <div className="intro">
            <span className="eyebrow section-label">
              Montana House of Representatives
            </span>
            <h1 id="district" tabIndex={-1}>
              House District {district}
            </h1>
            <div className="location">
              <Icon name="pin" size={16} />
              {district === "65" || district === "100"
                ? d.city + ", Montana"
                : "District reference point · " + d.county}
            </div>
            <p>{d.brief}</p>
            {district !== "65" && district !== "100" && (
              <SourceLine geo={d.geo} metric="heat" label={"HD " + district} />
            )}
            <button
              className="jump"
              onClick={() => {
                change({
                  priority: "transit",
                  stage: "all",
                  section: "bills",
                  bill: undefined,
                });
                goTo("legislation");
              }}
            >
              Review transit bills <Icon name="down" size={15} />
            </button>
          </div>
          <figure className="map">
            <img
              src={d.map}
              alt={"House District " + district + " district boundary"}
            />
            <figcaption>
              <span>
                <i /> District boundary
              </span>
              <External href="https://www.census.gov/geographies/mapping-files/time-series/geo/cartographic-boundary.2024.html">
                U.S. Census · 2024
              </External>
            </figcaption>
          </figure>
        </section>
        <section className="evidence" aria-labelledby="evidence">
          <div className="section-head">
            <h2 id="evidence">District evidence</h2>
            <span className="scope">
              HD {district} <b>/</b> {d.city}
            </span>
          </div>
          <div className="cards">
            <VehicleChart district={district} />
            <Indicators district={district} />
          </div>
        </section>
        <BillView
          view={view}
          copied={share === "copied"}
          copyBill={copy}
          change={(partial) =>
            change({ section: "bills", bill: undefined, ...partial })
          }
        />
      </main>
      <details className="data-note">
        <summary>Where the numbers come from</summary>
        <p>
          The district figures come from three U.S. Census Bureau 2020–24
          American Community Survey tables. Their downloadable summary files
          were converted into a Montana snapshot. Maps use 2024 Census
          boundaries. Statewide wind generation comes from EIA. Bill summaries
          and guide entries are curated from the linked legislative and agency
          records. The site reads its bundled data when you open it. Source
          links take you to the original records.
        </p>
      </details>
      <footer>
        <span>Montana Policy Atlas</span>
        <span>Independent Montana policy resource · Taylor Dorsett</span>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
