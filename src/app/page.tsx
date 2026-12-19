import SignatureIntro from "@/components/SignatureIntro";

export default function Home() {
  return (
    <main className="relative grid min-h-svh place-items-center bg-[#101725]">
      <div className="grid-fade" aria-hidden />
      <SignatureIntro />
    </main>
  );
}
