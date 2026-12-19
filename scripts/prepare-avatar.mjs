// Build a small, deterministic performance rig for the supplied Meshy scan.
// Run: node scripts/prepare-avatar.mjs. The original avatar.glb is preserved.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Color, Euler, Matrix4, Quaternion, Vector2, Vector3, ShapeUtils } from 'three';
import sharp from 'sharp';

const source = new URL('../public/models/avatar.glb', import.meta.url);
const destination = new URL('../public/models/avatar-run.glb', import.meta.url);
const bytes = await readFile(source);
const jsonLength = bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
let binary = Buffer.from(bytes.subarray(28 + jsonLength));

function readAccessor(index) {
  const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const offset = (view.byteOffset || 0) + (a.byteOffset || 0);
  return Array.from({ length: a.count * width }, (_, i) => binary.readFloatLE(offset + i * 4));
}

function accessor(values, width, type = 5126, target) {
  const padding = (4 - binary.length % 4) % 4;
  if (padding) binary = Buffer.concat([binary, Buffer.alloc(padding)]);
  const buffer = Buffer.alloc(values.length * (type === 5123 ? 2 : 4));
  values.forEach((v, i) => type === 5123 ? buffer.writeUInt16LE(v, i * 2) : type === 5125 ? buffer.writeUInt32LE(v, i * 4) : buffer.writeFloatLE(v, i * 4));
  const view = { buffer: 0, byteOffset: binary.length, byteLength: buffer.length };
  if (target) view.target = target;
  gltf.bufferViews.push(view);
  binary = Buffer.concat([binary, buffer]);
  const a = { bufferView: gltf.bufferViews.length - 1, componentType: type, count: values.length / width, type: { 1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4', 16: 'MAT4' }[width] };
  if (width === 1 || width === 3) {
    a.min = Array.from({ length: width }, (_, k) => values.reduce((min, v, i) => i % width === k ? Math.min(min, v) : min, Infinity));
    a.max = Array.from({ length: width }, (_, k) => values.reduce((max, v, i) => i % width === k ? Math.max(max, v) : max, -Infinity));
  }
  gltf.accessors.push(a);
  return gltf.accessors.length - 1;
}

const primitive = gltf.meshes[0].primitives[0];
const positions = readAccessor(primitive.attributes.POSITION);
const normals = readAccessor(primitive.attributes.NORMAL);
const uvs = readAccessor(primitive.attributes.TEXCOORD_0);
const texture = gltf.textures[gltf.materials[primitive.material].pbrMetallicRoughness.baseColorTexture.index];
const imageView = gltf.bufferViews[gltf.images[texture.source].bufferView];
const texturePixels = await sharp(binary.subarray(imageView.byteOffset, imageView.byteOffset + imageView.byteLength))
  .removeAlpha().raw().toBuffer({ resolveWithObject: true });
const bounds = gltf.accessors[primitive.attributes.POSITION];
const scale = 1.8 / (bounds.max[1] - bounds.min[1]);
for (let i = 0; i < positions.length; i += 3) {
  positions[i] *= scale;
  positions[i + 1] = (positions[i + 1] - bounds.min[1]) * scale;
  positions[i + 2] *= scale;
}

// Joint centers measured on this scan, in metres; +Z is the face direction.
const joints = [
  ['Hips', -1, [0, .91, 0]],
  ['Spine', 0, [0, 1.08, 0]],
  ['Chest', 1, [0, 1.31, -.015]],
  ['Neck', 2, [0, 1.49, .015]],
  ['Head', 3, [0, 1.56, .015]],
  ['RightUpperArm', 2, [-.18, 1.40, 0]],
  ['RightForeArm', 5, [-.238, 1.13, .083]],
  ['RightHand', 6, [-.224, .91, .13]],
  ['LeftUpperArm', 2, [.17, 1.39, -.015]],
  ['LeftForeArm', 8, [.195, 1.13, -.041]],
  ['LeftHand', 9, [.23, .91, .026]],
  ['RightUpLeg', 0, [-.105, .86, 0]],
  ['RightLeg', 11, [-.12, .46, .015]],
  ['RightFoot', 12, [-.14, .12, .015]],
  ['LeftUpLeg', 0, [.105, .86, 0]],
  ['LeftLeg', 14, [.12, .46, .015]],
  ['LeftFoot', 15, [.14, .12, .015]],
];
gltf.nodes = [{ name: 'Aayush', mesh: 0, skin: 0 }, { name: 'Armature', children: [2] }];
for (let j = 0; j < joints.length; j++) {
  const [name, parent, p] = joints[j];
  const origin = parent < 0 ? [0, 0, 0] : joints[parent][2];
  gltf.nodes.push({ name, translation: p.map((v, k) => v - origin[k]), rotation: [0, 0, 0, 1] });
  if (parent >= 0) (gltf.nodes[parent + 2].children ??= []).push(j + 2);
}
gltf.scenes = [{ name: 'Aayush avatar', nodes: [0, 1] }];
gltf.scene = 0;
const inverse = joints.flatMap(([, , [x, y, z]]) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1]);
gltf.skins = [{ name: 'AayushRig', inverseBindMatrices: accessor(inverse, 16), skeleton: 2, joints: joints.map((_, i) => i + 2) }];
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const indices = [], weights = [];

// Follow surface connectivity when separating the arms from the shirt. A
// coordinate-only blend drags the shirt into the hands in this arms-down scan.
const vertexCount = positions.length / 3;
const welded = new Map(), vertexIds = [], points = [];
for (let i = 0; i < vertexCount; i++) {
  const p = positions.slice(i * 3, i * 3 + 3), key = p.map(v => Math.round(v * 10000)).join(',');
  if (!welded.has(key)) { welded.set(key, points.length); points.push(p); }
  vertexIds.push(welded.get(key));
}
const neighbors = points.map(() => new Set());
const armSkin = new Uint8Array(points.length);
const shirt = new Uint8Array(points.length);
for (let i = 0; i < vertexCount; i++) {
  const [x, y] = positions.slice(i * 3, i * 3 + 3);
  if (y < .67 || y > 1.25) continue;
  const px = Math.max(0, Math.min(texturePixels.info.width - 1, Math.floor(uvs[i * 2] * texturePixels.info.width)));
  const py = Math.max(0, Math.min(texturePixels.info.height - 1, Math.floor(uvs[i * 2 + 1] * texturePixels.info.height)));
  const at = (py * texturePixels.info.width + px) * texturePixels.info.channels;
  const [r, g, b] = texturePixels.data.subarray(at, at + 3);
  if (Math.abs(x) > .15 && r > 70 && r > g * 1.17 && r > b * 1.4) armSkin[vertexIds[i]] = 1;
  else if (r > 85 && r < g * 1.20 && r < b * 1.5) shirt[vertexIds[i]] = 1;
}
const indexAccessor = gltf.accessors[primitive.indices], indexView = gltf.bufferViews[indexAccessor.bufferView];
const indexOffset = (indexView.byteOffset || 0) + (indexAccessor.byteOffset || 0);
for (let i = 0; i < indexAccessor.count; i += 3) {
  const face = [0, 1, 2].map(k => vertexIds[binary.readUInt32LE(indexOffset + (i + k) * 4)]);
  for (let k = 0; k < 3; k++) { const a = face[k], b = face[(k + 1) % 3]; neighbors[a].add(b); neighbors[b].add(a); }
}
const distances = new Float64Array(points.length).fill(Infinity), labels = new Int8Array(points.length), heap = [];
function push(item) {
  heap.push(item); let i = heap.length - 1;
  while (i > 0) { const parent = (i - 1) >> 1; if (heap[parent][0] <= item[0]) break; heap[i] = heap[parent]; i = parent; }
  heap[i] = item;
}
function pop() {
  const first = heap[0], last = heap.pop();
  if (heap.length) {
    let i = 0;
    while (i * 2 + 1 < heap.length) { let child = i * 2 + 1; if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++; if (heap[child][0] >= last[0]) break; heap[i] = heap[child]; i = child; }
    heap[i] = last;
  }
  return first;
}
points.forEach(([x, y, z], i) => {
  let label = -1;
  const hatRegion = x < -.065 && y > .31 && y < .78 && z > .10;
  if (y < .29 || y > 1.45 || (!hatRegion && (y < .66 || Math.abs(x) < .14)) || (z < -.105 && Math.abs(x) < .21)) label = 0;
  if (x < 0 && y < .80 && z < .10) label = 0;
  if (y > .70 && y < 1.28 && Math.abs(x) > .235) label = x < 0 ? 1 : 2;
  // Use the scan's skin colour to seed bare arms and fingers without selecting
  // the adjacent shirt, black hat, or trousers.
  if (armSkin[i]) label = x < 0 ? 1 : 2;
  if (x > .19 && y > .72 && y < .97) label = 2;
  if (hatRegion && y < .69 && z > .18) label = 3;
  if (shirt[i]) label = 0;
  // The sleeve belongs to the upper arm. Beige fabric alone cannot distinguish
  // it from the torso, so seed the outer sleeve around its measured arm axis.
  if (y > 1.20 && y < 1.40) {
    const side = x < 0 ? 5 : 8;
    const shoulder = new Vector3(...joints[side][2]), elbow = new Vector3(...joints[side + 1][2]);
    const axis = elbow.clone().sub(shoulder), point = new Vector3(x, y, z);
    const t = Math.max(0, Math.min(1, point.clone().sub(shoulder).dot(axis) / axis.lengthSq()));
    const center = shoulder.addScaledVector(axis, t);
    if (Math.abs(x) > Math.abs(center.x) - .01 && point.distanceTo(center) < .085) label = x < 0 ? 1 : 2;
  }
  if (label >= 0) { labels[i] = label; distances[i] = 0; push([0, i]); }
});
while (heap.length) {
  const [d, i] = pop(); if (d > distances[i]) continue;
  for (const n of neighbors[i]) {
    const distance = d + Math.hypot(...points[i].map((v, k) => v - points[n][k]));
    if (distance < distances[n]) { distances[n] = distance; labels[n] = labels[i]; push([distance, n]); }
  }
}
// The held hat is welded into the fingers and thigh in the scan. Remove this
// fused accessory while preserving the cap on the head and the backpack.
points.forEach(([x, y], i) => {
  if (x < 0 && labels[i] === 1 && y < .70 && !armSkin[i]) labels[i] = 3;
});
let armMask = Float64Array.from(labels, label => label ? 1 : 0);
for (let pass = 0; pass < 5; pass++) {
  const next = new Float64Array(armMask);
  for (let i = 0; i < points.length; i++) {
    let sum = armMask[i] * 2; for (const n of neighbors[i]) sum += armMask[n];
    next[i] = sum / (neighbors[i].size + 2);
  }
  armMask = next;
}

function skinWeights(x, y, arm) {
  const w = new Array(joints.length).fill(0);
  const leg = 1 - smooth(.78, .96, y);
  const side = smooth(-.035, .035, x);
  for (const [upper, lower, foot, amount] of [[11, 12, 13, leg * (1 - side)], [14, 15, 16, leg * side]]) {
    const knee = 1 - smooth(.38, .55, y), ankle = 1 - smooth(.10, .19, y);
    w[upper] += amount * (1 - knee);
    w[lower] += amount * knee * (1 - ankle);
    w[foot] += amount * knee * ankle;
  }
  const chest = smooth(1.05, 1.33, y), neck = smooth(1.43, 1.51, y), head = smooth(1.49, 1.58, y);
  w[0] = (1 - leg) * (1 - smooth(.89, 1.07, y));
  w[1] = (1 - leg - w[0]) * (1 - chest);
  w[2] = (1 - leg - w[0]) * chest * (1 - neck);
  w[3] = (1 - leg - w[0]) * chest * neck * (1 - head);
  w[4] = (1 - leg - w[0]) * chest * neck * head;
  for (let k = 0; k < w.length; k++) w[k] *= 1 - arm;
  const upper = x < 0 ? 5 : 8, lower = upper + 1, hand = upper + 2;
  const elbow = 1 - smooth(1.08, 1.18, y), wrist = 1 - smooth(.875, .96, y);
  w[upper] += arm * (1 - elbow);
  w[lower] += arm * elbow * (1 - wrist);
  w[hand] += arm * elbow * wrist;
  const ranked = w.map((weight, joint) => ({ weight, joint })).sort((a, b) => b.weight - a.weight).slice(0, 4);
  const sum = ranked.reduce((s, v) => s + v.weight, 0);
  return { joints: ranked.map(v => v.weight > 0 ? v.joint : 0), weights: ranked.map(v => v.weight / sum) };
}
for (let i = 0; i < positions.length; i += 3) {
  const [x, y] = positions.slice(i, i + 3);
  const arm = y < 1.25 ? (labels[vertexIds[i / 3]] ? 1 : 0) : armMask[vertexIds[i / 3]];
  const influence = skinWeights(x, y, arm);
  indices.push(...influence.joints);
  weights.push(...influence.weights);
}

// Break accidental contacts below the sleeves. Blending weights across the
// scan's fused arms/shirt and fingers/hat/thigh would stretch the skin.
const triangles = [];
let removedContacts = 0;
const vertexParts = vertexIds.map(id => labels[id]);
const partAt = vertex => vertexParts[vertex];
function addBodyVertex(p, n, uv) {
  const v = positions.length / 3;
  positions.push(...p); normals.push(...n); uvs.push(...uv);
  const influence = skinWeights(p[0], p[1], 0);
  indices.push(...influence.joints); weights.push(...influence.weights);
  const key = p.map(value => Math.round(value * 10000)).join(',');
  if (!welded.has(key)) { welded.set(key, points.length); points.push(p); }
  vertexIds.push(welded.get(key)); vertexParts.push(0);
  return v;
}
const intersections = new Map(), mirrored = new Map();
function clipPolygon(polygon, axis, plane, sign) {
  const out = [];
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length];
    const da = positions[a * 3 + axis] - plane, db = positions[b * 3 + axis] - plane;
    if (da * sign >= 0) out.push(a);
    if ((da * sign > 0 && db * sign < 0) || (da * sign < 0 && db * sign > 0)) {
      const key = `${Math.min(a, b)},${Math.max(a, b)},${axis},${plane}`;
      if (!intersections.has(key)) {
        const t = da / (da - db);
        const blend = (values, width) => Array.from({ length: width }, (_, k) => values[a * width + k] + (values[b * width + k] - values[a * width + k]) * t);
        const p = blend(positions, 3); p[axis] = plane;
        const n = new Vector3(...blend(normals, 3)).normalize().toArray();
        intersections.set(key, addBodyVertex(p, n, blend(uvs, 2)));
      }
      out.push(intersections.get(key));
    }
  }
  return out;
}
function mirrorVertex(v) {
  if (mirrored.has(v)) return mirrored.get(v);
  const p = positions.slice(v * 3, v * 3 + 3), n = normals.slice(v * 3, v * 3 + 3);
  p[0] *= -1; n[0] *= -1;
  const copy = addBodyVertex(p, n, uvs.slice(v * 2, v * 2 + 2));
  mirrored.set(v, copy);
  return copy;
}
function emitPolygon(polygon, mirror = false) {
  for (let i = 1; i + 1 < polygon.length; i++) {
    const face = [polygon[0], polygon[i], polygon[i + 1]];
    triangles.push(...(mirror ? face.map(mirrorVertex).reverse() : face));
  }
}
for (let i = 0; i < indexAccessor.count; i += 3) {
  const face = [0, 1, 2].map(k => binary.readUInt32LE(indexOffset + (i + k) * 4));
  const parts = face.map(partAt);
  if (parts.every(p => p === 3)) continue;
  if (face.every(v => positions[v * 3 + 1] < 1.25) && !parts.every(p => p === parts[0])) {
    removedContacts++;
  } else if (parts.every(p => p === 0) && face.some(v => positions[v * 3 + 1] < .90) && !face.some(v => shirt[vertexIds[v]])) {
    // The right trouser leg contains the scan's hat imprint. Reconstruct its
    // covered lower section from the intact left leg, retaining the original
    // trouser/shoe texture and keeping the shirt and both arms untouched.
    emitPolygon(clipPolygon(face, 1, .90, 1));
    const left = clipPolygon(clipPolygon(face, 1, .90, -1), 0, 0, 1);
    emitPolygon(left);
    emitPolygon(left, true);
  } else triangles.push(...face);
}

