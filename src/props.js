import * as THREE from 'three';
import { EXTRA } from './props2.js';

const matCache = new Map();
export function mat(color, emissive = 0) {
  const key = color + ':' + emissive;
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({
      color, roughness: 0.6, metalness: 0.1, flatShading: true,
      emissive: emissive ? color : '#000000', emissiveIntensity: emissive,
    }));
  }
  return matCache.get(key);
}

function m(geo, color, x = 0, y = 0, z = 0, emissive = 0) {
  const mesh = new THREE.Mesh(geo, mat(color, emissive));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

// Panneau texte en CanvasTexture (pas de géométrie texte).
export function makeLabel(text, { w = 1.4, h = 0.7, bg = '#14141c', fg = '#ffffff', accent = '#ffcc33', title = '' } = {}) {
  const c = document.createElement('canvas');
  const scale = 360;
  c.width = Math.round(w * scale); c.height = Math.round(h * scale);
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = accent; g.lineWidth = 8; g.strokeRect(4, 4, c.width - 8, c.height - 8);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines = [];
  if (title) lines.push({ t: title, title: true });
  for (const t of String(text).split('\n')) lines.push({ t });
  const size = Math.min(c.height / (lines.length + 1.2), 64);
  lines.forEach((l, i) => {
    g.fillStyle = l.title ? accent : fg;
    g.font = `${l.title ? 'bold ' : ''}${Math.round(size * (l.title ? 1.05 : 0.9))}px system-ui, sans-serif`;
    const y = c.height / 2 + (i - (lines.length - 1) / 2) * size * 1.15;
    g.fillText(l.t, c.width / 2, y, c.width - 30);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  mesh.userData.canvas = c; mesh.userData.texture = tex;
  return mesh;
}

const BUILDERS = {
  tgv() {
    const g = new THREE.Group();
    g.add(m(new THREE.BoxGeometry(1.2, 0.35, 0.35), '#e8e8f0', 0, 0.25, 0));
    const nose = m(new THREE.ConeGeometry(0.2, 0.5, 6), '#e8e8f0', 0.85, 0.25, 0);
    nose.rotation.z = -Math.PI / 2; g.add(nose);
    g.add(m(new THREE.BoxGeometry(1.25, 0.06, 0.37), '#2a4fb5', 0.05, 0.3, 0));
    g.add(m(new THREE.BoxGeometry(1.0, 0.08, 0.3), '#333', 0, 0.06, 0));
    return g;
  },
  higgs(g = new THREE.Group()) {
    g.add(m(new THREE.SphereGeometry(0.3, 16, 12), '#ffcc33', 0, 0.6, 0, 0.6));
    const orb = new THREE.Group(); orb.position.y = 0.6;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      orb.add(m(new THREE.SphereGeometry(0.08, 8, 6), '#7ec8ff', Math.cos(a) * 0.6, Math.sin(a * 2) * 0.2, Math.sin(a) * 0.6, 0.8));
    }
    g.add(orb);
    g.userData.update = (t) => { orb.rotation.y = t * 1.5; orb.rotation.x = Math.sin(t) * 0.4; };
    return g;
  },
  crispr() {
    const g = new THREE.Group(); const sg = new THREE.SphereGeometry(0.06, 6, 4);
    const helix = new THREE.Group();
    for (let i = 0; i < 16; i++) {
      const a = i * 0.6, y = 0.1 + i * 0.07;
      helix.add(m(sg, '#ff6f91', Math.cos(a) * 0.25, y, Math.sin(a) * 0.25));
      helix.add(m(sg, '#4fd1c5', -Math.cos(a) * 0.25, y, -Math.sin(a) * 0.25));
      if (i % 2 === 0) {
        const bar = m(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 4), '#ffffff', 0, y, 0);
        bar.rotation.z = Math.PI / 2; bar.rotation.y = -a; helix.add(bar);
      }
    }
    g.add(helix);
    const blade = m(new THREE.BoxGeometry(0.5, 0.04, 0.08), '#c0c0c8', 0.35, 0.7, 0.3); blade.rotation.z = 0.4; g.add(blade);
    const blade2 = m(new THREE.BoxGeometry(0.5, 0.04, 0.08), '#c0c0c8', 0.35, 0.7, 0.3); blade2.rotation.z = -0.4; g.add(blade2);
    g.userData.update = (t) => { helix.rotation.y = t; };
    return g;
  },
  philae() {
    const g = new THREE.Group(); const body = new THREE.Group();
    body.add(m(new THREE.BoxGeometry(0.5, 0.35, 0.5), '#d9d9d9', 0, 0.45, 0));
    body.add(m(new THREE.BoxGeometry(0.52, 0.02, 0.52), '#1d3c8f', 0, 0.63, 0));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const leg = m(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 4), '#888', Math.cos(a) * 0.3, 0.15, Math.sin(a) * 0.3);
      leg.rotation.z = Math.cos(a) * 0.5; leg.rotation.x = -Math.sin(a) * 0.5; body.add(leg);
    }
    g.add(body);
    g.userData.update = (t) => { body.position.y = Math.abs(Math.sin(t * 2.5)) * 0.5; body.rotation.y = t * 0.3; };
    return g;
  },
  globe() {
    const g = new THREE.Group();
    const earth = m(new THREE.IcosahedronGeometry(0.4, 1), '#2e86de', 0, 0.6, 0); g.add(earth);
    for (let i = 0; i < 5; i++) {
      const c = m(new THREE.IcosahedronGeometry(0.12, 0), '#27ae60');
      c.position.setFromSphericalCoords(0.36, 0.6 + i * 0.4, i * 1.7); earth.add(c);
    }
    const hammer = m(new THREE.BoxGeometry(0.25, 0.12, 0.12), '#2ecc71', 0.5, 0.15, 0.2); g.add(hammer);
    g.userData.update = (t) => { earth.rotation.y = t * 0.4; };
    return g;
  },
  blackhole() {
    const g = new THREE.Group();
    g.add(m(new THREE.SphereGeometry(0.25, 16, 12), '#000000', 0, 0.6, 0));
    const ring = m(new THREE.TorusGeometry(0.42, 0.1, 8, 32), '#ff8c1a', 0, 0.6, 0, 1.2);
    ring.rotation.x = 1.2; g.add(ring);
    g.userData.update = (t) => { ring.rotation.z = t * 0.8; };
    return g;
  },
  syringe() {
    const g = new THREE.Group(); const s = new THREE.Group();
    s.add(m(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 12), '#dff6ff', 0, 0, 0));
    s.add(m(new THREE.CylinderGeometry(0.08, 0.08, 0.45, 12), '#4fd1c5', 0, -0.1, 0, 0.4));
    s.add(m(new THREE.CylinderGeometry(0.01, 0.01, 0.35, 4), '#cccccc', 0, -0.52, 0));
    s.add(m(new THREE.BoxGeometry(0.3, 0.03, 0.1), '#cccccc', 0, 0.36, 0));
    s.position.y = 0.75; s.rotation.z = 0.5; g.add(s);
    g.userData.update = (t) => { s.rotation.y = t * 0.6; };
    return g;
  },
  jwst() {
    const g = new THREE.Group();
    const geo = new THREE.CylinderGeometry(0.12, 0.12, 0.03, 6);
    const inst = new THREE.InstancedMesh(geo, mat('#d4a017', 0.25), 18);
    const d = new THREE.Object3D(); let k = 0;
    for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) {
      const s = -q - r; if (Math.abs(s) > 2 || (q === 0 && r === 0) || k >= 18) continue;
      d.position.set((q + r / 2) * 0.21, 0.8 + r * 0.18, 0); d.rotation.set(Math.PI / 2, 0, Math.PI / 6);
      d.updateMatrix(); inst.setMatrixAt(k++, d.matrix);
    }
    inst.count = k; g.add(inst);
    g.add(m(new THREE.BoxGeometry(1.0, 0.04, 0.6), '#c56cf0', 0, 0.2, 0.2));
    return g;
  },
  medals() {
    const g = new THREE.Group();
    [-0.25, 0.25].forEach((x, i) => {
      const md = m(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 20), '#e1b12c', x, 0.6, 0, 0.2);
      md.rotation.x = Math.PI / 2; md.rotation.z = i * 0.3; g.add(md);
      g.add(m(new THREE.BoxGeometry(0.08, 0.4, 0.02), '#2e5bd8', x, 0.95, 0));
    });
    return g;
  },
  cathedral() {
    const g = new THREE.Group();
    g.add(m(new THREE.BoxGeometry(0.9, 0.45, 0.35), '#e6dcc3', 0, 0.22, 0));
    g.add(m(new THREE.BoxGeometry(0.22, 0.75, 0.3), '#e6dcc3', -0.33, 0.37, 0.05));
    g.add(m(new THREE.BoxGeometry(0.22, 0.75, 0.3), '#e6dcc3', 0.33, 0.37, 0.05));
    g.add(m(new THREE.ConeGeometry(0.07, 0.6, 4), '#5d6d7e', 0.1, 0.75, 0));
    g.add(m(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 16), '#2d3436', 0, 0.5, 0.18));
    const rings = new THREE.Group(); rings.position.set(0, 1.2, 0);
    ['#0085c7', '#000000', '#df0024', '#f4c300', '#009f3d'].forEach((c, i) => {
      const r = m(new THREE.TorusGeometry(0.08, 0.015, 6, 16), c, (i % 3 - 1) * 0.17 + (i > 2 ? 0.08 : 0), i > 2 ? -0.08 : 0, 0);
      rings.add(r);
    });
    g.add(rings);
    return g;
  },
  tokamak(color = '#ff4fd8') {
    const g = new THREE.Group();
    const shell = m(new THREE.TorusGeometry(0.4, 0.16, 8, 20), '#9aa5b1', 0, 0.55, 0); shell.rotation.x = Math.PI / 2; g.add(shell);
    const plasma = m(new THREE.TorusGeometry(0.4, 0.07, 8, 24), color, 0, 0.55, 0, 2); plasma.rotation.x = Math.PI / 2; g.add(plasma);
    g.userData.update = (t) => { plasma.material.emissiveIntensity = 1.5 + Math.sin(t * 3) * 0.5; };
    return g;
  },
  iter() { const g = BUILDERS.tokamak('#ffb347'); g.scale.setScalar(1.25); return g; },
  captcha() {
    const g = new THREE.Group();
    g.add(m(new THREE.BoxGeometry(0.9, 0.6, 0.06), '#f5f5f5', 0, 0.7, 0));
    g.add(m(new THREE.BoxGeometry(0.15, 0.15, 0.02), '#ffffff', -0.25, 0.7, 0.04));
    const check = m(new THREE.BoxGeometry(0.12, 0.03, 0.02), '#2ecc71', -0.25, 0.7, 0.06, 0.5); check.rotation.z = 0.8; g.add(check);
    g.add(m(new THREE.BoxGeometry(0.4, 0.05, 0.02), '#555', 0.15, 0.72, 0.04));
    g.add(m(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 6), '#666', 0, 0.2, 0));
    return g;
  },
  squarebread() {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) g.add(m(new THREE.BoxGeometry(0.9, 0.14, 0.14), '#d9a45b', 0, 0.1 + i * 0.15, 0));
    return g;
  },
  petanque() {
    const g = new THREE.Group();
    g.add(m(new THREE.SphereGeometry(0.12, 12, 8), '#9aa5b1', -0.25, 0.12, 0.1));
    g.add(m(new THREE.SphereGeometry(0.12, 12, 8), '#9aa5b1', 0.2, 0.12, -0.15));
    g.add(m(new THREE.SphereGeometry(0.05, 8, 6), '#e67e22', 0, 0.05, 0.2));
    const drone = new THREE.Group(); drone.position.set(0, 0.9, 0.2);
    drone.add(m(new THREE.BoxGeometry(0.25, 0.08, 0.25), '#333'));
    for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) drone.add(m(new THREE.CylinderGeometry(0.09, 0.09, 0.01, 10), '#bbb', x, 0.06, z));
    g.add(drone);
    g.userData.update = (t) => { drone.position.y = 0.9 + Math.sin(t * 2) * 0.08; drone.rotation.y = t; };
    return g;
  },
  bug() {
    const g = new THREE.Group();
    g.add(m(new THREE.SphereGeometry(0.3, 10, 8), '#2d3436', 0, 0.35, 0));
    g.add(m(new THREE.SphereGeometry(0.14, 8, 6), '#c0392b', 0, 0.42, 0.3));
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
      const leg = m(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 4), '#2d3436', s * 0.3, 0.2, -0.15 + i * 0.15);
      leg.rotation.z = s * 1.0; g.add(leg);
    }
    g.add(m(new THREE.BoxGeometry(0.5, 0.25, 0.02), '#ffffff', 0, 0.95, 0));
    return g;
  },
  hand7() {
    const g = new THREE.Group();
    g.add(m(new THREE.BoxGeometry(0.5, 0.45, 0.14), '#f1c27d', 0, 0.45, 0));
    for (let i = 0; i < 7; i++) {
      const f = m(new THREE.CylinderGeometry(0.035, 0.035, 0.35, 6), '#f1c27d', -0.24 + i * 0.08, 0.85, 0);
      f.rotation.z = (i - 3) * 0.12; g.add(f);
    }
    return g;
  },
  servers() {
    const g = new THREE.Group();
    for (const x of [-0.3, 0.3]) {
      g.add(m(new THREE.BoxGeometry(0.45, 1.1, 0.4), '#2d3436', x, 0.55, 0));
      for (let i = 0; i < 4; i++) g.add(m(new THREE.BoxGeometry(0.05, 0.05, 0.02), i % 2 ? '#e74c3c' : '#2ecc71', x - 0.12, 0.25 + i * 0.25, 0.21, 1.5));
    }
    return g;
  },
  raleur() {
    const g = new THREE.Group();
    g.add(m(new THREE.BoxGeometry(0.7, 0.5, 0.5), '#34495e', 0, 0.25, 0));
    g.add(m(new THREE.CylinderGeometry(0.06, 0.25, 0.4, 10), '#e67e22', 0, 0.7, 0));
    const bolt = m(new THREE.OctahedronGeometry(0.15), '#f1c40f', 0.25, 1.05, 0, 1.5); g.add(bolt);
    g.userData.update = (t) => { bolt.rotation.y = t * 4; bolt.visible = Math.sin(t * 6) > -0.5; };
    return g;
  },
  scroll() {
    const g = new THREE.Group();
    g.add(m(new THREE.BoxGeometry(0.6, 0.02, 0.8), '#f5e6c8', 0, 0.3, 0));
    const r1 = m(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 10), '#e0c99a', 0, 0.33, 0.4); r1.rotation.z = Math.PI / 2; g.add(r1);
    const quill = m(new THREE.ConeGeometry(0.05, 0.6, 6), '#ffffff', 0.25, 0.6, -0.1); quill.rotation.z = -0.6; g.add(quill);
    return g;
  },
  mars() {
    const g = new THREE.Group();
    const p = m(new THREE.IcosahedronGeometry(0.42, 1), '#c1440e', 0, 0.55, 0); g.add(p);
    const flag = new THREE.Group(); flag.position.set(0, 0.95, 0);
    flag.add(m(new THREE.CylinderGeometry(0.01, 0.01, 0.35, 4), '#ddd', 0, 0.15, 0));
    flag.add(m(new THREE.BoxGeometry(0.06, 0.12, 0.01), '#0055a4', 0.04, 0.26, 0));
    flag.add(m(new THREE.BoxGeometry(0.06, 0.12, 0.01), '#ffffff', 0.1, 0.26, 0));
    flag.add(m(new THREE.BoxGeometry(0.06, 0.12, 0.01), '#ef4135', 0.16, 0.26, 0));
    g.add(flag);
    g.userData.update = (t) => { g.rotation.y = t * 0.3; };
    return g;
  },
  museum() {
    const g = new THREE.Group();
    g.add(m(new THREE.BoxGeometry(0.8, 0.35, 0.5), '#efe9dd', 0, 0.18, 0));
    const roof = m(new THREE.ConeGeometry(0.55, 0.25, 4), '#c0392b', 0, 0.48, 0); roof.rotation.y = Math.PI / 4; g.add(roof);
    const pin = m(new THREE.ConeGeometry(0.1, 0.3, 8), '#ff5e5b', 0, 0.95, 0, 0.8); pin.rotation.x = Math.PI; g.add(pin);
    g.userData.update = (t) => { pin.position.y = 0.95 + Math.sin(t * 3) * 0.06; };
    return g;
  },
};

export function buildProp(name) {
  const fn = BUILDERS[name] || EXTRA[name];
  return fn ? fn() : m(new THREE.IcosahedronGeometry(0.35, 0), '#ffffff', 0, 0.5, 0);
}
export const propMaterial = mat;
