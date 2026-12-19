// Geometry regressions for the hand/elbow repair, sampled through every clip.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { AnimationMixer, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const bytes = await readFile(new URL('../public/models/avatar-run.glb', import.meta.url));
const jsonLength = bytes.readUInt32LE(12), gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength));
assert.equal(gltf.images.length, 3, 'The original embedded textures must survive the repair.');
// Parse the real geometry and clips in Node without a browser image decoder.
delete gltf.materials; delete gltf.images; delete gltf.textures;
for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) delete primitive.material;
let json = Buffer.from(JSON.stringify(gltf));
json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)]);
const bin = bytes.subarray(28 + jsonLength), header = Buffer.alloc(20), binHeader = Buffer.alloc(8);
header.write('glTF'); header.writeUInt32LE(2, 4); header.writeUInt32LE(28 + json.length + bin.length, 8);
header.writeUInt32LE(json.length, 12); header.writeUInt32LE(0x4e4f534a, 16);
binHeader.writeUInt32LE(bin.length); binHeader.writeUInt32LE(0x004e4942, 4);
const data = Buffer.concat([header, json, binHeader, bin]);
const loaded = await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '');
const meshes = [];
loaded.scene.traverse(object => { if (object.isSkinnedMesh) meshes.push(object); });
const mesh = meshes[0], position = mesh.geometry.attributes.position;
const skinIndex = mesh.geometry.attributes.skinIndex, skinWeight = mesh.geometry.attributes.skinWeight;
assert.equal(mesh.skeleton.bones.length, 17);
const used = new Set(meshes.flatMap(mesh => Array.from(mesh.geometry.index.array)));
for (const i of used) {
  const sum = [0, 1, 2, 3].reduce((sum, k) => sum + skinWeight.array[i * 4 + k], 0);
  assert.ok(Math.abs(sum - 1) < 1e-5, `Invalid weights at vertex ${i}`);
}

// These are the two finger tips that were previously dragged by the hips/legs.
for (const [name, point, joint] of [['right', [-.203, .719, .178], 7], ['left', [.231, .787, .083], 10]]) {
  const target = new Vector3(...point), v = new Vector3();
  let nearest = -1, distance = Infinity;
  for (const i of used) {
    const d = v.fromBufferAttribute(position, i).distanceTo(target);
    if (d < distance) { distance = d; nearest = i; }
  }
  assert.ok(distance < .015, `${name} finger geometry is missing`);
  let handWeight = 0;
  for (let k = 0; k < 4; k++) if (skinIndex.array[nearest * 4 + k] === joint) handWeight += skinWeight.array[nearest * 4 + k];
  assert.ok(handWeight > .98, `${name} fingers are attached to the wrong joint`);
}

const elbowRegion = i => {
  const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
  return y > 1.06 && y < 1.20 && ((x < -.195 && x > -.29 && z > .025 && z < .145) || (x > .155 && x < .245 && z > -.095 && z < .025));
};
const elbowEdges = new Map(), a = new Vector3(), b = new Vector3();
for (const object of meshes) {
  const index = object.geometry.index.array;
  for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) {
    const u = index[i + k], v = index[i + (k + 1) % 3];
    if (!elbowRegion(u) || !elbowRegion(v)) continue;
    const length = a.fromBufferAttribute(position, u).distanceTo(b.fromBufferAttribute(position, v));
    if (length > .002) elbowEdges.set(u < v ? `${u},${v}` : `${v},${u}`, { u, v, length });
  }
}
assert.ok(elbowEdges.size > 100, 'The elbow geometry was not found.');
const feet = [...used].filter(i => position.getY(i) < .20);
const observed = [...new Set([...feet, ...[...elbowEdges.values()].flatMap(edge => [edge.u, edge.v])])];
const posed = new Map(observed.map(i => [i, new Vector3()]));
const mixer = new AnimationMixer(loaded.scene), report = [];
for (const name of ['Running', 'Sprint', 'Walking', 'Idle']) {
  const clip = loaded.animations.find(clip => clip.name === name);
  assert.ok(clip, `Missing ${name} clip`);
  mixer.stopAllAction(); mixer.clipAction(clip).reset().play();
  let stretch = 1, ground = Infinity;
  for (let frame = 0; frame < 48; frame++) {
    mixer.setTime(clip.duration * frame / 48);
    loaded.scene.updateMatrixWorld(true); mesh.skeleton.update();
    for (const i of observed) {
      const v = posed.get(i).fromBufferAttribute(position, i);
      mesh.applyBoneTransform(i, v);
      assert.ok(v.toArray().every(Number.isFinite), `${name} has a non-finite vertex`);
    }
    for (const edge of elbowEdges.values()) stretch = Math.max(stretch, posed.get(edge.u).distanceTo(posed.get(edge.v)) / edge.length);
    for (const i of feet) ground = Math.min(ground, posed.get(i).y);
  }
  assert.ok(stretch < 3, `${name}: elbow edges stretched ${stretch.toFixed(2)}×`);
  assert.ok(ground > -.025, `${name}: the shoe penetrated the ground by ${(-ground).toFixed(3)} m`);
  report.push({ clip: name, maxElbowEdgeStretch: Number(stretch.toFixed(3)), lowestShoeMetres: Number(ground.toFixed(4)) });
}
console.table(report);
console.log('Hand attachments, elbow deformation, all four clips, textures, and foot contact passed.');
