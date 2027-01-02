import { useEffect, useRef, useState } from "react";
import type { View } from "./data";
import { sharePayload } from "./sharing";

export function SharePage({
  view,
  label = "Share this page",
  active = true,
}: { view: View; label?: string; active?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const copyButton = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");
  const payload = sharePayload(view);
  const message = payload.title + "\n" + payload.text;
  const email = "mailto:?" + "subject=" + encodeURIComponent(payload.title) + "&body=" + encodeURIComponent(message + "\n\n" + payload.url);
  const social = new URL("https://bsky.app/intent/compose");
  // Leave room for the full link within Bluesky’s 300-character post.
  const room = 299 - Array.from(payload.url).length;
  const post = Array.from(message);
  social.searchParams.set("text", (post.length > room ? post.slice(0, room - 1).join("").trimEnd() + "…" : message) + "\n" + payload.url);
  useEffect(() => { dialog.current?.close(); }, [active, payload.url]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(payload.url);
      setStatus("Link copied.");
    } catch {
      setStatus("Select and copy the link below.");
      field.current?.focus();
      field.current?.select();
    }
  }
  async function more() {
    try { await navigator.share(payload); }
    catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setStatus("Choose another sharing option below.");
    }
  }
  return <>
    <button
      type="button"
      className="outline copy"
      aria-haspopup="dialog"
      onClick={() => {
        setStatus("");
        dialog.current?.showModal();
        copyButton.current?.focus({ preventScroll: true });
      }}
    >{label}</button>
    <dialog ref={dialog} className="share-dialog" aria-label={label}>
      <h2>{label}</h2>
      <div className="share-preview"><strong>{payload.title}</strong><p>{payload.text}</p></div>
      <label>Page link<input ref={field} readOnly value={payload.url} onFocus={e => e.target.select()} /></label>
      <div className="share-actions">
        <button ref={copyButton} className="outline" onClick={copy}>Copy link</button>
        <a href={email}>Email</a>
        <a href={social.href} target="_blank" rel="noreferrer">Post to Bluesky</a>
        {typeof navigator.share === "function" && <button className="outline" onClick={more}>More options…</button>}
      </div>
      <p role="status">{status}</p>
      <form method="dialog"><button className="outline">Close</button></form>
    </dialog>
  </>;
}
