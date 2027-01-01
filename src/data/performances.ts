// Each print links to its full performance on Instagram.
export const performanceProfile = "https://www.instagram.com/epein5/";

// Keep the print framing with the image when a newer take is added.
export const takes = [
  { post: "DhkbvA6smbA", label: "Hotel California", crop: 1.04 },
  { post: "DhBDX6UMGZX", label: "Bistarai Bistarai", crop: 1.09 },
  { post: "DfPnFTcMUT4", label: "Din", crop: 1.29 },
  { post: "DdT41WyMNUv", label: "Timi Bhane", crop: 1.27 },
  { post: "DdT4f6isMNj", label: "Choo Lo", crop: 1.42 },
  // This post has no song title on its cover.
  { post: "DdT4Uw_MkCs", label: "Close-up", crop: 1.2 },
  { post: "DdT3y18MNuk", label: "Nothing Else Matters", crop: 1.08 },
] as const;

export type TakeId = (typeof takes)[number]["post"];

// Add a post ID only once its own recording is in public/board/takes.
// Prints without a recording remain ordinary links and load no audio.
export const soloPreviews: Partial<Record<TakeId, `/board/takes/${string}`>> = {};
