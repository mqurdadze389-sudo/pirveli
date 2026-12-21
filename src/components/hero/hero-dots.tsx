"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

/**
 * Hero motion: a small 3D sculpture made of coloured dots that keeps turning
 * into the next craft. A vase spins as if on a pottery wheel, an enamel ring
 * turns like a coin, a ball of dyed wool rolls, a carpet ripples like cloth.
 * Between forms the dots burst outward and regather. The cursor tilts the
 * sculpture. Canvas only, no images. Pauses offscreen or in a hidden tab;
 * a still vase under reduced motion.
 */
const N = 840; // every form uses exactly N dots, ordered top to bottom
const HOLD_MS = 4600;
const BURST_MS = 1500;
const CAMERA = 3.2;

type Vec = [number, number, number];
type Form = {
  slug: string;
  label: string;
  palette: string[];
  glow: string;
  points: Vec[]; // object space, y down
  colors: number[]; // palette index per dot
  pose: (t: number) => { spin: number; wave?: boolean };
  dot: "circle" | "square" | "diamond" | "dash"; // particle shape, by material
};

const vaseR = (y: number) =>
  y < -0.78
    ? 0.3
    : y < -0.6
      ? 0.2
      : Math.max(
          0.18,
          0.2 + 0.46 * Math.sin((Math.PI * (y + 0.6)) / 1.62) ** 0.8,
        );

function vase(): Pick<Form, "points" | "colors"> {
  const points: Vec[] = [];
  const colors: number[] = [];
  for (let i = 0; i < N; i++) {
    const ring = Math.floor(i / 30);
    const k = i % 30;
    const y = -0.92 + (ring / 27) * 1.84;
    const r = vaseR(y);
    const a = (k / 30) * Math.PI * 2 + ring * 0.11;
    points.push([r * Math.cos(a), y, r * Math.sin(a)]);
    colors.push(
      y < -0.6
        ? 3
        : Math.abs(y + 0.02) < 0.07
          ? 2
          : Math.abs(y - 0.3) < 0.06 && k % 3 === 0
            ? 3
            : y > 0.5
              ? 1
              : 0,
    );
  }
  return { points, colors };
}

function ring(): Pick<Form, "points" | "colors"> {
  const points: Vec[] = [];
  const colors: number[] = [];
  for (let i = 0; i < N; i++) {
    const u = Math.floor(i / 14);
    const v = i % 14;
    const a = (u / 60) * Math.PI * 2 - Math.PI / 2;
    const b = (v / 14) * Math.PI * 2;
    const rr = 0.62 + 0.11 * Math.cos(b);
    points.push([rr * Math.cos(a), rr * Math.sin(a), 0.11 * Math.sin(b)]);
    // Gold band with enamel inlays set into its face.
    const inlay = u % 5 < 2 && Math.abs(Math.sin(b)) > 0.4;
    colors.push(inlay ? 1 + (Math.floor(u / 5) % 3) : 0);
  }
  return { points, colors };
}

