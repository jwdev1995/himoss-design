/* B안 모션: 3D 테라리움이 한 층씩 만들어지고, 스크롤하면 카메라가 병 속으로 들어간다 */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;

  // 스크롤 진행 막대 (모든 페이지)
  const bar = document.createElement('div');
  bar.className = 'growbar';
  document.body.append(bar);
  const prog = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener('scroll', prog, { passive: true });
  prog();

  const sec = document.getElementById('b3d');
  if (!sec) return;
  const pin = sec.querySelector('.b3d-pin');
  const canvas = document.getElementById('b3dCanvas');
  const copy = sec.querySelector('.b3d-copy');
  const ui = sec.querySelector('.jar-ui');
  const inside = sec.querySelector('.b3d-in');
  const vig = sec.querySelector('.b3d-vig');
  const hint = document.getElementById('b3dDive');
  const cap = document.getElementById('jarCap');
  const chips = [...sec.querySelectorAll('.jar-steps button')];
  const CAPS = ['', '배수층 깔기', '흙 채우기', '이끼 올리기', '식물 심기', '나만의 작은 숲 완성'];

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const inOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  let seed = 7;
  const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  const film = sec.querySelector('video');
  const toggle = sec.querySelector('.mode-switch');
  const play = sec.querySelector('.film-play');
  const chapters = [...sec.querySelectorAll('[data-time]')];
  let resume = !reduce, onScreen = true, started = false;
  const sync = () => {
    const t = film.currentTime;
    chapters.forEach((button,i) => {
      const start = +button.dataset.time, end = +(chapters[i+1]?.dataset.time || film.duration || 54);
      button.setAttribute('aria-pressed', t >= start && t < end);
      button.style.setProperty('--played',clamp((t-start)/(end-start)));
    });
    play.setAttribute('aria-label',film.paused ? '영상 재생' : '영상 일시정지');
    play.classList.toggle('paused',film.paused);
  };
  const updateFilm = () => {
    if (resume && onScreen && sec.classList.contains('filming')) film.play().catch(sync);
    else film.pause();
  };
  for (const event of ['play','pause','timeupdate','loadedmetadata']) film.addEventListener(event,sync);
  play.onclick = () => { resume = film.paused; updateFilm(); };
  chapters.forEach(button => button.onclick = () => {
    film.currentTime = +button.dataset.time;
    resume = !reduce; updateFilm(); sync();
  });
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; updateFilm(); }).observe(film);
  sync();
  const switchMode = useFilm => {
    sec.classList.toggle('filming',useFilm);
    toggle.textContent = useFilm ? '3D로 만들기' : '제작 영상 보기';
    updateFilm();
    if (!useFilm && !started) { started = true; loadScene(); }
    window.dispatchEvent(new Event('resize'));
  };
  toggle.onclick = () => switchMode(!sec.classList.contains('filming'));
  film.addEventListener('error',()=>{ toggle.hidden = true; switchMode(false); });
  const fail = () => {
    toggle.hidden = true;
    if (!film.error) switchMode(true);
    else sec.classList.add('no3d');
  };

  const loadScene = () => import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js')
    .then(T => Promise.all(['moss', 'gravel'].map(n => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = '../assets/tex/' + n + '.jpg'; })))
      .then(im => { try { init(T, im); } catch (e) { console.error(e); fail(); } }))
    .catch(fail);

  function init(T, PHOTO) {
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    const small = matchMedia('(max-width:980px)').matches;
    const PR = Math.min(devicePixelRatio, small ? 1.5 : 2); let prNow = PR;
    renderer.setPixelRatio(PR);
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    const scene = new T.Scene();
    const BG_OUT = new T.Color(0xf3f2ed), BG_IN = new T.Color(0x10271f);
    scene.background = BG_OUT.clone();
    scene.fog = new T.Fog(BG_OUT.clone(), 2, 80);
    const camera = new T.PerspectiveCamera(32, 1, .02, 80);

    // 환경광: 밝은 패널 몇 장으로 만든 간이 스튜디오 (유리 반사용)
    const envScene = new T.Scene();
    envScene.background = new T.Color(0x898e85);
    const panel = (w, h, x, y, z, c, k = 1) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); envScene.add(m);
    };
    panel(9, 5, 0, 9, 1, 0xffffff, 5); panel(3, 8, -8, 3, 3, 0xffffff, 6); panel(2.4, 6, 8, 3, -1, 0xfff0d6, 5); panel(7, 3, 0, 2, 9, 0xf2f6ee, 2);
    panel(6, 9, -4, 2, -8, 0x1c2220); panel(5, 5, 6, -4, 5, 0x3a3f3a);
    panel(.62, 9, -6, 2, 2.8, 0xffffff, 19);
    panel(.22, 9, -6, 2, 2, 0xffffff, 10);
    panel(1.2, 7, 6, 2, .25, 0xfffaeb, 13);
    const pmrem = new T.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(envScene, .03).texture;
    pmrem.dispose();

    const key = new T.DirectionalLight(0xfff6e8, 2.4);
    key.position.set(-3.8, 5.5, 3.2);
    key.castShadow = true;
    key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
    Object.assign(key.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2, near: 1, far: 16 });
    key.shadow.bias = -.0005; key.shadow.normalBias = .01; key.shadow.radius = 4;
    scene.add(key, new T.HemisphereLight(0xffffff, 0x9fb59a, .5));
    const rimL = new T.DirectionalLight(0xc4dcff, .3); rimL.position.set(-3.5, 2.6, -4.5); scene.add(rimL);
    const led = new T.SpotLight(0xffdfaa, 0, 3, 1.04, .88, 1.7);
    led.position.set(0, 2.12, .04);
    led.target.position.set(0, .65, .14);
    led.castShadow = true;
    led.shadow.mapSize.setScalar(small ? 512 : 1024);
    led.shadow.camera.near = .08;
    led.shadow.bias = -.00035;
    led.shadow.normalBias = .003;
    scene.add(led, led.target);

    // 완성 시 병 뒤로만 그늘이 드리워지는 스튜디오 배경
    const backdrop = new T.Mesh(new T.PlaneGeometry(10,9),new T.ShaderMaterial({
      uniforms:{paper:{value:BG_OUT},shade:{value:new T.Color(0x465c50)},amount:{value:0}},
      vertexShader:`varying vec2 coord;
        void main(){coord=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 coord;
        uniform vec3 paper,shade;
        uniform float amount;
        void main(){
          float r=length(coord*vec2(1.17,1.));
          float bands=.92+.08*sin(32.*coord.x-17.*coord.y);
          gl_FragColor=vec4(mix(paper,shade,amount*bands*(1.-smoothstep(.09,.47,r))),1.);
          #include <colorspace_fragment>
        }`
    }));
    backdrop.material.depthWrite = false; backdrop.position.set(.25,.94,-1.45);
    scene.add(backdrop);

    const world = new T.Group();   // 병 속 내용물
    scene.add(world);
    const items = [];
    const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .9, metalness: 0, ...o });
    const mesh = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
    const add = (o, s, delay, kind, dur = .8, parent = world) => {
      parent.add(o);
      const it = { o, s, delay, kind, dur, x:o.position.x, z:o.position.z, y: o.position.y, sc: o.scale.clone(), clock: 0, v: 0 };
      items.push(it); return it;
    };
    // 울퉁불퉁한 덩어리 (자갈·이끼·돌)
    const lump = (seg, amp, freq) => {
      const g = new T.SphereGeometry(1, seg, Math.round(seg * .7));
      const p = g.attributes.position, ox = rnd() * 9, oy = rnd() * 9;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const n = Math.sin(x * freq + ox) * Math.cos(y * freq * 1.3 + oy) * Math.sin(z * freq * .9 + ox)
          + .45 * Math.sin(x * freq * 2.7 + oy) * Math.sin(z * freq * 3.1 + ox) * Math.cos(y * freq * 2.2);
        const k = 1 + amp * n;
        p.setXYZ(i, x * k, y * k, z * k);
      }
      g.computeVertexNormals();
      return g;
    };

    // 소품 질감: 잔 요철과 너와 지붕 무늬를 그려서 입힌다
    const canvasTex = (w, h, draw, rx = 1, ry = 1) => {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
      const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); return t;
    };
    // 하이모스 제품 사진에서 잘라낸 질감 (이끼·흙·자갈)
    const photoTex = (img, rx, ry) => {
      if (!img) return null;
      const t = new T.Texture(img); t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.repeat.set(rx, ry);
      t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t;
    };
    const mossPhoto = photoTex(PHOTO[0], 2, 2), soilPhoto = null, gravelPhoto = photoTex(PHOTO[1], .45, .45);
    const mossPal = (() => {
      if (!PHOTO[0]) return null;
      const cv = document.createElement('canvas'); cv.width = 96; cv.height = 48;
      const c = cv.getContext('2d'); c.drawImage(PHOTO[0], 0, 0, 96, 48);
      const d = c.getImageData(0, 0, 96, 48).data, out = [];
      for (let q = 0; q < d.length; q += 4) out.push(new T.Color().setRGB(d[q] / 255, d[q + 1] / 255, d[q + 2] / 255, T.SRGBColorSpace));
      return out;
    })();
    const grainTex = canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
      for (let q = 0; q < 5200; q++) { const v = 90 + rnd() * 110 | 0; c.fillStyle = `rgba(${v},${v},${v},.5)`; c.beginPath(); c.arc(rnd() * w, rnd() * h, .6 + rnd() * 2.2, 0, 6.283); c.fill(); }
    }, 3, 2);
    const shingle = (base, dark, light) => canvasTex(512, 256, (c, w, h) => {
      c.fillStyle = base; c.fillRect(0, 0, w, h);
      const rows = 7, rh = h / rows;
      for (let r = 0; r < rows; r++) {
        const n = 10 + r * 3, sw = w / n, off = r % 2 ? sw / 2 : 0, y = h - (r + 1) * rh;
        for (let q = -1; q <= n; q++) {
          const x = q * sw + off, g = c.createLinearGradient(0, y, 0, y + rh);
          g.addColorStop(0, light); g.addColorStop(.75, base); g.addColorStop(1, dark);
          c.fillStyle = g; c.globalAlpha = .55 + rnd() * .45;
          c.beginPath(); c.moveTo(x + 1.5, y); c.lineTo(x + sw - 1.5, y); c.lineTo(x + sw - 1.5, y + rh * .72); c.quadraticCurveTo(x + sw / 2, y + rh * 1.12, x + 1.5, y + rh * .72); c.closePath(); c.fill();
        }
        c.globalAlpha = 1;
      }
    });
    const roofTex = shingle('#7a5239', '#3d271a', '#9a6c4c'); roofTex.colorSpace = T.SRGBColorSpace;
    const roofBump = shingle('#808080', '#202020', '#c0c0c0');
    const speck = (c, w, h, n, pal, r0, r1, al = 1) => {
      for (let q = 0; q < n; q++) { c.globalAlpha = al * (.4 + rnd() * .6); c.fillStyle = pal[(rnd() * pal.length) | 0]; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, r0 + rnd() * (r1 - r0), r0 + rnd() * (r1 - r0), rnd() * 3, 0, 6.283); c.fill(); }
      c.globalAlpha = 1;
    };
    const stoneTex = canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#e4e1d8'; c.fillRect(0, 0, w, h);
      speck(c, w, h, 2600, ['#cfcbc0', '#b9b5aa', '#f3f0e8', '#a6a399', '#8e8b82'], .5, 3, .6);
      speck(c, w, h, 240, ['#6f6c66', '#57544f'], .4, 1.4, .7);
    }, 2, 2); stoneTex.colorSpace = T.SRGBColorSpace;
    const soilDraw = bump => (c, w, h) => {
      c.fillStyle = bump ? '#606060' : '#1b1512'; c.fillRect(0, 0, w, h);
      speck(c, w, h, 9000, bump ? ['#303030', '#909090', '#b0b0b0', '#505050', '#202020'] : ['#0f0b09', '#2a211b', '#33281f', '#3d3027', '#171210', '#241c17'], .5, 2.2, .85);
      speck(c, w, h, 520, bump ? ['#d0d0d0'] : ['#7a5f42', '#6a5138', '#8a7052'], .6, 1.5, .9);   // 나무 부스러기
      speck(c, w, h, 420, bump ? ['#f0f0f0'] : ['#d9d3c5', '#c9c2b2', '#b9a98c'], .5, 1.5, .95);             // 펄라이트
    };
    const soilTex = canvasTex(1024, 256, soilDraw(false), 3, 1); soilTex.colorSpace = T.SRGBColorSpace;
    const soilBump = canvasTex(1024, 256, soilDraw(true), 3, 1);

    // 1. 자갈
    const pebG = [lump(18, .16, 2.2), lump(18, .2, 1.7), lump(18, .12, 2.8), lump(18, .24, 1.4)];
    const pebM = (gravelPhoto ? [0xffffff, 0xeeeeee, 0xdcdcdc, 0xf6f4ee, 0xffffff, 0xe6e2da] : [0xf1eee6, 0xd6d3c8, 0xb4b3aa, 0x9a9b93, 0xfaf7ef, 0xcfc6b4]).map((c, q) => {
      let t = gravelPhoto; if (t) { t = t.clone(); t.repeat.set(.1, .14); t.offset.set(.08 + q * .15, .1 + (q % 3) * .27); t.needsUpdate = true; }
      return mat(c, { roughness: .85, map: t || stoneTex, bumpMap: t || grainTex, bumpScale: t ? .6 : 1.2 });
    });
    const PEB = small ? 84 : 124;
    for (let i = 0; i < PEB; i++) {
      const a = rnd() * 6.283, r = Math.pow(rnd(), .42) * .88, s = .06 + rnd() * .065;
      const o = mesh(pebG[i % 4], pebM[i % 6]);
      o.position.set(Math.cos(a) * r, .06 + (i % 3) * .082 + rnd() * .03, Math.sin(a) * r);
      o.scale.set(s, s * (.55 + rnd() * .3), s * (.8 + rnd() * .4));
      o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      add(o, 1, i * .011 + rnd() * .15, 'drop', 1.25);
    }
    // 2. 흙 — 아래쪽이 자갈 사이로 흘러내려 자갈을 감싼다
    const soilG = new T.CylinderGeometry(1.041, 1.018, .3, 96, 8);
    {
      const sp = soilG.attributes.position;
      for (let q = 0; q < sp.count; q++) {
        const x = sp.getX(q), y = sp.getY(q), z = sp.getZ(q), an = Math.atan2(z, x), rd = Math.hypot(x, z);
        if (y > .06) {
          sp.setY(q, y + rd*(y-.06)*(.11*Math.sin(an*9)+.07*Math.cos(an*17)));
          continue;
        }
        const dk = clamp((.06 - y) / .21);
        const n = .5 + .3 * Math.sin(an * 7 + 1.3) * Math.cos(an * 3 - .4) + .2 * Math.sin(an * 12 + rd * 9) + .06 * Math.sin(an * 23 + 2);
        sp.setY(q, y - dk * dk * (.02 + .2 * clamp(n)));
      }
      soilG.computeVertexNormals();
    }
    const soil = mesh(soilG, mat(soilPhoto ? 0xd8d0c8 : 0xffffff, { roughness: 1, map: soilPhoto || soilTex, bumpMap: soilPhoto || soilBump, bumpScale: soilPhoto ? 5 : 3 }));
    soil.position.y = .49;
    const soilIt = add(soil, 2, .85, 'rise', 2.15);
    const TOP = .64;
    // ── 잎·이끼 모양을 만드는 도구 ──
    const V = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), Pp = new T.Vector3(), Tn = new T.Vector3();
    const M = new T.Matrix4(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), UP = new T.Vector3(0, 1, 0);
    const Nv = new T.Vector3();
    const baker = () => {
      const pos = [], col = [], nor = [];
      return {
        add(tp, m, c, k = 1) {
          for (const v of tp) {
            V.set(v[0], v[1], v[2]).applyMatrix4(m); pos.push(V.x, V.y, V.z);
            Nv.set(v[4], v[5], v[6]).transformDirection(m); nor.push(Nv.x, Nv.y, Nv.z);
            col.push(c.r * v[3] * k, c.g * v[3] * k, c.b * v[3] * k);
          }
        },
        geo() {
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
          g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
          g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
          return g;
        },
      };
    };
    const geoTpl = (g, shade = () => 1) => {
      const ng = g.toNonIndexed(), a = ng.attributes.position, n = ng.attributes.normal, tp = [];
      for (let k = 0; k < a.count; k++) tp.push([a.getX(k), a.getY(k), a.getZ(k), shade(a.getY(k)), n.getX(k), n.getY(k), n.getZ(k)]);
      return tp;
    };
    // +x 방향으로 뻗는 잎 한 장 (가운데 잎맥이 접힌 모양, 법선은 매끄럽게 이어진다)
    const blade = (seg, wid, bend, fold) => {
      const st = [], tp = [];
      for (let k = 0; k <= seg; k++) {
        const t = k / seg, w = wid(t), y = bend(t), sl = (bend(t + .02) - y) / .02, sh = .46 + .54 * t;
        st.push([[t, y + w * fold, -w, sh * .92, -sl, 1, fold * 1.4], [t, y, 0, sh * .7, -sl, 1, 0], [t, y + w * fold, w, sh, -sl, 1, -fold * 1.4]]);
      }
      for (let k = 0; k < seg; k++) { const a = st[k], b = st[k + 1]; tp.push(a[0], a[1], b[0], a[1], b[1], b[0], a[1], a[2], b[1], a[2], b[2], b[1]); }
      return tp;
    };
    const PINNA = blade(6, t => .15 * Math.sin(Math.PI * Math.pow(t, .7)) + .003, t => -.2 * t * t, .32);
    const GRASS = blade(8, t => .03 * (1 - t * t) + .001, t => -.42 * t * t, .5);
    const DISC = (() => {
      const tp = [], n = 20, ring = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
      for (let k = 0; k < n; k++) {
        const a = k / n * 6.283, b = (k + 1) / n * 6.283, w = 1 + Math.sin(k * 2.1) * .03;
        const pa = ring(a, .5, .035), pb = ring(b, .5, .035), qa = ring(a, w, .1), qb = ring(b, 1, .1);
        const nn = (ang, t) => [-Math.cos(ang) * t, 1, -Math.sin(ang) * t];
        tp.push([0, 0, 0, .6, 0, 1, 0], [...pb, .78, ...nn(b, .1)], [...pa, .78, ...nn(a, .1)],
          [...pa, .78, ...nn(a, .1)], [...pb, .78, ...nn(b, .1)], [...qa, 1, ...nn(a, .2)],
          [...pb, .78, ...nn(b, .1)], [...qb, .94, ...nn(b, .2)], [...qa, 1, ...nn(a, .2)]);
      }
      return tp;
    })();
    const leafMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .48, side: T.DoubleSide });
    const stemC = new T.Color(0x56602c);

    // 3. 이끼 — 작은 잎 뭉치를 수천 개 심어 보송한 결을 만든다
    // 한 포기 안에 높이와 곡률이 다른 줄기와 타원형 잎을 겹친다.
    const tuft = canvasTex(256, 128, c => {
      for (let i = 0; i < 40; i++) {
        const x = 37 + rnd()*182, h = 46 + rnd()*76, bend = (x-128)*.24 + (rnd()-.5)*31;
        const shade = .58 + rnd()*.42;
        c.strokeStyle = '#8f9960'; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(x,128); c.quadraticCurveTo(x,128-h*.55,x+bend,128-h); c.stroke();
        for (let j = 1; j <= 10; j++) {
          const t = j/10, b = Math.floor((64+184*t)*shade);
          c.fillStyle = 'rgb('+b+','+b+','+Math.floor(b*.72)+')';
          c.beginPath();
          c.ellipse(x+bend*t*t+(j%2?2:-2),128-h*t,1.2+rnd()*1.8,4+rnd()*4,(j%2?.66:-.66)+bend/h,0,Math.PI*2);
          c.fill();
        }
      }
    });
    tuft.colorSpace = T.SRGBColorSpace;
    tuft.wrapS = tuft.wrapT = T.ClampToEdgeWrapping;
    const sprigGeo = new T.BufferGeometry();
    {
      const points = [], uv = [], normals = [];
      for(let k=0;k<3;k++){
        const a=k*Math.PI/3, x=Math.cos(a), z=Math.sin(a);
        for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
          points.push((u-.5)*x*2.5, v*1.36-.18, (u-.5)*z*2.5);
          uv.push(u,v);
          normals.push(x*(u-.5),1,z*(u-.5));
        }
      }
      sprigGeo.setAttribute('position',new T.Float32BufferAttribute(points,3));
      sprigGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      sprigGeo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    }
    const mossMat = mat(0xffffff,{map:tuft,alphaTest:.34,alphaToCoverage:true,side:T.DoubleSide});
    // 교차면 앞뒤가 같은 방향으로 빛을 받도록 둔덕의 법선을 사용한다.
    mossMat.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\n normal *= faceDirection;');
    };
    const mossTint = [0x2f6420, 0x367422, 0x275418, 0x49832b, 0x356b22, 0x4a8430].map(h => new T.Color(h)), mossDry = new T.Color(0x9a8a3e);
    const baseMat = mossPhoto ? mat(0x728d54, { roughness: 1, map: mossPhoto }) : mat(0x314a1a, { roughness: 1 });
    const DENS = small ? 5500 : 10500;
    const mossMound = (r, hk, count) => {
      const g = new T.Group();
      const base = mesh(lump(32, .008, 5), baseMat); base.scale.set(r, r * hk, r); g.add(base);
      const im = new T.InstancedMesh(sprigGeo, mossMat, count); im.receiveShadow = true;
      const tint = mossTint[(rnd() * 6) | 0], col = new T.Color();
      for (let k = 0; k < count; k++) {
        const uy = rnd() * 1.04 - .04, a = rnd() * 6.283, q = Math.sqrt(Math.max(0, 1 - uy * uy));
        X.set(Math.cos(a) * q, uy, Math.sin(a) * q);
        Pp.set(X.x * r, X.y * r * hk, X.z * r);
        Y.set(X.x / r, X.y / (r * hk), X.z / r).normalize();
        Q.setFromUnitVectors(UP, Y).multiply(Q2.setFromAxisAngle(UP, rnd() * 6.283));
        const patch = Math.sin(Pp.x*31 + Math.sin(Pp.z*27))*Math.cos(Pp.z*18);
        const sc = (.016 + rnd() * .01 + patch*.004) * (small ? 1.32 : 1);
        M.compose(Pp, Q, Z.set(sc * 1.25, sc * (.7 + rnd() * .5), sc * 1.25)); im.setMatrixAt(k, M);
        if (mossPal) col.copy(mossPal[(rnd() * mossPal.length) | 0]).lerp(tint, .6).multiplyScalar(.85 + rnd() * .6);
        else col.copy(tint).lerp(mossTint[(rnd() * 6) | 0], rnd() * .75).multiplyScalar(.62 + rnd() * .62);
        if (rnd() < .05) col.lerp(mossDry, .5 + rnd() * .4);
        im.setColorAt(k, col.multiplyScalar(1.17 + patch*.49));
      }
      g.add(im);
      return g;
    };
    const carries = [];
    const carpet = mossMound(1.005, .095, small ? 6200 : 12000);
    carpet.position.y = TOP - .012;
    add(carpet, 3, 0, 'pop', 1.4);
    const CARPET = TOP + .082;
    [[.34, -.42, .34], [0, -.62, .28], [-.6, .08, .26], [.6, .08, .27], [-.4, .48, .22], [.5, .48, .2], [-.3, -.62, .24], [.7, -.22, .16], [-.08, -.3, .17], [.3, .28, .13]].forEach(([x, z, r], k) => {
      const hk = .42 + rnd() * .16, o = mossMound(r, hk, Math.round(DENS * r * r) + 160);
      o.position.set(x, TOP + .02, z);
      const ci = [0, 2, 3].indexOf(k);
      if (ci < 0) { add(o, 3, .2 + k * .22, 'pop', 1.4); return; }
      const it = add(o, 3, 1 + ci * 1.72, 'carry', 1.7);      // 집게로 집어 넣는 이끼
      it.tx = x; it.ty = TOP + .02; it.tz = z; it.r = r; it.gy = r * hk * .5; it.ry = rnd() * 6.283;
      carries.push(it);
    });

    // 4. 식물 · 토끼의 집
    const fern = (L, fronds, hex, spread, px, pz) => {
      const b = baker(), c = new T.Color(hex);
      for (let f = 0; f < fronds; f++) {
        const l = L * (.68 + rnd() * .42), ry = f / fronds * 6.283 + rnd() * .6;
        let sp = spread * (.55 + rnd() * .75);
        while (sp > .12 && Math.hypot(px + Math.cos(ry) * .95 * l * sp, pz - Math.sin(ry) * .95 * l * sp) > .86) sp *= .85;   // 유리 밖으로 나가지 않게
        const curve = new T.CatmullRomCurve3([new T.Vector3(0, 0, 0), new T.Vector3(.1 * l * sp, .42 * l, 0), new T.Vector3(.34 * l * sp, .78 * l, 0), new T.Vector3(.66 * l * sp, .9 * l, 0), new T.Vector3(.95 * l * sp, .8 * l, 0)]);
        const R = new T.Matrix4().makeRotationY(ry);
        b.add(geoTpl(new T.TubeGeometry(curve, 10, .005 + .004 * l, 4)), R, stemC, .9);
        const n = Math.round(15 + l * 14);
        for (let k = 0; k < n; k++) {
          const t = .13 + k / n * .87;
          curve.getPoint(t, Pp); curve.getTangent(t, Tn);
          const len = l * .27 * (1 - Math.pow(t, 1.5) * .9) * smooth(.1, .32, t) + .012;
          Y.set(-Tn.y, Tn.x, 0);
          for (const side of [-1, 1]) {
            X.set(0, 0, side).multiplyScalar(.93).addScaledVector(Tn, .36).normalize();
            Z.crossVectors(X, Y).normalize();
            M.makeBasis(X.multiplyScalar(len), V.copy(Y).multiplyScalar(len), Z.multiplyScalar(len)).setPosition(Pp).premultiply(R);
            b.add(PINNA, M, c, .78 + rnd() * .34);
          }
        }
      }
      return mesh(b.geo(), leafMat);
    };
    const pilea = (h, n, hex) => {
      const b = baker(), c = new T.Color(hex), I = new T.Matrix4();
      for (let k = 0; k < n; k++) {
        const a = k * 2.4 + rnd(), out = (.15 + rnd() * .5) * h, y = h * (.35 + rnd() * .65), sc = h * (.1 + rnd() * .07);
        const tip = new T.Vector3(Math.cos(a) * out, y, Math.sin(a) * out);
        b.add(geoTpl(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0, 0, 0), new T.Vector3(tip.x * .25, y * .6, tip.z * .25), tip]), 6, .005, 4)), I, stemC, .9);
        Q.setFromUnitVectors(UP, X.set(Math.cos(a) * .55, .8, Math.sin(a) * .55).normalize());
        b.add(DISC, new T.Matrix4().compose(tip, Q, new T.Vector3(sc, sc, sc)), c, .8 + rnd() * .3);
      }
      return mesh(b.geo(), leafMat);
    };
    const grass = (h, n, hex) => {
      const b = baker(), c = new T.Color(hex);
      for (let k = 0; k < n; k++) {
        const l = h * (.5 + rnd() * .6);
        const m = new T.Matrix4().makeRotationY(rnd() * 6.283).multiply(new T.Matrix4().makeRotationZ(1.571 - (.12 + rnd() * .7))).multiply(new T.Matrix4().makeScale(l, l, l));
        m.setPosition((rnd() - .5) * .03, 0, (rnd() - .5) * .03);
        b.add(GRASS, m, c, .72 + rnd() * .45);
      }
      return mesh(b.geo(), leafMat);
    };
    const SPH = new T.SphereGeometry(1, 20, 14);
    const ball = (m, sx, sy, sz, x, y, z) => { const o = mesh(SPH, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); return o; };
    const shroom = sc => {
      const g = new T.Group();
      const st = mesh(new T.CylinderGeometry(.018, .026, .14, 10), mat(0xe9e0cc)); st.position.y = .07;
      const cp = mesh(new T.SphereGeometry(.07, 18, 10, 0, 6.283, 0, 1.571), mat(0xa9774c, { roughness: .6, bumpMap: grainTex, bumpScale: 1.2 })); cp.position.y = .125; cp.scale.y = .7;
      g.add(st, cp); g.scale.setScalar(sc);
      return g;
    };
    const rockM = mat(0xa3a5a6, { roughness: 1, map: stoneTex, bumpMap: grainTex, bumpScale: 5 });
    const rock = new T.Group();
    [[0, 0, .15, .36, .11, .1], [.13, .04, .1, .2, .09, -.2], [-.11, .05, .08, .13, .08, .25]].forEach(([x, z, sx, sy, sz, rz]) => { const o = mesh(lump(16, .3, 2.4), rockM); o.position.set(x, sy * .55, z); o.scale.set(sx, sy, sz); o.rotation.set(0, rnd() * 3, rz); rock.add(o); });

    // 토끼가 사는 작은 집
    const glowM = new T.MeshBasicMaterial({ color: 0xffd58a });
    const woodM = mat(0x4a3323, { roughness: .9 });
    const house = new T.Group();
    const wall = mesh(new T.CylinderGeometry(.095, .11, .2, 28), mat(0xe6dac2, { roughness: .95, bumpMap: grainTex, bumpScale: 1.6 })); wall.position.y = .1;
    const roof = mesh(new T.LatheGeometry([[0, -.012], [.165, -.012], [.19, .004], [.172, .035], [.115, .105], [.05, .172], [0, .2]].map(([r, y]) => new T.Vector2(r, y)), 32), mat(0xffffff, { map: roofTex, bumpMap: roofBump, bumpScale: 3, roughness: .9, side: T.DoubleSide }));
    roof.position.y = .19;
    const door = mesh(new T.BoxGeometry(.052, .09, .014), woodM); door.position.set(0, .045, .104);
    const arch = mesh(new T.CylinderGeometry(.026, .026, .014, 16, 1, false, 0, Math.PI), woodM); arch.rotation.set(Math.PI / 2, 0, Math.PI / 2); arch.position.set(0, .09, .104);
    const knob = ball(mat(0xd9b46a, { roughness: .3, metalness: .6 }), .005, .005, .005, .015, .048, .113);
    const win = new T.Group(); win.rotation.y = .72;
    const pane = ball(glowM, .021, .021, .005, 0, .125, .1);
    const wframe = mesh(new T.TorusGeometry(.022, .004, 8, 24), woodM); wframe.position.set(0, .125, .102);
    win.add(pane, wframe);
    const chim = mesh(new T.CylinderGeometry(.013, .013, .08, 10), mat(0x8a7a66)); chim.position.set(-.075, .31, -.02);
    const winLight = new T.PointLight(0xffb455, .055, .8, 2); winLight.position.set(.1, .13, .15);
    house.add(wall, roof, door, arch, knob, win, chim, winLight);
    const lantern = new T.Group();
    const post = mesh(new T.CylinderGeometry(.004, .005, .15, 6), woodM); post.position.y = .075;
    lantern.add(post, ball(glowM, .012, .014, .012, 0, .16, 0), ball(woodM, .015, .004, .015, 0, .176, 0));
    const carrots = new T.Group();
    [[0, 0], [.045, .02], [.02, .05]].forEach(([x, z]) => {
      const c = mesh(new T.ConeGeometry(.012, .05, 8), mat(0xd9772f, { roughness: .7 })); c.rotation.x = Math.PI; c.position.set(x, .003, z);
      const top = grass(.07, 7, 0x5f9a3a); top.position.set(x, .022, z);
      carrots.add(c, top);
    });
    const pathM = mat(0xf4f2ec, { roughness: .9, bumpMap: grainTex, bumpScale: 2 });
    const PATHN = 150, gpath = new T.InstancedMesh(lump(8, .28, 2.1), pathM, PATHN); gpath.castShadow = gpath.receiveShadow = true;
    for (let q = 0; q < PATHN; q++) {
      const t = rnd(), z = lerp(.86, .34, t), x = .34 + Math.sin(t * 2.6) * .1 + (rnd() - .5) * (.17 - t * .06), sc = .014 + rnd() * .016;
      M.compose(Pp.set(x, rnd() * .012, z), Q.setFromAxisAngle(UP, rnd() * 6.283), Z.set(sc, sc * (.6 + rnd() * .4), sc * (.8 + rnd() * .5)));
      gpath.setMatrixAt(q, M);
    }
    const stepM = mat(0x9a9892, { roughness: .9, map: stoneTex, bumpMap: grainTex, bumpScale: 2 });
    const stones = new T.Group();
    [[-.3, -.08], [-.2, .03], [-.08, .13], [.05, .2], [.18, .22]].forEach(([x, z], k) => {
      const o = mesh(pebG[k % 3], stepM); o.position.set(x, .022, z); o.scale.set(.042, .01, .034); o.rotation.y = rnd() * 3; stones.add(o);
    });

    // ── 토끼 미니어처: 거리 함수로 한 덩어리를 빚어 매끈한 레진 인형처럼 만든다 ──
    const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => (Math.hypot((x - cx) / rx, (y - cy) / ry, (z - cz) / rz) - 1) * Math.min(rx, ry, rz);
    const capsule = (x, y, z, ax, ay, az, bx, by, bz, r) => {
      const px = x - ax, py = y - ay, pz = z - az, ux = bx - ax, uy = by - ay, uz = bz - az;
      const hh = clamp((px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz));
      return Math.hypot(px - ux * hh, py - uy * hh, pz - uz * hh) - r;
    };
    const smin = (a, b, k) => { const hh = clamp(.5 + .5 * (b - a) / k); return lerp(b, a, hh) - k * hh * (1 - hh); };
    const bunny = (hx, hy, hz) => (x, y, z) => {
      const ax = Math.abs(x);
      let d = ell(x, y, z, 0, .08, 0, .058, .08, .054);                       // 몸
      d = smin(d, ell(x, y, z, 0, .05, .006, .068, .05, .064), .022);           // 통통한 아랫배
      d = smin(d, ell(x, y, z, 0, .17, .012, .05, .046, .049), .02);            // 머리
      d = smin(d, ell(x, y, z, 0, .156, .046, .03, .024, .025), .014);          // 주둥이
      d = smin(d, ell(ax, y, z, .033, .158, .03, .022, .02, .023), .014);       // 볼
      d = smin(d, capsule(ax, y, (z + .004) * 1.7, .02, .2, 0, .034, .262, -.02, .0165) * .62, .012);   // 귀 (앞뒤로 납작)
      d = smin(d, capsule(ax, y, z, .05, .125, .016, hx, hy, hz, .0135), .013);     // 팔
      d = smin(d, ell(ax, y, z, .036, .014, .03, .022, .014, .038), .011);      // 발
      d = smin(d, ell(x, y, z, 0, .046, -.058, .022, .022, .022), .011);        // 꼬리
      return d;
    };
    const sculpt = (sdf, b0, b1, h) => {
      const nx = Math.ceil((b1[0] - b0[0]) / h) + 1, ny = Math.ceil((b1[1] - b0[1]) / h) + 1, nz = Math.ceil((b1[2] - b0[2]) / h) + 1;
      const at = (a, b, c) => a + nx * (b + ny * c), val = new Float32Array(nx * ny * nz);
      for (let c = 0; c < nz; c++) for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++) val[at(a, b, c)] = sdf(b0[0] + a * h, b0[1] + b * h, b0[2] + c * h);
      const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], cv = new Float32Array(8);
      const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
      const ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
      for (let c = 0; c < nz - 1; c++) for (let b = 0; b < ny - 1; b++) for (let a = 0; a < nx - 1; a++) {
        let m = 0;
        for (let q = 0; q < 8; q++) { cv[q] = val[at(a + C[q][0], b + C[q][1], c + C[q][2])]; if (cv[q] < 0) m |= 1 << q; }
        if (m === 0 || m === 255) continue;
        let sx = 0, sy = 0, sz = 0, cnt = 0;
        for (const [u, w] of ED) if ((cv[u] < 0) !== (cv[w] < 0)) {
          const t = cv[u] / (cv[u] - cv[w]);
          sx += C[u][0] + (C[w][0] - C[u][0]) * t; sy += C[u][1] + (C[w][1] - C[u][1]) * t; sz += C[u][2] + (C[w][2] - C[u][2]) * t; cnt++;
        }
        vid[at(a, b, c)] = pos.length / 3;
        pos.push(b0[0] + (a + sx / cnt) * h, b0[1] + (b + sy / cnt) * h, b0[2] + (c + sz / cnt) * h);
      }
      const ind = [], st = [1, nx, nx * ny];
      for (let c = 1; c < nz - 1; c++) for (let b = 1; b < ny - 1; b++) for (let a = 1; a < nx - 1; a++) {
        const pI = at(a, b, c), v0 = val[pI];
        for (let ax = 0; ax < 3; ax++) {
          if ((v0 < 0) === (val[pI + st[ax]] < 0)) continue;
          const sb = st[(ax + 1) % 3], sc = st[(ax + 2) % 3];
          const q0 = vid[pI], q1 = vid[pI - sb], q2 = vid[pI - sb - sc], q3 = vid[pI - sc];
          if (q0 < 0 || q1 < 0 || q2 < 0 || q3 < 0) continue;
          if (v0 < 0) ind.push(q0, q1, q2, q0, q2, q3); else ind.push(q0, q2, q1, q0, q3, q2);
        }
      }
      const nor = new Float32Array(pos.length), ep = h * .6;
      for (let q = 0; q < pos.length; q += 3) {
        const x = pos[q], y = pos[q + 1], z = pos[q + 2];
        const gx = sdf(x + ep, y, z) - sdf(x - ep, y, z), gy = sdf(x, y + ep, z) - sdf(x, y - ep, z), gz = sdf(x, y, z + ep) - sdf(x, y, z - ep), gl = Math.hypot(gx, gy, gz) || 1;
        nor[q] = gx / gl; nor[q + 1] = gy / gl; nor[q + 2] = gz / gl;
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.BufferAttribute(nor, 3));
      g.setIndex(ind);
      return g;
    };
    const surf = (sdf, ox, oy, oz, dx, dy, dz) => {      // 바깥에서 중심 쪽으로 걸어 들어가 표면 위치를 찾는다
      const l = Math.hypot(dx, dy, dz); let t = .1;
      for (let q = 0; q < 30; q++) t -= sdf(ox + dx / l * t, oy + dy / l * t, oz + dz / l * t) * .8;
      return new T.Vector3(ox + dx / l * t, oy + dy / l * t, oz + dz / l * t);
    };
    const eyeM = new T.MeshStandardMaterial({ color: 0x15120f, roughness: .12 }), noseM = mat(0xe3a59b, { roughness: .6 });
    const figure = (hx, hy, hz) => {
      const sdf = bunny(hx, hy, hz), geo = sculpt(sdf, [-.1, -.006, -.095], [.1, .29, .105], small ? .0058 : .0042);
      const p = geo.attributes.position, n = geo.attributes.normal, mask = new Float32Array(p.count);
      for (let q = 0; q < p.count; q++) {
        const y = p.getY(q), ex = lerp(.02, .034, clamp((y - .2) / .062));
        mask[q] = smooth(.3, .6, n.getZ(q)) * (1 - smooth(.006, .0105, Math.abs(Math.abs(p.getX(q)) - ex))) * smooth(.203, .216, y) * (1 - smooth(.258, .27, y));
      }
      const eyes = [surf(sdf, 0, .17, .012, .6, .12, .8), surf(sdf, 0, .17, .012, -.6, .12, .8)], nose = surf(sdf, 0, .16, .03, 0, -.02, 1);
      return (bodyHex, earHex) => {
        const g = geo.clone(), body = new T.Color(bodyHex), ear = new T.Color(earHex), col = new Float32Array(p.count * 3), c = new T.Color();
        for (let q = 0; q < p.count; q++) { c.copy(body).lerp(ear, mask[q]); col[q * 3] = c.r; col[q * 3 + 1] = c.g; col[q * 3 + 2] = c.b; }
        g.setAttribute('color', new T.BufferAttribute(col, 3));
        const grp = new T.Group();
        grp.add(mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 })));
        for (const ePos of eyes) { const o = mesh(SPH, eyeM); o.scale.setScalar(.0058); o.position.copy(ePos); grp.add(o); }
        const no = mesh(SPH, noseM); no.scale.set(.0062, .0046, .004); no.position.copy(nose); grp.add(no);
        return grp;
      };
    };
    const standing = figure(.022, .134, .08), sitting = figure(.017, .104, .068);

    // 떡방아 찧는 토끼들
    const poundSet = new T.Group(); poundSet.scale.setScalar(.8);
    const mortar = mesh(new T.LatheGeometry([[0, .046], [.036, .05], [.05, .076], [.062, .076], [.06, .05], [.05, .012], [.042, 0], [0, 0]].map(([r, y]) => new T.Vector2(r, y)), 32), mat(0x857b6d, { roughness: .95, side: T.DoubleSide, bumpMap: grainTex, bumpScale: 2 }));
    const mochi = ball(mat(0xf7f4ee, { roughness: .6 }), .037, .024, .037, 0, .058, 0);
    const pounder = new T.Group(), pounderIn = standing(0xf5f2ec, 0xd8b98c);
    pounder.add(pounderIn); pounder.position.set(.175, 0, 0); pounder.rotation.y = -Math.PI / 2;
    const malletPivot = new T.Group(); malletPivot.position.set(0, .134, .078);
    const mHandle = mesh(new T.CylinderGeometry(.0055, .0055, .11, 8), mat(0x9a7a55, { roughness: .8 })); mHandle.rotation.x = Math.PI / 2; mHandle.position.z = .04;
    const mHead = mesh(new T.CylinderGeometry(.021, .021, .05, 20), mat(0x5c4636, { roughness: .85 })); mHead.position.z = .095;
    malletPivot.add(mHandle, mHead); pounderIn.add(malletPivot);
    const helper = new T.Group(), helperIn = sitting(0xf2cdc7, 0xdba99c);
    helper.add(helperIn); helper.position.set(-.15, 0, .01); helper.rotation.y = Math.PI / 2;
    poundSet.add(mortar, mochi, pounder, helper);
    // 집 앞에 앉은 아기 토끼
    const kid = sitting(0xf1e0aa, 0xd9b77a); kid.scale.setScalar(.6); kid.rotation.y = .7;
    // 디딤돌 위를 오가는 토끼
    const rabbitWrap = new T.Group(), rabbit = new T.Group(), rb = sitting(0xf5f2ec, 0xd8b98c);
    rabbitWrap.add(rabbit); rabbit.add(rb); rabbit.scale.setScalar(.7);
    const WAY = [[-.24, .04], [-.12, .1], [-.02, .1]];
    const rab = { i: 0, t: 0, hop: false, idle: 1.5, fx: 0, fz: 0, ang: .6 };
    rabbit.position.set(WAY[0][0], CARPET, WAY[0][1]);
    const rabbitTick = (dt, e) => {
      const p = rabbit.position;
      rab.t += dt;
      let want = rab.ang;
      if (rab.hop) {
        const to = WAY[rab.i], u = clamp(rab.t / 2.1), us = u * u * (3 - 2 * u);
        p.x = lerp(rab.fx, to[0], us); p.z = lerp(rab.fz, to[1], us);
        const hgt = Math.pow(Math.sin(u * 3 * Math.PI), 2);
        p.y = CARPET + hgt * .024;
        rb.rotation.x = -hgt * .07;
        want = Math.atan2(to[0] - rab.fx, to[1] - rab.fz);
        if (u >= 1) { rab.hop = false; rab.t = 0; rab.idle = 2.2 + Math.random() * 3; }
      } else {
        p.y = CARPET; rb.rotation.x = Math.sin(time * 1.1) * .03;
        if (e > .7) want = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);   // 병 속에 들어오면 이쪽을 바라본다
        if (rab.t > rab.idle && step >= 4) { rab.hop = true; rab.t = 0; rab.fx = p.x; rab.fz = p.z; rab.i = (rab.i + 1) % WAY.length; }
      }
      let da = want - rab.ang; da = Math.atan2(Math.sin(da), Math.cos(da));
      rab.ang += da * Math.min(1, dt * 2.5);
      rabbit.rotation.y = rab.ang;
      // 떡방아
      const beat = (time % 3.6)/3.6;
      const swing = smooth(.12,.61,beat)-smooth(.61,.81,beat);
      const c = 2*swing-1, hit = smooth(.75,.81,beat)*(1-smooth(.81,.91,beat));
      malletPivot.rotation.x = -.405 - .875 * c;
      pounderIn.rotation.x = .05 - .07 * c;
      mochi.scale.y = .024 * (1 - .28 * hit);
      helperIn.rotation.x = .025 + .17 * smooth(.82,.98,beat) + .17*(1-smooth(.04,.3,beat));
      kid.rotation.z = Math.sin(time * .8) * .05;
    };

    const plants = [
      [fern(.98, 9, 0x3d7a34, .9, -.08, -.6), -.08, -.6, .69], [fern(.81, 7, 0x4c8a3a, 1.05, .44, -.52), .44, -.52, .69], [fern(.5, 7, 0x356b30, 1.2, -.66, -.14), -.66, -.14, .69],
      [fern(.4, 6, 0x5a9440, 1.3, .68, .14), .68, .14, .69], [fern(.32, 6, 0x4c8a3a, 1.4, -.6, .36), -.6, .36, .69],
      [pilea(.67, 18, 0x5f9a48), .2, -.46, .7], [pilea(.53, 15, 0x6ea650), -.56, -.56, .7],
      [pilea(.29, 12, 0x719f39), .56, .4, .7], [pilea(.24, 9, 0x769741), -.42, .5, .7], [grass(.3, 20, 0x5f8f36), .06, -.4, .7], [grass(.16, 16, 0x7aa844), .7, -.3, .7],
      [rock, .5, -.34, CARPET - .02], [shroom(1), .46, .26, CARPET], [shroom(.7), .52, .33, CARPET], [shroom(.6), -.6, .14, CARPET],
      [house, -.4, -.26, CARPET - .005], [stones, 0, 0, CARPET], [gpath, 0, 0, CARPET + .004], [lantern, -.16, -.2, CARPET], [carrots, .44, .12, CARPET], [rabbitWrap, 0, 0, 0],
      [poundSet, .17, -.04, CARPET], [kid, -.27, -.09, CARPET],
    ];
    house.rotation.y = .35;
    plants.forEach(([o, x, z, y], k) => {
      o.position.set(x, y, z);
      if (k > 4 && k < 11) o.rotation.y = rnd() * 6.283;
      add(o, 4, k * .09, 'pop', 1.6);
    });
    // 5. 뚜껑 · 조명
    const lid = new T.Group();
    const corkTex = canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#c69a66'; c.fillRect(0, 0, w, h);
      speck(c, w, h, 3800, ['#b3854f', '#d6ae7c', '#a17443', '#e0bd8e', '#8c6238'], .6, 2.6, .7);
    }, 6, 1); corkTex.colorSpace = T.SRGBColorSpace;
    const corkM = mat(0xffffff, { roughness: 1, map: corkTex, bumpMap: corkTex, bumpScale: .32 });
    lid.add(mesh(new T.CylinderGeometry(.9, .84, .17, 64), corkM));
    const plug = mesh(new T.CylinderGeometry(.735, .71, .16, 48), corkM); plug.position.y = -.15; lid.add(plug);
    const lens = mesh(new T.CylinderGeometry(.2, .2, .02, 32), new T.MeshStandardMaterial({ color: 0xe9ecec, metalness: .6, roughness: .25 })); lens.position.y = .09; lid.add(lens);
    lid.position.y = 2.375;
    add(lid, 5, .05, 'seal', 1.55, scene);
    const ledIt = add(new T.Object3D(), 5, 1.46, 'led', 1.85, scene);
    const emitter = mesh(new T.CylinderGeometry(.22,.215,.025,48),mat(0xffefd2,{emissive:0xffd190}));
    emitter.position.y = -.24;
    emitter.castShadow = false;
    lid.add(emitter);
    // 확산판 주변의 잔광. 표면 조도와 그림자는 위의 스폿 조명이 담당한다.
    const falloff = canvasTex(256,256,c=>{
      const g = c.createRadialGradient(128,128,0,128,128,128);
      for(const [t,a] of [[0,1],[.17,.66],[.45,.18],[.72,.045],[1,0]])
        g.addColorStop(t,'rgba(255,255,255,'+a+')');
      c.fillStyle=g; c.fillRect(0,0,256,256);
    });
    const glow = new T.Sprite(new T.SpriteMaterial({map:falloff,color:0xffcd83,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    glow.position.y = -.33;
    lid.add(glow);
    const ground = new T.Mesh(new T.PlaneGeometry(8,6),new T.MeshBasicMaterial({
      map:falloff,color:0x382918,transparent:true,depthWrite:false
    }));
    ground.rotation.x = -Math.PI/2;
    ground.position.set(.18,-.197,0);
    scene.add(ground);

    // 흙을 뿌리는 스쿱과 흙 알갱이
    const scoop = new T.Group();
    const bowl = mesh(new T.SphereGeometry(1, 20, 12, 0, 6.283, 1.571, 1.571), new T.MeshStandardMaterial({ color: 0xc9ccc8, metalness: .9, roughness: .3, side: T.DoubleSide }));
    bowl.scale.set(.2, .1, .13);
    const sHandle = mesh(new T.CylinderGeometry(.018, .022, .34, 10), mat(0x8a6a47, { roughness: .8 })); sHandle.rotation.z = Math.PI / 2; sHandle.position.x = .34;
    const sSoil = ball(mat(0x33251b, { roughness: 1 }), .17, .05, .11, 0, -.01, 0);
    scoop.add(bowl, sHandle, sSoil); scoop.visible = false; scene.add(scoop);
    const GN = small ? 150 : 300, grains = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), mat(0x3a2a1e, { roughness: 1 }), GN);
    grains.frustumCulled = false; grains.castShadow = true; scene.add(grains);
    const gs = Array.from({ length: GN }, () => ({ o: rnd(), a: rnd() * 6.283, r: Math.sqrt(rnd()) * .82, s: .012 + rnd() * .016, sp: .45 + rnd() * .14 }));
    // 이끼를 집어 넣는 핀셋
    const tweez = new T.Group(), steel = new T.MeshStandardMaterial({ color: 0xd4d7d6, metalness: 1, roughness: .22 });
    const mkArm = () => { const g = new T.Group(); g.position.y = 1.5; const a = mesh(new T.BoxGeometry(.014, 1.5, .034), steel); a.position.y = -.75; g.add(a); return g; };
    const armL = mkArm(), armR = mkArm();
    const tJoint = mesh(new T.BoxGeometry(.03, .1, .036), steel); tJoint.position.y = 1.5;
    tweez.add(armL, armR, tJoint); tweez.visible = false; world.add(tweez);
    const toolTick = () => {
      // 흙: 스쿱이 기울면서 알갱이가 떨어져 쌓인다
      const top = .34 + .3 * soil.scale.y;
      const sv = soilIt.rev ? 0 : clamp(soilIt.clock / (soilIt.delay + soilIt.dur));
      scoop.visible = sv > 0 && sv < 1;
      if (scoop.visible) {
        const inOutK = smooth(0, .14, sv) * (1 - smooth(.88, 1, sv));
        scoop.position.set(.24 + (1 - inOutK) * .5, 2.68 + (1 - inOutK) * 1.3, 0);
        scoop.rotation.z = smooth(.1, .3, sv) * .85 * (1 - smooth(.82, .95, sv));
        sSoil.scale.y = .05 * (1 - smooth(.2, .85, sv) * .85);
      }
      grains.visible = sv > .13 && sv < 1;
      if (grains.visible) {
        for (let q = 0; q < GN; q++) {
          const g = gs[q], elapsed = soilIt.clock - .4 - g.o*g.sp;
          const t = Math.max(0,elapsed/g.sp % 1);
          const active = elapsed >= 0 && soilIt.clock - t*g.sp < 2.39;
          Pp.set(lerp(.1 + Math.cos(g.a)*.06,Math.cos(g.a)*g.r,t*t),
            lerp(2.55,top,t*t),lerp(Math.sin(g.a)*.05,Math.sin(g.a)*g.r,t*t));
          M.compose(Pp,Q.identity(),Z.setScalar(active ? g.s*.72 : 0));
          grains.setMatrixAt(q,M);
        }
        grains.instanceMatrix.needsUpdate = true;
      }
      // 핀셋: 지금 옮기는 이끼를 따라가고, 내려놓은 뒤 벌리고 빠져나간다
      let act = null;
      for (const it of carries) if (!it.rev && it.v > 0 && it.v < 1) act = it;
      tweez.visible = !!act;
      if (act) {
        const o = act.o.position, grip = Math.asin(clamp(act.r * .85 / 1.5));
        tweez.position.set(o.x, o.y + act.gy + smooth(.76, 1, act.v) * 3, o.z);
        tweez.rotation.set(0, act.ry, .015);
        const open = grip + smooth(.66, .76, act.v) * .05;
        armL.rotation.z = open; armR.rotation.z = -open;
      }
    };

    // 유리병
    const prof = [[0, 0], [.93, 0], [1, .05], [1.05, .3], [1.07, .6], [1.05, .92], [1.026, 1.31], [1,1.61], [.97,1.8], [.925,1.96], [.85,2.08], [.785,2.15], [.76,2.2], [.76,2.25], [.785,2.28]].map(([r, y]) => new T.Vector2(r, y));
    const glass = new T.Mesh(new T.LatheGeometry(prof, 72), new T.MeshPhysicalMaterial({
      color: 0xffffff, roughness: .075, depthWrite: false, transparent:true, metalness:1, ior: 1.3,
      specularIntensity: 1, envMapIntensity: .72, side: T.FrontSide,
    }));
    // 정면에서는 잎이 또렷하고 곡면의 가장자리에서만 반사가 강해진다.
    glass.material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',`
        float edge = pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.);
        diffuseColor.a *= min(.82, .035 + edge*.72 + .026*length(outgoingLight));
        #include <opaque_fragment>
      `);
    };
    glass.renderOrder = 5;
    scene.add(glass);
    const rim = new T.Mesh(new T.TorusGeometry(.745, .022, 10, 64), glass.material);
    rim.rotation.x = Math.PI / 2; rim.position.y = 2.27; rim.scale.setScalar(1.025); scene.add(rim);
    // 나무 받침
    const woodTex = canvasTex(512, 256, (c, w, h) => {
      c.fillStyle = '#d9bd94'; c.fillRect(0, 0, w, h);
      speck(c, w, h, 5000, ['#cfae82', '#e4cba6', '#c39f72', '#ecd6b4'], .4, 1.6, .5);
      for(let i=0;i<480;i++){
        c.strokeStyle = i%8 ? '#74431d' : '#fff7dc';
        c.globalAlpha = .04+rnd()*.21;
        c.lineWidth = .3+rnd()*1.6;
        c.beginPath();
        for(let x=0;x<=w;x+=2){
          const a=x/w*Math.PI*2;
          c.lineTo(x,i-115+47*Math.sin(a*2+i*.006)+16*Math.sin(a*3+i*.012)+rnd()*2);
        }
        c.stroke();
      }
      c.globalAlpha = 1;
    }, 4, 1); woodTex.colorSpace = T.SRGBColorSpace;
    const baseM = mat(0xffffff, { roughness: .8, map: woodTex, bumpMap: woodTex, bumpScale: .18 });
    const stand = mesh(new T.LatheGeometry([[0,-.19],[1.03,-.19],[1.07,-.18],[1.08,-.15],[1.08,.25],[1.07,.266],[1.04,.27],[1.02,.02], [0, .0]].map(([r, y]) => new T.Vector2(r, y)), 72), baseM);
    stand.position.y = -.005; scene.add(stand);

    // 병 속 반딧불
    const N = 54, fp = new Float32Array(N * 3), fseed = [];
    for (let i = 0; i < N; i++) {
      const a = rnd() * 6.283, r = Math.sqrt(rnd()) * .85;
      fp.set([Math.cos(a) * r, .75 + rnd() * .85, Math.sin(a) * r], i * 3);
      fseed.push(rnd() * 6.283);
    }
    const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(fp, 3));
    const dot = document.createElement('canvas'); dot.width = dot.height = 64;
    const dc = dot.getContext('2d'), gr = dc.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    dc.fillStyle = gr; dc.fillRect(0, 0, 64, 64);
    const flies = new T.Points(fg, new T.PointsMaterial({ map: new T.CanvasTexture(dot), color: 0xffe2a0, size: .022, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }));
    scene.add(flies);

    // 단계
    const DUR = [.9, 2.3, 3.4, 6.3, 3.75, 9];
    let step = 0, stepClock = 0, hold = 0;
    const go = n => {
      step = n; stepClock = 0;
      // 직접 이동 시 이전 단계는 즉시 완료하고 선택한 작업만 재생한다.
      for (const it of items) {
        it.clock = it.s < n ? it.delay + it.dur : 0;
        if (it.s >= n) it.v = 0;
      }
      chips.forEach((c, i) => { c.setAttribute('aria-pressed', i + 1 === n); c.classList.toggle('done', i + 1 < n); });
      if (n) {
        cap.innerHTML = `<b>0${n}</b><span>${CAPS[n]}</span>`;
        cap.classList.remove('tick'); void cap.offsetWidth; cap.classList.add('tick');
      }
    };
    chips.forEach(c => c.addEventListener('click', () => { go(+c.dataset.n); hold = DUR[step]+1; }));

    const apply = (it, v) => {
      const o = it.o;
      if (it.kind === 'led') return;
      o.visible = v > 0;
      if (it.kind === 'carry') {
        if (it.rev) { o.position.set(it.tx, it.ty, it.tz); o.scale.setScalar(Math.max(.0001, v)); return; }
        const u = inOut(clamp(v / .68)), hz = smooth(.35, .85, u);
        o.scale.setScalar(1);
        o.position.set(lerp(it.tx * .2, it.tx, hz), lerp(3.4, it.ty, u), lerp(it.tz * .2, it.tz, hz));
        return;
      }
      if (it.kind === 'seal') o.position.y = it.y + (1-smooth(0,1,v))*2.1;
      else if (it.kind === 'drop') {
        const t = Math.min(1,v*1.7);
        o.position.y = it.y + (1-t*t)*3.6;
        o.position.x = it.x * (.64+.36*t*t);
        o.position.z = it.z * (.64+.36*t*t);
      }
      else if (it.kind === 'rise') { const s = Math.max(.001, smooth(0,1,v)); o.scale.set(smooth(0,.42,v),s,smooth(0,.42,v)); o.position.y = .34 + .15 * s; }
      else { o.scale.copy(it.sc).multiplyScalar(Math.max(.0001, inOut(v))); }
    };

    // 카메라
    const S = new T.Vector3(), E = new T.Vector3(.2, .9, .62), Ts = new T.Vector3(0, 1.02, 0), Te = new T.Vector3(-.2, .84, -.9);
    const pos = new T.Vector3(), tgt = new T.Vector3();
    let W = 1, H = 1, wide = true, aimX = 0, aimY = 0, mx = 0, my = 0, d = 0, dT = 0;
    const resize = () => {
      W = pin.clientWidth; H = pin.clientHeight; wide = W > 980;
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      const dist = wide ? Math.max(8.15, 5.2/camera.aspect) : Math.max(12.4, 5.1/camera.aspect);
      S.set(0, 2.32, dist);
      if (wide) { E.set(.12, .926, .68); Te.set(-.27, .78, -.9); } else { E.set(.12, .99, .96); Te.set(.16, .6, -.3); }   // 세로 화면에서는 토끼가 가운데 오도록
    };
    resize();
    addEventListener('resize', resize);
    pin.addEventListener('pointermove', e => { if (!reduce && e.pointerType === "mouse") { aimX = e.clientX / W - .5; aimY = e.clientY / H - .5; } });

    const scrollD = () => {
      const max = sec.offsetHeight - innerHeight;
      return max > 0 ? clamp(-sec.getBoundingClientRect().top / max) : 0;
    };
    // 버튼으로 천천히 들어가기 / 나가기
    let fly = 0;
    const flyTo = (to, ms) => {
      cancelAnimationFrame(fly);
      const from = scrollY, t0 = performance.now();
      const run = now => {
        const t = clamp((now - t0) / ms);
        scrollTo({ top: lerp(from, to, t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2), behavior: 'instant' });
        if (t < 1) fly = requestAnimationFrame(run);
      };
      fly = requestAnimationFrame(run);
    };
    ['wheel', 'touchstart', 'keydown'].forEach(ev => addEventListener(ev, () => cancelAnimationFrame(fly), { passive: true }));
    hint.addEventListener('click', () => flyTo(sec.offsetTop + sec.offsetHeight - innerHeight, 4200));
    document.getElementById('b3dBack').addEventListener('click', () => flyTo(sec.offsetTop, 3000));

    const bg = new T.Color();
    let assembly = reduce ? 0 : 1, last = performance.now(), time = 0, raf = 0, visible = true;
    const frame = now => {
      raf = visible ? requestAnimationFrame(frame) : 0;
      const dt = Math.min(.1, (now - last) / 1000); last = now; if (!reduce) time += dt;

      dT = reduce ? 0 : scrollD();
      d += (dT - d) * (1-Math.exp(-dt*8));
      if (Math.abs(dT - d) < .0004) d = dT;

      // 조립 진행
      if (reduce) { if (step !== 5) go(5); }
      else {
        stepClock += dt; hold = Math.max(0, hold - dt);
        if (dT > .03) { if (step < 5) go(5); }
        else if (!hold && step < 5 && stepClock > DUR[step]) go(step + 1);
      }
      for (const it of items) {
        if (it.s <= step) { it.clock = dT > .03 ? it.delay + it.dur : it.clock + dt; it.v = reduce || dT > .03 ? 1 : clamp((it.clock - it.delay) / it.dur); }
        else { it.clock = 0; it.v = Math.max(0, it.v - dt / .35); }
        it.rev = it.s > step;
        apply(it, it.v);
      }

      toolTick();
      const e = 1 - Math.pow(E.z / S.z, d) * (1-d), inK = smooth(.24, .81, d);
      const angleTarget = 1-smooth(2,5,step + stepClock/DUR[step]);
      assembly += (angleTarget-assembly)*(1-Math.exp(-dt*3));
      mx += (aimX-mx)*(1-Math.exp(-dt*4));
      my += (aimY-my)*(1-Math.exp(-dt*4));
      pos.lerpVectors(S, E, e);
      pos.z = S.z * Math.pow(E.z/S.z,d);
      pos.y += assembly*1.45*(1-e);
      pos.x += Math.sin(d * Math.PI) * -.22 + mx * .3 * (1 - e * .7);
      pos.y += -my * .18 * (1 - e * .7) + Math.sin(time * .6) * .012 * e;
      tgt.lerpVectors(Ts, Te, e);
      tgt.x += Math.sin(time * .25) * .045 * smooth(.9, 1, d);
      camera.position.copy(pos); camera.lookAt(tgt);
      camera.fov = lerp(32, wide ? 58 : 66, smooth(.17,.95,d));
      const off = 1 - smooth(0, .5, d);
      camera.setViewOffset(W, H, wide ? -.2 * W * off : 0, wide ? .035 * H * off : .18 * H * off, W, H);
      camera.updateProjectionMatrix();

      world.rotation.y = Math.sin(time * .22) * .105 * (1 - e);
      rabbitTick(reduce ? 0 : dt, e);
      bg.lerpColors(BG_OUT, BG_IN, inK);
      scene.background.copy(bg); scene.fog.color.copy(bg);
      scene.fog.near = lerp(2, .3, inK); scene.fog.far = lerp(80, 3.4, inK);
      const power = smooth(0,.39,ledIt.v), spread = smooth(.04,1,ledIt.v);
      const dusk = Math.max(inK,power*.72);
      scene.environmentIntensity = lerp(.68,.24,dusk);
      key.intensity = lerp(2.1,.62,dusk);
      rimL.intensity = lerp(.6,1.85,dusk);
      led.intensity = power*lerp(3.2,5.7,spread);
      led.angle = lerp(.48,1.02,spread);
      emitter.material.emissiveIntensity = power*5;
      glow.scale.set(.98+spread*.5,.55+spread*.38,1);
      glow.material.opacity = power*.76*(1-inK);
      ground.material.opacity = .78*(1-inK);
      backdrop.material.uniforms.amount.value = (.17 + power*.59)*(1-smooth(.02,.36,d));
      backdrop.visible = d < .36;
      flies.material.opacity = smooth(.6, .95, d) * .54;
      const prWant = d > .3 && d < .79 ? 1 : PR;   // 유리를 지나는 동안만 해상도를 낮춘다
      if (prWant !== prNow) { prNow = prWant; renderer.setPixelRatio(prNow); renderer.setSize(W, H, false); }

      glass.material.opacity = 1-smooth(.58,.78,d);
      glass.visible = rim.visible = d < .79;   // 병 안에서는 유리를 그리지 않아 가볍게
      const fa = fg.attributes.position;
      for (let i = 0; i < N; i++) fa.setY(i, fp[i * 3 + 1] + Math.sin(time * .5 + fseed[i]) * .06);
      fa.needsUpdate = true;

      // 화면 위 글자
      const out = 1 - smooth(0, .2, d), inn = smooth(.82, .98, d);
      copy.inert = ui.inert = out < .5;
      inside.inert = inn < .5;
      toggle.style.opacity = out;
      toggle.inert = out < .5;
      copy.style.opacity = ui.style.opacity = out;
      copy.style.translate = `0 ${-50 * (1 - out)}px`;
      copy.style.pointerEvents = ui.style.pointerEvents = out > .5 ? '' : 'none';
      inside.style.opacity = inn;
      inside.style.translate = `0 ${24 * (1 - inn)}px`;
      inside.style.pointerEvents = inn > .5 ? 'auto' : 'none';
      vig.style.opacity = inK;
      hint.inert = reduce || step !== 5 || ledIt.v <= .45 || d >= .03;
      hint.classList.toggle('show', !hint.inert);

      renderer.render(scene, camera);
    };
    if (reduce) sec.classList.add('still');
    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }).observe(canvas);
    raf = requestAnimationFrame(frame);
    sec.classList.add('ready');
    window.__b3d = { go, get d() { return d; } };
  }
})();
