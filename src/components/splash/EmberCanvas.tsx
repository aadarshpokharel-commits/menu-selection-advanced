"use client";

import { useEffect, useRef } from "react";

type Ember = { x: number; y: number; r: number; vy: number; vx: number; life: number; max: number; phase: number };

/** ~40 glowing embers drifting upward. Static scatter when reduced motion is on. */
export function EmberCanvas({ count = 40, className }: { count?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const spawn = (initial: boolean): Ember => {
      const max = 140 + Math.random() * 160;
      return {
        // concentrate around the centre (the logo) with some spread
        x: w / 2 + (Math.random() - 0.5) * Math.min(w, 520),
        y: initial ? h * (0.3 + Math.random() * 0.7) : h * 0.62 + Math.random() * h * 0.3,
        r: 0.8 + Math.random() * 2.2,
        vy: 0.35 + Math.random() * 0.9,
        vx: (Math.random() - 0.5) * 0.3,
        life: initial ? Math.random() * max : 0,
        max,
        phase: Math.random() * Math.PI * 2,
      };
    };
    const embers = Array.from({ length: count }, () => spawn(true));

    const draw = (e: Ember) => {
      const t = e.life / e.max;
      const alpha = Math.sin(Math.PI * Math.min(t, 1)) * 0.9;
      const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 4);
      g.addColorStop(0, `rgba(255, 214, 120, ${alpha})`);
      g.addColorStop(0.35, `rgba(255, 122, 26, ${alpha * 0.7})`);
      g.addColorStop(1, "rgba(168, 18, 62, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r * 4, 0, Math.PI * 2);
      ctx.fill();
    };

    if (reduce) {
      embers.forEach(draw);
      return () => window.removeEventListener("resize", resize);
    }

    let raf = 0;
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < embers.length; i++) {
        const e = embers[i];
        e.life += 1;
        e.y -= e.vy;
        e.x += e.vx + Math.sin(e.life / 22 + e.phase) * 0.35;
        if (e.life >= e.max || e.y < -10) embers[i] = spawn(false);
        draw(e);
      }
      ctx.globalCompositeOperation = "source-over";
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [count]);

  return <canvas ref={ref} aria-hidden className={className} />;
}