function ball(): Pick<Form, "points" | "colors"> {
  const points: Vec[] = [];
  const colors: number[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  const n = [0.4, 0.88, 0.25];
  const nl = Math.hypot(...n);
  for (let i = 0; i < N; i++) {
    const y = -1 + (2 * (i + 0.5)) / N;
    const rad = Math.sqrt(1 - y * y);
    const th = i * golden;
    const p: Vec = [
      0.74 * rad * Math.cos(th),
      0.74 * y,
      0.74 * rad * Math.sin(th),
    ];
    points.push(p);
    // Wound strands: bands across a tilted axis.
    const d = (p[0] * n[0] + p[1] * n[1] + p[2] * n[2]) / nl / 0.74;
    colors.push(Math.floor((d + 1) * 3) % 4);
  }
  return { points, colors };
}

function carpet(): Pick<Form, "points" | "colors"> {
  const points: Vec[] = [];
  const colors: number[] = [];
  for (let i = 0; i < N; i++) {
    const row = Math.floor(i / 24);
    const col = i % 24;
    const x = -0.6 + (col / 23) * 1.2;
    const y = -0.88 + (row / 34) * 1.76;
    points.push([x, y, 0]);
    // Madder border, then a stepped diamond medallion in bold bands.
    const border = Math.abs(x) > 0.5 || Math.abs(y) > 0.78;
    const dd = Math.abs(x) * 1.45 + Math.abs(y);
    colors.push(border ? 0 : [2, 1, 4, 0, 3, 4][Math.floor(dd / 0.17) % 6]);
  }
  return { points, colors };
}

/** Lathe surface: 28 rings of 30 dots down a profile r(y), like turned work. */
function lathe(
  y0: number,
  y1: number,
  r: (y: number) => number,
  tone: (y: number, ring: number, k: number) => number,
) {
  const points: Vec[] = [];
  const colors: number[] = [];
  for (let i = 0; i < N; i++) {
    const ring = Math.floor(i / 30);
    const k = i % 30;
    const y = y0 + (ring / 27) * (y1 - y0);
    const a = (k / 30) * Math.PI * 2 + ring * 0.11;
    points.push([r(y) * Math.cos(a), y, r(y) * Math.sin(a)]);
    colors.push(tone(y, ring, k));
  }
  return { points, colors };
}

// Turned wooden bowl: wide rim, narrow foot, grain in growth rings.
const bowl = () =>
  lathe(
    -0.42,
    0.42,
    (y) =>
      y > 0.34
        ? 0.3
        : 0.3 + 0.52 * Math.cos(((y + 0.42) / 0.76) * (Math.PI / 2)),
    (y, ring) => (y < -0.38 ? 3 : y > 0.34 ? 3 : [0, 1, 1, 2, 1, 0][ring % 6]),
  );

// Brass candlestick with a cream candle and a flame on top.
const candleR = (y: number) =>
  y < -0.86
    ? Math.max(0.01, 0.07 * Math.sin(((y + 1) / 0.14) * Math.PI)) // flame
    : y < -0.22
      ? 0.13 // candle
      : y < -0.12
        ? 0.28 // drip cup
        : y < 0.6
          ? 0.1 + 0.1 * Math.exp(-(((y - 0.25) / 0.09) ** 2)) // stem with knop
          : 0.46 - (y - 0.6) * 0.3; // base
const candlestick = () =>
  lathe(-1, 0.9, candleR, (y) =>
    y < -0.93
      ? 2
      : y < -0.86
        ? 3
        : y < -0.22
          ? 1
          : y > 0.6
            ? 0
            : y < -0.12
              ? 0
              : 4,
  );

// Leather bag: front and back panels with stitched edges, sides, a strap.
function bag(): Pick<Form, "points" | "colors"> {
  const points: Vec[] = [];
  const colors: number[] = [];
  const W = 0.56;
  const D = 0.18;
  for (const z of [-D, D])
    for (let r = 0; r < 14; r++)
      for (let c = 0; c < 20; c++) {
        const x = -W + (c / 19) * 2 * W;
        const y = -0.1 + (r / 13) * 0.75;
        points.push([x, y, z]);
        const edge = r === 0 || r === 13 || c === 0 || c === 19;
        const clasp = z > 0 && r <= 2 && Math.abs(x) < 0.09;
        colors.push(clasp ? 2 : edge ? 1 : 0);
      }
  for (const x of [-W, W])
    for (let r = 0; r < 14; r++)
      for (let c = 0; c < 5; c++) {
        points.push([x, -0.1 + (r / 13) * 0.75, -D + (c / 4) * 2 * D]);
        colors.push(1);
      }
  for (let i = 0; i < 140; i++) {
    const a = Math.PI + (Math.floor(i / 4) / 34) * Math.PI;
    const b = (i % 4) * (Math.PI / 2);
    const rr = 0.36 + 0.025 * Math.cos(b);
    points.push([
      rr * Math.cos(a),
      -0.1 + rr * Math.sin(a) * 1.25,
      0.025 * Math.sin(b),
    ]);
    colors.push(3);
  }
  return { points, colors };
}

const FORMS: Form[] = [
  {
    slug: "ceramics",
    label: "კერამიკა",
    palette: ["#b5532f", "#d98a5b", "#f0c98f", "#4a2c1f"],
    glow: "#d98a5b",
    ...vase(),
    pose: (t) => ({ spin: t * 0.0006 }),
    dot: "circle",
  },
  {
    slug: "jewelry",
    label: "სამკაულები",
    palette: ["#d9a23b", "#1f7a8c", "#c43b3b", "#2c4a9a"],
    glow: "#1f7a8c",
    ...ring(),
    pose: (t) => ({ spin: t * 0.0008 }),
    dot: "diamond",
  },
  {
    slug: "felt",
    label: "თექა",
    palette: ["#a8435a", "#e07a8f", "#e8b04a", "#6d8b4f"],
    glow: "#e07a8f",
    ...ball(),
    pose: (t) => ({ spin: t * 0.0005 }),
    dot: "circle",
  },
  {
    slug: "wood",
    label: "ხის ნაკეთობები",
    palette: ["#8a5a33", "#b27b47", "#d8ab72", "#4b2e1c"],
    glow: "#b27b47",
    ...bowl(),
    pose: (t) => ({ spin: t * 0.0007 }),
    dot: "dash",
  },
  {
    slug: "textiles",
    label: "ტექსტილი",
    palette: ["#8f2d2d", "#2f3f6b", "#d29b3b", "#56663a", "#ead9b6"],
    glow: "#8f2d2d",
    ...carpet(),
    pose: (t) => ({ spin: 0.45 * Math.sin(t / 2600), wave: true }),
    dot: "square",
  },
  {
    slug: "leather",
    label: "ტყავის ნაწარმი",
    palette: ["#9c5b34", "#5a3220", "#d9a23b", "#6e3b22"],
    glow: "#9c5b34",
    ...bag(),
    pose: (t) => ({ spin: 0.6 * Math.sin(t / 2200) }),
    dot: "square",
  },
  {
    slug: "home-decor",
    label: "სახლი და დეკორი",
    palette: ["#c08a2e", "#a8432c", "#f2b33d", "#e86a2b", "#8f6a24"],
    glow: "#f2b33d",
    ...candlestick(),
    pose: (t) => ({ spin: t * 0.0006 }),
    dot: "circle",
  },
];

const hex = (h: string) => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];
const RGB = FORMS.map((f) => f.colors.map((c) => hex(f.palette[c])));

