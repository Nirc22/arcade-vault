import Features from "@/components/home/Features";
import FinalCta from "@/components/home/FinalCta";
import GamesPreview from "@/components/home/GamesPreview";
import Hero from "@/components/home/Hero";
import LiveActivity from "@/components/home/LiveActivity";
import Pricing from "@/components/home/Pricing";
import Stats from "@/components/home/Stats";

export default function HomePage() {
  return (
    <div className="home fade-in">
      <Hero />
      <Features />
      <GamesPreview />
      <Stats />
      <LiveActivity />
      <Pricing />
      <FinalCta />
    </div>
  );
}
