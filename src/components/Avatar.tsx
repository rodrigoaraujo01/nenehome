
import type { ReactElement } from "react";
import { MEMBERS } from "@/lib/constants";
import type { CosmeticPayload } from "@/lib/types";

interface AvatarProps {
  spriteUrl: string | null;
  nickname: string;
  size?: number;
  /** Moldura equipada (cosmético slot avatar_frame). */
  frame?: CosmeticPayload | null;
}

function frameBackground(frame: CosmeticPayload): string {
  if (frame.ring !== "gradient") return frame.color ?? "#f59e0b";
  // Multi-cor (ex. arco-íris) via array; senão from/to.
  const base =
    frame.gradient && frame.gradient.length > 0
      ? frame.gradient
      : [frame.from ?? "#f59e0b", frame.to ?? "#ef4444"];
  // Quando anima, repete a 1ª cor no fim pra o slide fazer loop sem emenda.
  const stops = frame.animate ? [...base, base[0]] : base;
  const angle = frame.animate ? 90 : 135;
  return `linear-gradient(${angle}deg, ${stops.join(", ")})`;
}

/** Elemento interno (imagem ou inicial), circular, dado um tamanho já calculado. */
function renderInner(resolved: string | null, nickname: string, innerSize: number) {
  if (!resolved) {
    return (
      <div
        className="rounded-full bg-beige-dark flex items-center justify-center font-display italic text-foreground/60"
        style={{ width: innerSize, height: innerSize, fontSize: innerSize * 0.4 }}
      >
        {nickname.charAt(0)}
      </div>
    );
  }
  return (
    <img
      src={resolved}
      alt={`Avatar de ${nickname}`}
      width={innerSize}
      height={innerSize}
      className="rounded-full object-cover bg-surface-light"
      style={{ width: innerSize, height: innerSize }}
    />
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Molduras PIXEL-ART (apex tier). Anel procedural: grid N×N de <rect> na coroa
// circular entre o buraco do avatar e a borda. Sempre crisp (crispEdges) em
// qualquer tamanho. Animações por-célula (chase/twinkle/cycle) impossíveis num
// anel liso. Ícone-medalhão opcional no topo (só em tamanhos grandes).
// ─────────────────────────────────────────────────────────────────────────────

// Sprites de ícone (medalhão no topo). '.' = transparente; letras → cor no map.
// Grades 7 de largura. Pequenas de propósito (legibilidade só em size grande).
const PIXEL_ICONS: Record<string, { grid: string[]; colors: Record<string, string> }> = {
  d20: {
    grid: [
      "...a...",
      "..aaa..",
      ".aaaaa.",
      "aaabaaa",
      ".aaaaa.",
      "..aaa..",
      "...a...",
    ],
    colors: { a: "#7c3aed", b: "#fde047" },
  },
  chef: {
    grid: [
      ".bbbbb.",
      "bbbbbbb",
      "bbbbbbb",
      ".bbbbb.",
      "..bbb..",
      ".ccccc.",
      ".ccccc.",
    ],
    colors: { b: "#f8fafc", c: "#94a3b8" },
  },
  kettlebell: {
    grid: [
      "..ggg..",
      ".g...g.",
      ".g...g.",
      "..ggg..",
      ".bbbbb.",
      "bbbbbbb",
      ".bbbbb.",
    ],
    colors: { g: "#cbd5e1", b: "#1e293b" },
  },
  lotus: {
    grid: [
      "...p...",
      "..ppp..",
      ".p.p.p.",
      "pp.p.pp",
      ".ppppp.",
      "...d...",
      ".......",
    ],
    colors: { p: "#f0abfc", d: "#fde047" },
  },
  pennant: {
    grid: [
      "aaaaaaa",
      ".aaaaa.",
      ".bbbbb.",
      "..aaa..",
      "..bbb..",
      "...a...",
      "...b...",
    ],
    colors: { a: "#f8fafc", b: "#0ea5e9" },
  },
  samba: {
    grid: [
      "...y...",
      "c..y..m",
      ".y.y.y.",
      "..yyy..",
      "yyyyyyy",
      "..yyy..",
      ".y.c.m.",
    ],
    colors: { y: "#fde047", c: "#f472b6", m: "#22d3ee" },
  },
};

function pixelAnimClass(anim?: string): string {
  if (anim === "chase") return "pixel-anim-chase";
  if (anim === "twinkle") return "pixel-anim-twinkle";
  if (anim === "cycle") return "pixel-anim-cycle";
  return "";
}

interface PixelFrameProps {
  size: number;
  resolved: string | null;
  nickname: string;
  frame: CosmeticPayload;
}

function PixelFrame({ size, resolved, nickname, frame }: PixelFrameProps) {
  const res = Math.max(8, Math.min(28, frame.res ?? 18));
  const cell = size / res;
  const center = size / 2;
  const ringBands = 2; // espessura do anel em células
  const thickness = cell * ringBands;
  const innerR = center - thickness;
  const outerR = center;
  const innerSize = size - thickness * 2;

  const palette =
    frame.pixelPalette && frame.pixelPalette.length > 0
      ? frame.pixelPalette
      : ["#f59e0b", "#dc2626"];
  const pattern = frame.pixelPattern ?? "angular";
  const animClass = pixelAnimClass(frame.pixelAnim);
  const animDur = 2.4; // s — usado só p/ calcular o delay do chase

  const cells: ReactElement[] = [];
  for (let j = 0; j < res; j++) {
    for (let i = 0; i < res; i++) {
      const cx = (i + 0.5) * cell;
      const cy = (j + 0.5) * cell;
      const dx = cx - center;
      const dy = cy - center;
      const dist = Math.hypot(dx, dy);
      if (dist > outerR || dist < innerR) continue;

      // Ângulo 0..1 começando no topo, sentido horário.
      const ang = (Math.atan2(dx, -dy) / (2 * Math.PI) + 1) % 1;

      let idx: number;
      if (pattern === "stripes") {
        idx = Math.floor((cy / size) * palette.length);
      } else if (pattern === "radial") {
        const t = (dist - innerR) / (outerR - innerR);
        idx = Math.floor(t * palette.length);
      } else {
        idx = Math.floor(ang * palette.length);
      }
      idx = Math.max(0, Math.min(palette.length - 1, idx));
      const fill = palette[idx];

      let delay = 0;
      if (frame.pixelAnim === "chase") {
        delay = -ang * animDur;
      } else if (frame.pixelAnim === "twinkle") {
        delay = -(((i * 7 + j * 13) % 20) / 20) * 2;
      } else if (frame.pixelAnim === "cycle") {
        delay = -ang * 4;
      }

      cells.push(
        <rect
          key={`${i}-${j}`}
          x={i * cell}
          y={j * cell}
          width={cell + 0.5}
          height={cell + 0.5}
          fill={fill}
          className={animClass || undefined}
          style={animClass ? { animationDelay: `${delay}s` } : undefined}
        />,
      );
    }
  }

  // Ícone-medalhão no topo (só quando as células ficam grandes o bastante p/ ler).
  const icon = frame.pixelTheme ? PIXEL_ICONS[frame.pixelTheme] : undefined;
  const iconEls: ReactElement[] = [];
  if (icon && cell >= 5) {
    const iw = icon.grid[0].length;
    const startCol = (res - iw) / 2;
    const startRow = 0.6;
    icon.grid.forEach((row, r) => {
      row.split("").forEach((ch, c) => {
        const color = icon.colors[ch];
        if (!color) return;
        iconEls.push(
          <rect
            key={`ic-${r}-${c}`}
            x={(startCol + c) * cell}
            y={(startRow + r) * cell}
            width={cell + 0.5}
            height={cell + 0.5}
            fill={color}
          />,
        );
      });
    });
  }

  return (
    <div style={{ position: "relative", width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{ position: "absolute", inset: 0, shapeRendering: "crispEdges" }}
        aria-hidden
      >
        {cells}
        {iconEls}
      </svg>
      <div style={{ position: "absolute", inset: thickness }}>
        {renderInner(resolved, nickname, innerSize)}
      </div>
    </div>
  );
}

export function Avatar({ spriteUrl, nickname, size = 128, frame }: AvatarProps) {
  const resolved = MEMBERS.find((m) => m.nickname === nickname)?.spriteUrl
    || spriteUrl
    || null;

  // Molduras pixel: branch própria (footprint = size, mesma lógica de coroa).
  if (frame?.style === "pixel") {
    return (
      <PixelFrame size={size} resolved={resolved} nickname={nickname} frame={frame} />
    );
  }

  // O footprint total é SEMPRE `size` (com ou sem moldura) pra todos ficarem
  // alinhados. A moldura ocupa a borda; a imagem interna encolhe pra caber.
  const ratio = frame?.animate ? 0.07 : 0.05;
  const thickness = frame
    ? Math.max(frame.animate ? 3 : 2, Math.round(size * ratio))
    : 0;
  const innerSize = size - thickness * 2;

  const inner = renderInner(resolved, nickname, innerSize);

  if (!frame) return inner;

  const bgStyle = frame.ring === "gradient"
    ? { backgroundImage: frameBackground(frame) }
    : { backgroundColor: frameBackground(frame) };

  // Lendária: dodecágono girando atrás de um avatar circular estático.
  if (frame.animate) {
    return (
      <div style={{ position: "relative", width: size, height: size }}>
        <div
          className="cosmetic-frame-octagon"
          style={{ position: "absolute", inset: 0, ...bgStyle }}
        />
        <div style={{ position: "absolute", inset: thickness }}>{inner}</div>
      </div>
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        ...bgStyle,
        borderRadius: "9999px",
      }}
    >
      {inner}
    </div>
  );
}
