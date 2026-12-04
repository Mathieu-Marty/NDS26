// Mini-jeux 2 : serpent, casse-briques, pong. Faciles et courts.
const hud = (g, text, right = '') => {
  g.fillStyle = '#fff'; g.font = 'bold 16px system-ui, sans-serif'; g.textAlign = 'left'; g.fillText(text, 10, 22);
  g.textAlign = 'right'; g.fillText(right, 470, 22); g.textAlign = 'left';
};

// --- Le Câble : un câble réseau qui avale 10 paquets de mise à jour.
function cable(api) {
  const N = 18, T = 24, OX = 24, OY = 36;
  let body = [{ x: 6, y: 9 }, { x: 5, y: 9 }, { x: 4, y: 9 }], dir = [1, 0], next = [1, 0], t = 0, eaten = 0;
  const place = () => { let p; do p = { x: (Math.random() * N) | 0, y: (Math.random() * N) | 0 }; while (body.some((b) => b.x === p.x && b.y === p.y)); return p; };
  let food = place();
  return {
    update(dt, k) {
      if (k.left && dir[0] !== 1) next = [-1, 0]; if (k.right && dir[0] !== -1) next = [1, 0];
      if (k.up && dir[1] !== 1) next = [0, -1]; if (k.down && dir[1] !== -1) next = [0, 1];
      if ((t += dt) < 0.15) return;
      t = 0; dir = next;
      const h = { x: body[0].x + dir[0], y: body[0].y + dir[1] };
      if (h.x < 0 || h.y < 0 || h.x >= N || h.y >= N || body.some((b) => b.x === h.x && b.y === h.y)) { api.lose(); return; }
      body.unshift(h);
      if (h.x === food.x && h.y === food.y) { eaten++; api.sfx('bonus'); if (eaten >= 10) { api.win(); return; } food = place(); } else body.pop();
    },
    draw(g) {
      g.strokeStyle = '#2ecc71'; g.strokeRect(OX - 2, OY - 2, N * T + 4, N * T + 4);
      g.fillStyle = '#ffe066'; g.fillRect(OX + food.x * T + 3, OY + food.y * T + 3, T - 6, T - 6);
      g.fillStyle = '#333'; g.font = 'bold 9px monospace'; g.fillText('MAJ', OX + food.x * T + 4, OY + food.y * T + 15);
      body.forEach((b, i) => { g.fillStyle = i ? '#2ecc71' : '#a8ffbf'; g.fillRect(OX + b.x * T + 2, OY + b.y * T + 2, T - 4, T - 4); });
      hud(g, `Mises à jour avalées : ${eaten}/10`);
    },
  };
}

// --- Casse-CAPTCHA : casser 18 briques de CAPTCHA avec 3 balles.
function briques(api) {
  const pad = { x: 240, w: 90 };
  let ball, balls = 3;
  const bricks = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) bricks.push({ x: 20 + c * 75, y: 60 + r * 34, alive: true });
  const reset = () => { ball = { x: pad.x, y: 420, vx: 150 * (Math.random() < 0.5 ? -1 : 1), vy: -240, held: true }; };
  reset();
  return {
    update(dt, k) {
      pad.x = Math.max(pad.w / 2, Math.min(480 - pad.w / 2, pad.x + ((k.right ? 1 : 0) - (k.left ? 1 : 0)) * 380 * dt));
      if (ball.held) { ball.x = pad.x; if (k.fire || k.up) ball.held = false; return; }
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      if (ball.x < 8 || ball.x > 472) { ball.vx *= -1; ball.x = Math.max(8, Math.min(472, ball.x)); }
      if (ball.y < 38) { ball.vy = Math.abs(ball.vy); }
      if (ball.vy > 0 && ball.y > 432 && ball.y < 446 && Math.abs(ball.x - pad.x) < pad.w / 2 + 6) {
        ball.vy = -Math.abs(ball.vy); ball.vx = (ball.x - pad.x) * 6; api.sfx('click');
      }
      for (const b of bricks) {
        if (!b.alive || ball.x < b.x || ball.x > b.x + 68 || ball.y < b.y || ball.y > b.y + 26) continue;
        b.alive = false; ball.vy *= -1; api.sfx('bonus');
        if (bricks.every((x) => !x.alive)) api.win();
        break;
      }
      if (ball.y > 490) { if (--balls <= 0) api.lose(); else reset(); }
    },
    draw(g) {
      for (const b of bricks) {
        if (!b.alive) continue;
        g.fillStyle = '#d0d0d0'; g.fillRect(b.x, b.y, 68, 26);
        g.fillStyle = '#555'; g.font = '11px monospace'; g.fillText('☐ robot', b.x + 8, b.y + 17);
      }
      g.fillStyle = '#2e86de'; g.fillRect(pad.x - pad.w / 2, 436, pad.w, 10);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ball.x, ball.y, 7, 0, 7); g.fill();
      hud(g, `CAPTCHA cassés : ${bricks.filter((b) => !b.alive).length}/18`, `Balles : ${balls}${ball.held ? ' · Espace' : ''}`);
    },
  };
}

