/* 3D-Serverschrank: ein Anschluss je Partner.
   Grüne LED und freie Buchse = hat Zeit, oranges Kabel steckt = ausgelastet. */
const box = document.getElementById('rack'), tipp = document.getElementById('racktipp');
const daten = JSON.parse(document.getElementById('rackdaten').textContent);
const start = () => setTimeout(() => import('./three.module.min.js').then(bauen).catch(e => console.warn('3D nicht verfügbar:', e.message)), 60);
if (document.readyState === 'complete') start(); else addEventListener('load', start);

function bauen(T) {
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const r = new T.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.toneMapping = T.ACESFilmicToneMapping;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const s = new T.Scene(), cam = new T.PerspectiveCamera(27, 1120 / 900, .1, 60);
  cam.position.set(0, .15, 11.8); cam.lookAt(0, 0, 0);

  // Studiolicht für echte Spiegelungen im Metall
  const studio = new T.Scene(); studio.background = new T.Color(0x20272e);
  [[0, 6, 2, 8, 4, 5], [-7, 1, 3, 2, 7, 3.2], [7, 2, 4, 1.4, 7, 5], [0, 0, 9, 7, 1, 1.2]].forEach(([x, y, z, w, h, i]) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
  });
  s.environment = new T.PMREMGenerator(r).fromScene(studio, .03).texture;
  const sonne = new T.DirectionalLight(0xffffff, 2.2);
  sonne.position.set(-3, 5, 7); sonne.castShadow = true; sonne.shadow.mapSize.set(1024, 1024);
  Object.assign(sonne.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); sonne.shadow.radius = 5; sonne.shadow.bias = -.0006;
  s.add(sonne);

  const g = new T.Group(); s.add(g);
  const metall = (c, rough = .42, m = .75) => new T.MeshStandardMaterial({ color: c, roughness: rough, metalness: m });
  const M = {
    rahmen: metall(0x3d4b59, .4, .6), front: metall(0x26323e, .5, .45), front2: metall(0x35434f, .46, .5),
    dunkel: new T.MeshStandardMaterial({ color: 0x06090c, roughness: .9 }), silber: metall(0xaeb8c2, .3, .95), gold: metall(0xe0ac3c, .3, 1)
  };
  const platte = (w, h, d, mat, rad = .05) => { // Platte mit runden Kanten, Vorderseite bei z = 0
    const x = w / 2 - .02, y = h / 2 - .02, f = new T.Shape();
    f.moveTo(-x + rad, -y); f.lineTo(x - rad, -y); f.quadraticCurveTo(x, -y, x, -y + rad); f.lineTo(x, y - rad); f.quadraticCurveTo(x, y, x - rad, y);
    f.lineTo(-x + rad, y); f.quadraticCurveTo(-x, y, -x, y - rad); f.lineTo(-x, -y + rad); f.quadraticCurveTo(-x, -y, -x + rad, -y);
    const e = new T.ExtrudeGeometry(f, { depth: d - .04, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 3, curveSegments: 5 });
    e.translate(0, 0, -d + .02);
    const m = new T.Mesh(e, mat); m.castShadow = m.receiveShadow = true; return m;
  };
  const dazu = (m, x, y, z, wo = g) => { m.position.set(x, y, z); wo.add(m); return m; };
  const quader = (w, h, d, mat) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.castShadow = m.receiveShadow = true; return m; };
  const bildmat = (w, h, malen, extra) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; malen(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    return Object.assign({ map: t, transparent: true, depthWrite: false }, extra);
  };
  const schrift = (text, px, farbe, w, h) => new T.MeshBasicMaterial(bildmat(w, h, k => {
    k.font = `600 ${px}px "Barlow BE",Bahnschrift,sans-serif`; k.fillStyle = farbe; k.textBaseline = 'middle'; k.textAlign = 'center'; k.fillText(text, w / 2, h / 2);
  }, { toneMapped: false }));

  // Gestell
  dazu(quader(5.15, 4, .05, M.dunkel), 0, 0, -.12);
  for (const x of [-2.62, 2.62]) {
    dazu(platte(.36, 4.1, .34, M.rahmen), x, 0, .1); dazu(platte(.3, 4.1, .24, M.rahmen), x, 0, -1.9);
    for (let i = 0; i < 15; i++) dazu(quader(.09, .09, .02, M.dunkel), x, -1.86 + i * .266, .105);
  }
  for (const y of [-2.05, 2.05]) dazu(platte(5.6, .2, 2.35, M.rahmen), 0, y, .16);

  // Oben: Namensblende mit Würfel
  dazu(platte(4.86, .78, .9, M.front2), 0, 1.5, .12);
  dazu(new T.Mesh(new T.PlaneGeometry(2.5, .5), schrift('BundleEngine', 150, '#EDF2F6', 1000, 200)), -.5, 1.49, .128);
  dazu(new T.Mesh(new T.PlaneGeometry(.5, .5), new T.MeshBasicMaterial(bildmat(256, 256, k => {
    k.scale(2.56, 2.56); k.lineWidth = 4; k.lineJoin = 'round'; k.strokeStyle = '#10181f';
    [['M50 6 88 28 50 50 12 28Z', '#3DDC84'], ['M12 28 50 50 50 94 12 72Z', '#2F62E6'], ['M50 50 88 28 88 72 50 94Z', '#F2A516']].forEach(([d, c]) => { const w = new Path2D(d); k.fillStyle = c; k.fill(w); k.stroke(w); });
  }, { toneMapped: false }))), -2.08, 1.5, .13);
  for (let i = 0; i < 7; i++) dazu(quader(.05, .4, .02, M.dunkel), 1.35 + i * .13, 1.5, .125);

  // Mitte: Steckfeld, ein Anschluss je Partner
  dazu(platte(4.86, 1.78, .9, M.front), 0, .17, .12);
  const hof = bildmat(64, 64, k => { const v = k.createRadialGradient(32, 32, 2, 32, 32, 32); v.addColorStop(0, 'rgba(255,255,255,.75)'); v.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = v; k.fillRect(0, 0, 64, 64); });
  const spalten = Math.ceil(daten.length / 2), abst = 4.5 / spalten;
  const ports = daten.map((p, i) => {
    const x = (i % spalten - (spalten - 1) / 2) * abst, y = i < spalten ? .6 : -.24, o = new T.Group(); dazu(o, x, y, .12);
    for (const h of [.2, -.2]) dazu(quader(.5, .07, .1, M.silber), 0, h, .04, o); // Rahmen aus Leisten, damit die Buchse hohl ist
    for (const h of [-.215, .215]) dazu(quader(.07, .47, .1, M.silber), h, 0, .04, o);
    dazu(quader(.37, .34, .012, M.dunkel), 0, 0, .004, o);
    for (let k = 0; k < 6; k++) dazu(quader(.018, .1, .03, M.gold), -.1 + k * .04, .1, .025, o);
    const farbe = new T.Color(p.frei ? 0x3ddc84 : 0xff9d1c);
    const lm = new T.MeshBasicMaterial({ color: 0x11181e, toneMapped: false }), hell = farbe.clone(), aus = new T.Color(0x1a242d);
    dazu(new T.Mesh(new T.SphereGeometry(.062, 18, 12), lm), -.16, .335, .012, o).scale.z = .6;
    const sm = new T.SpriteMaterial({ ...hof, color: farbe, opacity: 0, toneMapped: false });
    dazu(new T.Sprite(sm), -.16, .335, .05, o).scale.setScalar(.34);
    dazu(new T.Mesh(new T.PlaneGeometry(.4, .16), schrift(String(i + 1), 78, '#D5DFE8', 200, 80)), .08, .335, .013, o);
    const ziel = new T.Mesh(new T.PlaneGeometry(abst * .96, .8), new T.MeshBasicMaterial({ visible: false })); ziel.userData.i = i; dazu(ziel, 0, .07, .16, o);
    if (!p.frei) { // Kabel steckt und läuft zum Server
      const km = new T.MeshStandardMaterial({ color: 0xf08a12, roughness: .45, metalness: .05 });
      dazu(quader(.27, .25, .3, new T.MeshStandardMaterial({ color: 0xdfe6ec, roughness: .35 })), 0, -.01, .16, o);
      dazu(quader(.17, .17, .16, km), 0, -.01, .36, o);
      const u = -1.35 - y, q = (x > 0 ? -1 : 1) * .12;
      const bahn = new T.CatmullRomCurve3([[0, -.01, .42], [0, -.06, .66], [q * .6, u * .35, .86], [q * 1.6, u * .8, .72], [q * 1.8, u + .02, .5], [q * 1.8, u + .02, .06]].map(v => new T.Vector3(...v)));
      const kabel = new T.Mesh(new T.TubeGeometry(bahn, 60, .058, 12), km); kabel.castShadow = kabel.receiveShadow = true; o.add(kabel);
      dazu(quader(.17, .17, .18, km), q * 1.8, u + .02, .12, o);
    }
    return { o, lm, sm, hell, aus, ziel, p, an: 0, soll: 1 };
  });

  // Unten: Server mit Laufwerken und Lüftung
  dazu(platte(4.86, .98, 1.6, M.front2), 0, -1.35, .12);
  for (const x of [-2.05, 2.05]) for (const y of [-1.14, -1.54]) { dazu(platte(.62, .32, .08, M.rahmen, .03), x, y, .17); dazu(quader(.34, .035, .03, M.silber), x, y, .18); }
  const loch = new T.CircleGeometry(.035, 12);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 22; x++) dazu(new T.Mesh(loch, M.dunkel), -1.46 + x * .135 + (y % 2) * .067, -1.62 + y * .135, .123);

  // Weicher Schatten auf dem Boden
  const boden = new T.Mesh(new T.PlaneGeometry(6.7, 2.8), new T.MeshBasicMaterial(bildmat(512, 512, k => {
    const v = k.createRadialGradient(256, 256, 5, 256, 256, 256); v.addColorStop(0, 'rgba(8,14,20,.6)'); v.addColorStop(.55, 'rgba(8,14,20,.28)'); v.addColorStop(1, 'rgba(8,14,20,0)'); k.fillStyle = v; k.fillRect(0, 0, 512, 512);
  })));
  boden.position.set(0, -2.2, -.6); boden.rotation.x = -1.35; s.add(boden);

  // Drehen, zeigen, anklicken
  const grenze = v => Math.max(-1.1, Math.min(1.1, v));
  let dx = -.42, dy = .13, vx = 0, ix = dx, iy = dy, zieht = false, weg = 0, letzter = null, uhr = 0, beginn = 0, hover = -1, sicht = true, bewegt = 0, laeuft = false;
  const strahl = new T.Raycaster(), maus = new T.Vector2(), ziele = ports.map(q => q.ziel), alterTipp = tipp.textContent;
  const treffe = e => {
    const b = box.getBoundingClientRect(); maus.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2);
    strahl.setFromCamera(maus, cam); const h = strahl.intersectObjects(ziele)[0]; return h ? h.object.userData.i : -1;
  };
  const zeige = i => {
    if (i === hover) return; hover = i; box.classList.toggle('zeigt', i > -1); tipp.classList.toggle('name', i > -1);
    tipp.textContent = i > -1 ? (i + 1) + ': ' + daten[i].name + (daten[i].frei ? ' hat Zeit' : ' ist ausgelastet') : alterTipp; los();
  };
  box.addEventListener('pointerdown', e => { zieht = true; weg = 0; vx = 0; letzter = [e.clientX, e.clientY]; box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', e => {
    if (!zieht) { if (e.pointerType === 'mouse') zeige(treffe(e)); return; }
    const ax = e.clientX - letzter[0], ay = e.clientY - letzter[1]; letzter = [e.clientX, e.clientY]; weg += Math.abs(ax) + Math.abs(ay);
    vx = ax * .006; dx = grenze(dx + vx); dy = Math.max(-.25, Math.min(.55, dy + ay * .004)); bewegt = performance.now(); los();
  });
  const lasse = e => {
    if (!zieht) return; zieht = false;
    if (e.type === 'pointerup' && weg < 6) { // am Handy zeigt das erste Tippen den Namen, das zweite öffnet das Profil
      const i = treffe(e); vx = 0;
      if (i > -1 && (e.pointerType === 'mouse' || hover === i)) location.href = daten[i].url; else zeige(i);
    }
    los();
  };
  box.addEventListener('pointerup', lasse); box.addEventListener('pointercancel', lasse);
  box.addEventListener('pointerleave', e => { if (!zieht && e.pointerType === 'mouse') zeige(-1); });
  document.addEventListener('treffer', e => { ports.forEach(q => { q.soll = e.detail.includes(q.p.nr) ? 1 : 0; }); los(); });
  const licht = () => {
    const d = document.documentElement.dataset.theme === 'dunkel';
    r.toneMappingExposure = d ? 1.05 : 1.15; sonne.intensity = d ? 2 : 2.6; boden.material.opacity = d ? 1 : .7; M.rahmen.color.set(d ? 0x566675 : 0x3d4b59); M.front.color.set(d ? 0x303e4b : 0x26323e); M.front2.color.set(d ? 0x43525f : 0x35434f); los();
  };
  document.addEventListener('thema', licht);

  function los() { if (!laeuft) { laeuft = true; uhr = performance.now(); requestAnimationFrame(bild); } }
  function bild(t) {
    const dt = Math.max(0, Math.min(.05, (t - uhr) / 1000)); uhr = t; if (!beginn) beginn = t;
    let weiter = false, leicht = 0;
    if (!zieht && Math.abs(vx) > .0004) { dx = grenze(dx + vx); vx *= Math.pow(.02, dt); weiter = true; }
    if (!ruhig) { leicht = Math.sin((t - beginn) / 2600) * .05 * Math.min(1, Math.max(0, (t - bewegt) / 2500)); weiter = true; }
    ix += (dx + leicht - ix) * Math.min(1, dt * 10); iy += (dy - iy) * Math.min(1, dt * 10);
    if (Math.abs(dx - ix) + Math.abs(dy - iy) > .002) weiter = true;
    g.rotation.set(iy, ix, 0);
    ports.forEach((q, i) => {
      const z = ruhig || t - beginn > 250 + i * 70 ? q.soll : 0, hz = hover === i ? .17 : .12, stark = hover === i ? 1.5 : 1;
      q.an += (z - q.an) * Math.min(1, dt * 12); q.o.position.z += (hz - q.o.position.z) * Math.min(1, dt * 14);
      q.lm.color.lerpColors(q.aus, q.hell, q.an); q.sm.opacity = q.an * .6 * stark;
      if (Math.abs(z - q.an) > .01 || Math.abs(hz - q.o.position.z) > .001) weiter = true;
    });
    r.render(s, cam);
    if (weiter && sicht && !document.hidden) requestAnimationFrame(bild); else laeuft = false;
  }
  const mass = () => { const b = box.getBoundingClientRect(); if (!b.width) return; r.setSize(b.width, b.height, false); cam.aspect = b.width / b.height; cam.updateProjectionMatrix(); los(); };
  r.domElement.setAttribute('role', 'img');
  r.domElement.setAttribute('aria-label', 'Drehbarer Serverschrank, jeder Anschluss steht für einen IT-Partner');
  box.append(r.domElement);
  new ResizeObserver(mass).observe(box);
  new IntersectionObserver(e => { sicht = e[0].isIntersecting; if (sicht) los(); }).observe(box);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) los(); });
  licht(); mass();
  setTimeout(() => box.classList.add('da'), 120);
}
