import Link from "next/link";
import Reveal from "@/components/Reveal";
import SectionHead from "@/components/home/SectionHead";
import { RECENT_SCORES, TOP_PLAYERS } from "@/lib/home";

export default function LiveActivity() {
  return (
    <Reveal className="home-section">
      <SectionHead number="03" color="yellow" title="ACTIVIDAD EN VIVO" />
      <div className="activity-grid">
        <div className="activity-card">
          <div className="ac-head">
            <h3 className="ac-title pixel">▸ ÚLTIMAS PUNTUACIONES</h3>
          </div>
          <div className="ticker">
            {RECENT_SCORES.map((entry, index) => (
              <div key={entry.player} className="tick-row" style={{ animationDelay: `${index * 60}ms` }}>
                <span className={`tk-p neon-${entry.color}`}>{entry.player}</span>
                <span className="tk-mid">▸ {entry.game}</span>
                <span className="tk-s">+{entry.score.toLocaleString("es-ES")}</span>
                <span className="tk-t">{entry.ago}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="activity-card">
          <div className="ac-head">
            <h3 className="ac-title pixel neon-magenta">▸ TOP JUGADORES · HOY</h3>
            <Link href="/salon" className="lb-link">VER SALÓN →</Link>
          </div>
          <div className="top-list">
            {TOP_PLAYERS.map((entry) => (
              <div
                key={entry.rank}
                className={entry.rank <= 3 ? `top-row top${entry.rank}` : "top-row"}
              >
                <span className="tp-rk">#{String(entry.rank).padStart(2, "0")}</span>
                <span className="tp-p">{entry.player}</span>
                <span className="tp-s">{entry.score.toLocaleString("es-ES")}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Reveal>
  );
}
