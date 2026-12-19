import { AdditiveAnimationBlendMode, AnimationClip, Euler, Quaternion, QuaternionKeyframeTrack } from "three";

export type AvatarReaction = "wave" | "box" | "rage";
export type AvatarResponse = AvatarReaction | "flip";
type Pose = Record<string, [number, number, number]>;

const smooth = (start: number, end: number, time: number) => {
  const t = Math.max(0, Math.min(1, (time - start) / (end - start)));
  return t * t * (3 - 2 * t);
};
const pulse = (time: number, start: number) =>
  smooth(start, start + 0.14, time) * (1 - smooth(start + 0.2, start + 0.42, time));

const boxingPose = (time: number): Pose => {
  const jab = pulse(time, 0.7), cross = pulse(time, 1.35);
  return {
    Spine: [-0.025, 0, 0],
    Chest: [0.035, (jab - cross) * 0.13, 0],
    Head: [-0.035, (cross - jab) * 0.08, 0],
    RightUpperArm: [-0.8 - jab * 0.65, 0.05, -0.18],
    RightForeArm: [-1.25 + jab * 1.12, 0, 0.04],
    RightHand: [0.08, 0, 0],
    LeftUpperArm: [-0.8 - cross * 0.65, -0.05, 0.18],
    LeftForeArm: [-1.25 + cross * 1.12, 0, -0.04],
    LeftHand: [0.08, 0, 0],
  };
};

/** Small gestures authored for the scan's arms-down rig. Never scale or move joints. */
export function createAvatarReactions(): Record<AvatarReaction, AnimationClip> {
  const make = (name: AvatarReaction, duration: number, pose: (time: number) => Pose) => {
    const count = Math.round(duration * 30);
    const times = Array.from({ length: count + 1 }, (_, i) => i * duration / count);
    const tracks = Object.keys(pose(0)).map(bone => {
      const values = times.flatMap(time => {
        const envelope = smooth(0, 0.5, time) * (1 - smooth(duration - 0.55, duration, time));
        const [x, y, z] = pose(time)[bone];
        return new Quaternion().setFromEuler(new Euler(x * envelope, y * envelope, z * envelope)).toArray();
      });
      return new QuaternionKeyframeTrack(`${bone}.quaternion`, times, values);
    });
    return new AnimationClip(name, duration, tracks, AdditiveAnimationBlendMode);
  };

  return {
    wave: make("wave", 3.2, time => {
      const wave = Math.sin((time - 0.6) * Math.PI * 4) * smooth(0.5, 0.8, time);
      return {
        Chest: [0, -0.06, 0.025],
        Head: [0.025, 0.08, 0.065],
        RightUpperArm: [-0.15, 0.05, -1.08],
        RightForeArm: [-0.12, 0, -1.65 + wave * 0.12],
        RightHand: [0, -0.25, wave * 0.16],
      };
    }),
    box: make("box", 2.8, boxingPose),
    rage: make("rage", 6.4, time => {
      const guard = boxingPose(time);
      // A short shadowbox, then lift the right hand and hold the response.
      const flip: Pose = {
        Spine: [0, 0, 0], Chest: [0, -0.1, 0.025], Head: [0.08, 0.08, -0.04],
        RightUpperArm: [-0.18, 0.05, -0.92], RightForeArm: [-0.12, 0, -1.82],
        RightHand: [0, 0.12, -0.15],
        LeftUpperArm: [0, 0, 0], LeftForeArm: [0, 0, 0], LeftHand: [0, 0, 0],
      };
      const amount = smooth(2.35, 3.15, time);
      return Object.fromEntries(Object.entries(guard).map(([bone, angles]) => [
        bone, angles.map((angle, axis) => angle + (flip[bone][axis] - angle) * amount),
      ])) as Pose;
    }),
  };
}
