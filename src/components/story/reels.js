import { zoomPrint } from './gallery';
import { performanceProfile, takes } from '@/data/performances';

function timestamp(seconds) {
  const s = Math.floor(seconds);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

// One media element moves from the small print into the centered print.
// Opening the dialog does not change the source or seek a playing video.
export function mountReels(root, cards, reduced, signal) {
  const dialog = document.createElement('dialog');
  dialog.className = 'reel-view';
  dialog.setAttribute('aria-labelledby', 'reel-title');
  dialog.innerHTML = `
    <button class="reel-close" type="button" aria-label="Close recording">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>
    </button>
    <div class="reel-picture"><span role="status"></span></div>
    <div class="reel-controls">
      <button class="reel-toggle" type="button" aria-label="Play" autofocus>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path class="reel-play" d="M7 4v16l13-8z"/>
          <path class="reel-pause" d="M6 4h4v16H6zm8 0h4v16h-4z"/>
        </svg>
      </button>
      <time>0:00</time>
      <input type="range" aria-label="Seek recording" min="0" max="0" value="0" step="0.1">
      <time>0:00</time>
    </div>
    <div class="reel-caption">
      <b aria-hidden="true"></b>
      <strong id="reel-title"></strong>
      <a target="_blank" rel="noopener noreferrer">Instagram ↗</a>
    </div>`;
  root.append(dialog);
  const $ = selector => dialog.querySelector(selector);
  const frame = $('.reel-picture');
  const toggle = $('.reel-toggle');
  const seek = $('input');
  const [elapsed, length] = dialog.querySelectorAll('time');
  const video = document.createElement('video');
  video.playsInline = true;
  video.preload = 'none';
  video.className = 'reel-video';
  const positions = new Map();
  let active, hoverCard, timer, motion, closing = false;
  const hover = matchMedia('(any-hover: hover) and (any-pointer: fine)');

  function sync() {
    if (!dialog.open) return;
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    toggle.setAttribute('aria-label', video.paused ? 'Play' : 'Pause');
    elapsed.textContent = timestamp(video.currentTime);
    length.textContent = timestamp(duration);
    seek.disabled = !duration;
    seek.max = duration;
    seek.value = video.currentTime;
    seek.setAttribute('aria-valuetext', elapsed.textContent + ' of ' + length.textContent);
    seek.style.setProperty('--played', (duration ? video.currentTime / duration * 100 : 0) + '%');
  }

  function release() {
    clearTimeout(timer);
    hoverCard = null;
    if (!active) return;
    if (video.readyState) positions.set(active, video.ended ? 0 : video.currentTime);
    video.pause();
    video.remove();
    video.removeAttribute('src');
    video.load();
    active.removeAttribute('data-lifted');
    active = null;
  }

  function stop() {
    motion?.cancel();
    closing = false;
    release();
    if (dialog.open) dialog.close();
  }

  function play() {
    const current = active;
    video.play().catch(error => {
      if (current !== active || error.name === 'AbortError') return;
      // A hover may not count as a gesture. The selected take gets sound on click.
      if (!dialog.open && error.name === 'NotAllowedError') {
        video.muted = true;
        video.play().catch(() => {});
      }
      sync();
    });
  }

  function attach(card, take, destination) {
    clearTimeout(timer);
    if (active !== card) {
      release();
      active = card;
      video.poster = '/board/takes/' + take.post + '.jpg';
      video.style.objectPosition = '50% ' + take.frameY + '%';
      video.src = '/board/takes/' + take.post + '.mp4';
      video.currentTime = positions.get(card) ?? 0;
      $('[role=status]').textContent = '';
    }
    if (video.isConnected && destination.moveBefore) destination.moveBefore(video, null);
    else destination.append(video);
    video.muted = false;
    play();
  }

  function zoom(out) {
    motion?.cancel();
    if (reduced.matches) return;
    motion = zoomPrint(active, dialog, out);
    return motion;
  }

  function open(card, i) {
    if (dialog.open) return;
    const take = takes[i];
    $('#reel-title').textContent = take.label;
    $('b').textContent = String(i + 1).padStart(2, '0');
    $('a').href = performanceProfile + 'reel/' + take.post + '/';
    dialog.showModal();
    attach(card, take, frame);
    card.dataset.lifted = '';
    sync();
    zoom(false);
  }
  function dismiss() {
    if (closing || !dialog.open) return;
    closing = true;
    video.pause();
    const animation = zoom(true);
    if (animation) animation.onfinish = stop;
    else stop();
  }
  function togglePlayback() {
    if (!closing) {
      if (video.paused) play();
      else video.pause();
    }
  }
  cards.forEach((card, i) => {
    // Revealing a card under a stationary pointer on dismissal isn't a hover.
    card.addEventListener('pointermove', e => {
      if (active === card || hoverCard === card || dialog.open ||
          !hover.matches || e.pointerType === 'touch' || e.buttons) return;
      clearTimeout(timer);
      hoverCard = card;
      timer = setTimeout(() => {
        hoverCard = null;
        if (!dialog.open && !document.hidden && card.matches(':hover') && !card.closest('[inert]'))
          attach(card, takes[i], card.querySelector('.ah-shot'));
      }, 160);
    }, { signal });
    card.addEventListener('pointerleave', () => {
      clearTimeout(timer);
      hoverCard = null;
      if (!dialog.open && active === card) release();
    }, { signal });
    card.addEventListener('click', () => open(card, i), { signal });
  });
  for (const event of ['play', 'pause', 'timeupdate', 'durationchange', 'ended', 'seeked']) {
    video.addEventListener(event, sync, { signal });
  }
  video.onerror = () => {
    if (active && video.error) $('[role=status]').textContent = 'Video unavailable. Watch on Instagram below.';
  };
  seek.oninput = () => {
    video.currentTime = seek.valueAsNumber;
    sync();
  };
  toggle.onclick = frame.onclick = togglePlayback;
  $('.reel-close').onclick = dismiss;
  dialog.oncancel = event => {
    event.preventDefault();
    dismiss();
  };
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dismiss();
  };
  dialog.onkeydown = event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === ' ' && !event.target.closest('button')) {
      event.preventDefault();
      if (!event.repeat) togglePlayback();
    } else if (event.target !== seek && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      video.currentTime = Math.max(0, video.currentTime + (event.key === 'ArrowRight' ? 5 : -5));
    }
  };
  function pause() {
    if (dialog.open) video.pause();
    else release();
  }
  window.addEventListener('blur', () => { if (!dialog.open) release(); }, { signal });
  signal.addEventListener('abort', () => { stop(); dialog.remove(); }, { once: true });
  return { stop, pause, get open() { return dialog.open; } };
}
