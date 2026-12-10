import Reveal from "@/components/Reveal";
import { STATS } from "@/lib/home";

export default function Stats() {
  return (
    <Reveal className="home-stats">
      <div className="stats-inner">
        {STATS.map((stat) => (
          <div key={stat.unit} className="stat-block">
            <div className="stat-n neon-yellow">{stat.value}</div>
            <div className="stat-u pixel">{stat.unit}</div>
            <div className="stat-s">{stat.caption}</div>
          </div>
        ))}
      </div>
    </Reveal>
  );
}
