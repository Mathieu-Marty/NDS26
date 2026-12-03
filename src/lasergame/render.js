// Rendu Canvas 2D vue de dessus : vert phosphore, ambre, rouge alerte, cône de vision.
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const fog = document.createElement('canvas');
  const fctx = fog.getContext('2d');
  const view = { tile: 20, ox: 0, oy: 0, dpr: 1 };

  function resize() {
    view.dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = fog.width = innerWidth * view.dpr;
    canvas.height = fog.height = innerHeight * view.dpr;
  }
  addEventListener('resize', resize);
  resize();

  function layout(N) {
    const w = canvas.width, h = canvas.height;
    const size = Math.min(w, h * 0.86) * 0.96;
    view.tile = size / N; view.ox = (w - size) / 2; view.oy = (h - size) / 2 + h * 0.03;
  }
  const X = (x) => view.ox + x * view.tile, Y = (y) => view.oy + y * view.tile;

  function draw(g) {
    const { N, grid, hp, exit } = g.maze, t = view.tile;
    layout(N);
    ctx.fillStyle = '#020602'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const xray = g.players.some((p) => p.mods.xray);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x;
      if (grid[i] === 0) { ctx.fillStyle = '#061a0b'; ctx.fillRect(X(x), Y(y), t + 0.5, t + 0.5); continue; }
      ctx.fillStyle = '#0f5a26'; ctx.fillRect(X(x), Y(y), t + 0.5, t + 0.5);
      ctx.strokeStyle = '#1fff6a55'; ctx.strokeRect(X(x) + 1, Y(y) + 1, t - 2, t - 2);
      if (hp[i] === 1 || (hp[i] > 0 && xray)) {
        ctx.strokeStyle = hp[i] === 1 ? '#ffb000' : '#ffe066'; ctx.lineWidth = 2; ctx.beginPath();
        ctx.moveTo(X(x) + t * 0.2, Y(y) + t * 0.1); ctx.lineTo(X(x) + t * 0.5, Y(y) + t * 0.5); ctx.lineTo(X(x) + t * 0.35, Y(y) + t * 0.9);
        ctx.moveTo(X(x) + t * 0.5, Y(y) + t * 0.5); ctx.lineTo(X(x) + t * 0.85, Y(y) + t * 0.6); ctx.stroke(); ctx.lineWidth = 1;
      }
    }
    ctx.fillStyle = '#ffb000'; ctx.fillRect(X(exit.x) + t * 0.15, Y(exit.y) + t * 0.15, t * 0.7, t * 0.7);
    ctx.fillStyle = '#020602'; ctx.font = `bold ${t * 0.45}px monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('⇲', X(exit.x + 0.5), Y(exit.y + 0.5));

    for (const d of g.doors) {
      const horiz = grid[d.y * N + d.x - 1] === 0;
      ctx.fillStyle = g.doorColor(d);
      if (horiz) ctx.fillRect(X(d.x + 0.4), Y(d.y) + 2, t * 0.2, t - 4); else ctx.fillRect(X(d.x) + 2, Y(d.y + 0.4), t - 4, t * 0.2);
      ctx.fillStyle = '#f5f5f5'; ctx.font = `bold ${t * 0.32}px monospace`;
      ctx.fillText(d.arrow, X(d.x + 0.5), Y(d.y + 0.22));
      if (d.label) { ctx.font = `${t * 0.24}px monospace`; ctx.fillText(d.label, X(d.x + 0.5), Y(d.y + 0.82)); }
      if (d.reveal > 0) { ctx.fillStyle = '#ffe066'; ctx.font = `bold ${t * 0.3}px monospace`; ctx.fillText(g.effectOf(d).name, X(d.x + 0.5), Y(d.y - 0.3)); }
    }

    for (const b of g.bots) {
      ctx.save(); ctx.translate(X(b.x), Y(b.y)); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = b.stun > 0 ? '#5a1a1a' : '#ff3b30'; ctx.fillRect(-t * 0.28, -t * 0.28, t * 0.56, t * 0.56);
      ctx.restore();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(X(b.x), Y(b.y), t * 0.08, 0, 7); ctx.fill();
    }

    for (const p of g.players) {
      if (p.exited) continue;
      if (p.stun > 0 && Math.floor(g.time * 4) % 2) continue; // clignote lentement (< 3 Hz)
      ctx.save(); ctx.translate(X(p.x), Y(p.y)); ctx.rotate(Math.atan2(p.dir.y, p.dir.x));
      ctx.fillStyle = p.k ? '#ffb000' : '#39ff6a';
      ctx.beginPath(); ctx.moveTo(t * 0.38, 0); ctx.lineTo(-t * 0.28, t * 0.26); ctx.lineTo(-t * 0.16, 0); ctx.lineTo(-t * 0.28, -t * 0.26); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    for (const b of g.beams) {
      ctx.strokeStyle = b.color; ctx.globalAlpha = Math.min(1, b.t * 5); ctx.lineWidth = b.width * view.dpr;
      ctx.shadowColor = b.color; ctx.shadowBlur = 8;
      ctx.beginPath(); b.pts.forEach((q, k) => (k ? ctx.lineTo(X(q.x), Y(q.y)) : ctx.moveTo(X(q.x), Y(q.y)))); ctx.stroke();
    }
    ctx.globalAlpha = 1; ctx.lineWidth = 1; ctx.shadowBlur = 0;

    // Brouillard de guerre : cône de vision par joueur.
    const lit = g.players.some((p) => p.mods.light);
    if (!lit) {
      fctx.globalCompositeOperation = 'source-over';
      fctx.clearRect(0, 0, fog.width, fog.height);
      fctx.fillStyle = 'rgba(0,0,0,0.93)'; fctx.fillRect(0, 0, fog.width, fog.height);
      fctx.globalCompositeOperation = 'destination-out';
      for (const p of g.players) {
        if (p.exited) continue;
        const r = (p.mods.fog ? 3 : 6.5) * t, a = Math.atan2(p.dir.y, p.dir.x);
        const grad = fctx.createRadialGradient(X(p.x), Y(p.y), t * 0.5, X(p.x), Y(p.y), r);
        grad.addColorStop(0, 'rgba(0,0,0,1)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
        fctx.fillStyle = grad;
        fctx.beginPath(); fctx.moveTo(X(p.x), Y(p.y)); fctx.arc(X(p.x), Y(p.y), r, a - 0.65, a + 0.65); fctx.closePath(); fctx.fill();
        fctx.beginPath(); fctx.arc(X(p.x), Y(p.y), t * 1.4, 0, 7); fctx.fill();
      }
      if (g.revealExit > 0) { fctx.beginPath(); fctx.arc(X(exit.x + 0.5), Y(exit.y + 0.5), t * 1.5, 0, 7); fctx.fill(); }
      ctx.drawImage(fog, 0, 0);
    }
    canvas.style.filter = g.globals.cvd ? 'hue-rotate(110deg) saturate(0.55)' : '';
  }

  function toTile(clientX, clientY) {
    return { x: (clientX * view.dpr - view.ox) / view.tile, y: (clientY * view.dpr - view.oy) / view.tile };
  }

  return { draw, toTile, resize };
}
