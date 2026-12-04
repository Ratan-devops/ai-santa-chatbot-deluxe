import { useEffect, useRef } from 'react';

/**
 * Full-viewport layered ice-crystal and snowfall animation rendered on a passive canvas.
 * Automatically adapts crystal palette for Dark and Light winter modes.
 */
export default function IceSnowCanvas({ enabled = true, intensity = 'medium', colorMode = 'dark' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!enabled) return;

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId = null;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const isLight = colorMode === 'light';
    const counts = {
      light: { flakes: 36, crystals: 10 },
      medium: { flakes: 62, crystals: 18 },
      blizzard: { flakes: 95, crystals: 28 },
    };
    const { flakes: flakeCount, crystals: crystalCount } = counts[intensity] || counts.medium;

    const makeParticle = (isCrystal, randomY = true) => ({
      isCrystal,
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -20 - Math.random() * 40,
      radius: isCrystal ? 4.5 + Math.random() * 6.5 : 1.3 + Math.random() * 2.8,
      speedY: isCrystal ? 0.55 + Math.random() * 0.85 : 0.4 + Math.random() * 1.1,
      drift: (Math.random() - 0.5) * 0.35,
      swayAmp: 0.25 + Math.random() * 0.75,
      swayFreq: 0.008 + Math.random() * 0.015,
      phase: Math.random() * Math.PI * 2,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.015,
      alpha: isCrystal ? 0.3 + Math.random() * 0.42 : 0.22 + Math.random() * 0.52,
      tint: isLight
        ? Math.random() > 0.4
          ? '14, 116, 144'
          : '2, 132, 199'
        : Math.random() > 0.35
        ? '186, 230, 253'
        : '240, 249, 255',
    });

    const particles = [
      ...Array.from({ length: flakeCount }, () => makeParticle(false, true)),
      ...Array.from({ length: crystalCount }, () => makeParticle(true, true)),
    ];

    const drawIceCrystal = (p) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.strokeStyle = `rgba(${p.tint}, ${p.alpha})`;
      ctx.lineWidth = 1.2;
      ctx.lineCap = 'round';

      const r = p.radius;
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        ctx.moveTo(0, -r * 0.52);
        ctx.lineTo(-r * 0.26, -r * 0.72);
        ctx.moveTo(0, -r * 0.52);
        ctx.lineTo(r * 0.26, -r * 0.72);
        ctx.stroke();
      }

      ctx.fillStyle = isLight
        ? `rgba(2, 132, 199, ${Math.min(0.85, p.alpha + 0.18)})`
        : `rgba(255, 255, 255, ${Math.min(0.8, p.alpha + 0.2)})`;
      ctx.beginPath();
      ctx.arc(0, 0, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawSnowflake = (p) => {
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * 1.8);
      if (isLight) {
        grad.addColorStop(0, `rgba(14, 165, 233, ${p.alpha * 0.75})`);
        grad.addColorStop(0.55, `rgba(${p.tint}, ${p.alpha * 0.35})`);
        grad.addColorStop(1, `rgba(${p.tint}, 0)`);
      } else {
        grad.addColorStop(0, `rgba(255, 255, 255, ${p.alpha})`);
        grad.addColorStop(0.55, `rgba(${p.tint}, ${p.alpha * 0.55})`);
        grad.addColorStop(1, `rgba(${p.tint}, 0)`);
      }

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 1.8, 0, Math.PI * 2);
      ctx.fill();
    };

    let tick = 0;
    const render = () => {
      if (document.hidden) {
        animationId = requestAnimationFrame(render);
        return;
      }

      tick += 1;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.y += p.speedY;
        p.x += p.drift + Math.sin(tick * p.swayFreq + p.phase) * p.swayAmp;
        p.rotation += p.rotSpeed;

        if (p.y > height + 24) {
          particles[i] = makeParticle(p.isCrystal, false);
        } else if (p.x < -24) {
          p.x = width + 20;
        } else if (p.x > width + 24) {
          p.x = -20;
        }

        if (p.isCrystal) drawIceCrystal(p);
        else drawSnowflake(p);
      }

      animationId = requestAnimationFrame(render);
    };

    animationId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      if (animationId) cancelAnimationFrame(animationId);
    };
  }, [enabled, intensity, colorMode]);

  if (!enabled) return null;

  return <canvas ref={canvasRef} aria-hidden="true" className="ice-snow-canvas" />;
}
