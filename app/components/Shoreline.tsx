"use client";

import { useEffect, useRef } from "react";

// A repeating field of interpolated noise keeps the foam coherent as it moves.
const noise = (() => {
  let seed = 812;
  const field = Float32Array.from({ length: 256 * 256 }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  });
  const at = (x: number, y: number) => field[((y & 255) << 8) | (x & 255)];
  return (x: number, y: number) => {
    const i = Math.floor(x),
      j = Math.floor(y);
    const u = smooth(x - i),
      v = smooth(y - j);
    const a = at(i, j) * (1 - u) + at(i + 1, j) * u;
    const b = at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u;
    return a * (1 - v) + b * v;
  };
})();

function smooth(x: number) {
  return x * x * (3 - 2 * x);
}

function ramp(x: number) {
  return smooth(Math.min(1, Math.max(0, x)));
}

// Follow each swell from deep water to the beach. Its outline travels with
// it, while the bottom contours determine where different sections break.
const samples = 384;
const interval = 4.25;
function swell(n: number) {
  const arrival = n * interval + 0.65 * noise(n, 12) - 0.52;
  const length = 0.31 + 0.15 * noise(n, 51);
  const angle = 1.22 * noise(n, 112);
  const phase = Math.PI * noise(n, 231);
  const speed = 0.17 + 0.014 * noise(n, 162);
  const reach = 0.3 + 0.062 * noise(n, 160);

  const profile = Array.from({ length: samples }, (_, k) => {
    const s = k / samples - 0.5;
    const roll = (Math.PI * 2 * s) / length + phase;
    const shoal = 0.056 * noise(6 * s, 37) + 0.022 * noise(14 * s, 61);
    const bend =
      0.045 * Math.sin(roll) +
      0.06 * noise(8 * s, n + 63) +
      0.026 * noise(16 * s, n + 20);
    const breakAt = -0.14 + shoal + 0.05 * noise(4 * s, n + 50);
    const delay = (breakAt + 0.14 - bend) / speed + angle * s;
    const run =
      reach + 0.045 * Math.sin(roll + 1.4) + 0.038 * noise(10 * s, n + 5);
    const ridge = 0.022 * noise(27 * s, n + 91) + 0.009 * noise(56 * s, n + 13);
    return {
      breakAt,
      delay,
      run,
      ridge,
      crest: 0,
      water: 0,
      energy: 0,
      decay: 0,
      spread: 0,
    };
  });

  function advance(t: number) {
    for (const p of profile) {
      const age = t - arrival - p.delay;
      // Constant speed offshore, then uniform deceleration up the beach.
      const duration = (2 * p.run) / speed;
      const runup = Math.min(1, Math.max(0, age / duration));
      const travel = age < 0 ? age * speed : p.run * runup * (2 - runup);
      p.crest = p.breakAt + travel + p.ridge * (0.4 + ramp((age + 2) / 3));
      // Leave the foam on the beach as the water drains out underneath it.
      p.water = p.crest - Math.max(0, age - 0.68 * duration) * 0.105;
      p.spread = ramp((age + 1.7) / 2.3);
      p.energy =
        0.35 * ramp((p.crest + 0.76) / 0.43) +
        0.65 * ramp((p.crest + 0.39) / 0.39);
      p.decay = ramp((age - duration * 0.22) / 2.9);
    }
  }
  return { n, advance, profile };
}

function surf() {
  let waves: ReturnType<typeof swell>[] = [];
  return (t: number) => {
    const cycle = Math.floor(t / interval);
    if (waves[0]?.n !== cycle - 2) {
      waves = Array.from({ length: 5 }, (_, i) => {
        const n = cycle - 2 + i;
        return waves.find((w) => w.n === n) ?? swell(n);
      });
    }
    for (const wave of waves) wave.advance(t);
    return waves;
  };
}

// Cache the glyphs once per resolution, from faint spray to white water.
const sea = [".", ":", "-", "~", "+", "x", "o", "%", "O", "8", "#", "&", "@"];
const sand = [".", ":", ":", "+", "*", "x"];
const colors = [
  "#103144",
  "#155070",
  "#167886",
  "#1c999d",
  "#2bb9a8",
  "#51d3c1",
  "#8eeadc",
  "#bcf8f1",
  "#e3fffb",
  "#f1ffff",
  "#ffffff",
  "#ffffff",
  "#ffffff",
  "#a0714c",
  "#b88754",
  "#e2ab6a",
  "#f2c386",
  "#ffda97",
  "#fff1c4",
];

