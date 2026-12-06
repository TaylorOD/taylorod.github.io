// A casual browser-only screen, not access control for the published files.
const fingerprint = '027c8ad4c42c2dc0c97ceef81cd46816b0e461468e0097a9016470bb6ece96ee';
const key = 'tin-helm-entry-v1';
const gate = document.querySelector('#tin-entry');
const form = document.querySelector('#tin-form');
const password = document.querySelector('#tin-pass');
const show = document.querySelector('#tin-show');
const error = document.querySelector('#tin-error');
const submit = form.querySelector('[type=submit]');
const template = document.querySelector('#tin-game');
let opening = false;

async function openGame() {
  if (opening) return;
  opening = true;
  for (const url of ["./style.css","./dice.css","./trackers.css","./table-motion.css"]) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = url;
    document.head.append(link);
  }
  const fragment = template.content.cloneNode(true);
  const nodes = [...fragment.childNodes];
  gate.after(fragment);
  document.body.classList.remove('tin-locked');
  gate.hidden = true;
  password.value = '';
  try {
    await import('./ui.mjs');
    gate.remove();
    template.remove();
    document.querySelector('#guide')?.focus({preventScroll:true});
  } catch {
    for (const node of nodes) node.remove();
    try { sessionStorage.removeItem(key); } catch {}
    document.body.classList.add('tin-locked');
    gate.hidden = false;
    error.textContent = 'Tin Helm couldn’t load. Try reloading this page.';
  }
}

show.addEventListener('click', () => {
  const visible = password.type === 'password';
  password.type = visible ? 'text' : 'password';
  show.textContent = visible ? 'Hide' : 'Show';
  show.setAttribute('aria-pressed', String(visible));
});
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  submit.disabled = true;
  try {
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password.value.trim()));
    const hex = Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2,'0')).join('');
    if (hex !== fingerprint) {
      error.textContent = 'That password didn’t match.';
      password.setAttribute('aria-invalid','true');
      password.focus();
      password.select();
      return;
    }
    password.removeAttribute('aria-invalid');
    try { sessionStorage.setItem(key, fingerprint); } catch {}
    await openGame();
  } catch {
    error.textContent = 'The password could not be checked. Open this page over HTTPS.';
  } finally { submit.disabled = false; }
});
try { if (sessionStorage.getItem(key) === fingerprint) void openGame(); } catch {}
