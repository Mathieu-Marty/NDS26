import * as THREE from 'three';
import { TeapotGeometry } from 'three/addons/geometries/TeapotGeometry.js';
import { mat } from './props.js';

function m(geo, color, x = 0, y = 0, z = 0, emissive = 0) {
  const mesh = new THREE.Mesh(geo, mat(color, emissive));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);

function screen(text, w = 0.5, h = 0.35, fg = '#39ff6a', bg = '#061206') {
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w);
  const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = fg; g.font = 'bold 30px monospace'; g.textBaseline = 'top';
  String(text).split('\n').forEach((l, i) => g.fillText(l, 12, 12 + i * 34));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
}

// Disquette 3½ (fragment de mémoire).
export function floppy() {
  const g = new THREE.Group();
  g.add(m(B(0.6, 0.6, 0.05), '#1f2a44', 0, 0, 0, 0.15));
  g.add(m(B(0.32, 0.2, 0.06), '#c9ced6', 0.02, 0.2, 0, 0.3));
  g.add(m(B(0.42, 0.26, 0.06), '#f4f4f4', 0, -0.13, 0, 0.3));
  return g;
}

// Suzanne, le singe de Blender (version low-poly en primitives).
export function suzanne() {
  const g = new THREE.Group();
  const c = '#c58b4f';
  const head = m(new THREE.IcosahedronGeometry(0.22, 1), c, 0, 0.25, 0); head.scale.set(1, 0.9, 0.85); g.add(head);
  g.add(m(new THREE.IcosahedronGeometry(0.1, 0), c, -0.24, 0.3, 0)); g.add(m(new THREE.IcosahedronGeometry(0.1, 0), c, 0.24, 0.3, 0));
  const muzzle = m(new THREE.IcosahedronGeometry(0.12, 1), '#e0b07a', 0, 0.18, 0.15); muzzle.scale.set(1.3, 0.8, 0.8); g.add(muzzle);
  g.add(m(new THREE.SphereGeometry(0.04, 8, 6), '#111', -0.08, 0.32, 0.17)); g.add(m(new THREE.SphereGeometry(0.04, 8, 6), '#111', 0.08, 0.32, 0.17));
  return g;
}

export function duck() {
  const g = new THREE.Group();
  const body = m(new THREE.SphereGeometry(0.25, 12, 8), '#ffd60a', 0, 0.2, 0); body.scale.set(1.2, 0.8, 1); g.add(body);
  g.add(m(new THREE.SphereGeometry(0.15, 12, 8), '#ffd60a', 0.18, 0.42, 0));
  const beak = m(new THREE.ConeGeometry(0.06, 0.14, 8), '#ff7b00', 0.35, 0.4, 0); beak.rotation.z = -Math.PI / 2; g.add(beak);
  g.add(m(new THREE.SphereGeometry(0.025, 6, 4), '#111', 0.26, 0.47, 0.08));
  return g;
}

