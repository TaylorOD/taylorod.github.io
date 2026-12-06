import { useEffect, useRef, useState } from "react";
import type { View } from "./data";
import { viewUrl } from "./data";

import { guideTopics, type GuideTopic } from "./guide-data";
export function Guide({
  view,
  change,
}: {
  view: View;
  change: (next: Partial<View>) => void;
}) {
  const topic = view.topic ?? "power",
    scope = view.scope ?? "policy",
    entry = guideTopics[topic];
  const [sharing, setSharing] = useState<"idle" | "copied" | "manual">("idle");
  const fallback = useRef<HTMLInputElement>(null);
  useEffect(() => setSharing("idle"), [topic, scope]);
  useEffect(() => {
    if (sharing === "manual") fallback.current?.select();
  }, [sharing]);
  useEffect(() => {
    if (sharing === "copied") {
      const timer = setTimeout(() => setSharing("idle"), 2500);
      return () => clearTimeout(timer);
    }
  }, [sharing]);
  async function shareGuide() {
    try {
      await navigator.clipboard.writeText(viewUrl(view).href);
      setSharing("copied");
    } catch {
      setSharing("manual");
    }
  }
  return (
    <>
      <header>
        <div className="mast">
          <a
            className="wordmark"
            href={
              viewUrl({
                district: view.district,
                priority: view.priority,
                stage: view.stage,
              }).hash
            }
          >
            Montana Policy Atlas
          </a>
          <span className="edition">Montana</span>
          <button className="outline copy" onClick={shareGuide}>
            {sharing === "copied" ? "Link copied" : "Copy guide link"}
          </button>
        </div>
      </header>
      <main className="guide">
        <a
          href={
            viewUrl({
              district: view.district,
              priority: view.priority,
              stage: view.stage,
            }).hash
          }
        >
          ← District briefs
        </a>
        <h1>Montana data-center guide</h1>
        <p className="guide-intro">
          Find the public record behind a question about a data center. Start
          with a statewide policy briefing or a specific project.
        </p>
        <div className="guide-controls">
          <fieldset>
            <legend>What are you working on?</legend>
            <div className="priorities">
              {(["policy", "project"] as const).map((s) => (
                <button
                  key={s}
                  aria-pressed={s === scope}
                  onClick={() => change({ scope: s })}
                >
                  {s === "policy" ? "Statewide briefing" : "Project review"}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>What do you need to understand?</legend>
            <div className="priorities">
              {(Object.keys(guideTopics) as GuideTopic[]).map((t) => (
                <button
                  key={t}
                  aria-pressed={t === topic}
                  onClick={() => change({ topic: t })}
                >
                  {guideTopics[t].label}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        {sharing === "manual" && (
          <label>
            Copy this guide link{" "}
            <input ref={fallback} readOnly value={viewUrl(view).href} />
          </label>
        )}
        <section className="guide-result" aria-live="polite">
          <div>
            <span className="eyebrow">
              {scope === "policy" ? "Statewide briefing" : "Project review"} ·{" "}
              {entry.label}
            </span>
            <h2>{entry.title}</h2>
            <p>{entry.background}</p>
            <h3>Start here</h3>
            <p>{entry[scope]}</p>
          </div>
          <aside>
            <h3>Records to look for</h3>
            <p>{entry.request}</p>
            <a href={entry.nextUrl} target="_blank" rel="noreferrer">
              {entry.next} ↗
            </a>
          </aside>
          <div className="guide-record">
            <h3>What the record says</h3>
            <p>{entry.record}</p>
            <p className="source">
              {entry.agency} ·{" "}
              <a href={entry.url} target="_blank" rel="noreferrer">
                {entry.evidence} ↗
              </a>
            </p>
          </div>
        </section>
        <p className="source">
          Independent Montana guide · Sources reviewed December 6, 2026. Confirm
          current orders, notices and deadlines in the agency record.
        </p>
      </main>
    </>
  );
}