// --- Pong des Râleurs : premier à 5 contre M.A.R.I.A.N.N.E.
function pong(api) {
  const me = { y: 240 }, ai = { y: 240 };
  let ball, score = [0, 0], aim = 0;
  const serve = (dir) => { ball = { x: 240, y: 260, vx: 190 * dir, vy: (Math.random() - 0.5) * 180 }; aim = (Math.random() - 0.5) * 110; };
  serve(1);
  return {
    update(dt, k) {
      me.y = Math.max(80, Math.min(440, me.y + ((k.down ? 1 : 0) - (k.up ? 1 : 0)) * 320 * dt));
      // M.A.R.I.A.N.N.E. réagit tard, lentement, et vise à côté (elle ne comprend pas le second degré).
      const target = ball.vx > 0 && ball.x > 260 ? ball.y + aim : 260;
      ai.y += Math.max(-105 * dt, Math.min(105 * dt, target - ai.y));
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      if (ball.y < 44 || ball.y > 472) { ball.vy *= -1; ball.y = Math.max(44, Math.min(472, ball.y)); }
      const hit = (px, py, side, half) => Math.abs(ball.x - px) < 10 && Math.abs(ball.y - py) < half && Math.sign(ball.vx) === side;
      if (hit(30, me.y, -1, 54)) { ball.vx = Math.min(330, Math.abs(ball.vx) * 1.04); ball.vy = (ball.y - me.y) * 5; aim = (Math.random() - 0.5) * 110; api.sfx('click'); }
      if (hit(450, ai.y, 1, 42)) { ball.vx = -Math.abs(ball.vx); ball.vy = (ball.y - ai.y) * 4; api.sfx('click'); }
      if (ball.x < -10) { score[1]++; api.sfx('hit'); serve(1); }
      if (ball.x > 490) { score[0]++; api.sfx('bonus'); serve(-1); }
      if (score[0] >= 3) api.win(); else if (score[1] >= 5) api.lose();
    },
    draw(g) {
      g.strokeStyle = '#444'; g.setLineDash([8, 10]); g.beginPath(); g.moveTo(240, 36); g.lineTo(240, 480); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#ffe066'; g.fillRect(22, me.y - 48, 10, 96);
      g.fillStyle = '#9e9e9e'; g.fillRect(448, ai.y - 38, 10, 76);
      g.fillStyle = '#fff'; g.fillRect(ball.x - 6, ball.y - 6, 12, 12);
      g.font = 'bold 40px monospace'; g.fillText(score[0], 190, 80); g.fillText(score[1], 270, 80);
      hud(g, 'Vous (↑ ↓)', 'M.A.R.I.A.N.N.E.');
    },
  };
}

export const GAMES = {
  cable: { title: 'Le Câble', rules: 'Le câble réseau doit avaler 10 mises à jour sans se mordre ni toucher les bords.', create: cable },
  briques: { title: 'Casse-CAPTCHA', rules: 'Cassez les 18 cases « Je suis un robot ». Espace pour lancer la balle. 3 balles.', create: briques },
  pong: { title: 'Pong des Râleurs', rules: 'Marquez 3 points avant que M.A.R.I.A.N.N.E. en marque 5. Flèches haut et bas.', create: pong },
};
