import { collect, bookPages, stickerNews } from './stickers.js';
import { stickerPicture } from './sticker-art.js';

// The sticker book on the page: its counter beside the found counter, the book in the dialog,
// and the word that a sticker has landed. portfolio.js hands every action through `handle`.
const safe = value => String(value).replace(/[&<>"]/g, mark => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[mark]);

export function stickerBook({ root, progress, room, save, toast, openDialog }) {
  const button = document.createElement('button');
  button.className = 'sticker-count'; button.dataset.ui = 'stickers';
  root.querySelector('.inventory-bar').append(button);
  // Stickers that landed since the book was last open, and the ones still to be announced.
  const fresh = new Set();
  let pending = [], waiting = 0;

  // Stickers are made at twice the size they are shown, so they stay sharp on a dense screen.
  function paint(canvas, id, got) {
    const picture = stickerPicture(id, progress, got);
    canvas.width = picture.width; canvas.height = picture.height; canvas.style.width = `${picture.width / 2}px`;
    canvas.getContext('2d').drawImage(picture, 0, 0);
  }

  function count() {
    const { got, total } = bookPages(progress);
    button.textContent = `${got} / ${total} stickers`;
    button.setAttribute('aria-label', `Open the sticker book. ${got} of ${total} stickers.`);
  }

  // Keeps what was just earned: the counter, the save, and which stickers are new to the book.
  function keep(news) {
    count();
    if (!news.length) return news;
    save();
    for (const sticker of news) fresh.add(sticker.id);
    button.classList.remove('landed'); void button.offsetWidth; button.classList.add('landed');
    return news;
  }

  function open() {
    keep(collect(progress, { room: room() }));
    const book = bookPages(progress), full = book.got === book.total;
    openDialog('THE STICKER BOOK', `${book.got} of ${book.total} stickers.`, `<p class="dialog-lead">${full ? 'every page is full. that is all of Missoula, stuck down for good.' : 'every place you stop, machine you open and friend you make leaves a sticker here.'}</p><div class="sticker-book">${book.pages.map(page => `<section class="sticker-page"><h3>${safe(page.name)} <small>${page.got} / ${page.stickers.length}</small></h3><ul class="sticker-grid">${page.stickers.map((sticker, i) => `<li class="sticker ${sticker.got ? 'got' : 'empty'}${fresh.has(sticker.id) ? ' fresh' : ''}" style="--tilt:${[-3, 2, -1, 3, -2, 1][i % 6]}deg" aria-label="${safe(sticker.got ? `${sticker.name}, in the book` : `empty spot: ${sticker.hint}`)}"><canvas data-sticker="${sticker.id}" aria-hidden="true"></canvas><span>${safe(sticker.got ? sticker.name : sticker.hint)}</span></li>`).join('')}</ul></section>`).join('')}</div><button class="secondary" data-ui="close">back to exploring</button>`);
    for (const canvas of root.querySelectorAll('[data-sticker]')) paint(canvas, canvas.dataset.sticker, !canvas.closest('.empty'));
    fresh.clear(); pending = [];
  }

  // A frame after an action, when whatever it opens is open. The action may have changed what the
  // game saves, so look once more, then say what landed where it will be seen: on the open
  // dialog, or else as a toast.
  function settle() {
    waiting = 0;
    const news = [...pending, ...keep(collect(progress, { room: room() }))]; pending = [];
    if (!news.length) return;
    const content = root.querySelector('dialog[open] .dialog-content');
    if (!content) { toast(stickerNews(news)); return; }
    if (content.querySelector('.sticker-book')) return;
    const note = document.createElement('button');
    note.className = 'sticker-news'; note.dataset.ui = 'stickers';
    note.innerHTML = `<canvas aria-hidden="true"></canvas><span>${safe(stickerNews(news))}</span><b>open the book →</b>`;
    paint(note.querySelector('canvas'), news.at(-1).id, true);
    content.prepend(note);
  }

  function notice(where) {
    pending.push(...keep(collect(progress, where)));
    waiting ||= requestAnimationFrame(settle);
  }

  return {
    // Every action comes through here with the spot that was walked up to, if there was one.
    // Returns true when the action was the book's own.
    handle(action, spot) {
      if (action === 'stickers') { open(); return true; }
      notice({ spot: spot && `${room()}:${spot.id}`, room: room() });
      return false;
    },
    // Something the game saves has changed, so a sticker may have been earned.
    refresh() { notice({ room: room() }); },
  };
}
