// Import only the motion data from the free Quaternius Universal Animation
// Library. Usage: node scripts/import-avatar-motions.mjs /path/UAL1_Standard.glb
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { AnimationMixer, Quaternion, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const input = process.argv[2];
if (!input) throw new Error('Pass the path to UAL1_Standard.glb from the free Standard download.');
const bytes = await readFile(input), jsonLength = bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength));
// No mannequin, textures or other character assets are needed for retargeting.
for (const node of gltf.nodes) { delete node.mesh; delete node.skin; }
delete gltf.meshes; delete gltf.skins; delete gltf.materials; delete gltf.textures; delete gltf.images;
let json = Buffer.from(JSON.stringify(gltf));
json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)]);
const bin = bytes.subarray(jsonLength + 28), header = Buffer.alloc(20), binHeader = Buffer.alloc(8);
header.write('glTF'); header.writeUInt32LE(2, 4); header.writeUInt32LE(28 + json.length + bin.length, 8);
header.writeUInt32LE(json.length, 12); header.writeUInt32LE(0x4e4f534a, 16);
binHeader.writeUInt32LE(bin.length); binHeader.writeUInt32LE(0x004e4942, 4);
const data = Buffer.concat([header, json, binHeader, bin]);
const loaded = await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '');
const names = ['pelvis', 'spine_01', 'spine_03', 'neck_01', 'Head', 'upperarm_r', 'lowerarm_r', 'hand_r', 'upperarm_l', 'lowerarm_l', 'hand_l', 'thigh_r', 'calf_r', 'foot_r', 'thigh_l', 'calf_l', 'foot_l'];
const children = ['spine_01', 'spine_02', 'neck_01', 'Head', null, 'lowerarm_r', 'hand_r', 'middle_01_r', 'lowerarm_l', 'hand_l', 'middle_01_l', 'calf_r', 'foot_r', 'ball_r', 'calf_l', 'foot_l', 'ball_l'];
const bones = names.map(name => {
  const bone = loaded.scene.getObjectByName(name);
  if (!bone) throw new Error(`Missing source joint: ${name}`);
  return bone;
});
const round = values => values.map(value => Number(value.toFixed(7)));
loaded.scene.updateMatrixWorld(true);
const rest = bones.map((bone, i) => ({
  position: round(bone.getWorldPosition(new Vector3()).toArray()),
  rotation: round(bone.getWorldQuaternion(new Quaternion()).toArray()),
  direction: children[i] ? round(loaded.scene.getObjectByName(children[i]).getWorldPosition(new Vector3()).sub(bone.getWorldPosition(new Vector3())).normalize().toArray()) : null,
}));
const mixer = new AnimationMixer(loaded.scene), clips = {};
for (const [name, sourceName] of Object.entries({ Running: 'Jog_Fwd_Loop', Sprint: 'Sprint_Loop', Walking: 'Walk_Loop' })) {
  const clip = loaded.animations.find(clip => clip.name === sourceName);
  if (!clip) throw new Error(`Missing source clip: ${sourceName}`);
  mixer.stopAllAction();
  const action = mixer.clipAction(clip).reset().play();
  // Sample more densely than the source keys so retargeted foot-contact
  // corrections remain smooth between frames, especially in the sprint.
  const count = Math.round(clip.duration * 60);
  const frames = Array.from({ length: count + 1 }, (_, i) => {
    mixer.setTime(i * clip.duration / count);
    loaded.scene.updateMatrixWorld(true);
    return {
      time: Number((i * clip.duration / count).toFixed(7)),
      hips: round(bones[0].getWorldPosition(new Vector3()).toArray()),
      rotations: bones.map(bone => round(bone.getWorldQuaternion(new Quaternion()).toArray())),
    };
  });
  action.stop();
  clips[name] = { sourceName, duration: clip.duration, frames };
}
const output = new URL('../assets/avatar/motion/', import.meta.url);
await mkdir(output, { recursive: true });
await writeFile(new URL('locomotion.json', output), JSON.stringify({ source: { name: 'Quaternius Universal Animation Library, Standard v3', url: 'https://quaternius.itch.io/universal-animation-library', license: 'CC0-1.0', authors: 'Quaternius and Gonzalo Furnier' }, names, rest, clips }));
console.log(Object.fromEntries(Object.entries(clips).map(([name, clip]) => [name, { seconds: clip.duration, frames: clip.frames.length }])));
