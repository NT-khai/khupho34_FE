import type { CSSProperties } from "react";
import type { SiteAppearance } from "../news-api";
import styles from "./seasonal-effects.module.css";

const particles = Array.from({ length: 28 }, (_, index) => {
  const duration = 13 + ((index * 7) % 12);
  return {
    index,
    style: {
      "--left": `${(index * 37 + 11) % 100}%`,
      "--size": `${0.47 + ((index * 31) % 100) / 140}rem`,
      "--duration": `${duration}s`,
      "--delay": `-${((index * 19) % 100) * duration / 100}s`,
      "--drift": `${index % 2 ? 6 + index % 7 : -(6 + index % 7)}vw`,
      "--rotation": `${(index * 41) % 360}deg`,
    } as CSSProperties,
  };
});

export default function SeasonalEffects({ season }: {
  season: Exclude<SiteAppearance["effect"], "off">;
}) {
  return (
    <div className={styles.effects} data-season={season} aria-hidden="true">
      {particles.map(({ index, style }) => (
        <span
          key={index}
          className={styles.particle}
          data-variant={index % 2 === 0 ? "primary" : "secondary"}
          style={style}
        />
      ))}
    </div>
  );
}

export function WinterDecoration() {
  return (
    <div className={styles.winterScene} aria-hidden="true">
      <span className={styles.tree} />
      <span className={`${styles.tree} ${styles.smallTree}`} />
      <span className={styles.snowman}>
        <span className={styles.snowmanHead} />
      </span>
    </div>
  );
}
