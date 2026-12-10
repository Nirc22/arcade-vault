import Reveal from "@/components/Reveal";
import FeatureIcon from "@/components/home/FeatureIcon";
import SectionHead from "@/components/home/SectionHead";
import { FEATURES } from "@/lib/home";

export default function Features() {
  return (
    <Reveal className="home-section">
      <SectionHead number="01" color="magenta" title="¿POR QUÉ ARCADE VAULT?" />
      <div className="feature-grid">
        {FEATURES.map((feature, index) => (
          <div
            key={feature.icon}
            className={`feature-card ${feature.color}`}
            style={{ transitionDelay: `${index * 80}ms` }}
          >
            <FeatureIcon kind={feature.icon} />
            <h3 className="ft-title pixel">{feature.title}</h3>
            <div className="ft-desc">{feature.description}</div>
          </div>
        ))}
      </div>
    </Reveal>
  );
}
