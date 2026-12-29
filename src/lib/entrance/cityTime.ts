// One instant for both places, independent of the visitor's time zone.
function clock(timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
}
export const kathmandu = clock("Asia/Kathmandu");
const singapore = clock("Asia/Singapore");

function reading(format: Intl.DateTimeFormat, now: Date) {
  const text = format.format(now);
  const [hour, minute] = text.split(":").map(Number);
  return { text, hour, minute };
}

export function postcardTime(now: Date) {
  const home = reading(kathmandu, now);
  const away = reading(singapore, now);
  const difference = (away.hour - home.hour) * 60 + away.minute - home.minute;
  // The two clocks straddle midnight for the first part of Singapore's day.
  const ahead = (difference + 1440) % 1440;
  // Illustrated palettes for local hours, not an astronomical sunrise estimate.
  const light = away.hour < 6 || away.hour >= 20 ? "night"
    : away.hour < 8 ? "morning" : away.hour >= 18 ? "evening" : "day";
  return { home, away, ahead, light } as const;
}
