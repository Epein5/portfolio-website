import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { hold } from "@/lib/hold";
import { introductionLayout } from "@/lib/introduction";
import { createAvatarReactions, type AvatarReaction, type AvatarResponse } from "@/lib/avatar-reactions";
import { createGestureHands } from "@/lib/avatar-hands";

const ENTRANCE_SECONDS = { Running: 2.2, Sprint: 1.7, Walking: 3.2 };
const BLEND_SECONDS = 0.4;
const smooth = (start: number, end: number, value: number) => {
  const t = THREE.MathUtils.clamp((value - start) / (end - start), 0, 1);
  return t * t * (3 - 2 * t);
};

type Callbacks = {
  onReady: () => void;
  onArrive: () => void;
  onReaction: (reaction: AvatarResponse | null) => void;
  onError: (error: unknown) => void;
};

export type EntranceStyle = keyof typeof ENTRANCE_SECONDS;

export type AvatarScene = {
  play: (style?: EntranceStyle) => void;
  dispose: () => void;
};

/** The renderer lives outside React so animation never triggers a React render. */
export function createAvatarScene(host: HTMLDivElement, callbacks: Callbacks): AvatarScene {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.appendChild(renderer.domElement);

  const rotationControl = document.createElement("div");
  rotationControl.className = "avatar-rotation";
  rotationControl.hidden = true;
  rotationControl.tabIndex = 0;
  rotationControl.setAttribute("role", "slider");
  rotationControl.setAttribute("aria-label", "Rotate 3D avatar");
  rotationControl.setAttribute("aria-description", "Tap to say hi. Drag left or right to turn. Use arrow keys to rotate, Home to face forward, and Enter or Space to interact.");
  rotationControl.setAttribute("aria-orientation", "horizontal");
  rotationControl.setAttribute("aria-valuemin", "0");
  rotationControl.setAttribute("aria-valuemax", "359");
  rotationControl.setAttribute("aria-valuenow", "0");
  host.appendChild(rotationControl);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 3000);
  camera.position.z = 1000;
  scene.add(new THREE.HemisphereLight(0xe7efff, 0x697382, 2.6));
  const key = new THREE.DirectionalLight(0xffecda, 2.6);
  key.position.set(-3, 4, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x8ba9ff, 3.2);
  rim.position.set(3, 2, -4);
  scene.add(rim);

  const avatar = new THREE.Group();
  avatar.visible = false;
  scene.add(avatar);

  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 128;
  const context = shadowCanvas.getContext("2d")!;
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(0,0,0,0.75)");
  gradient.addColorStop(0.45, "rgba(0,0,0,0.35)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
  const shadowMaterial = new THREE.SpriteMaterial({ map: shadowTexture, transparent: true, depthWrite: false });
  const shadow = new THREE.Sprite(shadowMaterial);
  shadow.visible = false;
  shadow.position.z = -50;
  scene.add(shadow);

  const controller = new AbortController();
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let disposed = false;
  let model: THREE.Group | undefined;
  let mixer: THREE.AnimationMixer | undefined;
  let running: THREE.AnimationAction | undefined;
  const entrances = new Map<EntranceStyle, THREE.AnimationAction>();
  let idle: THREE.AnimationAction | undefined;
  const reactions = new Map<AvatarReaction, THREE.AnimationAction>();
  let reacting: THREE.AnimationAction | undefined;
  let gestureHands: ReturnType<typeof createGestureHands> | undefined;
  let response: AvatarResponse | undefined;
  let reactionCount = 0;
  let tapHistory: number[] = [];
  let angerReadyAt = 0;
  let reactionTimer: ReturnType<typeof setTimeout> | undefined;
  let active = false;
  let arrived = false;
  let blending = false;
  let elapsed = 0;
  let entranceSeconds = ENTRANCE_SECONDS.Walking;
  let last = 0;
  let width = 1, height = 1;
  let rotation = 0;
  let dragPointer: number | null = null;
  let lastPointerX = 0;
  let pointerStartX = 0, pointerStartY = 0, pointerStartedAt = 0;
  let dragged = false;

  const place = (progress: number) => {
    const viewportHeight = window.innerHeight;
    const introduction = introductionLayout(width, viewportHeight, hold.introductionHeight);
    const introProgress = hold.introductionProgress;
    const figureHeight = THREE.MathUtils.lerp(Math.min(380, viewportHeight * 0.49, width * 0.82), introduction.avatarHeight, introProgress);
    const slowdown = Math.max(0, progress - 0.78);
    const travel = (progress - slowdown * slowdown / 0.44) / 0.89;
    const growth = 1 / (1 + 2.5 * (1 - travel));
    // Match Hyperspace's 60%-wide canvas and its 62% horizontal center.
    const portalX = width * (0.4 + 0.6 * 0.62);
    const landingX = width * (introduction.compact ? THREE.MathUtils.lerp(0.56, 0.5, introProgress) : 0.75);
    const portalFeetY = viewportHeight * 0.5 + figureHeight * 0.15;
    const landingFeetY = THREE.MathUtils.lerp(Math.min(viewportHeight * 0.77, viewportHeight - 150), introduction.avatarFeet, introProgress);
    const feetY = THREE.MathUtils.lerp(portalFeetY, landingFeetY, travel);
    avatar.position.set(THREE.MathUtils.lerp(portalX, landingX, travel) - width / 2, height / 2 - feetY, 0);
    avatar.scale.setScalar(figureHeight / 1.8 * growth);
    avatar.rotation.y = THREE.MathUtils.lerp(-0.72, 0.06, smooth(0.68, 1, progress)) + rotation;
    shadow.position.set(avatar.position.x, avatar.position.y - 2, -50);
    shadow.scale.set(figureHeight * 0.55 * growth, figureHeight * 0.09 * growth, 1);
    shadowMaterial.opacity = smooth(0.35, 1, progress) * 0.8;
    host.style.setProperty("--avatar-x", `${landingX}px`);
    host.style.setProperty("--avatar-feet", `${landingFeetY}px`);
    host.style.setProperty("--avatar-head", `${feetY - figureHeight * growth}px`);
    const targetWidth = Math.max(80, figureHeight * growth * 0.65);
    rotationControl.style.width = `${targetWidth}px`;
    rotationControl.style.height = `${figureHeight * growth + 20}px`;
    rotationControl.style.left = `${avatar.position.x + width / 2 - targetWidth / 2}px`;
    rotationControl.style.top = `${feetY - figureHeight * growth - 10}px`;
  };

  const finishReaction = () => {
    clearTimeout(reactionTimer);
    reactionTimer = undefined;
    reactions.forEach(action => action.stop());
    reacting = undefined;
    response = undefined;
    gestureHands?.update();
    callbacks.onReaction(null);
  };
  const react = (time: number) => {
    if (!arrived || !active || disposed || reacting?.getClip().name === "rage" || response === "rage") return;
    tapHistory = tapHistory.filter(tap => time - tap < 2200);
    tapHistory.push(time);
    const annoyed = tapHistory.length >= 5 && time >= angerReadyAt;
    if (!annoyed && (reacting || reactionTimer)) return;
    const name: AvatarReaction = annoyed ? "rage" : reactionCount++ % 3 === 2 ? "box" : "wave";
    if (annoyed) { angerReadyAt = time + 9000; tapHistory = []; }
    clearTimeout(reactionTimer);
    reactionTimer = undefined;
    reacting?.fadeOut(0.18);
    response = name;
    callbacks.onReaction(name);
    if (motion.matches) {
      // Keep the friendly response without large gestures for reduced motion.
      reactionTimer = setTimeout(finishReaction, 2600);
      return;
    }
    reacting = reactions.get(name);
    reacting?.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).fadeIn(0.18).play();
  };

  const turn = (degrees: number) => {
    if (!arrived || !active || disposed) return;
    rotation = THREE.MathUtils.euclideanModulo(degrees, 360) * Math.PI / 180;
    const angle = Math.round(rotation * 180 / Math.PI) % 360;
    rotationControl.setAttribute("aria-valuenow", String(angle));
    rotationControl.setAttribute("aria-valuetext", `${angle} degrees`);
    place(1);
    // Direct input still renders when reduced motion has stopped the idle loop.
    renderer.render(scene, camera);
  };
  const endDrag = () => {
    const pointer = dragPointer;
    dragPointer = null;
    delete rotationControl.dataset.dragging;
    if (pointer !== null && rotationControl.hasPointerCapture(pointer)) rotationControl.releasePointerCapture(pointer);
  };
  const pointerDown = (event: PointerEvent) => {
    if (!arrived || disposed || event.button !== 0 || dragPointer !== null) return;
    event.preventDefault();
    dragPointer = event.pointerId;
    lastPointerX = pointerStartX = event.clientX;
    pointerStartY = event.clientY;
    pointerStartedAt = event.timeStamp;
    dragged = false;
    rotationControl.dataset.pointerFocus = "true";
    rotationControl.focus({ preventScroll: true });
    rotationControl.setPointerCapture(event.pointerId);
  };
  const pointerMove = (event: PointerEvent) => {
    if (dragPointer !== event.pointerId) return;
    if (!dragged && Math.hypot(event.clientX - pointerStartX, event.clientY - pointerStartY) < 7) return;
    dragged = true;
    rotationControl.dataset.dragging = "true";
    turn(rotation * 180 / Math.PI + event.clientX - lastPointerX);
    lastPointerX = event.clientX;
  };
  const pointerEnd = (event: PointerEvent) => {
    if (dragPointer !== event.pointerId) return;
    const tapped = event.type === "pointerup" && !dragged && event.timeStamp - pointerStartedAt < 700
      && Math.hypot(event.clientX - pointerStartX, event.clientY - pointerStartY) < 7;
    endDrag();
    if (tapped) react(event.timeStamp);
  };
  const keyDown = (event: KeyboardEvent) => {
    delete rotationControl.dataset.pointerFocus;
    const angle = rotation * 180 / Math.PI;
    const step = event.shiftKey ? 45 : 15;
    let next: number;
    switch (event.key) {
      case "Enter": case " ":
        event.preventDefault();
        if (!event.repeat) react(event.timeStamp);
        return;
      case "ArrowLeft": case "ArrowDown": next = angle - step; break;
      case "ArrowRight": case "ArrowUp": next = angle + step; break;
      case "Home": next = 0; break;
      case "End": next = 359; break;
      default: return;
    }
    event.preventDefault();
    turn(next);
  };
  rotationControl.addEventListener("pointerdown", pointerDown);
  rotationControl.addEventListener("pointermove", pointerMove);
  rotationControl.addEventListener("pointerup", pointerEnd);
  rotationControl.addEventListener("pointercancel", pointerEnd);
  rotationControl.addEventListener("lostpointercapture", pointerEnd);
  rotationControl.addEventListener("keydown", keyDown);
  const blur = () => { delete rotationControl.dataset.pointerFocus; };
  rotationControl.addEventListener("blur", blur);

  const render = (now: number) => {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    if (!active) return;
    elapsed += dt;
    if (arrived) place(1);
    if (!arrived) {
      const progress = motion.matches ? 1 : Math.min(1, elapsed / entranceSeconds);
      place(progress);
      if (!blending && elapsed >= entranceSeconds - BLEND_SECONDS) {
        blending = true;
        idle?.reset().setEffectiveWeight(1).play();
        running?.crossFadeTo(idle!, BLEND_SECONDS, false);
      }
      if (progress === 1) {
        arrived = true;
        rotationControl.hidden = false;
        if (motion.matches) { running?.stop(); idle?.reset().play(); }
        callbacks.onArrive();
      }
    }
    mixer?.update(motion.matches ? 0 : dt);
    if (reacting) {
      const name = reacting.getClip().name as AvatarReaction;
      gestureHands?.update(name, reacting.time);
      if (name === "rage" && reacting.time >= 3.1 && response !== "flip") {
        response = "flip";
        callbacks.onReaction("flip");
      }
    }
    if (reacting && !reacting.isRunning()) finishReaction();
    renderer.render(scene, camera);
    if (motion.matches && arrived) renderer.setAnimationLoop(null);
  };

  const resize = () => {
    width = host.clientWidth;
    height = host.clientHeight;
    renderer.setSize(width, height);
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    if (active) {
      place(arrived ? 1 : Math.min(1, elapsed / entranceSeconds));
      renderer.render(scene, camera);
    }
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  const visibility = () => {
    if (document.hidden) endDrag();
    last = 0;
    renderer.setAnimationLoop(!document.hidden && active && !(motion.matches && arrived) ? render : null);
  };
  const motionChange = () => {
    if (motion.matches) finishReaction();
    if (active) { last = 0; renderer.setAnimationLoop(render); }
  };
  const contextLost = (event: Event) => {
    event.preventDefault();
    endDrag();
    finishReaction();
    rotationControl.hidden = true;
    renderer.setAnimationLoop(null);
    callbacks.onError(new Error("The avatar's graphics context was lost."));
  };
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("introduction-settled", resize);
  motion.addEventListener("change", motionChange);
  renderer.domElement.addEventListener("webglcontextlost", contextLost);

  const releaseModel = (root: THREE.Object3D) => {
    const textures = new Set<THREE.Texture>();
    const materials = new Set<THREE.Material>();
    root.traverse(object => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          materials.add(material);
          for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
        }
      }
      if (object instanceof THREE.SkinnedMesh) object.skeleton.dispose();
    });
    materials.forEach(material => material.dispose());
    textures.forEach(texture => {
      const data = texture.source.data;
      texture.dispose();
      if (typeof ImageBitmap !== "undefined" && data instanceof ImageBitmap) data.close();
    });
  };

  void (async () => {
    try {
      const response = await fetch("/models/avatar-run.glb?v=locomotion-3", { signal: controller.signal });
      if (!response.ok) throw new Error(`Avatar download failed (${response.status}).`);
      const buffer = await response.arrayBuffer();
      if (disposed) return;
      const gltf = await new GLTFLoader().parseAsync(buffer, "/models/");
      if (disposed) { releaseModel(gltf.scene); return; }
      model = gltf.scene;
      model.traverse(object => { if (object instanceof THREE.Mesh) object.frustumCulled = false; });
      gestureHands = createGestureHands(model);
      avatar.add(model);
      const runClip = THREE.AnimationClip.findByName(gltf.animations, "Running");
      const idleClip = THREE.AnimationClip.findByName(gltf.animations, "Idle");
      if (!runClip || !idleClip) throw new Error("The avatar is missing its Running or Idle animation.");
      mixer = new THREE.AnimationMixer(model);
      running = mixer.clipAction(runClip);
      for (const name of Object.keys(ENTRANCE_SECONDS) as EntranceStyle[]) {
        const clip = THREE.AnimationClip.findByName(gltf.animations, name);
        if (!clip) throw new Error(`The avatar is missing its ${name} animation.`);
        entrances.set(name, mixer.clipAction(clip));
      }
      idle = mixer.clipAction(idleClip);
      for (const [name, clip] of Object.entries(createAvatarReactions())) {
        reactions.set(name as AvatarReaction, mixer.clipAction(clip).setLoop(THREE.LoopOnce, 1));
      }
      // Compile while the signature plays, before the portal entrance starts.
      avatar.visible = true;
      place(0);
      await renderer.compileAsync(scene, camera);
      avatar.visible = false;
      if (!disposed) callbacks.onReady();
    } catch (error) {
      if (!disposed) callbacks.onError(error);
    }
  })();

  return {
    play(style = "Walking") {
      if (disposed || !mixer || !running || !idle) return;
      running = entrances.get(style)!;
      entranceSeconds = ENTRANCE_SECONDS[style];
      elapsed = 0;
      last = 0;
      arrived = false;
      endDrag();
      finishReaction();
      rotation = 0;
      rotationControl.hidden = true;
      rotationControl.setAttribute("aria-valuenow", "0");
      rotationControl.setAttribute("aria-valuetext", "0 degrees");
      blending = false;
      active = true;
      avatar.visible = shadow.visible = true;
      mixer.stopAllAction();
      running.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();
      place(0);
      if (!document.hidden) renderer.setAnimationLoop(render);
    },
    dispose() {
      disposed = true;
      active = false;
      controller.abort();
      endDrag();
      clearTimeout(reactionTimer);
      renderer.setAnimationLoop(null);
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("introduction-settled", resize);
      motion.removeEventListener("change", motionChange);
      renderer.domElement.removeEventListener("webglcontextlost", contextLost);
      rotationControl.removeEventListener("pointerdown", pointerDown);
      rotationControl.removeEventListener("pointermove", pointerMove);
      rotationControl.removeEventListener("pointerup", pointerEnd);
      rotationControl.removeEventListener("pointercancel", pointerEnd);
      rotationControl.removeEventListener("lostpointercapture", pointerEnd);
      rotationControl.removeEventListener("keydown", keyDown);
      rotationControl.removeEventListener("blur", blur);
      rotationControl.remove();
      mixer?.stopAllAction();
      gestureHands?.dispose();
      if (model) { mixer?.uncacheRoot(model); releaseModel(model); }
      shadowTexture.dispose();
      shadowMaterial.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
