import Reveal from "@/components/Reveal";

/** Banner de píxeles entre la cabecera y el contacto. Solo decorativo. */
export default function AboutDivider() {
  return (
    <Reveal className="about-divider">
      <div className="div-bar"></div>
      <div className="div-pixels">
        {Array.from({ length: 24 }, (_, index) => (
          <span key={index} style={{ animationDelay: `${index * 80}ms` }}></span>
        ))}
      </div>
      <div className="div-bar"></div>
    </Reveal>
  );
}