// Close each side of the detached contact independently, using the existing
// texture and weights. Opposite sides must never share a new cap triangle.
const edges = new Map();
for (let i = 0; i < triangles.length; i += 3) {
  for (let k = 0; k < 3; k++) {
    const a = triangles[i + k], b = triangles[i + (k + 1) % 3];
    const wa = vertexIds[a], wb = vertexIds[b];
    const key = wa < wb ? `${wa},${wb}` : `${wb},${wa}`;
    if (edges.has(key)) edges.get(key).count++;
    else edges.set(key, { a, b, wa, wb, count: 1 });
  }
}
const boundary = [...edges.values()].filter(edge => edge.count === 1);
const outgoing = new Map(boundary.map(edge => [edge.wa, edge]));
const visited = new Set();
const capPrimitives = [];
const capLoops = [];
let cappedContacts = 0;
for (const first of boundary) {
  if (visited.has(first.wa)) continue;
  const loop = [];
  let edge = first;
  while (edge && !visited.has(edge.wa)) {
    visited.add(edge.wa);
    loop.push(edge.a);
    edge = outgoing.get(edge.wb);
  }
  if (!edge || edge.wa !== first.wa || loop.length < 3) continue;
  const part = partAt(loop[0]);
  if (loop.every(v => partAt(v) === part)) capLoops.push(loop);
  else {
    // At a sleeve contact the opening joins two independently moving parts.
    // Close each contiguous side back to itself instead of leaving it open or
    // spanning a new triangle from the torso to the arm.
    const start = loop.findIndex((v, i) => partAt(v) !== partAt(loop[(i + loop.length - 1) % loop.length]));
    const ordered = [...loop.slice(start), ...loop.slice(0, start)];
    let segment = [];
    for (const v of ordered) {
      if (segment.length && partAt(v) !== partAt(segment[0])) {
        if (segment.length >= 3) capLoops.push(segment);
        segment = [];
      }
      segment.push(v);
    }
    if (segment.length >= 3) capLoops.push(segment);
  }
}
for (const loop of capLoops) {
  const part = partAt(loop[0]);
  loop.reverse();
  const contour = loop.map(v => new Vector3(...positions.slice(v * 3, v * 3 + 3)));
  const normal = new Vector3();
  for (let i = 0; i < contour.length; i++) {
    const a = contour[i], b = contour[(i + 1) % contour.length];
    normal.x += (a.y - b.y) * (a.z + b.z);
    normal.y += (a.z - b.z) * (a.x + b.x);
    normal.z += (a.x - b.x) * (a.y + b.y);
  }
  if (normal.lengthSq() < 1e-14) continue;
  normal.normalize();
  const tangent = new Vector3(Math.abs(normal.y) < .9 ? 0 : 1, Math.abs(normal.y) < .9 ? 1 : 0, 0).cross(normal).normalize();
  const bitangent = normal.clone().cross(tangent);
  const projected = contour.map(p => new Vector2(p.dot(tangent), p.dot(bitangent)));
  const cap = ShapeUtils.triangulateShape(projected, []);
  // A cut crosses UV islands. Interpolating their UVs would sample unrelated
  // parts of the atlas, so use one representative boundary texel for the cap.
  const capSamples = loop.map(v => {
    const px = Math.max(0, Math.min(texturePixels.info.width - 1, Math.floor(uvs[v * 2] * texturePixels.info.width)));
    const py = Math.max(0, Math.min(texturePixels.info.height - 1, Math.floor(uvs[v * 2 + 1] * texturePixels.info.height)));
    const at = (py * texturePixels.info.width + px) * texturePixels.info.channels;
    const [r, g, b] = texturePixels.data.subarray(at, at + 3);
    return { v, rgb: [r, g, b], brightness: r + g + b };
  }).sort((a, b) => a.brightness - b.brightness);
  const sample = capSamples[Math.floor(capSamples.length * .35)];
  const capUV = uvs.slice(sample.v * 2, sample.v * 2 + 2);
  const capColor = new Color().setRGB(...sample.rgb.map(v => v / 255)).convertSRGBToLinear();
  const material = gltf.materials.length;
  gltf.materials.push({ name: `Contact repair ${cappedContacts + 1}`, doubleSided: true, pbrMetallicRoughness: { baseColorFactor: [...capColor.toArray(), 1], metallicFactor: 0, roughnessFactor: 1 } });
  const offset = positions.length / 3;
  for (const v of loop) {
    positions.push(...positions.slice(v * 3, v * 3 + 3));
    normals.push(...(part === 0 ? normals.slice(v * 3, v * 3 + 3) : normal.toArray()));
    uvs.push(...capUV);
    indices.push(...indices.slice(v * 4, v * 4 + 4));
    weights.push(...weights.slice(v * 4, v * 4 + 4));
  }
  const capIndices = [], midpoints = new Map();
  function midpoint(a, b) {
    const key = a < b ? `${a},${b}` : `${b},${a}`;
    if (midpoints.has(key)) return midpoints.get(key);
    const v = positions.length / 3;
    const p = [0, 1, 2].map(k => (positions[a * 3 + k] + positions[b * 3 + k]) / 2);
    const influence = skinWeights(p[0], p[1], part ? 1 : 0);
    const n = part === 0 ? new Vector3(...[0, 1, 2].map(k => (normals[a * 3 + k] + normals[b * 3 + k]) / 2)).normalize() : normal;
    positions.push(...p); normals.push(...n.toArray()); uvs.push(...capUV);
    indices.push(...influence.joints); weights.push(...influence.weights);
    midpoints.set(key, v);
    return v;
  }
  function tessellate(a, b, c) {
    const edgeLength = (u, v) => Math.hypot(...[0, 1, 2].map(k => positions[u * 3 + k] - positions[v * 3 + k]));
    const lengths = [edgeLength(a, b), edgeLength(b, c), edgeLength(c, a)];
    const longest = Math.max(...lengths);
    if (longest <= .035) { capIndices.push(a, b, c); return; }
    if (longest === lengths[0]) { const m = midpoint(a, b); tessellate(a, m, c); tessellate(m, b, c); }
    else if (longest === lengths[1]) { const m = midpoint(b, c); tessellate(a, b, m); tessellate(a, m, c); }
    else { const m = midpoint(c, a); tessellate(a, b, m); tessellate(m, b, c); }
  }
  for (let [a, b, c] of cap) {
    const winding = contour[b].clone().sub(contour[a]).cross(contour[c].clone().sub(contour[a]));
    if (winding.dot(normal) < 0) [b, c] = [c, b];
    tessellate(offset + a, offset + b, offset + c);
  }
  capPrimitives.push({ indices: accessor(capIndices, 1, 5125, 34963), material });
  cappedContacts++;
}
primitive.indices = accessor(triangles, 1, 5125, 34963);
primitive.attributes.POSITION = accessor(positions, 3, 5126, 34962);
primitive.attributes.NORMAL = accessor(normals, 3, 5126, 34962);
primitive.attributes.TEXCOORD_0 = accessor(uvs, 2, 5126, 34962);
primitive.attributes.JOINTS_0 = accessor(indices, 4, 5123, 34962);
primitive.attributes.WEIGHTS_0 = accessor(weights, 4, 5126, 34962);
for (const cap of capPrimitives) {
  const { POSITION, NORMAL, JOINTS_0, WEIGHTS_0 } = primitive.attributes;
  gltf.meshes[0].primitives.push({ ...cap, attributes: { POSITION, NORMAL, JOINTS_0, WEIGHTS_0 } });
}
console.log(`Detached ${removedContacts} contact triangles; closed ${cappedContacts} boundaries.`);