export function HeroDots() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [formIndex, setFormIndex] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const rand = (n: number) => {
      const v = Math.sin(n * 12.9898) * 43758.5453;
      return v - Math.floor(v);
    };
    // Per-dot state: position, colour, easing speed and burst direction.
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const k = new Float32Array(N);
    const dir = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const th = rand(i) * Math.PI * 2;
      const ph = Math.acos(2 * rand(i + 5) - 1);
      dir[i * 3] = Math.sin(ph) * Math.cos(th);
      dir[i * 3 + 1] = Math.cos(ph);
      dir[i * 3 + 2] = Math.sin(ph) * Math.sin(th);
      for (let a = 0; a < 3; a++) pos[i * 3 + a] = dir[i * 3 + a] * 1.4;
      col.set(RGB[0][i], i * 3);
      k[i] = 0.05 + rand(i + 3) * 0.05;
    }

    let current = 0;
    let changedAt = -Infinity;
    const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
    const order = Array.from({ length: N }, (_, i) => i);
    const proj = new Float32Array(N * 3); // screen x, y, depth z

    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    function resize() {
      const rect = canvas!.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas!.width = Math.round(w * dpr);
      canvas!.height = Math.round(h * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduced) draw(0, 16.7);
    }

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      tilt.tx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      tilt.ty = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    };
    const onLeave = () => {
      tilt.tx = 0;
      tilt.ty = 0;
    };

    function draw(t: number, dt: number) {
      const form = FORMS[current];
      const rgb = RGB[current];
      const { spin, wave } = form.pose(t);
      // Frame-rate independent easing: same feel at 30, 60 or 120 fps.
      const f = Math.min(dt / 16.7, 60);
      tilt.x += (tilt.tx - tilt.x) * (1 - 0.92 ** f);
      tilt.y += (tilt.ty - tilt.y) * (1 - 0.92 ** f);
      const yaw = tilt.x * 0.6;
      const pitch = -0.22 + tilt.y * 0.35;
      const cs = Math.cos(spin);
      const ss = Math.sin(spin);
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const p = (t - changedAt) / BURST_MS;
      const burst =
        reduced || p >= 1 || p < 0 ? 0 : Math.sin(Math.PI * p) * 0.32;
      const s = Math.min(w, h) * 0.42;
      const ce = 1 - 0.94 ** f;

      for (let i = 0; i < N; i++) {
        let [x, y, z] = form.points[i];
        if (wave)
          z +=
            0.07 * Math.sin(y * 3.2 + t / 650) +
            0.04 * Math.sin(x * 4 + t / 900);
        // Object spin (y axis), then cursor yaw (y axis) and pitch (x axis).
        [x, z] = [x * cs + z * ss, -x * ss + z * cs];
        [x, z] = [x * cy + z * sy, -x * sy + z * cy];
        [y, z] = [y * cp - z * sp, y * sp + z * cp];
        x += dir[i * 3] * burst;
        y += dir[i * 3 + 1] * burst;
        z += dir[i * 3 + 2] * burst;
        const j = i * 3;
        if (reduced) {
          pos[j] = x;
          pos[j + 1] = y;
          pos[j + 2] = z;
          col.set(rgb[i], j);
        } else {
          const e = 1 - (1 - k[i]) ** f;
          pos[j] += (x - pos[j]) * e;
          pos[j + 1] += (y - pos[j + 1]) * e;
          pos[j + 2] += (z - pos[j + 2]) * e;
          col[j] += (rgb[i][0] - col[j]) * ce;
          col[j + 1] += (rgb[i][1] - col[j + 1]) * ce;
          col[j + 2] += (rgb[i][2] - col[j + 2]) * ce;
        }
        const persp = CAMERA / (CAMERA - pos[j + 2]);
        proj[j] = w / 2 + pos[j] * s * persp;
        proj[j + 1] = h / 2 + pos[j + 1] * s * persp;
        proj[j + 2] = pos[j + 2];
      }

      // Painter's order: far dots first, so near ones overlap them.
      order.sort((a, b) => proj[a * 3 + 2] - proj[b * 3 + 2]);
      ctx!.clearRect(0, 0, w, h);
      const base = Math.max(1.4, s * 0.021);
      for (const i of order) {
        const j = i * 3;
        const z = proj[j + 2];
        const near = Math.min(1, Math.max(0, (z + 0.55) / 1.0));
        ctx!.globalAlpha = 0.12 + 0.88 * near;
        ctx!.fillStyle = `rgb(${col[j] | 0},${col[j + 1] | 0},${col[j + 2] | 0})`;
        const r = base * (CAMERA / (CAMERA - z)) * (0.7 + 0.45 * near);
        const px = proj[j];
        const py = proj[j + 1];
        if (form.dot === "square")
          ctx!.fillRect(px - r * 0.9, py - r * 0.9, r * 1.8, r * 1.8);
        else if (form.dot === "dash")
          ctx!.fillRect(px - r * 1.3, py - r * 0.45, r * 2.6, r * 0.9);
        else {
          ctx!.beginPath();
          if (form.dot === "diamond") {
            ctx!.moveTo(px, py - r * 1.25);
            ctx!.lineTo(px + r, py);
            ctx!.lineTo(px, py + r * 1.25);
            ctx!.lineTo(px - r, py);
          } else ctx!.arc(px, py, r, 0, Math.PI * 2);
          ctx!.fill();
        }
      }
      ctx!.globalAlpha = 1;
    }

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    if (reduced) return () => ro.disconnect();

    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);

    let raf = 0;
    let last = performance.now();
    let held = 0;
    function frame(t: number) {
      const dt = t - last;
      last = t;
      held += dt;
      if (held > HOLD_MS) {
        held = 0;
        current = (current + 1) % FORMS.length;
        changedAt = t;
        setFormIndex(current);
      }
      draw(t, dt);
      raf = requestAnimationFrame(frame);
    }
    const start = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const io = new IntersectionObserver(([e]) =>
      e.isIntersecting && !document.hidden ? start() : stop(),
    );
    io.observe(canvas);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const form = FORMS[formIndex];
  return (
    <div className="mx-auto w-full max-w-md lg:max-w-none">
      <div className="relative">
        {/* Soft glow in the form's main colour, crossfading between crafts. */}
        <div
          aria-hidden
          className="absolute inset-[16%] rounded-full opacity-30 blur-3xl transition-colors duration-[1200ms]"
          style={{ backgroundColor: form.glow }}
        />
        <canvas
          ref={canvasRef}
          aria-hidden
          className="relative aspect-square w-full touch-pan-y"
        />
      </div>
      <Link
        key={form.slug}
        href={`/c/${form.slug}`}
        className="dots-caption mx-auto -mt-2 flex min-h-11 w-fit items-center gap-2 rounded-full px-4 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <span aria-hidden className="flex gap-1">
          {form.palette.map((c) => (
            <span
              key={c}
              className="size-2 rounded-full"
              style={{ backgroundColor: c }}
            />
          ))}
        </span>
        {form.label}
      </Link>
    </div>
  );
}