export const EXTRA = {
  prolog() {
    const g = new THREE.Group();
    g.add(m(B(0.7, 0.5, 0.5), '#d8d2c0', 0, 0.35, 0));
    const s = screen('?- humain(X).\nX = vous.', 0.55, 0.32); s.position.set(0, 0.4, 0.26); g.add(s);
    return g;
  },
  minitel() {
    const g = new THREE.Group();
    g.add(m(B(0.6, 0.5, 0.45), '#6b5a4a', 0, 0.45, 0));
    const s = screen('3615 MUSEE\n> Connexion…', 0.42, 0.3, '#ffffff', '#111'); s.position.set(0, 0.5, 0.23); g.add(s);
    const kb = m(B(0.6, 0.06, 0.3), '#4a3d32', 0, 0.1, 0.35); kb.rotation.x = 0.15; g.add(kb);
    return g;
  },
  teapot() {
    const g = new THREE.Group();
    const t = new THREE.Mesh(new TeapotGeometry(0.3, 6), new THREE.MeshStandardMaterial({ color: '#f2efe9', roughness: 0.25, metalness: 0.05 }));
    t.position.y = 0.3; t.castShadow = true; g.add(t);
    g.userData.update = (time) => { t.rotation.y = time * 0.3; };
    return g;
  },
  cone() {
    const g = new THREE.Group();
    g.add(m(B(0.6, 0.05, 0.6), '#ff6d00', 0, 0.03, 0));
    g.add(m(new THREE.ConeGeometry(0.25, 0.8, 16, 1, true), '#ff6d00', 0, 0.45, 0));
    g.add(m(new THREE.CylinderGeometry(0.15, 0.18, 0.1, 16), '#ffffff', 0, 0.55, 0));
    const glass = new THREE.Mesh(B(0.8, 1, 0.8), new THREE.MeshStandardMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.18, roughness: 0.05 }));
    glass.position.y = 0.5; g.add(glass);
    return g;
  },
  moon() {
    const g = new THREE.Group();
    const moon = m(new THREE.SphereGeometry(0.35, 20, 14), '#f5f1d0', 0, 0.6, 0, 0.6); g.add(moon);
    g.add(m(new THREE.SphereGeometry(0.33, 20, 14), '#0c0c14', 0.18, 0.66, 0.08));
    g.add(m(new THREE.OctahedronGeometry(0.05), '#ffffff', -0.3, 1.0, 0.1, 1.5));
    return g;
  },
  scatter() {
    const g = new THREE.Group();
    g.add(m(B(0.8, 0.6, 0.03), '#ffffff', 0, 0.45, 0));
    for (let i = 0; i < 18; i++) {
      const x = -0.32 + (i / 17) * 0.64, y = 0.22 + (i / 17) * 0.45 + Math.sin(i * 7) * 0.06;
      g.add(m(new THREE.SphereGeometry(0.02, 6, 4), i % 3 ? '#f89939' : '#3499cd', x, y, 0.03));
    }
    const line = m(B(0.75, 0.012, 0.01), '#e74c3c', 0, 0.45, 0.04); line.rotation.z = 0.6; g.add(line);
    return g;
  },
  whale() {
    const g = new THREE.Group();
    const body = m(new THREE.SphereGeometry(0.35, 14, 10), '#2496ed', 0, 0.3, 0); body.scale.set(1.5, 0.7, 0.8); g.add(body);
    const tail = m(new THREE.ConeGeometry(0.15, 0.3, 4), '#2496ed', -0.6, 0.4, 0); tail.rotation.z = 1.2; g.add(tail);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.add(m(B(0.13, 0.11, 0.13), ['#e74c3c', '#f1c40f', '#2ecc71'][(i + j) % 3], -0.15 + i * 0.15, 0.58 + j * 0.12, 0));
    return g;
  },
  goban() {
    const g = new THREE.Group();
    g.add(m(B(0.8, 0.12, 0.8), '#d9a45b', 0, 0.06, 0));
    for (let i = 0; i < 12; i++) {
      const x = ((i * 37) % 9 - 4) * 0.08, z = ((i * 53) % 9 - 4) * 0.08;
      g.add(m(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10), i % 2 ? '#111' : '#f5f5f5', x, 0.135, z));
    }
    g.add(m(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10), '#e74c3c', 0.16, 0.135, -0.24, 1));
    return g;
  },
  attention() {
    const g = new THREE.Group();
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      const v = Math.abs(Math.sin(i * 3.1 + j * 1.7));
      g.add(m(B(0.13, 0.13, 0.04), new THREE.Color().setHSL(0.75 - v * 0.6, 0.8, 0.3 + v * 0.3).getStyle(), -0.28 + i * 0.14, 0.25 + j * 0.14, 0, 0.3));
    }
    return g;
  },
  terminal() {
    const g = new THREE.Group();
    g.add(m(B(0.75, 0.55, 0.5), '#2d3436', 0, 0.4, 0));
    const s = screen('$ ssh serveur\n(+500 ms ?!)\n$ git blame', 0.62, 0.42); s.position.set(0, 0.42, 0.26); g.add(s);
    return g;
  },
  cerfa() {
    const g = new THREE.Group();
    for (let i = 0; i < 6; i++) { const p = m(B(0.5, 0.02, 0.7), i % 2 ? '#ffffff' : '#e6f0ff', 0, 0.05 + i * 0.04, 0); p.rotation.y = i * 0.12; g.add(p); }
    g.add(m(B(0.12, 0.12, 0.02), '#0055a4', -0.12, 0.3, 0.2));
    return g;
  },
  lungs() {
    const g = new THREE.Group();
    const l = m(new THREE.SphereGeometry(0.2, 12, 10), '#ff8fa3', -0.15, 0.45, 0); l.scale.y = 1.4; g.add(l);
    const r = m(new THREE.SphereGeometry(0.2, 12, 10), '#ff8fa3', 0.15, 0.45, 0); r.scale.y = 1.4; g.add(r);
    g.userData.update = (t) => { const s = 1 + Math.sin(t * 2) * 0.08; l.scale.set(s, 1.4 * s, s); r.scale.set(s, 1.4 * s, s); };
    return g;
  },
  chair() {
    const g = new THREE.Group();
    g.add(m(B(0.6, 0.04, 0.25), '#333', 0, 0.35, 0.15));
    const ghost = new THREE.Mesh(B(0.45, 0.05, 0.45), new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true }));
    ghost.position.set(0, 0.2, -0.1); g.add(ghost);
    return g;
  },
  devnull() {
    const g = new THREE.Group();
    g.add(m(new THREE.CylinderGeometry(0.35, 0.3, 0.7, 20, 1, true), '#5f6368', 0, 0.35, 0));
    g.add(m(new THREE.CircleGeometry(0.34, 20), '#000000', 0, 0.68, 0).rotateX(-Math.PI / 2));
    const s = screen('/dev/null', 0.5, 0.12, '#ffffff', '#222'); s.position.set(0, 0.35, 0.36); g.add(s);
    return g;
  },
  maze() {
    const g = new THREE.Group();
    g.add(m(B(0.8, 0.04, 0.8), '#061206', 0, 0.02, 0));
    const walls = [[-0.3, 0, 0.04, 0.6], [0, -0.3, 0.6, 0.04], [0.15, 0.1, 0.04, 0.4], [-0.1, 0.3, 0.4, 0.04]];
    for (const [x, z, w, d] of walls) g.add(m(B(w, 0.12, d), '#39ff6a', x, 0.08, z, 0.8));
    g.add(m(new THREE.SphereGeometry(0.04, 8, 6), '#ffb000', 0.3, 0.1, 0.3, 1.5));
    return g;
  },
  clock() {
    const g = new THREE.Group();
    g.add(m(B(0.8, 0.35, 0.2), '#111111', 0, 0.3, 0));
    const s = screen('03:14:07\n1901-12-13', 0.72, 0.28, '#ff3b30', '#100'); s.position.set(0, 0.3, 0.11); g.add(s);
    g.userData.update = (t) => { s.visible = Math.sin(t * 3) > -0.6; };
    return g;
  },
  floppy() { const g = floppy(); g.position.y = 0.35; const w = new THREE.Group(); w.add(g); return w; },
};