function glyphs(w: number, h: number) {
  const strip = document.createElement("canvas");
  strip.width = colors.length * w;
  strip.height = h;
  const ctx = strip.getContext("2d")!;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 ${Math.round(h * 1.1)}px "Courier New", monospace`;
  [...sea, ...sand].forEach((char, i) => {
    ctx.fillStyle =
      i >= sea.length
        ? "#a85a200f"
        : i < 8
          ? `rgba(42, 188, 173, ${0.002 * i * i})`
          : `rgba(215, 255, 250, ${0.044 + (i - 8) ** 2 * 0.016})`;
    ctx.fillRect(i * w, 0, w, h);
    ctx.fillStyle = colors[i];
    ctx.fillText(char, (i + 0.5) * w, h * 0.5, w);
  });
  return strip;
}

function scene(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const width = canvas.clientWidth,
    height = canvas.clientHeight;
  const cols = Math.max(82, Math.min(160, Math.round(width / 3.35)));
  const rows = Math.max(52, Math.round(((cols * height) / width) * 0.83));
  const w = Math.min(
    12,
    Math.max(7, Math.round((width / cols) * devicePixelRatio)),
  );
  const h = Math.round(w * 1.2);
  canvas.width = w * cols;
  canvas.height = h * rows;
  const atlas = glyphs(w, h);
  const advance = surf();

  return (t: number) => {
    const waves = advance(t);
    ctx.fillStyle = "#030608";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const x = i / cols,
          y = j / rows;
        // Coordinates along the beach and perpendicular to the waterline.
        const s = (y - x) * 0.5;
        const d = x + 0.8 * y - 0.9;
        if (d < -0.8 || d > 0.64) continue;
        const grain = noise(i * 13, j * 7);
        const k = Math.min(samples - 1, Math.floor((s + 0.5) * samples));
        let waterline = -0.16 + 0.048 * noise(s * 7, 37);
        let light = 0;
        let opacity = 1;
        for (const wave of waves) {
          const p = wave.profile[k];
          waterline = Math.max(waterline, p.water);
          const behind = p.crest - d;
          if (
            behind < -0.09 ||
            behind > 0.41 ||
            p.energy < 0.005 ||
            p.decay >= 1
          )
            continue;

          // Measure turbulence relative to this wave, so the pattern moves
          // shoreward with it instead of shimmering in screen coordinates.
          const curl = noise(12 * s + wave.n * 8, 6 * behind + 0.13 * t);
          const eddy = noise(
            27 * s + 0.65 * curl,
            14 * behind - 0.23 * t + wave.n,
          );
          const bubbles = noise(57 * s + eddy, 38 * behind + 0.48 * t);
          const depth =
            behind +
            (0.031 * curl + 0.02 * eddy) * (0.54 + p.spread) +
            0.009 * bubbles;
          if (depth < -0.012 - 0.009 * grain) continue;
          const lace = 0.4 * eddy + 0.38 * bubbles + 0.27 * grain;
          const lip = Math.exp(-Math.abs(depth - 0.005) * 72);
          const trail = depth - 0.075 - 0.05 * curl - 0.026 * eddy;
          const streak = Math.exp(-Math.abs(trail) * 48) * p.spread;
          const tail = Math.exp(-Math.max(0, depth) * (15 - 7 * p.spread));
          const foam =
            lip * (0.82 + 0.32 * curl) +
            streak * (0.52 + 0.36 * bubbles) +
            tail * (0.3 + 0.16 * p.spread + lace);

          // Erode the crest in uneven islands. Their glyphs fade continuously
          // even while they stay white, independent of the next swell.
          const patch = noise(18 * s + wave.n, 24 * d + curl);
          const lifetime = 0.55 + 0.25 * patch + 0.12 * bubbles + 0.17 * grain;
          const alpha =
            (1 - ramp((p.decay - lifetime + 0.23) / 0.49)) *
            (1 - p.decay * 0.56);
          const intensity = p.energy * foam;
          if (intensity * alpha > light * opacity) {
            light = intensity;
            opacity = alpha;
          }
        }

        if (d > waterline) {
          // Sand stays still and darkens where the last wash soaked in.
          const shine = noise(23 * x, 19 * y + t * 0.25);
          const sandLight =
            (0.54 + 0.13 * shine + grain * 0.41 - 0.92 * d) *
            (0.64 + 0.36 * ramp((d - waterline) / 0.14));
          if (sandLight >= 0.17) {
            const speck =
              sea.length +
              Math.min(5, Math.floor((sandLight - 0.13) ** 3 * 10));
            ctx.drawImage(atlas, speck * w, 0, w, h, i * w, j * h, w, h);
          }
        } else {
          // Dim streaks drift through the trough after the foam clears.
          const current = noise(6 * s, 8 * d - 0.6 * t);
          const texture = noise(16 * s + current, 24 * d - 1.56 * t + current);
          const glint = ramp((texture + 0.36 * current - 0.06) / 0.94);
          const base =
            ramp((d + 0.74) / 0.56) *
            (0.065 +
              0.065 * texture +
              grain * 0.07 +
              glint * (0.3 + 0.16 * grain));
          if (light * opacity < base) {
            light = base;
            opacity = 1;
          }
        }
        if (light * opacity < 0.035) continue;
        const index = Math.min(sea.length - 1, Math.floor(light * 13));
        if (opacity < 1) ctx.globalAlpha = opacity;
        ctx.drawImage(atlas, index * w, 0, w, h, i * w, j * h, w, h);
        if (opacity < 1) ctx.globalAlpha = 1;
      }
    }
  };
}

export default function Shoreline({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const time = useRef(0);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d", { alpha: false });
    if (!canvas || !ctx || !active) return;
    let draw: ReturnType<typeof scene> | undefined;
    let visible = false;
    let frame = 0;
    let last = 0;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    function tick(now: number) {
      if (now - last >= 1000 / 60 - 1) {
        time.current += Math.min(now - last, 80) / 1000;
        last = now;
        draw?.(time.current);
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden && !reduced.matches) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    const size = new ResizeObserver(() => {
      if (!canvas.clientWidth || !canvas.clientHeight) return;
      draw = scene(canvas, ctx);
      draw(time.current);
    });
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    size.observe(canvas);
    view.observe(canvas);
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      view.disconnect();
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [active]);
  return <canvas ref={ref} />;
}
