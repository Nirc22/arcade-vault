import Link from "next/link";
import Reveal from "@/components/Reveal";
import SectionHead from "@/components/home/SectionHead";
import { FAQS, PLAN_PERKS } from "@/lib/home";

export default function Pricing() {
  return (
    <Reveal className="home-section">
      <SectionHead number="04" color="green" title="PRECIOS" />
      <div className="pricing-grid">
        <div className="price-card">
          <div className="pc-label pixel">PLAN ÚNICO</div>
          <h3 className="pc-name pixel">JUGADOR VAULT</h3>
          <div className="pc-amount">
            <span className="pc-amount-n">$0</span>
            <span className="pc-amount-u">/ SIEMPRE</span>
          </div>
          <div className="pc-tag">SIN TRUCOS · SIN LETRA PEQUEÑA</div>
          <ul className="pc-list">
            {PLAN_PERKS.map((perk) => (
              <li key={perk}>✔ {perk}</li>
            ))}
          </ul>
          <Link href="/auth" className="btn xl pulse" style={{ width: "100%" }}>EMPEZAR GRATIS →</Link>
          <div className="pc-foot">No pedimos tarjeta. Nunca lo haremos.</div>
          <div className="pc-stamp pixel">FREE<br />PLAY</div>
        </div>

        <div className="pricing-faq">
          {FAQS.map((faq) => (
            <div key={faq.question} className="faq-item">
              <h3 className="faq-q pixel">{faq.question}</h3>
              <div className="faq-a">{faq.answer}</div>
            </div>
          ))}
        </div>
      </div>
    </Reveal>
  );
}
