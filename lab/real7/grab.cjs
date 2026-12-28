// node grab.cjs <dist folder> <port> <out folder> <name> "<js that sets the scene up>" [WxH]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [root, port, out, name, js, size = '1280x720', cam = ''] = process.argv.slice(2); const [w, h] = size.split('x').map(Number);
  const http = require('http'), path = require('path');
  const sv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream'); fs.createReadStream(f).pipe(r); }).listen(+port, '127.0.0.1');
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', (e) => console.log('ERR', e.message));
    await p.addInitScript(() => { localStorage.setItem('dungeon-crawler-menu', 'new'); localStorage.setItem('dungeon-crawler-animations', 'on'); });
    await p.goto(`http://127.0.0.1:${port}/`); await p.waitForFunction(() => window.__game?.ship);
    await p.evaluate(js); await p.waitForTimeout(400);
    await p.evaluate(async () => { const v = window.__game.view; v.rate = 0; for (let i = 0; i < 25; i++) { v.step(100, i < 24); await 0; } });
    await p.evaluate(() => { const c = document.querySelector('canvas'); document.querySelectorAll('body *').forEach((e) => { if (e !== c && !e.contains(c)) e.style.visibility = 'hidden'; }); });
    if (process.env.AFTER) await p.evaluate(process.env.AFTER); await p.screenshot({ path: `${out}/${name}-now.png` });
    if (cam) { const url = await p.evaluate((cam) => { const v = window.__game.view, c = v.aboard ? v.aboard.camera : v.camera; const [x, y, z, a, b, d, f] = cam.split(',').map(Number); const old = [c.position.clone(), c.quaternion.clone(), c.fov]; c.clearViewOffset?.(); c.aspect = innerWidth / innerHeight; c.position.set(x, y, z); c.lookAt(a, b, d); c.fov = f; c.updateProjectionMatrix(); c.updateMatrixWorld(); v.draw(); const u = document.querySelector('canvas').toDataURL('image/png'); return u; }, cam); fs.writeFileSync(`${out}/${name}-now.png`, Buffer.from(url.split(',')[1], 'base64')); }
    const meta = await p.evaluate(() => {
      const v = window.__game.view, all = (window.__all = []); const A = v.aboard; const s = A ? A.scene : v.scene; s.updateMatrixWorld(true);
      const lights = [];
      const seen = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
      s.traverse((o) => {
        if (!seen(o)) return;
        if (o.isLight) lights.push({ type: o.type, color: o.color.toArray(), intensity: o.intensity, at: o.getWorldPosition(o.position.clone()).toArray(), to: o.target?.getWorldPosition(o.position.clone()).toArray() });
        if (!o.isMesh) return;
        const m = Array.isArray(o.material) ? o.material[0] : o.material; const g = o.geometry; if (!g.getAttribute('position')) return;
        all.push({ o, m, g });
      });
      const c = A ? A.camera : v.camera; c.updateMatrixWorld();
      return { size: v.size, lights, camera: { world: c.matrixWorld.toArray(), proj: c.projectionMatrix.toArray(), fov: c.fov, type: c.type, zoom: c.zoom, left: c.left, right: c.right, top: c.top, bottom: c.bottom }, meshes: all.map(({ o, m, g }) => ({ name: o.name, type: m.type, blending: m.blending, transparent: m.transparent, opacity: m.opacity, color: m.color?.toArray(), emissive: m.emissive?.toArray(), glow: m.emissiveIntensity, rough: m.roughness, metal: m.metalness, colorWrite: m.colorWrite, verts: g.getAttribute('position').count, attrs: Object.keys(g.attributes), count: o.isInstancedMesh ? o.count : 0, map: !!m.map, uniforms: m.uniforms ? Object.keys(m.uniforms) : undefined, cast: o.castShadow })) };
    });
    const bin = fs.createWriteStream(`${out}/${name}.bin`); let at = 0;
    for (let i = 0; i < meta.meshes.length; i++) {
      const parts = await p.evaluate((i) => {
        const { o, g, m } = window.__all[i]; const P = g.getAttribute('position'), n = P.count;
        const A = window.__game.view.aboard; const people = A ? [...window.__game.ship.crew.values(), ...Object.values(window.__game.ship)].filter((x) => x?.model && x?.pose) : [...window.__game.view.units.values()]; const unit = people.find((u) => u.model === o);
        const bones = unit?.pose.rig?.rigged?.value ? unit.pose.rig.bones.value : null; const B = g.getAttribute('bone');
        const pos = new Float32Array(n * 3);
        for (let k = 0; k < n; k++) {
          const [x, y, z] = [P.getX(k), P.getY(k), P.getZ(k)];
          if (!bones || !B) { pos.set([x, y, z], k * 3); continue; }
          const [a, b, t] = [Math.round(B.getX(k)), Math.round(B.getY(k)), B.getZ(k)];
          for (let r = 0; r < 3; r++) { const f = (j) => bones[j * 12 + r * 4] * x + bones[j * 12 + r * 4 + 1] * y + bones[j * 12 + r * 4 + 2] * z + bones[j * 12 + r * 4 + 3]; pos[k * 3 + r] = f(a) * (1 - t) + (t > 0 ? f(b) * t : 0); }
        }
        const pack = (arr) => { const u = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength); let s = ''; for (let q = 0; q < u.length; q += 32768) s += String.fromCharCode(...u.subarray(q, q + 32768)); return btoa(s); };
        const attr = (name, size) => { const a = g.getAttribute(name); if (!a) return null; const f = new Float32Array(n * size); for (let k = 0; k < n; k++) for (let c = 0; c < size; c++) f[k * size + c] = a.getComponent(k, c); return pack(f); };
        const idx = g.index ? new Uint32Array(g.index.array) : Uint32Array.from({ length: n }, (_, k) => k);
        const mats = o.isInstancedMesh ? new Float32Array(o.instanceMatrix.array.slice(0, o.count * 16)) : null;
        const cols = o.isInstancedMesh && o.instanceColor ? new Float32Array(o.instanceColor.array.slice(0, o.count * 3)) : null;
        return { world: o.matrixWorld.toArray(), pos: pack(pos), index: pack(idx), color: attr('color', 3), surface: attr('surface', 4), detail: attr('detail', 4), mats: mats && pack(mats), cols: cols && pack(cols), unit: unit?.kind, draw: [g.drawRange.start, Number.isFinite(g.drawRange.count) ? g.drawRange.count : -1] };
      }, i);
      const put = (s) => { if (!s) return null; const buf = Buffer.from(s, 'base64'); bin.write(buf); const r = [at, buf.length]; at += buf.length; return r; };
      const mm = meta.meshes[i]; mm.world = parts.world; mm.unit = parts.unit; mm.draw = parts.draw;
      for (const k of ['pos', 'index', 'color', 'surface', 'detail', 'mats', 'cols']) mm[k + 'At'] = put(parts[k]);
    }
    await new Promise((r) => bin.end(r)); fs.writeFileSync(`${out}/${name}.json`, JSON.stringify(meta));
    console.log(name, meta.meshes.length, 'meshes', (at / 1e6).toFixed(1), 'MB', meta.camera.type);
  } finally { await b.close(); sv.close(); }
})().catch((e) => { console.log(String(e).slice(0, 700)); process.exit(1); });