// Transfer authored locomotion into this scan's arms-down rest pose. The source
// has a T-pose: matching only joint names would rotate the arms the wrong way.
const motion = JSON.parse(await readFile(new URL('../assets/avatar/motion/locomotion.json', import.meta.url), 'utf8'));
const targetEnds = [1, 2, 3, 4, null, 6, 7, [-.216, .735, .156], 9, 10, [.235, .783, .083], 12, 13, [-.14, .045, .15], 15, 16, [.14, .045, .15]];
const corrections = joints.map(([, , position], i) => {
  const source = motion.rest[i];
  const end = targetEnds[i];
  const alignment = new Quaternion();
  if (end !== null && source.direction) {
    const targetDirection = new Vector3(...(Array.isArray(end) ? end : joints[end][2])).sub(new Vector3(...position)).normalize();
    alignment.setFromUnitVectors(targetDirection, new Vector3(...source.direction));
  }
  return new Quaternion().fromArray(source.rotation).invert().multiply(alignment);
});
function retargetClip(name, clip) {
  const soleVertices = [...new Set(triangles)].filter(v => positions[v * 3 + 1] < .20);
  const bindInverses = joints.map(([, , p]) => new Matrix4().makeTranslation(-p[0], -p[1], -p[2]));
  const frames = clip.frames.map(frame => {
    const world = frame.rotations.map((rotation, i) => new Quaternion().fromArray(rotation).multiply(corrections[i]).normalize());
    const local = world.map((rotation, i) => joints[i][1] < 0 ? rotation : world[joints[i][1]].clone().invert().multiply(rotation).normalize());
    const hips = [
      (frame.hips[0] - motion.rest[0].position[0]) * .92,
      joints[0][2][1] + (frame.hips[1] - motion.rest[0].position[1]) * .92,
      (frame.hips[2] - motion.rest[0].position[2]) * .92,
    ];
    const transforms = joints.map(([, parent, position], i) => {
      const offset = parent < 0 ? hips : position.map((v, k) => v - joints[parent][2][k]);
      return new Matrix4().compose(new Vector3(...offset), local[i], new Vector3(1, 1, 1));
    });
    for (let i = 0; i < joints.length; i++) if (joints[i][1] >= 0) transforms[i].premultiply(transforms[joints[i][1]]);
    const skin = transforms.map((matrix, i) => matrix.clone().multiply(bindInverses[i]));
    let lowest = Infinity;
    const original = new Vector3(), vertex = new Vector3(), transformed = new Vector3();
    for (const v of soleVertices) {
      original.fromArray(positions, v * 3); vertex.set(0, 0, 0);
      for (let k = 0; k < 4; k++) if (weights[v * 4 + k]) vertex.addScaledVector(transformed.copy(original).applyMatrix4(skin[indices[v * 4 + k]]), weights[v * 4 + k]);
      lowest = Math.min(lowest, vertex.y);
    }
    // Different leg proportions must not drive the planted shoe below ground.
    if (lowest < 0) hips[1] -= lowest;
    return { rotations: local, hips };
  });
  const input = accessor(clip.frames.map(frame => frame.time), 1), channels = [], samplers = [];
  for (let j = 0; j < joints.length; j++) {
    const output = accessor(frames.flatMap(frame => frame.rotations[j].toArray()), 4);
    channels.push({ sampler: samplers.length, target: { node: j + 2, path: 'rotation' } });
    samplers.push({ input, output, interpolation: 'LINEAR' });
  }
  const output = accessor(frames.flatMap(frame => frame.hips), 3);
  channels.push({ sampler: samplers.length, target: { node: 2, path: 'translation' } });
  samplers.push({ input, output, interpolation: 'LINEAR' });
  return { name, channels, samplers };
}
gltf.animations = Object.entries(motion.clips).map(([name, clip]) => retargetClip(name, clip));
// Keep the scan's relaxed standing pose after the entrance. The library idle
// uses a wide athletic stance that does not suit this loose shirt/trouser mesh.
const idleTimes = Array.from({ length: 65 }, (_, i) => i * 3.2 / 64);
const idleInput = accessor(idleTimes, 1), idleChannels = [], idleSamplers = [];
for (let j = 0; j < joints.length; j++) {
  const output = accessor(idleTimes.flatMap(t => {
    const breath = Math.sin(t / 3.2 * Math.PI * 2);
    const rotation = j === 1 ? [.004 * breath, 0, 0] : j === 2 ? [0, .008 * breath, -.004] : j === 4 ? [0, -.02, -.01] : [0, 0, 0];
    return new Quaternion().setFromEuler(new Euler(...rotation)).toArray();
  }), 4);
  idleChannels.push({ sampler: idleSamplers.length, target: { node: j + 2, path: 'rotation' } });
  idleSamplers.push({ input: idleInput, output, interpolation: 'LINEAR' });
}
const idleTranslation = accessor(idleTimes.flatMap(() => joints[0][2]), 3);
idleChannels.push({ sampler: idleSamplers.length, target: { node: 2, path: 'translation' } });
idleSamplers.push({ input: idleInput, output: idleTranslation, interpolation: 'LINEAR' });
gltf.animations.push({ name: 'Idle', channels: idleChannels, samplers: idleSamplers });
gltf.asset.generator = 'Portfolio avatar rig — scripts/prepare-avatar.mjs';
gltf.asset.extras = { source: 'avatar.glb', motionSource: motion.source, heightMetres: 1.8, forward: '+Z', animation: 'Retargeted Quaternius CC0 jog, sprint, walk; custom breathing idle', repair: 'Hand and elbow weights/joints corrected; fused handheld hat removed; right leg reconstructed; detached contact surfaces closed' };

