import SignatureIntro from "@/components/SignatureIntro";

export default function Home() {
  return (
    <main className="group relative grid min-h-svh place-items-center overflow-clip bg-[#f7f4ed] text-[#252c39] motion-safe:transition-colors has-[[data-theme=dark]]:bg-[#101725] has-[[data-theme=dark]]:text-[#f7f4ed]">
      <div className="grid-fade invert group-has-[[data-theme=dark]]:invert-0" aria-hidden />
      <SignatureIntro />
    </main>
  );
}
