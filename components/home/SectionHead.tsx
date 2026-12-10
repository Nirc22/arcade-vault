type SectionHeadProps = {
  number: string;
  color: "cyan" | "magenta" | "yellow" | "green";
  title: string;
};

export default function SectionHead({ number, color, title }: SectionHeadProps) {
  return (
    <div className="section-head">
      <div className={`kicker pixel neon-${color}`} aria-hidden="true">{`// ${number}`}</div>
      <h2 className="section-title">{title}</h2>
      <div className="section-rule"></div>
    </div>
  );
}
