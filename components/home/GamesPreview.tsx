import Link from "next/link";
import Reveal from "@/components/Reveal";
import SectionHead from "@/components/home/SectionHead";
import { GAMES } from "@/lib/games";

export default function GamesPreview() {
  return (
    <Reveal className="home-section">
      <SectionHead number="02" color="cyan" title="JUEGOS DISPONIBLES AHORA" />
      <div className="mini-rail">
        {GAMES.slice(0, 6).map((game) => (
          <Link key={game.id} href={`/juegos/${game.id}`} className="mini-card">
            <div className="mini-cover">
              <div className={`cover-bg ${game.cover}`} aria-hidden="true"></div>
            </div>
            <div className="mini-meta">
              <div className="mini-title">{game.title}</div>
              <div className="mini-cat">{game.cat}</div>
            </div>
          </Link>
        ))}
      </div>
      <div style={{ textAlign: "center", marginTop: 24 }}>
        <Link href="/biblioteca" className="btn lg">VER TODOS LOS JUEGOS →</Link>
      </div>
    </Reveal>
  );
}
