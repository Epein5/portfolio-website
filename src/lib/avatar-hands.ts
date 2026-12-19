import * as THREE from "three";
import type { AvatarReaction } from "./avatar-reactions";

/** The scan has rigid hands. Swap only their surfaces for small posed hands. */
export function createGestureHands(model: THREE.Group) {
  const skin = new THREE.MeshStandardMaterial({ color: 0xa98061, roughness: 0.92 });
  const nails = new THREE.MeshStandardMaterial({ color: 0xc29c83, roughness: 0.82 });
  const sphere = new THREE.SphereGeometry(1, 16, 12);
  const capsule = new THREE.CapsuleGeometry(0.012, 0.075, 4, 12);
  const swaps: { mesh: THREE.SkinnedMesh; original: THREE.BufferGeometry; posed: THREE.BufferGeometry }[] = [];
  const hands: { group: THREE.Group; finger: THREE.Mesh; nail: THREE.Mesh; right: boolean }[] = [];

  // Keep wrists/forearms and remove only triangles belonging to the hands.
  model.traverse(object => {
    if (!(object instanceof THREE.SkinnedMesh) || !object.geometry.index) return;
    const original = object.geometry;
    const index = original.index!;
    const joints = original.getAttribute("skinIndex"), weights = original.getAttribute("skinWeight");
    const handIndices = object.skeleton.bones.flatMap((bone, i) => /^(Right|Left)Hand$/.test(bone.name) ? [i] : []);
    const isHand = (vertex: number) => {
      let weight = 0;
      for (let k = 0; k < 4; k++) if (handIndices.includes(joints.getComponent(vertex, k))) weight += weights.getComponent(vertex, k);
      return weight > 0.55;
    };
    const kept: number[] = [];
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
      if (!isHand(a) && !isHand(b) && !isHand(c)) kept.push(a, b, c);
    }
    if (kept.length === index.count) return;
    const posed = original.clone();
    posed.setIndex(kept);
    swaps.push({ mesh: object, original, posed });
  });

  for (const side of ["Right", "Left"]) {
    const bone = model.getObjectByName(`${side}Hand`);
    if (!bone) continue;
    const group = new THREE.Group();
    group.name = `${side}GestureHand`;
    group.visible = false;
    bone.add(group);
    const right = side === "Right", sign = right ? 1 : -1;
    const round = (x: number, y: number, z: number, sx: number, sy: number, sz: number, material = skin) => {
      const mesh = new THREE.Mesh(sphere, material);
      mesh.position.set(x * sign, y, z);
      mesh.scale.set(sx, sy, sz);
      group.add(mesh);
      return mesh;
    };
    round(0, -0.006, 0.003, 0.025, 0.035, 0.023); // wrist seam
    round(0, -0.047, 0.008, 0.038, 0.046, 0.025); // palm
    for (const x of [-0.027, -0.009, 0.009, 0.027]) {
      round(x, -0.078, 0.016, 0.012, 0.019, 0.019); // curled fingers
      round(x, -0.063, 0.03, 0.011, 0.019, 0.013);
    }
    const thumb = round(0.027, -0.046, 0.035, 0.015, 0.035, 0.015);
    thumb.rotation.z = sign * -0.65;
    const finger = new THREE.Mesh(capsule, skin);
    finger.position.x = -0.008 * sign;
    finger.position.z = 0.015;
    group.add(finger);
    const nail = round(-0.008, -0.175, -0.001, 0.008, 0.012, 0.003, nails);
    hands.push({ group, finger, nail, right });
  }

  let visible = false;
  const update = (reaction?: AvatarReaction, time = 0) => {
    const show = (reaction === "box" || reaction === "rage") && time > 0.2
      && time < (reaction === "rage" ? 6.15 : 2.55);
    if (show !== visible) {
      visible = show;
      swaps.forEach(({ mesh, original, posed }) => { mesh.geometry = show ? posed : original; });
      hands.forEach(({ group }) => { group.visible = show; });
    }
    const lift = reaction === "rage" ? THREE.MathUtils.smoothstep(time, 3.1, 3.4) : 0;
    for (const { finger, nail, right } of hands) {
      const extension = right ? lift : 0;
      finger.visible = nail.visible = extension > 0;
      finger.scale.y = extension;
      finger.position.y = -0.082 - 0.047 * extension;
      nail.position.y = -0.082 - 0.093 * extension;
    }
  };

  return {
    update,
    dispose() {
      swaps.forEach(({ mesh, original, posed }) => { mesh.geometry = original; posed.dispose(); });
      hands.forEach(({ group }) => group.removeFromParent());
      sphere.dispose(); capsule.dispose(); skin.dispose(); nails.dispose();
    },
  };
}
