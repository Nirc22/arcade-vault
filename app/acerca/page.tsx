import AboutDivider from "@/components/about/AboutDivider";
import AboutHero from "@/components/about/AboutHero";
import ContactSection from "@/components/about/ContactSection";

export default function AboutPage() {
  return (
    <div className="about fade-in">
      <AboutHero />
      <AboutDivider />
      <ContactSection />
    </div>
  );
}
