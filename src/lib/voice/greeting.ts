// Only the salutation changes. A visitor can still choose any language when
// they speak, regardless of the browser or the network they're using.
const salutations = {
  en: "Hey", ne: "Namaste", hi: "Namaste", bn: "নমস্কার", ur: "Salam",
  fr: "Bonjour", es: "Hola", pt: "Olá", it: "Ciao", de: "Hallo", nl: "Hoi",
  ja: "こんにちは", ko: "안녕하세요", zh: "你好", ar: "مرحبا", tr: "Merhaba",
  ru: "Привет", uk: "Привіт", pl: "Cześć", sv: "Hej", fi: "Moi", el: "Γεια",
  id: "Halo", vi: "Xin chào", th: "สวัสดี", tl: "Kumusta", fil: "Kumusta",
} as const;
type Language = keyof typeof salutations;

// This is a hint for the opening word only. Leave ambiguous regions to
// browser preferences rather than assuming a language for every country.
const countries: Record<string, Language> = {
  NP: "ne", IN: "hi", BD: "bn", PK: "ur", FR: "fr", ES: "es", MX: "es",
  AR: "es", CO: "es", PE: "es", CL: "es", UY: "es", EC: "es", CR: "es",
  BR: "pt", PT: "pt", IT: "it", DE: "de", AT: "de", NL: "nl", JP: "ja",
  KR: "ko", CN: "zh", TW: "zh", EG: "ar", SA: "ar", TR: "tr", RU: "ru",
  UA: "uk", PL: "pl", SE: "sv", FI: "fi", GR: "el", ID: "id", VN: "vi",
  TH: "th", PH: "fil",
};

function countryLanguage(country?: string | null): Language {
  return country && /^[A-Z]{2}$/.test(country) ? countries[country] ?? "en" : "en";
}

// Only consult the platform's coarse hint on a hosted deployment.
export function requestLanguage(headers: Headers): Language {
  const deployed = process.env.VERCEL === "1" &&
    (process.env.VERCEL_ENV === "production" || process.env.VERCEL_ENV === "preview");
  return deployed ? countryLanguage(headers.get("x-vercel-ip-country")) : "en";
}

function knownLanguage(value: unknown): value is Language {
  return typeof value === "string" && Object.hasOwn(salutations, value);
}

function browserLanguage(languages: readonly string[]) {
  // English often ships as the device default. If it carries no local hint,
  // keep the next supported preference as a fallback for an unknown country.
  let checkCountry = false;
  for (const tag of languages) {
    const [language, region] = tag.toLowerCase().split("-");
    if (language === "en") {
      const local = countryLanguage(region?.toUpperCase());
      if (local !== "en") return { language: local, checkCountry };
      checkCountry = true;
    } else if (knownLanguage(language)) return { language, checkCountry };
  }
  return { language: "en", checkCountry: true } as const;
}

// The server also uses this allowlist. Neither a caption nor arbitrary text
// supplied by a client should ever be included in the Gemini instructions.
export function greetingFor(code: unknown, returning: boolean) {
  const language = knownLanguage(code) ? code : "en";
  const hello = salutations[language];
  return {
    language, returning, hello, transcript: "",
    reply: `${hello}, ${returning ? "welcome back" : "I’m Aayush"}.`,
    emphasis: language === "en" ? (returning ? "back" : "Aayush") : hello.split(" ")[0],
  };
}
export type Greeting = ReturnType<typeof greetingFor>;

const visitKey = "portfolio:visited";

function visitedBefore() {
  try { return window.localStorage.getItem(visitKey) === "1"; }
  catch { return false; }
}

// A page closed during the signature has never actually greeted its visitor.
export function rememberWelcome() {
  if (visit?.current.returning) return;
  try { window.localStorage.setItem(visitKey, "1"); }
  catch { /* Private browsers may block storage. */ }
}

async function warmCountryHint(welcome: { current: Greeting }) {
  try {
    const response = await fetch("/api/welcome", {
      cache: "no-store", credentials: "omit", redirect: "error", signal: AbortSignal.timeout(2200),
    });
    if (!response.ok) return;
    const { language } = await response.json();
    if (knownLanguage(language) && language !== "en") {
      welcome.current = greetingFor(language, welcome.current.returning);
    }
  } catch { /* Keep the browser greeting, including on older browsers. */ }
}

// One read per page, including React's Strict Mode mount/unmount/remount.
// The greeting is ready synchronously even when the country hint is offline.
let visit: { current: Greeting; ready: Promise<void> } | undefined;
export function startWelcome() {
  if (visit) return visit;
  const returning = visitedBefore();
  const { language, checkCountry } = browserLanguage(
    navigator.languages?.length ? navigator.languages : [navigator.language || "en"]
  );
  visit = { current: greetingFor(language, returning), ready: Promise.resolve() };
  if (checkCountry) {
    // Returning visitors can skip the entire entrance. Don't hold their
    // greeting more than a beat for the country hint.
    visit.ready = Promise.race([
      warmCountryHint(visit), new Promise<void>(resolve => setTimeout(resolve, 240)),
    ]);
  }
  return visit;
}
