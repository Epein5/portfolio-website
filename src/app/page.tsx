import Portfolio from "@/components/Portfolio";
import Resume from "@/components/Resume";

export default function Home() {
  // Only expose the availability flag. The voice route still checks each request.
  const configured = process.env.GOOGLE_API_KEY && process.env.FISH_API_KEY && process.env.FISH_VOICE_ID;
  const voice = !configured ? "off" : process.env.PORTFOLIO_VOICE_ENABLED === "1" ? "enabled" : "local";
  return (
    <Portfolio voice={voice}>
      <Resume />
    </Portfolio>
  );
}
