// Each print links to its full performance on Instagram.
export const performanceProfile = "https://www.instagram.com/epein5/";

// Keep the print framing with the image when a newer take is added.
export const takes = [
  { post: "DhkbvA6smbA", label: "Hotel California", crop: 1.04 },
  { post: "DhBDX6UMGZX", label: "Bistarai Bistarai", crop: 1.09 },
  { post: "DfPnFTcMUT4", label: "Din", crop: 1.29 },
  { post: "DdT41WyMNUv", label: "Timi Bhane", crop: 1.27 },
  { post: "DdT4f6isMNj", label: "Choo Lo", crop: 1.42 },
  { post: "DdT4Uw_MkCs", label: "Khaseka Tara", crop: 1.2 },
  { post: "DdT3y18MNuk", label: "Nothing Else Matters", crop: 1.08 },
] as const;

export type TakeId = (typeof takes)[number]["post"];

// Add a post ID only once its own recording is in public/board/takes.
// Prints without a recording remain ordinary links and load no audio.
export const soloPreviews: Partial<Record<TakeId, `/board/takes/${string}`>> = {
  DhkbvA6smbA: "/board/takes/DhkbvA6smbA.mp3",
  DhBDX6UMGZX: "/board/takes/DhBDX6UMGZX.mp3",
  DfPnFTcMUT4: "/board/takes/DfPnFTcMUT4.mp3",
  DdT41WyMNUv: "/board/takes/DdT41WyMNUv.mp3",
  DdT4f6isMNj: "/board/takes/DdT4f6isMNj.mp3",
  DdT4Uw_MkCs: "/board/takes/DdT4Uw_MkCs.mp3",
  DdT3y18MNuk: "/board/takes/DdT3y18MNuk.mp3",
};
