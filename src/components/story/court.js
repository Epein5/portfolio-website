import { FPS, loadClip } from '@/lib/entrance/clip';
import { drawPerformance } from '@/lib/entrance/draw';
import { courtCamera, courtFrame } from './choreography';

// One silent take per settled cover visit. The original ball, pass, character
// and effects are all in the same 60 Hz exposure table.
export function createCourt(panel, ctx, player) {
  let request, clip, start, hold, lastPull, done = false;

  function prepare() {
    if (request || done) return;
    const controller = new AbortController();
    request = controller;
    loadClip('basketball', controller.signal).then(take => {
      if (!controller.signal.aborted) clip = take;
    }).catch(() => {
      if (!controller.signal.aborted) stop();
    });
  }
  function stop(reset = false) {
    if (start !== undefined) {
      delete panel.dataset.playing;
      panel.style.removeProperty('--court');
    }
    request?.abort();
    request = clip = start = hold = lastPull = undefined;
    done = !reset;
  }
  function draw(now, mark, scene, idle) {
    if (done) return false;
    hold ??= now;
    if (!clip || now - hold < 1.15) return false;
    if (start === undefined) {
      // A slow download can finish mid-turn. Wait for the front portrait.
      if (idle && !idle.sleep()) return false;
      start = now;
      panel.dataset.playing = '';
    }
    const tick = (now - start) * FPS;
    const frame = courtFrame(tick, clip.length);
    if (frame === null) {
      stop();
      return false;
    }
    try {
      clip.advance(frame);
      const cel = clip.current();
      if (!cel) return false;
      const camera = courtCamera(scene.width, scene.height, mark, tick, clip.length);
      if (camera.pull !== lastPull) {
        panel.style.setProperty('--court', camera.pull);
        lastPull = camera.pull;
      }
      ctx.clearRect(0, 0, scene.width, scene.height);
      const view = player.setStage(camera.x, camera.floor, camera.height);
      drawPerformance(ctx, view, true, cel);
      return true;
    } catch {
      // A decoder failure must leave the original cover usable.
      stop();
      return false;
    }
  }
  return {
    prepare, draw, stop,
    get playing() { return start !== undefined; },
    get finished() { return done; },
  };
}