// Keep only referenced data; the source's replaced geometry must not travel
// alongside the repaired mesh in the downloadable asset.
const accessorReferences = [];
for (const mesh of gltf.meshes) for (const p of mesh.primitives) {
  accessorReferences.push([p, 'indices']);
  for (const attribute of Object.keys(p.attributes)) accessorReferences.push([p.attributes, attribute]);
}
for (const skin of gltf.skins) accessorReferences.push([skin, 'inverseBindMatrices']);
for (const animation of gltf.animations) for (const sampler of animation.samplers) {
  accessorReferences.push([sampler, 'input'], [sampler, 'output']);
}
const usedAccessors = [...new Set(accessorReferences.map(([object, key]) => object[key]))];
const accessorMap = new Map(usedAccessors.map((old, index) => [old, index]));
gltf.accessors = usedAccessors.map(index => gltf.accessors[index]);
for (const [object, key] of accessorReferences) object[key] = accessorMap.get(object[key]);
const viewReferences = [...gltf.accessors, ...gltf.images];
const usedViews = [...new Set(viewReferences.map(object => object.bufferView))];
const viewMap = new Map(usedViews.map((old, index) => [old, index]));
let packed = Buffer.alloc(0);
gltf.bufferViews = usedViews.map(index => {
  const view = gltf.bufferViews[index];
  packed = Buffer.concat([packed, Buffer.alloc((4 - packed.length % 4) % 4)]);
  const offset = packed.length;
  packed = Buffer.concat([packed, binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength)]);
  return { ...view, byteOffset: offset };
});
for (const object of viewReferences) object.bufferView = viewMap.get(object.bufferView);
binary = packed;
gltf.buffers = [{ byteLength: binary.length }];
let json = Buffer.from(JSON.stringify(gltf));
json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 0x20)]);
binary = Buffer.concat([binary, Buffer.alloc((4 - binary.length % 4) % 4)]);
const header = Buffer.alloc(20), binHeader = Buffer.alloc(8);
header.write('glTF'); header.writeUInt32LE(2, 4); header.writeUInt32LE(28 + json.length + binary.length, 8); header.writeUInt32LE(json.length, 12); header.writeUInt32LE(0x4e4f534a, 16);
binHeader.writeUInt32LE(binary.length, 0); binHeader.writeUInt32LE(0x004e4942, 4);
await writeFile(destination, Buffer.concat([header, json, binHeader, binary]));
console.log(`Built ${fileURLToPath(destination)}: ${joints.length} joints, ${gltf.animations.map(a => a.name).join(' + ')}, 1.8 m, ${(binary.length / 1024 / 1024).toFixed(1)} MB`);
