import { soloPreviews, takes } from '../../data/performances.ts';

export function mountSoloPreviews(cards, signal) {
  if (signal.aborted || !Object.keys(soloPreviews).length) return () => {};

  const hover = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  let selected, audio, timer;
  function stop() {
    clearTimeout(timer);
    selected?.removeAttribute('data-previewing');
    selected = undefined;
    const clip = audio;
    audio = undefined;
    if (clip) {
      clip.pause();
      clip.removeAttribute('src');
      clip.load();
    }
  }

  function preview(card, src) {
    if (selected === card) return;
    stop();
    if (!src?.startsWith('/board/takes/') || document.hidden) return;
    selected = card;
    // Wait out a quick pass over the prints before requesting any audio.
    timer = setTimeout(() => {
      const clip = new Audio(src);
      audio = clip;
      const finish = () => { if (audio === clip) stop(); };
      clip.onplaying = () => {
        if (audio === clip) card.setAttribute('data-previewing', '');
      };
      clip.onwaiting = () => {
        if (audio === clip) card.removeAttribute('data-previewing');
      };
      clip.onended = clip.onerror = clip.onpause = finish;
      // Browsers may require a gesture. The Instagram link always works.
      clip.play().then(() => {
        if (audio === clip) timer = setTimeout(stop, 8000);
      }).catch(finish);
    }, 160);
  }

  cards.forEach((card, i) => {
    const src = soloPreviews[takes[i].post];
    const leave = () => { if (selected === card) stop(); };
    card.addEventListener('pointerenter', event => {
      if (hover.matches && event.pointerType !== 'touch') preview(card, src);
    }, { signal });
    card.addEventListener('focus', () => {
      if (card.matches(':focus-visible')) preview(card, src);
    }, { signal });
    card.addEventListener('pointerleave', leave, { signal });
    card.addEventListener('blur', leave, { signal });
    card.addEventListener('click', stop, { signal });
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') stop();
  }, { signal });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  }, { signal });
  window.addEventListener('blur', stop, { signal });
  window.addEventListener('pagehide', stop, { signal });
  signal.addEventListener('abort', stop, { once: true });
  return stop;
}
