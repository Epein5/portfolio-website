export const performanceProfile = "https://www.instagram.com/epein5/";
export const sketchProfile = "https://www.instagram.com/pein70/";

// frameY centers the playing area of each portrait Reel in the landscape print.
export const takes = [
  { post: "DhkbvA6smbA", label: "Hotel California", crop: 1.04, frameY: 45 },
  { post: "DhBDX6UMGZX", label: "Bistarai Bistarai", crop: 1.09, frameY: 50 },
  { post: "DfPnFTcMUT4", label: "Din", crop: 1.29, frameY: 45 },
  { post: "DdT41WyMNUv", label: "Timi Bhane", crop: 1.27, frameY: 42 },
  { post: "DdT4f6isMNj", label: "Choo Lo", crop: 1.42, frameY: 44 },
  { post: "DdT4Uw_MkCs", label: "Khaseka Tara", crop: 1.2, frameY: 50 },
  { post: "DdT3y18MNuk", label: "Nothing Else Matters", crop: 1.08, frameY: 50 },
] as const;

export type TakeId = (typeof takes)[number]["post"];
