/* 《对方正在输入…》美术（art.js）
   全部为返回 html 字符串的函数：TY.art.键(opts) → '<div class="ty-pic">svg 或 img<div class="ty-ov">文字层</div></div>'
   - 统一出口 TY.pic(key, svg, overlayHtml[, {cls,w,h,args,st}])：有 TY.photos[key]（字符串或 {src}）时换成 <img>，
     文字层（百分比定位、字号用 cqw 跟着图宽缩放）始终保留；照片加载失败由 TY.picFail 退回矢量。
   - 纯矢量、无外部资源；监控/室内场景用一个很小的三维投影 + 逐面光照的渲染器生成多边形。
   - 监控类（cam_x、pb_x）可传 {ts:'2026-12-21 23:14:05'} 显示右下角时间戳；不传不显示
     （回放四帧默认带各自的时间，传 ts:false 可关）。另有 {ch:'通道名', tag:'右上角标记'}；
     cam_a 和 pb_x 还支持 {zoom:true 或 1.2~4}（数字变焦）；cam_a 支持 {cursor:false}（关掉屏幕上自己挪动的指针）。
     TY.art.cam_a.screen() 返回亮屏四角的百分比坐标；TY.camCursor(el,u,v) 把指针挪到屏幕的 (u,v)。
   - 可替换的字：tofu({sign})、qy_office({slogan})、launch_kv({title, sub 或 sub:false})、
     end_auto({time,date,app,from,msg})、end_nf({code,title,sub})、end_deal({title,terms:[…]})，后三个传 {text:false} 不出字；
     wall_know({text})；av(name[, color])。
   - 头像 av_x、壁纸 wall / wall_know 直接返回 svg（或铺满容器的 div），不走照片替换。
   - TY.art.keys 是全部键名。实拍图的提示词和文字层位置见 IMAGES.md。
   类前缀：ty-art / ty-pic / ty-ov。 */
(function(){
'use strict';
const TY = window.TY = window.TY || {};
const A = TY.art = TY.art || {};

/* ================= 基础工具 ================= */
const HEI = '"PingFang SC","Microsoft YaHei","Noto Sans SC","Source Han Sans SC","WenQuanYi Zen Hei",sans-serif';
const KAI = '"KaiTi","STKaiti","Noto Serif SC",serif';
const SONG = '"Songti SC","SimSun","Noto Serif SC",serif';
const MONO = '"Consolas","Menlo","DejaVu Sans Mono","Courier New",monospace';
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const R = n => Math.round(n * 10) / 10;
const R2 = n => Math.round(n * 100) / 100;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const svg = (w, h, body, o) => `<svg class="ty-art" xmlns="http://www.w3.org/2000/svg" viewBox="${o && o.vb ? o.vb : `0 0 ${w} ${h}`}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid ${o && o.slice ? 'slice' : 'meet'}" style="width:100%;height:${o && o.fill ? '100%' : 'auto'};display:block" aria-hidden="true">${body}</svg>`;
const stops = st => st.map(s => `<stop offset="${s[0]}" stop-color="${s[1]}"${s[2] != null ? ` stop-opacity="${s[2]}"` : ''}/>`).join('');
const lg = (id, x1, y1, x2, y2, st) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(st)}</linearGradient>`;
const lgU = (id, x1, y1, x2, y2, st) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(st)}</linearGradient>`;
const rg = (id, cx, cy, r, st) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(st)}</radialGradient>`;
const rgU = (id, cx, cy, r, st, tf) => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}"${tf ? ` gradientTransform="${tf}"` : ''}>${stops(st)}</radialGradient>`;
const blurF = (id, sd, pad) => `<filter id="${id}" x="-${pad || 30}%" y="-${pad || 30}%" width="${100 + 2 * (pad || 30)}%" height="${100 + 2 * (pad || 30)}%"><feGaussianBlur stdDeviation="${sd}"/></filter>`;
/* 整幅画面的“成像”滤镜：轻微柔化 + 调色矩阵 + 颗粒。mat 为 20 项颜色矩阵（null = 不调色） */
const camF = (id, W, H, o) => {
  o = o || {};
  const g = o.grain == null ? 0.22 : o.grain;
  return `<filter id="${id}" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" color-interpolation-filters="sRGB">` +
    (o.blur ? `<feGaussianBlur in="SourceGraphic" stdDeviation="${o.blur}" result="b"/>` : `<feOffset in="SourceGraphic" result="b"/>`) +
    (o.mat ? `<feColorMatrix in="b" type="matrix" values="${o.mat}" result="c"/>` : `<feOffset in="b" result="c"/>`) +
    `<feTurbulence type="fractalNoise" baseFrequency="${o.freq || 0.8}" numOctaves="2" seed="${o.seed || 7}" result="n"/>` +
    `<feColorMatrix in="n" type="matrix" values=".33 .33 .33 0 0 .33 .33 .33 0 0 .33 .33 .33 0 0 0 0 0 0 1" result="g"/>` +
    `<feComposite in="c" in2="g" operator="arithmetic" k1="${o.k1 || 0}" k2="1" k3="${g}" k4="${R2(-g * (o.bias == null ? 0.47 : o.bias))}"/></filter>`;
};
/* 饱和度 s、整体增益 gain、偏色 tint=[r,g,b] 的颜色矩阵 */
const satMat = (s, tint, gain) => {
  const t = tint || [1, 1, 1], k = gain || 1, lr = 0.299, lg_ = 0.587, lb = 0.114;
  const row = (i) => [lr * (1 - s) + (i === 0 ? s : 0), lg_ * (1 - s) + (i === 1 ? s : 0), lb * (1 - s) + (i === 2 ? s : 0)].map(v => R2(v * t[i] * k * 100) / 100).join(' ') + ' 0 0';
  return row(0) + ' ' + row(1) + ' ' + row(2) + ' 0 0 0 1 0';
};
const vign = (id, W, H, a, inner) => ({ def: rg(id, 0.5, 0.5, 0.75, [[inner == null ? 0.45 : inner, '#000', 0], [1, '#000', a]]), el: `<rect width="${W}" height="${H}" fill="url(#${id})"/>` });
const scan = (id, gap, op) => ({ def: `<pattern id="${id}" width="8" height="${gap}" patternUnits="userSpaceOnUse"><rect width="8" height="${gap / 2}" fill="#000" opacity="${op}"/></pattern>`, el: (W, H) => `<rect width="${W}" height="${H}" fill="url(#${id})"/>` });
const hex = (r, g, b) => '#' + ((1 << 24) | (clamp(Math.round(r), 0, 255) << 16) | (clamp(Math.round(g), 0, 255) << 8) | clamp(Math.round(b), 0, 255)).toString(16).slice(1);
const memo = {};
const once = (k, fn) => memo[k] || (memo[k] = fn());

/* ================= 样式 ================= */
const CSS = `
.ty-pic{position:relative;display:block;width:100%;overflow:hidden;background:#0b0d0f;line-height:1.2}
.ty-pic>svg.ty-art,.ty-pic>img{width:100%;height:auto;display:block;border:0;margin:0}
.ty-pic>img{object-fit:cover}
.ty-ov{position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;pointer-events:none;container-type:inline-size;font-size:12px;line-height:1.2;-webkit-user-select:none;user-select:none;text-align:left}
.ty-ov>*{position:absolute;white-space:nowrap;margin:0;padding:0;font-size:12px;font-size:2cqw;font-style:normal;font-weight:400;box-sizing:border-box}
.ty-ov b{font-weight:700}.ty-ov i{font-style:normal}
.ty-ov-box{white-space:normal}
.ty-ov-box>*{position:absolute;white-space:nowrap;margin:0;padding:0}
.ty-ov-osd{font-family:${MONO.replace(',monospace', '')},${HEI};color:#f3f6f4;letter-spacing:.06em;text-shadow:0 0 .15em #000,.06em .06em 0 #000,-.06em -.06em 0 #000,.06em -.06em 0 #000,-.06em .06em 0 #000;font-variant-numeric:tabular-nums}
.ty-ov-tag{font-family:${MONO.replace(',monospace', '')},${HEI};color:#eafff0;border:.08em solid rgba(190,255,210,.75);padding:.05em .45em;letter-spacing:.08em;background:rgba(0,0,0,.35);text-shadow:0 0 .2em #000}
.ty-ov-tag:after{content:"";position:absolute;left:50%;top:100%;width:.08em;height:1.1em;background:rgba(190,255,210,.75)}
.ty-ov-hand{font-family:${KAI};font-weight:700;color:#1c2230;line-height:1}
.ty-ov-led{font-family:${HEI};color:#eaf6ff;text-shadow:0 0 .35em rgba(150,210,255,.75);letter-spacing:.06em;line-height:1}
.ty-ov-mq{overflow:hidden}
.ty-ov-mq>span{display:inline-block;animation:ty-ov-mq 22s linear infinite}
@keyframes ty-ov-mq{from{transform:translateX(0)}to{transform:translateX(-50%)}}
.ty-ov-cur{width:.5cqw;height:.5cqw;min-width:2px;min-height:2px;background:#fff;box-shadow:0 0 .3cqw #fff;border-radius:50%;margin:-.25cqw 0 0 -.25cqw;transition:left .12s linear,top .12s linear}
.ty-ov-cur.ty-ov-idle{animation:ty-ov-cur 23s steps(1,end) infinite}
.ty-ov-print{font-family:${HEI};color:#22262b;line-height:1.1}
.ty-ov-wm{font-family:${HEI};color:rgba(255,255,255,.62);text-shadow:0 1px 2px rgba(0,0,0,.35);text-align:right;line-height:1.5}
.ty-pic-photo.ty-pic-cctv>img{filter:saturate(.42) brightness(.9) contrast(1.08)}
.ty-pic-photo.ty-pic-zoom>img{transform-origin:var(--tyzx,50%) var(--tyzy,50%);transform:translate(calc(50% - var(--tyzx,50%)),calc(50% - var(--tyzy,50%))) scale(var(--tyz,2.4))}
.ty-pic-photo.ty-pic-cctv:after{content:"";position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;background:repeating-linear-gradient(to bottom,rgba(0,0,0,.09) 0,rgba(0,0,0,.09) 1px,transparent 1px,transparent 3px),radial-gradient(ellipse at 50% 50%,transparent 52%,rgba(0,0,0,.5) 100%)}
.ty-art-wall{position:relative;display:block;width:100%;height:100%;overflow:hidden;background:#0b1030}
.ty-art-wall>svg.ty-art{width:100%;height:100%;display:block}
svg.ty-art-av{display:block;border-radius:50%}
@media (prefers-reduced-motion:reduce){.ty-ov-mq>span{animation:none}.ty-ov-cur.ty-ov-idle{animation:none}}
`;
/* 屏幕上那个自己在动的指针：关键帧在 cam_a 里按屏幕四角算好后追加 */
let cssExtra = '';
const putCss = () => {
  if (typeof document === 'undefined') return;
  let st = document.getElementById('ty-art-css');
  if (!st) { st = document.createElement('style'); st.id = 'ty-art-css'; (document.head || document.documentElement).appendChild(st); }
  const txt = CSS + cssExtra;
  if (st.textContent !== txt) st.textContent = txt;
};
putCss();

/* ================= TY.pic：矢量 / 照片 统一出口 ================= */
const bad = {};
/* 同一张图在页面上出现多次时，每一份的 defs id 都不一样（免得前一份被隐藏后，后一份的渐变/滤镜找不到） */
let instSeq = 0;
const inst = (pre, s) => s.indexOf(pre) < 0 ? s : s.split(pre).join(pre.slice(0, -1) + '_' + (++instSeq).toString(36) + '-');
/* key：键名；svg：字符串或返回字符串的函数（有照片时不会被调用）；ov：文字层 html；o：{cls, w, h, args, st(外层 style)} */
TY.pic = function(key, svgStr, ov, o){
  o = o || {};
  const ph = !bad[key] && TY.photos && TY.photos[key];
  const src = ph && (typeof ph === 'string' ? ph : ph.src);
  const cls = 'ty-pic ty-pic-' + key + (o.cls ? ' ' + o.cls : '');
  const args = o.args ? ` data-a="${esc(JSON.stringify(o.args))}"` : '';
  const stl = o.st ? ` style="${esc(o.st)}"` : '';
  const ovh = `<div class="ty-ov">${ov || ''}</div>`;
  if (src) return `<div class="${cls} ty-pic-photo" data-k="${esc(key)}"${args}${stl}><img src="${esc(src)}" alt=""${o.w ? ` width="${o.w}" height="${o.h}"` : ''} decoding="async" onerror="window.TY&&TY.picFail&&TY.picFail(this)">${ovh}</div>`;
  return `<div class="${cls}" data-k="${esc(key)}"${args}${stl}>${inst('tya-' + key + '-', typeof svgStr === 'function' ? svgStr() : (svgStr || ''))}${ovh}</div>`;
};
/* 照片加载失败：退回矢量 */
TY.picFail = function(img){
  const box = img && img.parentNode, k = box && box.getAttribute && box.getAttribute('data-k');
  if (!k || !A[k]) return;
  bad[k] = 1;
  let a; try { a = JSON.parse(box.getAttribute('data-a') || 'null'); } catch (e) { a = null; }
  try { box.outerHTML = A[k](a || undefined); } catch (e) { /* 留着破图也不要抛错 */ }
};

/* ---------- 文字层小件 ---------- */
/* 通用：o = {l,t,r,b (百分比数字), w (宽度百分比), fs (cqw), rot (deg), c (颜色), cls, al (text-align), st (附加样式), wrap} */
const ovT = (text, o) => {
  o = o || {};
  let s = '';
  if (o.l != null) s += `left:${R2(o.l)}%;`;
  if (o.r != null) s += `right:${R2(o.r)}%;`;
  if (o.t != null) s += `top:${R2(o.t)}%;`;
  if (o.b != null) s += `bottom:${R2(o.b)}%;`;
  if (o.w != null) s += `width:${R2(o.w)}%;`;
  if (o.fs != null) s += `font-size:${R2(o.fs)}cqw;`;
  if (o.c) s += `color:${o.c};`;
  if (o.al) s += `text-align:${o.al};`;
  if (o.wrap) s += 'white-space:normal;';
  if (o.rot || o.tf) s += `transform:${o.tf || ''}${o.rot ? ` rotate(${o.rot}deg)` : ''};transform-origin:${o.org || 'left top'};`;
  if (o.st) s += o.st;
  return `<span class="${o.cls || ''}" style="${s}">${o.raw ? text : esc(text)}</span>`;
};
/* 监控角标：左上通道名、右下时间戳（不传 ts 不显示）、右上可选标记 */
const osd = (ch, o) => {
  o = o || {};
  let h = ovT(o.ch || ch, { cls: 'ty-ov-osd ty-ov-ch', l: 2.2, t: 3.4, fs: 1.9 });
  if (o.ts) h += ovT(o.ts, { cls: 'ty-ov-osd ty-ov-ts', r: 2.2, b: 3.6, fs: 1.9 });
  if (o.tag) h += ovT(o.tag, { cls: 'ty-ov-osd ty-ov-rt', r: 2.2, t: 3.4, fs: 1.7 });
  return h;
};

/* ================= 小型三维渲染器（投影 + 逐面光照 + 画家排序，输出多边形） =================
   坐标：x 右、y 上、z 远。单位米。颜色为线性 0~1，输出时做曝光和伽马。
   o = {W,H, eye, at, fov(水平,度), amb:[r,g,b], lights:[{p,c,i,a,dir,cos0,cos1,sh}], exp, fog:[r,g,b,k], thr, minPx} */
const v3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  nrm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mid: (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]
};
function R3(o){
  const W = o.W, H = o.H, eye = o.eye;
  const fw = v3.nrm(v3.sub(o.at, eye)), rt = v3.nrm(v3.cross([0, 1, 0], fw)), up = v3.cross(fw, rt);
  const foc = (W / 2) / Math.tan((o.fov || 66) * Math.PI / 360), NEAR = 0.12;
  const ex = o.exp || 1, amb = o.amb || [0.03, 0.03, 0.03], lights = o.lights || [], occ = [], groups = [];
  const thr = o.thr || 9, minPx = o.minPx || 12, fog = o.fog, pid = o.id || 'tya-r3-', defs = [];
  let cur = null, nclip = 0;
  const cam = p => { const d = v3.sub(p, eye); return [v3.dot(d, rt), v3.dot(d, up), v3.dot(d, fw)]; };
  const pj = c => [W / 2 + foc * c[0] / c[2], H / 2 - foc * c[1] / c[2]];
  const P = p => { const c = cam(p); return c[2] > NEAR ? pj(c) : null; };
  const ppm = p => foc / Math.max(NEAR, cam(p)[2]);
  const dist = p => Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]);
  /* 线段 p→l 是否被遮挡 */
  const blocked = (p, n, l) => {
    const ox = p[0] + n[0] * 0.015, oy = p[1] + n[1] * 0.015, oz = p[2] + n[2] * 0.015;
    const dx = l[0] - ox, dy = l[1] - oy, dz = l[2] - oz;
    for (let i = 0; i < occ.length; i++) {
      const b = occ[i]; let t0 = 0.0005, t1 = 0.97, ta, tb, t;
      if (Math.abs(dx) < 1e-9) { if (ox < b[0] || ox > b[3]) continue; } else { ta = (b[0] - ox) / dx; tb = (b[3] - ox) / dx; if (ta > tb) { t = ta; ta = tb; tb = t; } if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) continue; }
      if (Math.abs(dy) < 1e-9) { if (oy < b[1] || oy > b[4]) continue; } else { ta = (b[1] - oy) / dy; tb = (b[4] - oy) / dy; if (ta > tb) { t = ta; ta = tb; tb = t; } if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) continue; }
      if (Math.abs(dz) < 1e-9) { if (oz < b[2] || oz > b[5]) continue; } else { ta = (b[2] - oz) / dz; tb = (b[5] - oz) / dz; if (ta > tb) { t = ta; ta = tb; tb = t; } if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) continue; }
      return true;
    }
    return false;
  };
  /* 某点某法线的受光（线性 rgb） */
  const light = (p, n, m) => {
    const hem = o.hemi ? (0.62 + 0.38 * n[1]) : 1;
    let lr = amb[0] * hem, lg_ = amb[1] * hem, lb = amb[2] * hem;
    for (let i = 0; i < lights.length; i++) {
      const l = lights[i];
      const vx = l.p[0] - p[0], vy = l.p[1] - p[1], vz = l.p[2] - p[2];
      const d2 = vx * vx + vy * vy + vz * vz, d = Math.sqrt(d2) || 1e-6;
      if (l.max && d > l.max) continue;
      let ndl = (n[0] * vx + n[1] * vy + n[2] * vz) / d;
      if (ndl <= 0) { if (!m.thin) continue; ndl = -ndl * m.thin; }
      if (l.wrap) ndl = (ndl + l.wrap) / (1 + l.wrap);
      let a = l.i / (d2 + (l.a == null ? 0.06 : l.a));
      if (l.dir) {
        const s = -(vx * l.dir[0] + vy * l.dir[1] + vz * l.dir[2]) / d;
        if (s <= l.cos1) continue;
        if (s < l.cos0) { const t = (s - l.cos1) / (l.cos0 - l.cos1); a *= t * t * (3 - 2 * t); }
      }
      if (l.sh !== false && m.rsh !== false && blocked(p, n, l.p)) { if (!l.shk) continue; a *= l.shk; }
      lr += l.c[0] * ndl * a; lg_ += l.c[1] * ndl * a; lb += l.c[2] * ndl * a;
    }
    const c = m.c, e = m.e;
    return [c[0] * lr + (e ? e[0] : 0), c[1] * lg_ + (e ? e[1] : 0), c[2] * lb + (e ? e[2] : 0)];
  };
  const tm = x => 255 * Math.pow(1 - Math.exp(-x * ex), 0.4545);
  const css = (c, p) => {
    let r = c[0], g = c[1], b = c[2];
    if (fog && p) { const t = Math.exp(-fog[3] * dist(p)); r = r * t + fog[0] * (1 - t); g = g * t + fog[1] * (1 - t); b = b * t + fog[2] * (1 - t); }
    return hex(tm(r), tm(g), tm(b));
  };
  const lum = c => tm(c[0]) * 0.3 + tm(c[1]) * 0.59 + tm(c[2]) * 0.11;
  const cen = q => { let x = 0, y = 0, z = 0; for (const p of q) { x += p[0]; y += p[1]; z += p[2]; } return [x / q.length, y / q.length, z / q.length]; };
  /* 视锥裁剪（近平面 + 四个侧面，留一圈余量）+ 投影：返回 {q: 屏幕点, z: 平均深度} 或 null */
  const tx = (W / 2) / foc * 1.12, ty = (H / 2) / foc * 1.12;
  const PL = [c => c[2] - NEAR, c => c[0] + c[2] * tx, c => c[2] * tx - c[0], c => c[1] + c[2] * ty, c => c[2] * ty - c[1]];
  const proj = pts => {
    let cs = pts.map(cam);
    for (let k = 0; k < 5; k++) {
      const f = PL[k], out = [];
      for (let i = 0; i < cs.length; i++) {
        const a = cs[i], b = cs[(i + 1) % cs.length], da = f(a), db = f(b);
        if (da >= 0) out.push(a);
        if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); }
      }
      cs = out; if (cs.length < 3) return null;
    }
    let zs = 0; for (const c of cs) zs += c[2];
    return { q: cs.map(c => pj([c[0], c[1], Math.max(c[2], NEAR)])), z: zs / cs.length };
  };
  const emit = (pts, col, m) => {
    const pr = proj(pts); if (!pr) return;
    const q = pr.q;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, cx = 0, cy = 0;
    for (const s of q) { if (s[0] < x0) x0 = s[0]; if (s[0] > x1) x1 = s[0]; if (s[1] < y0) y0 = s[1]; if (s[1] > y1) y1 = s[1]; cx += s[0]; cy += s[1]; }
    if (x1 < -30 || x0 > W + 30 || y1 < -30 || y0 > H + 30) return;
    cx /= q.length; cy /= q.length;
    const rn = m.rnd ? ` stroke="${col}" stroke-width="${R(Math.max(0.6, m.rnd * foc / pr.z))}" stroke-linejoin="round"` : '';
    const e = m.rnd ? 0 : m.grow == null ? 0.55 : m.grow;
    let d = '';
    for (const s of q) { const dx = s[0] - cx, dy = s[1] - cy, l = Math.hypot(dx, dy) || 1; d += (d ? 'L' : 'M') + R(s[0] + dx / l * e) + ',' + R(s[1] + dy / l * e); }
    cur.a.push(`<path fill="${col}" d="${d}Z"${rn}${m.x ? ' ' + m.x : ''}/>`);
  };
  const rec = (q, n, m, lv, force) => {
    const c = cen(q);
    const s = [light(q[0], n, m), light(q[1], n, m), light(q[2], n, m), light(q[3], n, m), light(c, n, m)];
    if (lv > 0) {
      let split = force > 0;
      if (!split) {
        let lo = 1e9, hi = -1e9;
        for (const k of s) { const l = lum(k); if (l < lo) lo = l; if (l > hi) hi = l; }
        if (hi - lo > thr) {
          const a = P(q[0]), b = P(q[2]), a2 = P(q[1]), b2 = P(q[3]);
          split = !a || !b || !a2 || !b2 || Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(a2[0] - b2[0], a2[1] - b2[1])) > minPx * 2;
        }
      }
      if (split) {
        const m01 = v3.mid(q[0], q[1]), m12 = v3.mid(q[1], q[2]), m23 = v3.mid(q[2], q[3]), m30 = v3.mid(q[3], q[0]);
        rec([q[0], m01, c, m30], n, m, lv - 1, force - 1); rec([m01, q[1], m12, c], n, m, lv - 1, force - 1);
        rec([c, m12, q[2], m23], n, m, lv - 1, force - 1); rec([m30, c, m23, q[3]], n, m, lv - 1, force - 1);
        return;
      }
    }
    emit(q, css([(s[0][0] + s[1][0] + s[2][0] + s[3][0] + s[4][0] * 2) / 6, (s[0][1] + s[1][1] + s[2][1] + s[3][1] + s[4][1] * 2) / 6, (s[0][2] + s[1][2] + s[2][2] + s[3][2] + s[4][2] * 2) / 6], c), m);
  };
  /* 一个面：q 为周线顺序的 3/4 个点；n 为外法线（不传则按 q 计算）；m 材质 {c, e, sub, sub0, two, thin, flat, x} */
  const face = (q, n, m) => {
    if (!cur) return group(cen(q), () => face(q, n, m));
    if (!n) n = v3.nrm(v3.cross(v3.sub(q[1], q[0]), v3.sub(q[q.length - 1], q[0])));
    const c = cen(q);
    if (v3.dot(n, v3.sub(eye, c)) <= 0) { if (!m.two) return; n = v3.mul(n, -1); }
    if (m.flat) return emit(q, m.flat, m);
    if (q.length !== 4 || !m.sub) return emit(q, css(light(c, n, m), c), m);
    if (!m.soft) return rec(q, n, m, m.sub, m.sub0 || 0);
    /* soft：整个面先模糊再按面的外轮廓裁回来——抹掉细分的台阶，边角自然压暗 */
    const keep = cur.a; cur.a = [];
    rec(q, n, m, m.sub, m.sub0 || 0);
    const inner = cur.a.join(''); cur.a = keep;
    const pr = proj(q); if (!pr || !inner) return;
    const cid = pid + 'c' + (nclip++);
    defs.push(`<clipPath id="${cid}"><path d="${pr.q.map((s, i) => (i ? 'L' : 'M') + R(s[0]) + ',' + R(s[1])).join('')}Z"/></clipPath>`);
    cur.a.push(`<g clip-path="url(#${cid})"><g filter="url(#${pid}sf)">${inner}</g></g>`);
  };
  /* 盒子。b = {yaw, piv:[x,z], cast, 以及按面覆盖材质 f/k/l/r/t/b（设 0 则不画）} */
  const box = (x0, y0, z0, x1, y1, z1, m, b) => {
    b = b || {};
    if (!cur) return group([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], () => box(x0, y0, z0, x1, y1, z1, m, b));
    const yaw = b.yaw || 0, pv = b.piv || [(x0 + x1) / 2, (z0 + z1) / 2], cs = Math.cos(yaw), sn = Math.sin(yaw);
    const T = (x, y, z) => yaw ? [pv[0] + (x - pv[0]) * cs - (z - pv[1]) * sn, y, pv[1] + (x - pv[0]) * sn + (z - pv[1]) * cs] : [x, y, z];
    const N = (x, y, z) => yaw ? [x * cs - z * sn, y, x * sn + z * cs] : [x, y, z];
    const c = [T(x0, y0, z0), T(x1, y0, z0), T(x1, y1, z0), T(x0, y1, z0), T(x0, y0, z1), T(x1, y0, z1), T(x1, y1, z1), T(x0, y1, z1)];
    const F = (i, j, k, l, nx, ny, nz, key) => { const mm = b[key] == null ? m : b[key]; if (!mm) return; face([c[i], c[j], c[k], c[l]], N(nx, ny, nz), mm); };
    F(0, 1, 2, 3, 0, 0, -1, 'f'); F(5, 4, 7, 6, 0, 0, 1, 'k'); F(4, 0, 3, 7, -1, 0, 0, 'l'); F(1, 5, 6, 2, 1, 0, 0, 'r'); F(3, 2, 6, 7, 0, 1, 0, 't'); F(0, 4, 5, 1, 0, -1, 0, 'b');
    if (b.cast !== false) {
      let a0 = 1e9, a1 = -1e9, c0 = 1e9, c1 = -1e9;
      for (const p of c) { if (p[0] < a0) a0 = p[0]; if (p[0] > a1) a1 = p[0]; if (p[2] < c0) c0 = p[2]; if (p[2] > c1) c1 = p[2]; }
      if (yaw) { const sh = 0.15 * Math.abs(Math.sin(2 * yaw)); const wx = (a1 - a0) * sh, wz = (c1 - c0) * sh; a0 += wx; a1 -= wx; c0 += wz; c1 -= wz; }
      occ.push([a0, y0, c0, a1, y1, c1]);
    }
  };
  const group = (ref, fn, layer, attr) => {
    const g = { z: ref ? dist(ref) : 0, l: layer || 0, a: [] }, pv = cur;
    cur = g; fn(); cur = pv;
    if (g.a.length) { if (attr) g.a = [`<g ${attr}>` + g.a.join('') + '</g>']; groups.push(g); }
  };
  /* 贴在某个三维点上的二维小件：fn(x, y, 每米像素) → svg 字符串 */
  const spr = (p, fn) => { const c = P(p); if (!c) return; const s = fn(c[0], c[1], ppm(p)); if (s) cur.a.push(s); };
  const raw = s => { cur.a.push(s); };
  /* 三维线段（裁剪后）→ 'x1,y1 x2,y2' 或 null */
  const seg = (a, b) => {
    let ca = cam(a), cb = cam(b);
    if (ca[2] <= NEAR && cb[2] <= NEAR) return null;
    if (ca[2] <= NEAR) { const t = (NEAR - ca[2]) / (cb[2] - ca[2]); ca = [ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, NEAR + 1e-4]; }
    if (cb[2] <= NEAR) { const t = (NEAR - cb[2]) / (ca[2] - cb[2]); cb = [cb[0] + (ca[0] - cb[0]) * t, cb[1] + (ca[1] - cb[1]) * t, NEAR + 1e-4]; }
    const p = pj(ca), q = pj(cb);
    return [clamp(p[0], -3000, 4000), clamp(p[1], -3000, 4000), clamp(q[0], -3000, 4000), clamp(q[1], -3000, 4000)];
  };
  const out = () => { groups.sort((a, b) => a.l - b.l || b.z - a.z); let s = ''; for (const g of groups) s += g.a.join(''); return s; };
  /* 仿射贴图：把 (0,0)-(w,h) 的平面内容贴到三维平行四边形 tl,tr,bl 上 */
  const plane = (tl, tr, bl, w, h, inner) => {
    const a = P(tl), b = P(tr), c = P(bl); if (!a || !b || !c) return '';
    return `<g transform="matrix(${R2((b[0] - a[0]) / w * 1000) / 1000},${R2((b[1] - a[1]) / w * 1000) / 1000},${R2((c[0] - a[0]) / h * 1000) / 1000},${R2((c[1] - a[1]) / h * 1000) / 1000},${R(a[0])},${R(a[1])})">${inner}</g>`;
  };
  const getDefs = () => defs.join('') + `<filter id="${pid}sf" filterUnits="userSpaceOnUse" x="-50" y="-50" width="${W + 100}" height="${H + 100}"><feGaussianBlur stdDeviation="${o.soft || 5}"/></filter>`;
  return { W, H, P, ppm, dist, face, box, group, spr, raw, seg, out, plane, light, css, occ, eye, lights, defs: getDefs,
    col: (p, n, m) => css(light(p, n, m), p),
    /* 水平圆在该点看上去的压扁比例 */
    ell: p => clamp(Math.abs(eye[1] - p[1]) / (dist(p) || 1), 0.08, 1),
    pct: p => { const c = P(p); return c ? [c[0] / W * 100, c[1] / H * 100] : null; } };
}

/* ================= 17 层 · 运营 A 区（cam_a 与四帧回放同一机位） ================= */
const M = (r, g, b, o) => Object.assign({ c: [r, g, b] }, o || {});
const MT = {
  carpet: M(0.085, 0.092, 0.105, { sub: 7, sub0: 3, soft: 1 }),
  wall: M(0.42, 0.43, 0.44, { sub: 4, sub0: 1, soft: 1 }),
  ceil: M(0.5, 0.5, 0.5, { sub: 3, sub0: 1, soft: 1 }),
  top: M(0.6, 0.585, 0.55, { sub: 4, sub0: 1 }),
  leg: M(0.2, 0.2, 0.215),
  part: M(0.2, 0.23, 0.27, { sub: 2 }),
  partTop: M(0.5, 0.5, 0.5),
  mon: M(0.035, 0.035, 0.04),
  scrOff: M(0.012, 0.014, 0.018, { e: [0.0025, 0.003, 0.004] }),
  chair: M(0.115, 0.12, 0.135, { sub: 1, rnd: 0.035, thin: 0.3 }),
  chairP: M(0.04, 0.04, 0.045, { rnd: 0.012 }),
  key: M(0.08, 0.08, 0.085, { sub: 1 }),
  card: M(0.4, 0.31, 0.2, { sub: 1 }),
  white: M(0.78, 0.78, 0.76, { sub: 1 }),
  frame: M(0.3, 0.3, 0.32),
  glass: M(0.02, 0.03, 0.05, { e: [0.006, 0.010, 0.02] })
};
/* 把若干部件按离镜头远近排序后绘制 */
const parts = (S, list) => { list.sort((a, b) => S.dist(b[0]) - S.dist(a[0])); for (const it of list) it[1](); };
/* 办公椅：yaw=0 时面朝 +x（靠背在 -x 一侧） */
const chair = (S, cx, cz, yaw, o) => {
  o = o || {};
  const b = { yaw: yaw || 0, piv: [cx, cz], cast: false }, bc = Object.assign({}, b, { cast: true });
  const mS = o.m || MT.chair, mP = MT.chairP;
  const rot = (x, z) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw); return [cx + x * c - z * s, cx * 0 + cz + x * s + z * c]; };
  const pc = (x, y, z) => { const q = rot(x, z); return [q[0], y, q[1]]; };
  S.box(cx - 0.29, 0.03, cz - 0.035, cx + 0.29, 0.075, cz + 0.035, mP, b);
  S.box(cx - 0.035, 0.03, cz - 0.29, cx + 0.035, 0.075, cz + 0.29, mP, b);
  S.box(cx - 0.03, 0.075, cz - 0.03, cx + 0.03, 0.42, cz + 0.03, mP, b);
  parts(S, [
    [pc(0.01, 0.46, 0), () => S.box(cx - 0.22, 0.43, cz - 0.23, cx + 0.24, 0.5, cz + 0.23, mS, bc)],
    [pc(-0.27, 0.8, 0), () => { S.box(cx - 0.27, 0.48, cz - 0.05, cx - 0.235, 0.62, cz + 0.05, mP, b); S.box(cx - 0.3, 0.6, cz - 0.21, cx - 0.245, 1.06, cz + 0.21, mS, bc); }],
    [pc(-0.02, 0.66, -0.28), () => { S.box(cx - 0.06, 0.5, cz - 0.28, cx - 0.03, 0.66, cz - 0.255, mP, b); S.box(cx - 0.16, 0.66, cz - 0.295, cx + 0.09, 0.685, cz - 0.245, mP, b); }],
    [pc(-0.02, 0.66, 0.28), () => { S.box(cx - 0.06, 0.5, cz + 0.255, cx - 0.03, 0.66, cz + 0.28, mP, b); S.box(cx - 0.16, 0.66, cz + 0.245, cx + 0.09, 0.685, cz + 0.295, mP, b); }]
  ]);
};
/* 显示器：面朝 dir（-1 朝 -x，+1 朝 +x）；scr 为屏幕面材质 */
const monitor = (S, x, z, dir, scr, o) => {
  o = o || {};
  const w = o.w || 0.61, y0 = o.y0 || 0.87, y1 = y0 + (o.h || 0.36), t = 0.03;
  const xb = x, xf = x + dir * t;                       /* xb 背面，xf 屏幕面 */
  S.box(x - 0.1, 0.745, z - 0.11, x + 0.1, 0.757, z + 0.11, MT.mon, { cast: false });
  S.box(x - 0.012 - dir * 0.02, 0.757, z - 0.025, x + 0.012 - dir * 0.02, y0 + 0.1, z + 0.025, MT.mon, { cast: false });
  const f = dir < 0 ? { l: scr } : { r: scr };
  S.box(Math.min(xb, xf), y0, z - w / 2, Math.max(xb, xf), y1, z + w / 2, MT.mon, Object.assign({ cast: o.cast !== false }, f));
  const zl = dir < 0 ? z + w / 2 - 0.012 : z - w / 2 + 0.012, zr = dir < 0 ? z - w / 2 + 0.012 : z + w / 2 - 0.012;   /* 观看者的左、右 */
  return { tl: [xf, y1 - 0.012, zl], tr: [xf, y1 - 0.012, zr], bl: [xf, y0 + 0.02, zl], br: [xf, y0 + 0.02, zr] };
};
/* 胶囊形的身体部件：从三维点 a 到 b，粗 w 米 */
const limb = (S, a, b, w, col, extra) => {
  const p = S.P(a), q = S.P(b); if (!p || !q) return '';
  const sw = w * (S.ppm(a) + S.ppm(b)) / 2;
  return `<line x1="${R(p[0])}" y1="${R(p[1])}" x2="${R(q[0])}" y2="${R(q[1])}" stroke="${col}" stroke-width="${R(sw)}" stroke-linecap="round"${extra || ''}/>`;
};
const blob = (S, a, r, col, ry, extra) => { const p = S.P(a); if (!p) return ''; const s = S.ppm(a); return `<ellipse cx="${R(p[0])}" cy="${R(p[1])}" rx="${R(r * s)}" ry="${R((ry || r) * s)}" fill="${col}"${extra || ''}/>`; };

/* ---- 桌上小件（二维，单位米，y 向上为负；k = 受光强度 0~1） ---- */
/* 白菊：玻璃瓶 + 五六朵 */
const sprMums = (x, y, s, k, seed) => {
  const rnd = rng(seed || 5), lit = (v) => hex(v * (0.35 + 0.65 * k), v * (0.37 + 0.66 * k), v * (0.4 + 0.68 * k));
  const bloom = (cx, cy, r, tone) => {
    let d = '';
    const n = 15;
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < n; i++) {
      const a = (i + ring * 0.5) / n * Math.PI * 2 + rnd() * 0.25, rr = r * (ring ? 0.62 : 1) * (0.86 + rnd() * 0.2);
      const px = cx + Math.cos(a) * rr * 0.55, py = cy + Math.sin(a) * rr * 0.5;
      d += `<ellipse cx="${R2(px * 1000) / 1000}" cy="${R2(py * 1000) / 1000}" rx="${R2(rr * 0.52 * 1000) / 1000}" ry="${R2(r * 0.16 * 1000) / 1000}" transform="rotate(${Math.round(a * 180 / Math.PI)} ${R2(px * 1000) / 1000} ${R2(py * 1000) / 1000})" fill="${lit(ring ? tone : tone - 34)}"/>`;
    }
    return d + `<ellipse cx="${cx}" cy="${cy}" rx="${R2(r * 0.22 * 1000) / 1000}" ry="${R2(r * 0.2 * 1000) / 1000}" fill="${lit(tone - 6)}"/>`;
  };
  const stems = [[-0.07, -0.25], [0.0, -0.31], [0.075, -0.27], [-0.03, -0.215], [0.045, -0.205], [-0.105, -0.185]];
  let h = `<g transform="translate(${R(x)},${R(y)}) scale(${R2(s)})">`;
  h += `<ellipse cx="0" cy="0.004" rx="0.075" ry="0.02" fill="#000" opacity=".45"/>`;
  for (const st of stems) h += `<path d="M${R2((rnd() - 0.5) * 0.03 * 100) / 100},-0.06 Q${st[0] * 0.3},${st[1] * 0.6} ${st[0]},${st[1]}" stroke="${hex(38 + 30 * k, 60 + 40 * k, 44 + 26 * k)}" stroke-width="0.008" fill="none"/>`;
  h += `<path d="M-0.02,-0.13 q-0.07,-0.02 -0.085,-0.06 q0.06,0 0.085,0.06 M0.02,-0.15 q0.07,-0.03 0.09,-0.075 q-0.065,0.005 -0.09,0.075" fill="${hex(30 + 26 * k, 52 + 36 * k, 38 + 24 * k)}"/>`;
  /* 牛皮纸 + 瓶子 */
  h += `<path d="M-0.06,-0.19 L-0.036,-0.09 L0.036,-0.09 L0.062,-0.19 Q0,-0.165 -0.06,-0.19 Z" fill="${hex(120 * (0.4 + 0.6 * k), 104 * (0.4 + 0.6 * k), 82 * (0.4 + 0.6 * k))}" opacity=".9"/>`;
  h += `<path d="M-0.034,-0.1 L-0.04,0 Q0,0.012 0.04,0 L0.034,-0.1 Z" fill="${hex(70 + 60 * k, 90 + 70 * k, 100 + 76 * k)}" opacity=".62"/><path d="M-0.026,-0.092 L-0.03,-0.006" stroke="#fff" stroke-width="0.006" opacity="${R2(0.25 + 0.4 * k)}"/><path d="M-0.036,-0.05 Q0,-0.04 0.036,-0.05 L0.04,0 Q0,0.012 -0.04,0 Z" fill="${hex(120 + 60 * k, 150 + 60 * k, 160 + 60 * k)}" opacity=".3"/>`;
  const tones = [236, 250, 228, 244, 255, 222];
  stems.forEach((st, i) => { h += bloom(st[0], st[1], 0.048 + (i % 3) * 0.006, tones[i]); });
  return h + '</g>';
};
/* 没拆的奶茶：封口杯 + 贴在旁边的吸管 */
const sprTea = (x, y, s, k) => {
  const L = v => 0.3 + 0.7 * k * v;
  return `<g transform="translate(${R(x)},${R(y)}) scale(${R2(s)})"><ellipse cx="0" cy="0.003" rx="0.05" ry="0.014" fill="#000" opacity=".45"/>` +
    `<path d="M-0.036,0 L-0.047,-0.15 L0.047,-0.15 L0.036,0 Q0,0.01 -0.036,0 Z" fill="${hex(176 * L(1), 150 * L(1), 118 * L(1))}"/>` +
    `<path d="M-0.037,-0.012 L-0.04,-0.05 Q0,-0.04 0.04,-0.05 L0.037,-0.012 Q0,0 -0.037,-0.012 Z" fill="${hex(52 * L(1), 38 * L(1), 30 * L(1))}"/>` +
    `<path d="M-0.0445,-0.11 L-0.047,-0.15 L0.047,-0.15 L0.0445,-0.11 Q0,-0.1 -0.0445,-0.11 Z" fill="${hex(232 * L(1), 226 * L(1), 214 * L(1))}"/>` +
    `<ellipse cx="0" cy="-0.15" rx="0.047" ry="0.012" fill="${hex(238 * L(1.05), 238 * L(1.05), 240 * L(1.05))}"/>` +
    `<path d="M-0.03,-0.14 L-0.026,-0.02" stroke="#fff" stroke-width="0.007" opacity="${R2(0.18 + 0.35 * k)}"/>` +
    `<path d="M0.058,-0.012 L0.066,-0.185" stroke="${hex(210 * L(1), 214 * L(1), 220 * L(1))}" stroke-width="0.011" stroke-linecap="round"/></g>`;
};
/* 一碗盖着保鲜膜的汤圆：q 为压扁比例 */
const sprBowl = (x, y, s, k, q) => {
  const L = v => clamp(v * (0.28 + 0.72 * k), 0, 255), ry = 0.085 * q;
  return `<g transform="translate(${R(x)},${R(y)}) scale(${R2(s)})"><ellipse cx="0.004" cy="0.004" rx="0.075" ry="${R2(0.07 * q * 100) / 100}" fill="#000" opacity=".5"/>` +
    `<path d="M-0.085,${-0.052} Q-0.08,-0.004 -0.04,0 L0.04,0 Q0.08,-0.004 0.085,-0.052 Z" fill="${hex(L(205), L(208), L(212))}"/>` +
    `<path d="M-0.04,0 L0.04,0 Q0.08,-0.004 0.085,-0.052 Q0.05,-0.012 -0.04,0 Z" fill="#000" opacity=".25"/>` +
    `<ellipse cx="0" cy="-0.052" rx="0.085" ry="${R2(ry * 1000) / 1000}" fill="${hex(L(232), L(234), L(238))}"/>` +
    `<ellipse cx="0" cy="-0.05" rx="0.072" ry="${R2(ry * 0.82 * 1000) / 1000}" fill="${hex(L(150), L(146), L(134))}"/>` +
    [[-0.03, -0.052], [0.008, -0.06], [0.036, -0.046], [-0.006, -0.04]].map(c => `<ellipse cx="${c[0]}" cy="${c[1]}" rx="0.021" ry="${R2(0.021 * Math.max(q, 0.5) * 1000) / 1000}" fill="${hex(L(238), L(236), L(228))}"/>`).join('') +
    /* 保鲜膜：一层灰白的雾面 + 两道高光 */
    `<ellipse cx="0" cy="-0.054" rx="0.086" ry="${R2(ry * 1.02 * 1000) / 1000}" fill="${hex(L(225), L(235), L(245))}" opacity=".3"/>` +
    `<path d="M-0.06,${R2((-0.054 - ry * 0.45) * 1000) / 1000} Q-0.01,${R2((-0.054 - ry * 0.2) * 1000) / 1000} 0.035,${R2((-0.054 - ry * 0.72) * 1000) / 1000}" stroke="#fff" stroke-width="0.006" fill="none" opacity="${R2(0.25 + 0.6 * k)}" stroke-linecap="round"/>` +
    `<path d="M-0.02,${R2((-0.054 + ry * 0.5) * 1000) / 1000} Q0.03,${R2((-0.054 + ry * 0.2) * 1000) / 1000} 0.066,${R2((-0.054 + ry * 0.35) * 1000) / 1000}" stroke="#fff" stroke-width="0.004" fill="none" opacity="${R2(0.15 + 0.45 * k)}" stroke-linecap="round"/></g>`;
};
/* 多肉小盆 */
const sprPlant = (x, y, s, k) => {
  const g = v => hex(40 * (0.4 + 0.6 * k) * v, 86 * (0.4 + 0.6 * k) * v, 64 * (0.4 + 0.6 * k) * v);
  let h = `<g transform="translate(${R(x)},${R(y)}) scale(${R2(s)})"><ellipse cx="0" cy="0.003" rx="0.045" ry="0.012" fill="#000" opacity=".4"/><path d="M-0.035,-0.055 L-0.028,0 L0.028,0 L0.035,-0.055 Z" fill="${hex(170 * (0.35 + 0.65 * k), 160 * (0.35 + 0.65 * k), 150 * (0.35 + 0.65 * k))}"/>`;
  for (let i = 0; i < 7; i++) { const a = -Math.PI + i / 6 * Math.PI; h += `<ellipse cx="${R2(Math.cos(a) * 0.03 * 100) / 100}" cy="${R2((-0.066 + Math.sin(a) * 0.022) * 1000) / 1000}" rx="0.02" ry="0.011" transform="rotate(${Math.round(a * 180 / Math.PI)} ${R2(Math.cos(a) * 0.03 * 100) / 100} ${R2((-0.066 + Math.sin(a) * 0.022) * 1000) / 1000})" fill="${g(0.8 + (i % 3) * 0.2)}"/>`; }
  return h + `<ellipse cx="0" cy="-0.072" rx="0.014" ry="0.011" fill="${g(1.5)}"/></g>`;
};

const OFF = { eye: [-3.4, 2.62, 0.2], at: [1.2, 0.42, 5.25], fov: 64 };
const A17 = { z: 4.6 };                 /* A-17 桌面范围 x 0~0.75，z 3.85~5.35 */
/* st = {mode:'live'|'pb', screen:'on'|'dim', person, door, figure, chair:'out', mop} */
const officeA = (key, st) => {
  const W = 1280, H = 720, id = 'tya-' + key + '-';
  const live = st.mode === 'live', dim = st.screen === 'dim', mk = dim ? 0.12 : 1;
  const lights = [
    { p: [0.24, 1.07, A17.z], c: [0.72, 0.87, 1], i: 0.7 * mk, dir: [-1, 0, 0], cos0: 0.3, cos1: -0.35, a: 0.06, shk: 0.03 },
    { p: [0.2, 0.9, A17.z], c: [0.72, 0.87, 1], i: 0.06 * mk, a: 0.05, sh: false, max: 1.3 },
    { p: OFF.eye, c: [0.8, 0.92, 0.86], i: 1.0, a: 3, sh: false },
    { p: [2.35, 2.25, 14.1], c: [0.12, 1, 0.42], i: 0.1, sh: false, max: 6, a: 0.3 }
  ];
  for (let z = 1.5; z < 14; z += 3) lights.push({ p: [8.75, 1.7, z], c: [0.3, 0.46, 0.85], i: 0.16, sh: false, max: 7, a: 0.6 });
  if (st.door) lights.push({ p: [2.35, 1.7, 15.0], c: [1, 0.93, 0.78], i: 5.5, dir: v3.nrm([-0.05, -0.22, -1]), cos0: 0.75, cos1: 0.35, a: 0.4 });
  const S = R3({ W, H, id, eye: OFF.eye, at: OFF.at, fov: OFF.fov, amb: [0.009, 0.011, 0.012], lights, exp: 1.55, hemi: true, thr: 7, minPx: 9 });
  const rnd = rng(1703);

  /* ---- 壳：地面、墙、窗、天花 ---- */
  S.group(null, () => {
    S.face([[-5, 0, -1], [9.2, 0, -1], [9.2, 0, 14.5], [-5, 0, 14.5]], [0, 1, 0], MT.carpet);
    let d = '';
    for (let x = -4.5; x <= 9; x += 0.5) { const s = S.seg([x, 0.002, -0.5], [x, 0.002, 14.5]); if (s) d += `M${R(s[0])},${R(s[1])}L${R(s[2])},${R(s[3])}`; }
    for (let z = 0; z <= 14.5; z += 0.5) { const s = S.seg([-5, 0.002, z], [9.2, 0.002, z]); if (s) d += `M${R(s[0])},${R(s[1])}L${R(s[2])},${R(s[3])}`; }
    S.raw(`<path d="${d}" stroke="#000" stroke-width=".7" opacity=".22" fill="none"/>`);
  }, -10);
  S.group(null, () => {
    /* 远墙 z=14.5：门洞 x 1.55~3.15 */
    const zf = 14.5, wm = MT.wall;
    S.face([[-5, 0, zf], [1.55, 0, zf], [1.55, 2.75, zf], [-5, 2.75, zf]], [0, 0, -1], wm);
    S.face([[3.15, 0, zf], [9.2, 0, zf], [9.2, 2.75, zf], [3.15, 2.75, zf]], [0, 0, -1], wm);
    S.face([[1.55, 2.2, zf], [3.15, 2.2, zf], [3.15, 2.75, zf], [1.55, 2.75, zf]], [0, 0, -1], wm);
    S.box(-3.6, 1.15, zf - 0.06, -1.9, 2.1, zf, MT.mon, { cast: false, f: MT.scrOff });
    S.box(4.2, 0, zf - 0.45, 8.6, 1.05, zf, M(0.3, 0.31, 0.33, { sub: 2 }), { cast: false });
    if (st.door) {
      S.face([[1.55, 0, zf + 2.2], [3.15, 0, zf + 2.2], [3.15, 2.2, zf + 2.2], [1.55, 2.2, zf + 2.2]], [0, 0, -1], { flat: '#d9d2bd' });
      S.face([[1.55, 0, zf], [3.15, 0, zf], [3.15, 0, zf + 2.2], [1.55, 0, zf + 2.2]], [0, 1, 0], { flat: '#b9b29c' });
      S.face([[1.55, 0, zf], [1.55, 2.2, zf], [1.55, 2.2, zf + 2.2], [1.55, 0, zf + 2.2]], [1, 0, 0], { flat: '#a39d8a' });
      S.face([[3.15, 0, zf], [3.15, 2.2, zf], [3.15, 2.2, zf + 2.2], [3.15, 0, zf + 2.2]], [-1, 0, 0], { flat: '#cfc8b2' });
      S.box(1.5, 0, zf - 0.75, 1.55, 2.2, zf, M(0.1, 0.12, 0.13, { e: [0.02, 0.02, 0.018] }), { cast: false });
    } else {
      S.face([[1.55, 0, zf], [3.15, 0, zf], [3.15, 2.2, zf], [1.55, 2.2, zf]], [0, 0, -1], M(0.03, 0.04, 0.045, { e: [0.004, 0.006, 0.006] }));
      S.box(2.33, 0, zf - 0.02, 2.37, 2.2, zf, M(0.3, 0.3, 0.3), { cast: false });
    }
    S.box(1.45, 0, zf - 0.04, 1.55, 2.26, zf, M(0.25, 0.25, 0.26), { cast: false });
    S.box(3.15, 0, zf - 0.04, 3.25, 2.26, zf, M(0.25, 0.25, 0.26), { cast: false });
    S.box(1.45, 2.2, zf - 0.04, 3.25, 2.26, zf, M(0.25, 0.25, 0.26), { cast: false });
    S.box(2.1, 2.34, zf - 0.05, 2.6, 2.52, zf, M(0.1, 0.4, 0.2, { e: [0.05, 0.75, 0.28] }), { cast: false });
    /* 右墙 x=9.2：落地窗 */
    const xr = 9.2;
    S.face([[xr, 0, -1], [xr, 0.3, -1], [xr, 0.3, 14.5], [xr, 0, 14.5]], [-1, 0, 0], M(0.3, 0.3, 0.31));
    S.face([[xr, 2.45, -1], [xr, 2.75, -1], [xr, 2.75, 14.5], [xr, 2.45, 14.5]], [-1, 0, 0], M(0.3, 0.3, 0.31));
    for (let z = -1; z < 14.5; z += 1.55) {
      const z1 = Math.min(z + 1.55, 14.5);
      S.face([[xr, 0.3, z], [xr, 2.45, z], [xr, 2.45, z1], [xr, 0.3, z1]], [-1, 0, 0], M(0.02, 0.03, 0.05, { e: [0.005 + rnd() * 0.002, 0.009 + rnd() * 0.002, 0.021] }));
    }
    /* 窗外：对面楼的轮廓和零星的灯 */
    let dots = '', far = '';
    for (let i = 0; i < 9; i++) {
      const z0 = -0.6 + i * 1.7 + rnd() * 0.5, hgt = 0.7 + rnd() * 1.1, a = S.P([xr + 0.02, 0.3, z0]), b = S.P([xr + 0.02, 0.3, z0 + 0.9 + rnd() * 0.6]), c = S.P([xr + 0.02, 0.3 + hgt, z0]);
      if (a && b && c) far += `<path d="M${R(a[0])},${R(a[1])}L${R(c[0])},${R(c[1])}L${R(b[0])},${R(c[1] + (b[1] - a[1]))}L${R(b[0])},${R(b[1])}Z" fill="#05080d" opacity=".55"/>`;
    }
    for (let i = 0; i < 80; i++) {
      const p = S.P([xr + 0.01, 0.4 + rnd() * 1.35, -0.5 + rnd() * 14.8]); if (!p) continue;
      const warm = rnd() < 0.55, r = 0.6 + rnd() * 1.4;
      dots += `<circle cx="${R(p[0])}" cy="${R(p[1])}" r="${R(r)}" fill="${warm ? '#ffd9a0' : '#bcd8ff'}" opacity="${R2(0.1 + rnd() * 0.4)}"/>`;
    }
    S.raw(far + `<g filter="url(#${id}b1)">${dots}</g>`);
    for (let z = -1; z <= 14.5; z += 1.55) S.box(xr - 0.07, 0.3, z - 0.03, xr, 2.45, z + 0.03, M(0.16, 0.17, 0.18), { cast: false });
    S.box(xr - 0.07, 1.42, -1, xr, 1.46, 14.5, M(0.16, 0.17, 0.18), { cast: false });
    S.face([[-5, 2.75, -1], [9.2, 2.75, -1], [9.2, 2.75, 14.5], [-5, 2.75, 14.5]], [0, -1, 0], MT.ceil);
    for (let x = -2.4; x < 9; x += 2.4) for (let z = 6; z < 14.4; z += 2.4) S.face([[x, 2.745, z], [x + 0.6, 2.745, z], [x + 0.6, 2.745, z + 1.2], [x, 2.745, z + 1.2]], [0, -1, 0], M(0.62, 0.64, 0.66));
  }, -9);

  /* ---- 工位 ---- */
  const scrs = {};
  const bench = (sx, zs, n, tag) => {
    for (let i = n - 1; i >= 0; i--) {
      const z0 = zs + i * 1.5, z1 = z0 + 1.5, zc = z0 + 0.75, isA = tag === 'A' && Math.abs(zc - A17.z) < 0.01;
      S.group([sx, 0.8, zc], () => {
        /* 远侧（+x）一半 */
        if (live ? rnd() < 0.7 : true) chair(S, sx + 1.22 + rnd() * 0.12, zc + (rnd() - 0.5) * 0.3, Math.PI + (rnd() - 0.5) * 0.5);
        S.box(sx + 0.72, 0, z0 + 0.02, sx + 0.75, 0.72, z0 + 0.05, MT.leg, { cast: false });
        S.box(sx + 0.025, 0.72, z0, sx + 0.775, 0.745, z1, MT.top, { cast: true });
        if (live ? rnd() < 0.6 : true) monitor(S, sx + 0.2, zc + (rnd() - 0.5) * 0.2, 1, MT.scrOff, { cast: false });
        if (!live && rnd() < 0.7) S.box(sx + 0.3, 0.745, zc + 0.35, sx + 0.42, 0.745 + 0.1 + rnd() * 0.15, zc + 0.47, M(0.2 + rnd() * 0.3, 0.2 + rnd() * 0.2, 0.2 + rnd() * 0.2), { cast: false });
        /* 脊背隔板 */
        S.box(sx - 0.025, 0, z0, sx + 0.025, 1.14, z1, MT.part, { t: MT.partTop });
        /* 近侧（-x）一半：先画桌下的，再画桌面 */
        S.box(sx - 0.3, 0.08, z1 - 0.47, sx - 0.06, 0.6, z1 - 0.04, M(0.15, 0.15, 0.16), { cast: false });
        S.box(sx - 0.75, 0, z0 + 0.02, sx - 0.72, 0.72, z0 + 0.05, MT.leg, { cast: false });
        S.box(sx - 0.775, 0.72, z0, sx - 0.025, 0.745, z1, MT.top);
        if (isA) {
          deskA17();
        } else {
          if (live ? rnd() < 0.72 : true) monitor(S, sx - 0.2, zc + (rnd() - 0.5) * 0.25, -1, MT.scrOff, { cast: false });
          if (live ? rnd() < 0.45 : true) S.box(sx - 0.56, 0.745, zc - 0.22, sx - 0.42, 0.763, zc + 0.22, MT.key, { cast: false });
          if (live) { if (rnd() < 0.3) S.box(sx - 0.62, 0.745, z0 + 0.12, sx - 0.24, 0.745 + 0.26, z0 + 0.52, MT.card, { cast: false, yaw: (rnd() - 0.5) * 0.4 }); }
          else {
            if (rnd() < 0.8) S.box(sx - 0.34, 0.745, z0 + 0.14, sx - 0.24, 0.745 + 0.1, z0 + 0.24, M(0.4 + rnd() * 0.3, 0.3 + rnd() * 0.3, 0.3 + rnd() * 0.3), { cast: false });
            if (rnd() < 0.7) S.box(sx - 0.6, 0.745, z1 - 0.5, sx - 0.36, 0.745 + 0.03 + rnd() * 0.07, z1 - 0.2, M(0.5, 0.5, 0.48), { cast: false, yaw: (rnd() - 0.5) * 0.6 });
            if (rnd() < 0.5) S.spr([sx - 0.3, 0.745, z1 - 0.2], (x, y, s) => sprPlant(x, y, s, 0.12));
          }
        }
        /* 近端的短隔板 */
        S.box(sx - 0.4, 0.745, z0 - 0.012, sx - 0.025, 1.08, z0 + 0.012, MT.part, { t: MT.partTop, cast: !isA });
        /* 椅子 */
        if (isA) chairA17();
        else if (live ? rnd() < 0.78 : true) chair(S, sx - 1.0 - rnd() * 0.16, zc + (rnd() - 0.5) * 0.3, (rnd() - 0.5) * (live ? 0.5 : 0.9), !live && rnd() < 0.3 ? { m: M(0.2, 0.13, 0.13, { sub: 1, rnd: 0.035 }) } : null);
      });
    }
  };
  /* A-17：亮着的屏幕和桌上的东西 */
  const kS = dim ? 0.2 : 1;
  const deskA17 = () => {
    const z = A17.z, scrM = M(0.02, 0.02, 0.03, { e: dim ? [0.045, 0.06, 0.08] : [0.62, 0.74, 0.9] });
    const q = monitor(S, 0.575, z, -1, scrM, { cast: false });
    scrs.q = q;
    const scr = dim
      ? `<rect width="160" height="90" fill="#08111b"/><rect x="50" y="41" width="60" height="5" rx="2" fill="#8fb6d8" opacity=".55"/>`
      : `<rect width="160" height="90" fill="url(#${id}scr)"/><rect x="14" y="9" width="96" height="64" rx="2" fill="#f7fafd"/><rect x="14" y="9" width="96" height="7" fill="#c7d6e4"/><rect x="20" y="23" width="50" height="3.5" fill="#8fa3b6"/><rect x="20" y="31" width="74" height="3" fill="#aebdcc"/><rect x="20" y="38" width="64" height="3" fill="#aebdcc"/><rect x="20" y="45" width="36" height="3" fill="#aebdcc"/><rect x="20" y="58" width="22" height="8" rx="2" fill="#5d8fc4"/><rect x="116" y="16" width="36" height="50" rx="2" fill="#e3edf6"/><rect x="120" y="22" width="20" height="3" fill="#9fb2c4"/><rect x="120" y="29" width="26" height="3" fill="#b9c8d6"/><rect y="83" width="160" height="7" fill="#d5e2ee"/>`;
    S.raw(S.plane(q.tl, q.tr, q.bl, 160, 90, scr));
    S.box(0.2, 0.745, z - 0.22, 0.34, 0.763, z + 0.22, MT.key, { cast: false });
    S.box(0.23, 0.745, z + 0.27, 0.29, 0.772, z + 0.35, MT.key, { cast: false });
    if (live) {
      /* 白菊在最里面，相框朝着椅子，碗在近处；奶茶在另一边 */
      S.spr([0.53, 0.745, z + 0.62], (x, y, s) => sprMums(x, y, s, 0.95 * kS, 5));
      const fc = [0.37, z + 0.5], hw = 0.078, y0 = 0.745, y1 = 0.955, n = [-0.8, -0.6], t = [-0.6, 0.8];
      S.box(fc[0] - 0.011, y0, fc[1] - hw, fc[0] + 0.011, y1, fc[1] + hw, MT.frame, { yaw: 0.6435, piv: fc, cast: false });
      const o = [fc[0] + n[0] * 0.014, fc[1] + n[1] * 0.014], iw = hw - 0.013;
      S.raw(S.plane([o[0] + t[0] * iw, y1 - 0.013, o[1] + t[1] * iw], [o[0] - t[0] * iw, y1 - 0.013, o[1] - t[1] * iw], [o[0] + t[0] * iw, y0 + 0.022, o[1] + t[1] * iw], 60, 80,
        `<rect width="60" height="80" fill="url(#${id}ph)"/><ellipse cx="30" cy="33" rx="11.5" ry="13.5" fill="#59626a"/><path d="M7,80 Q9,53 30,50 Q51,53 53,80 Z" fill="#48515a"/><rect width="60" height="80" fill="none" stroke="#e9ecee" stroke-width="5"/>`));
      S.spr([0.14, 0.745, z + 0.56], (x, y, s) => sprBowl(x, y, s, 0.85 * kS, S.ell([0.14, 0.745, z + 0.56]) * 1.2));
      S.spr([0.13, 0.745, z - 0.5], (x, y, s) => sprTea(x, y, s, 0.7 * kS));
    } else {
      /* 十一月：她自己的东西还在 */
      S.spr([0.52, 0.745, z + 0.56], (x, y, s) => sprPlant(x, y, s, 0.8 * kS));
      S.spr([0.16, 0.745, z - 0.5], (x, y, s) => sprTea(x, y, s, 0.65 * kS));
      S.box(0.1, 0.745, z + 0.46, 0.3, 0.752, z + 0.64, M(0.85, 0.8, 0.45, { sub: 1 }), { cast: false, yaw: 0.2 });
      S.box(0.36, 0.745, z + 0.38, 0.44, 0.745 + 0.11, z + 0.46, M(0.75, 0.62, 0.4, { sub: 1 }), { cast: false });
    }
    if (st.person) {
      /* 伏在桌上的背影：只有轮廓。头枕在叠起来的小臂上，屏幕在头顶和肩线上留一道冷光 */
      const dk = '#07090b', hair = '#040506', rim = dim ? '#222c34' : '#7f95a6';
      const hip = [-0.5, 0.55, z + 0.02], back = [-0.34, 0.86, z + 0.02], sh = [-0.12, 0.98, z + 0.01], hd = [0.15, 0.915, z - 0.01];
      const eL = [0.06, 0.8, z + 0.24], eR = [0.06, 0.8, z - 0.24], hL = [0.22, 0.8, z - 0.03], hR = [0.21, 0.8, z + 0.05];
      S.occ.push([-0.5, 0.5, z - 0.2, 0.12, 1.02, z + 0.2]);
      const off = ' transform="translate(-1.6,2.2)"';
      S.raw(`<g>` + limb(S, eL, hL, 0.09, dk) + limb(S, eR, hR, 0.09, dk) +
        limb(S, [-0.12, 0.95, z + 0.19], eL, 0.105, dk) + limb(S, [-0.12, 0.95, z - 0.19], eR, 0.105, dk) +
        limb(S, [-0.13, 0.985, z - 0.15], [-0.13, 0.985, z + 0.15], 0.16, rim, ' opacity=".55"') +
        limb(S, hip, back, 0.36, dk) + limb(S, back, sh, 0.38, dk) + limb(S, [-0.13, 0.985, z - 0.15], [-0.13, 0.985, z + 0.15], 0.16, dk, off) +
        blob(S, hd, 0.098, rim, 0, ' opacity=".9"') + blob(S, hd, 0.098, hair, 0, off) + blob(S, [0.07, 0.9, z], 0.08, hair) + `</g>`);
    }
  };
  const chairA17 = () => {
    if (st.chair === 'out') chair(S, -2.0, A17.z - 1.25, 2.1);
    else if (st.person) chair(S, -0.52, A17.z + 0.02, 0.04);
    else chair(S, -0.84, A17.z + 0.12, 0.45);
  };
  bench(4.775, 0.1, 9, 'B');
  bench(0.775, 2.35, 7, 'A');
  /* 过道里剩下的东西 */
  if (live) {
    S.group([-1.6, 0.2, 7.6], () => { S.box(-1.9, 0, 7.3, -1.35, 0.4, 7.85, MT.card, { yaw: 0.3 }); S.box(-1.82, 0.4, 7.36, -1.4, 0.72, 7.8, MT.card, { yaw: 0.1 }); });
    S.group([-2.6, 0.2, 10.5], () => { S.box(-2.9, 0, 10.2, -2.3, 0.45, 10.8, MT.card, { yaw: -0.2 }); });
    S.group([2.6, 0.5, 2.2], () => chair(S, 2.55, 2.4, 2.4));
  }
  if (st.mop) {
    /* 倒在过道里的拖把 */
    S.group([-1.2, 0.1, 6.6], () => {
      const a = [-1.5, 0.03, 6.2], b = [-0.75, 0.03, 7.35];
      S.raw(limb(S, a, b, 0.03, '#59666c') + limb(S, [-1.62, 0.03, 6.3], [-1.4, 0.03, 6.12], 0.11, '#4b575c', ' stroke-linecap="butt"') + limb(S, [-1.72, 0.03, 6.22], [-1.5, 0.03, 6.04], 0.14, '#6c787c', ' stroke-linecap="butt" stroke-dasharray="2 1.2"'));
    });
  }
  /* 门口拿拖把的人影（逆光，只有剪影） */
  if (st.figure) {
    S.group([2.3, 1, 14.4], () => {
      const x = 2.42, z = 14.75, dk = '#0a0b0c';
      S.raw(`<g>` + limb(S, [x - 0.09, 0.05, z], [x - 0.08, 0.8, z], 0.14, dk) + limb(S, [x + 0.09, 0.05, z], [x + 0.07, 0.8, z], 0.14, dk) +
        limb(S, [x, 0.82, z], [x, 1.3, z], 0.36, dk) + limb(S, [x - 0.17, 1.33, z], [x + 0.17, 1.33, z], 0.13, dk) + blob(S, [x, 1.52, z], 0.105, dk) +
        limb(S, [x + 0.2, 1.3, z], [x + 0.34, 1.0, z - 0.05], 0.09, dk) + limb(S, [x - 0.2, 1.3, z], [x - 0.22, 0.86, z], 0.09, dk) +
        limb(S, [x + 0.36, 1.5, z - 0.05], [x + 0.36, 0.06, z - 0.05], 0.03, dk) + limb(S, [x + 0.22, 0.05, z - 0.05], [x + 0.5, 0.05, z - 0.05], 0.1, dk) + `</g>`);
    }, 1);
  }

  /* ---- 合成 ---- */
  const q = scrs.q, sc = [S.P(q.tl), S.P(q.tr), S.P(q.br), S.P(q.bl)];
  const gx = (sc[0][0] + sc[2][0]) / 2, gy = (sc[0][1] + sc[2][1]) / 2;
  const v = vign(id + 'vg', W, H, 0.78, 0.38), sl = scan(id + 'sl', 3, 0.09);
  const glowA = dim ? 0.08 : 0.42;
  const defs = blurF(id + 'b1', 1.1) + blurF(id + 'b8', 9, 80) + blurF(id + 'b30', 34, 150) +
    lgU(id + 'scr', 0, 0, 160, 90, [[0, '#8fbbe2'], [1, '#c3daf0']]) + lgU(id + 'ph', 0, 0, 0, 80, [[0, '#a9b2b8'], [1, '#7f898f']]) +
    camF(id + 'cam', W, H, { blur: 0.7, mat: satMat(0.5, [0.93, 1.03, 0.98], 1.0), grain: 0.2, freq: 0.82, seed: st.seed || 11 }) +
    rgU(id + 'gl', gx, gy, 260, [[0, '#bfe0ff', glowA], [0.22, '#9cc8f0', glowA * 0.4], [1, '#9cc8f0', 0]]) + v.def + sl.def;
  const geo = S.out();
  const body = `<defs>${defs}${S.defs()}</defs><g filter="url(#${id}cam)"><rect width="${W}" height="${H}" fill="#050607"/>` + geo +
    `<rect width="${W}" height="${H}" fill="url(#${id}gl)" style="mix-blend-mode:screen"/>` +
    `<polygon points="${sc.map(p => R(p[0]) + ',' + R(p[1])).join(' ')}" fill="#dff0ff" opacity="${dim ? 0.1 : 0.4}" filter="url(#${id}b8)" style="mix-blend-mode:screen"/>` +
    (st.door ? (() => { const a = S.P([2.35, 1.2, 14.5]); return `<ellipse cx="${R(a[0])}" cy="${R(a[1])}" rx="80" ry="110" fill="#fff1d0" opacity=".3" filter="url(#${id}b30)" style="mix-blend-mode:screen"/>`; })() : '') +
    `</g>` + sl.el(W, H) + v.el;
  return { svg: body };
};
/* 机位只算一次：给文字层取百分比位置（照片替换后也用同一组数） */
const offCam = () => once('offCam', () => R3({ W: 1280, H: 720, eye: OFF.eye, at: OFF.at, fov: OFF.fov }));
const phOpt = (key, k) => { const p = TY.photos && TY.photos[key]; return p && typeof p === 'object' && !bad[key] ? p[k] : null; };
const a17Quad = () => once('a17q', () => {
  const pq = phOpt('cam_a', 'quad'); if (pq) return pq;
  const S = offCam(), x = 0.545, z = A17.z, w = 0.61, y0 = 0.87, y1 = 1.23, zl = z + w / 2 - 0.012, zr = z - w / 2 + 0.012;
  return [[x, y1 - 0.012, zl], [x, y1 - 0.012, zr], [x, y0 + 0.02, zr], [x, y0 + 0.02, zl]].map(p => S.pct(p));
});
const a17At = (u, v) => { const q = a17Quad(), tx = q[0][0] + (q[1][0] - q[0][0]) * u, ty = q[0][1] + (q[1][1] - q[0][1]) * u, bx = q[3][0] + (q[2][0] - q[3][0]) * u, by = q[3][1] + (q[2][1] - q[3][1]) * u; return [tx + (bx - tx) * v, ty + (by - ty) * v]; };
const officePic = (key, st, o, defTs) => {
  o = o || {};
  const S = offCam(), tag = phOpt(key, 'tag') || S.pct([0.5, 1.6, A17.z]);
  const ts = o.ts === false || o.ts === '' ? '' : (o.ts || defTs || '');
  let ov = osd('CH4 运营A区', { ts, ch: o.ch, tag: o.tag });
  const sv = () => once('off:' + key, () => officeA(key, st).svg);
  if (o.zoom) {
    /* 数字变焦：矢量直接裁 viewBox，只留角标 */
    const c = S.P([0.3, 0.9, A17.z]), zf = o.zoom === true ? 2.4 : clamp(+o.zoom || 2.4, 1.2, 4), zw = 1280 / zf, zh = zw * 9 / 16;
    const vb = [clamp(c[0] - zw / 2, 0, 1280 - zw), clamp(c[1] - zh / 2, 0, 720 - zh), zw, zh];
    return TY.pic(key, () => svg(1280, 720, sv(), { vb: vb.map(R).join(' ') }), osd('CH4 运营A区', { ts, ch: o.ch, tag: o.tag || '数字变焦' }), { cls: 'ty-pic-cctv ty-pic-zoom', w: 1280, h: 720, args: o, st: (za => `--tyz:${R2(zf)};--tyzx:${R2(za ? za[0] : (vb[0] + zw / 2) / 12.8)}%;--tyzy:${R2(za ? za[1] : (vb[1] + zh / 2) / 7.2)}%`)(phOpt(key, 'zoomAt')) });
  }
  ov += ovT('A-17', { cls: 'ty-ov-tag', l: tag[0], t: tag[1], fs: 1.3, tf: 'translate(-50%,-100%)', org: 'center bottom' });
  if (st.mode === 'live' && o.cursor !== false) {
    /* 屏幕上的指针：默认自己慢慢挪；TY.camCursor(el,u,v) 可以接管 */
    if (!cssExtra) {
      const pts = [[0.3, 0.4], [0.34, 0.42], [0.52, 0.55], [0.55, 0.56], [0.55, 0.3], [0.71, 0.33], [0.72, 0.6], [0.4, 0.7], [0.22, 0.5], [0.3, 0.4]];
      cssExtra = '@keyframes ty-ov-cur{' + pts.map((p, i) => { const c = a17At(p[0], p[1]); return `${Math.round(i / (pts.length - 1) * 100)}%{left:${R2(c[0])}%;top:${R2(c[1])}%}`; }).join('') + '}';
      putCss();
    }
    const c0 = a17At(0.3, 0.4);
    ov += `<i class="ty-ov-cur ty-ov-idle" style="left:${R2(c0[0])}%;top:${R2(c0[1])}%"></i>`;
  }
  return TY.pic(key, () => svg(1280, 720, sv()), ov, { cls: 'ty-pic-cctv', w: 1280, h: 720, args: o });
};
A.cam_a = o => officePic('cam_a', { mode: 'live', screen: 'on', seed: 11 }, o);
A.pb_0247 = o => officePic('pb_0247', { mode: 'pb', screen: 'on', person: true, seed: 23 }, o, '2026-11-03 02:47:16');
A.pb_0400 = o => officePic('pb_0400', { mode: 'pb', screen: 'dim', person: true, seed: 31 }, o, '2026-11-03 04:00:00');
A.pb_0540 = o => officePic('pb_0540', { mode: 'pb', screen: 'dim', person: true, door: true, figure: true, seed: 43 }, o, '2026-11-03 05:40:21');
A.pb_0552 = o => officePic('pb_0552', { mode: 'pb', screen: 'on', door: true, chair: 'out', mop: true, seed: 57 }, o, '2026-11-03 05:52:48');
/* A-17 屏幕四角（百分比；左上、右上、右下、左下），给想把指针映射到屏幕上的人用 */
A.cam_a.screen = () => a17Quad().map(p => [R2(p[0]), R2(p[1])]);
/* 把一张 cam_a 画面里的指针挪到屏幕的 (u,v)（0~1）。el 为 .ty-pic 或它的祖先元素 */
TY.camCursor = function(el, u, v){
  const c = el && el.querySelector && el.querySelector('.ty-ov-cur'); if (!c) return;
  const p = a17At(clamp(+u || 0, 0, 1), clamp(+v || 0, 0, 1));
  c.classList.remove('ty-ov-idle'); c.style.left = R2(p[0]) + '%'; c.style.top = R2(p[1]) + '%';
};

/* ================= 其余四路摄像头：前台 / 走廊 / 茶水间 / 机房 ================= */
/* 房间外壳：地、顶、四面墙（朝里）。m = {floor, ceil, wall}，skip 里写不要的面 'f','c','n'(近 z0),'k'(远 z1),'l','r' */
const shell = (S, x0, x1, z0, z1, h, m, skip) => {
  skip = skip || '';
  const sf = mm => Object.assign({ soft: 1 }, mm);
  S.group(null, () => {
    if (skip.indexOf('f') < 0) S.face([[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]], [0, 1, 0], sf(m.floor));
  }, -10);
  S.group(null, () => {
    if (skip.indexOf('k') < 0) S.face([[x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1]], [0, 0, -1], sf(m.wall));
    if (skip.indexOf('l') < 0) S.face([[x0, 0, z0], [x0, h, z0], [x0, h, z1], [x0, 0, z1]], [1, 0, 0], sf(m.wallL || m.wall));
    if (skip.indexOf('r') < 0) S.face([[x1, 0, z0], [x1, h, z0], [x1, h, z1], [x1, 0, z1]], [-1, 0, 0], sf(m.wallR || m.wall));
    if (skip.indexOf('c') < 0) S.face([[x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1]], [0, -1, 0], sf(m.ceil));
  }, -9);
};
/* 地砖缝 */
const tileLines = (S, x0, x1, z0, z1, step, op) => {
  let d = '';
  for (let x = x0; x <= x1 + 1e-6; x += step) { const s = S.seg([x, 0.002, z0], [x, 0.002, z1]); if (s) d += `M${R(s[0])},${R(s[1])}L${R(s[2])},${R(s[3])}`; }
  for (let z = z0; z <= z1 + 1e-6; z += step) { const s = S.seg([x0, 0.002, z], [x1, 0.002, z]); if (s) d += `M${R(s[0])},${R(s[1])}L${R(s[2])},${R(s[3])}`; }
  return `<path d="${d}" stroke="#000" stroke-width=".8" opacity="${op || 0.25}" fill="none"/>`;
};
/* 监控成像的统一后期 */
const camWrap = (id, W, H, defs, inner, o) => {
  o = o || {};
  const v = vign(id + 'vg', W, H, o.vig == null ? 0.78 : o.vig, o.vin == null ? 0.38 : o.vin), sl = scan(id + 'sl', 3, 0.09);
  return `<defs>${defs}${camF(id + 'cam', W, H, { blur: 0.7, mat: satMat(o.sat == null ? 0.5 : o.sat, o.tint || [0.93, 1.03, 0.98], o.gain || 1), grain: o.grain || 0.2, freq: 0.82, seed: o.seed || 3 })}${v.def}${sl.def}</defs>` +
    `<g filter="url(#${id}cam)"><rect width="${W}" height="${H}" fill="#050607"/>${inner}</g>` + sl.el(W, H) + v.el;
};
const glowAt = (S, p, rx, ry, col, op, fid) => { const a = S.P(p); return a ? `<ellipse cx="${R(a[0])}" cy="${R(a[1])}" rx="${rx}" ry="${ry}" fill="${col}" opacity="${op}" filter="url(#${fid})" style="mix-blend-mode:screen"/>` : ''; };
const pctBox = (C, q) => { const p = q.map(C.pct); const l = Math.min(p[0][0], p[3][0]), r = Math.max(p[1][0], p[2][0]), t = Math.min(p[0][1], p[1][1]), b = Math.max(p[2][1], p[3][1]); return { l, t, w: r - l, h: b - t, rot: Math.atan2((p[1][1] - p[0][1]) * 9, (p[1][0] - p[0][0]) * 16) * 180 / Math.PI }; };
/* 盆栽的叶子（二维） */
const sprFoliage = (x, y, s, k, seed) => {
  const rnd = rng(seed || 3); let h = `<g transform="translate(${R(x)},${R(y)}) scale(${R2(s)})">`;
  for (let i = 0; i < 16; i++) { const a = -Math.PI * (0.08 + rnd() * 0.84), l = 0.35 + rnd() * 0.45, ex = Math.cos(a) * l, ey = Math.sin(a) * l - 0.15, v = (0.5 + rnd() * 0.6) * k; h += `<path d="M0,0 Q${R2(ex * 0.3)},${R2(ey * 0.9)} ${R2(ex)},${R2(ey + 0.12)} Q${R2(ex * 0.5)},${R2(ey * 0.6)} 0,0" fill="${hex(26 * v, 52 * v, 40 * v)}"/>`; }
  return h + '</g>';
};

/* ---------- CH1 前台 ---------- */
const FRONT = { eye: [0.25, 2.9, -1.6], at: [0.25, 0.98, 6.2], fov: 72, scr: [[-1.95, 2.42, 6.13], [2.45, 2.42, 6.13], [2.45, 1.52, 6.13], [-1.95, 1.52, 6.13]] };
const frontSvg = () => {
  const W = 1280, H = 720, id = 'tya-cam_front-';
  const lights = [
    { p: [0.25, 1.95, 5.5], c: [0.5, 0.72, 1], i: 1.7, dir: v3.nrm([0, -0.25, -1]), cos0: 0.25, cos1: -0.3, a: 0.3, shk: 0.05 },
    { p: [-1.72, 1.25, 3.2], c: [0.8, 0.9, 1], i: 0.07, a: 0.05, sh: false, max: 2.2 },
    { p: [-4.3, 2.3, 2.2], c: [0.12, 1, 0.42], i: 0.16, sh: false, max: 4.5, a: 0.3 },
    { p: FRONT.eye, c: [0.8, 0.92, 0.86], i: 0.9, a: 3, sh: false }
  ];
  const S = R3({ W, H, id, eye: FRONT.eye, at: FRONT.at, fov: FRONT.fov, amb: [0.009, 0.011, 0.012], lights, exp: 1.55, hemi: true, thr: 7, minPx: 10 });
  const rnd = rng(77);
  shell(S, -4.6, 5.2, -2.2, 6.2, 2.95, { floor: M(0.2, 0.2, 0.21, { sub: 7, sub0: 3 }), wall: M(0.3, 0.3, 0.31, { sub: 5, sub0: 2 }), ceil: M(0.5, 0.5, 0.5, { sub: 4, sub0: 2 }), wallL: M(0.36, 0.36, 0.37, { sub: 4, sub0: 1 }), wallR: M(0.36, 0.36, 0.37, { sub: 4, sub0: 1 }) });
  S.group(null, () => S.raw(tileLines(S, -4.6, 5.2, -2.2, 6.2, 0.8, 0.3)), -9.5);
  /* 背景墙：竖条格栅 + 电子屏 + 圆环标 */
  S.group(null, () => {
    let d = '';
    for (let x = -4.4; x < 5.2; x += 0.2) { const a = S.P([x, 0, 6.195]), b = S.P([x, 2.95, 6.195]); if (a && b) d += `M${R(a[0])},${R(a[1])}L${R(b[0])},${R(b[1])}`; }
    S.raw(`<path d="${d}" stroke="#000" stroke-width="1" opacity=".22"/>`);
    const q = FRONT.scr;
    S.box(q[0][0] - 0.07, q[2][1] - 0.07, 6.1, q[1][0] + 0.07, q[0][1] + 0.07, 6.2, M(0.03, 0.03, 0.035), { cast: false });
    const sp = q.map(S.P);
    S.raw(`<polygon points="${sp.map(p => R(p[0]) + ',' + R(p[1])).join(' ')}" fill="url(#${id}scr)"/>` +
      `<path d="M${R(sp[3][0] + 14)},${R(sp[0][1] + (sp[3][1] - sp[0][1]) * 0.56)} H${R(sp[2][0] - 14)}" stroke="#9cc6ff" stroke-width=".8" opacity=".35"/>`);
    const c = S.P([-3.3, 1.95, 6.19]), s = S.ppm([-3.3, 1.95, 6.19]);
    S.raw(`<g fill="none" stroke="${S.col([-3.3, 1.95, 6.19], [0, 0, -1], M(0.7, 0.7, 0.72))}" stroke-width="${R(0.035 * s)}"><circle cx="${R(c[0])}" cy="${R(c[1])}" r="${R(0.26 * s)}"/><path d="M${R(c[0] - 0.4 * s)},${R(c[1])} a${R(0.4 * s)},${R(0.4 * s)} 0 0 1 ${R(0.4 * s)},${R(-0.4 * s)}" opacity=".6"/></g>`);
  }, -8);
  /* 左墙：通往电梯厅的玻璃门 + 出口灯 */
  S.group(null, () => {
    S.face([[-4.595, 0, 1.2], [-4.595, 2.25, 1.2], [-4.595, 2.25, 3.2], [-4.595, 0, 3.2]], [1, 0, 0], M(0.03, 0.04, 0.05, { e: [0.004, 0.012, 0.009] }));
    S.box(-4.6, 0, 1.12, -4.54, 2.32, 1.2, M(0.22, 0.22, 0.23), { cast: false }); S.box(-4.6, 0, 3.2, -4.54, 2.32, 3.28, M(0.22, 0.22, 0.23), { cast: false });
    S.box(-4.6, 2.25, 1.12, -4.54, 2.32, 3.28, M(0.22, 0.22, 0.23), { cast: false }); S.box(-4.6, 0, 2.18, -4.56, 2.25, 2.22, M(0.22, 0.22, 0.23), { cast: false });
    S.box(-4.6, 2.4, 1.95, -4.55, 2.58, 2.45, M(0.1, 0.4, 0.2, { e: [0.05, 0.75, 0.28] }), { cast: false });
  }, -8);
  /* 天花筒灯（都关着） */
  S.group(null, () => { let h = ''; for (let x = -3.6; x < 5; x += 1.6) for (let z = 2.6; z < 6; z += 1.6) { const p = S.P([x, 2.945, z]); if (p) { const s = S.ppm([x, 2.945, z]); h += `<ellipse cx="${R(p[0])}" cy="${R(p[1])}" rx="${R(0.07 * s)}" ry="${R(0.07 * s * S.ell([x, 2.945, z]))}" fill="#0b0d0e" opacity=".7"/>`; } } S.raw(h); }, -7);
  /* 前台：台面略挑出，正面一道灯槽（没开） */
  S.group([0.25, 0.6, 4.4], () => {
    S.box(-1.9, 0, 4.05, 2.4, 1.04, 4.75, M(0.52, 0.52, 0.5, { sub: 4, sub0: 2 }));
    S.box(-1.9, 0.86, 4.04, 2.4, 0.9, 4.05, M(0.04, 0.04, 0.05), { cast: false });
    S.box(-1.96, 1.04, 3.98, 2.46, 1.1, 4.8, M(0.2, 0.2, 0.21, { sub: 2 }), { cast: false });
    const c = S.P([0.25, 0.48, 4.045]), s = S.ppm([0.25, 0.48, 4.045]);
    S.raw(`<g fill="none" stroke="#000" opacity=".28" stroke-width="${R(0.03 * s)}"><circle cx="${R(c[0])}" cy="${R(c[1])}" r="${R(0.17 * s)}"/><path d="M${R(c[0] - 0.27 * s)},${R(c[1])} a${R(0.27 * s)},${R(0.27 * s)} 0 0 1 ${R(0.27 * s)},${R(-0.27 * s)}"/></g>`);
    /* 台面上：两台背对镜头的显示器、登记本、桌牌、一小盆枯掉的绿植 */
    S.box(-0.9, 1.1, 4.5, -0.3, 1.5, 4.54, MT.mon, { cast: false }); S.box(1.0, 1.1, 4.5, 1.6, 1.5, 4.54, MT.mon, { cast: false });
    S.box(0.1, 1.1, 4.12, 0.5, 1.115, 4.4, M(0.7, 0.7, 0.66, { sub: 1 }), { cast: false, yaw: 0.15 });
    S.box(-1.55, 1.1, 4.1, -1.25, 1.24, 4.16, M(0.6, 0.6, 0.6), { cast: false });
    S.spr([2.05, 1.1, 4.3], (x, y, s) => `<rect x="${R(x - 0.07 * s)}" y="${R(y - 0.12 * s)}" width="${R(0.14 * s)}" height="${R(0.12 * s)}" fill="#3a3d40"/>` + sprFoliage(x, y - 0.1 * s, s * 0.42, 0.9, 9));
  });
  /* 访客登记机 */
  S.group([-1.7, 0.6, 3.3], () => {
    S.box(-1.9, 0, 3.2, -1.5, 0.05, 3.6, M(0.1, 0.1, 0.11), { cast: false });
    S.box(-1.75, 0.05, 3.32, -1.65, 1.0, 3.46, M(0.2, 0.2, 0.21));
    S.box(-1.9, 1.0, 3.3, -1.5, 1.34, 3.36, M(0.08, 0.08, 0.09), { cast: false, f: M(0.1, 0.1, 0.1, { e: [0.2, 0.25, 0.3] }) });
  });
  /* 没人收的快递：堆在前台左边 */
  S.group([-3.0, 0.3, 4.5], () => {
    const bx = [[-3.5, 4.25, 0.55, 0.38, 0.5, 0.1], [-2.85, 4.3, 0.5, 0.52, 0.45, -0.2], [-3.4, 4.85, 0.4, 0.3, 0.4, 0.3], [-2.75, 3.75, 0.42, 0.3, 0.38, 0.5]];
    for (const b of bx) S.box(b[0], 0, b[1], b[0] + b[2], b[3], b[1] + b[4], M(0.4 + rnd() * 0.06, 0.31 + rnd() * 0.04, 0.2, { sub: 1 }), { yaw: b[5] });
    S.box(-3.4, 0.38, 4.3, -3.0, 0.62, 4.65, MT.card, { yaw: -0.25 }); S.box(-2.8, 0.52, 4.35, -2.45, 0.7, 4.65, M(0.5, 0.5, 0.52, { sub: 1 }), { yaw: 0.2 });
    S.box(-3.25, 0.62, 4.35, -3.05, 0.74, 4.55, M(0.42, 0.33, 0.22), { yaw: 0.5, cast: false });
  });
  S.group([-1.6, 1.2, 4.4], () => { S.box(-1.75, 1.1, 4.3, -1.35, 1.3, 4.65, MT.card, { yaw: 0.2, cast: false }); S.box(-1.7, 1.3, 4.35, -1.45, 1.42, 4.57, M(0.5, 0.5, 0.52), { yaw: -0.3, cast: false }); });
  /* 等候区：沙发、茶几、落地绿植 */
  S.group([4.2, 0.4, 3.6], () => {
    S.box(3.55, 0, 2.5, 4.5, 0.42, 4.9, M(0.13, 0.14, 0.16, { sub: 2, rnd: 0.04 }));
    S.box(4.28, 0.42, 2.5, 4.5, 0.85, 4.9, M(0.13, 0.14, 0.16, { sub: 2, rnd: 0.04 }));
    S.box(3.55, 0.42, 4.7, 4.28, 0.62, 4.9, M(0.13, 0.14, 0.16, { rnd: 0.04 })); S.box(3.55, 0.42, 2.5, 4.28, 0.62, 2.7, M(0.13, 0.14, 0.16, { rnd: 0.04 }));
  });
  S.group([2.8, 0.3, 3.4], () => { S.box(2.5, 0, 3.0, 2.54, 0.3, 3.04, MT.leg, { cast: false }); S.box(3.06, 0, 3.0, 3.1, 0.3, 3.04, MT.leg, { cast: false }); S.box(2.45, 0.3, 2.95, 3.15, 0.36, 3.95, M(0.4, 0.4, 0.4, { sub: 2 })); S.box(2.6, 0.36, 3.2, 2.9, 0.38, 3.6, M(0.7, 0.68, 0.62), { cast: false, yaw: 0.3 }); });
  S.group([4.4, 0.8, 5.5], () => { S.box(4.2, 0, 5.3, 4.6, 0.5, 5.7, M(0.3, 0.3, 0.3)); S.spr([4.4, 0.5, 5.5], (x, y, s) => sprFoliage(x, y, s * 1.5, 0.7, 4)); });
  S.group([-3.9, 0.8, 5.6], () => { S.box(-4.1, 0, 5.4, -3.7, 0.5, 5.8, M(0.3, 0.3, 0.3)); S.spr([-3.9, 0.5, 5.6], (x, y, s) => sprFoliage(x, y, s * 1.6, 0.6, 12)); });
  const q = FRONT.scr.map(S.P), geo = S.out();
  const defs = blurF(id + 'b8', 10, 80) + blurF(id + 'b30', 30, 150) + lgU(id + 'scr', 0, q[0][1], 0, q[3][1], [[0, '#2f5690'], [0.55, '#1d3d6e'], [1, '#17335f']]) + S.defs();
  const inner = geo + `<polygon points="${q.map(p => R(p[0]) + ',' + R(p[1])).join(' ')}" fill="#8fc0ff" opacity=".3" filter="url(#${id}b8)" style="mix-blend-mode:screen"/>` +
    glowAt(S, [0.25, 1.95, 6.1], 400, 150, '#5f9bea', 0.25, id + 'b30') + glowAt(S, [-1.7, 1.17, 3.3], 14, 10, '#cfe6ff', 0.5, id + 'b8');
  return svg(W, H, camWrap(id, W, H, defs, inner, { seed: 5 }));
};
A.cam_front = o => {
  o = o || {};
  const C = once('frontCam', () => R3({ W: 1280, H: 720, eye: FRONT.eye, at: FRONT.at, fov: FRONT.fov })), b = pctBox(C, FRONT.scr);
  const fs = b.w * 0.051;
  const ov = osd('CH1 前台', o) +
    `<span class="ty-ov-led" style="left:${R2(b.l)}%;top:${R2(b.t + b.h * 0.17)}%;width:${R2(b.w)}%;text-align:center;font-size:${R2(fs)}cqw;font-weight:500">今日在岗：<b>0</b> 人 ｜ 数字员工：<b>7</b></span>` +
    `<span class="ty-ov-led ty-ov-mq" style="left:${R2(b.l + b.w * 0.04)}%;top:${R2(b.t + b.h * 0.66)}%;width:${R2(b.w * 0.92)}%;font-size:${R2(fs * 0.72)}cqw;color:#bcd9f7"><span>让思念有回音　　　　　　让思念有回音　　　　　　让思念有回音　　　　　　让思念有回音　　　　　　</span></span>`;
  return TY.pic('cam_front', () => once('s:cam_front', frontSvg), ov, { cls: 'ty-pic-cctv', w: 1280, h: 720, args: o });
};

/* ---------- CH2 走廊：感应灯只亮着一盏 ---------- */
const hallSvg = () => {
  const W = 1280, H = 720, id = 'tya-cam_hall-', LZ = 13.2;
  const lights = [
    { p: [0, 2.52, LZ], c: [1, 0.96, 0.86], i: 2.6, dir: [0, -1, 0], cos0: 0.55, cos1: 0.05, a: 0.25, shk: 0.05 },
    { p: [0, 2.3, 27.4], c: [0.12, 1, 0.42], i: 0.2, sh: false, max: 8, a: 0.3 },
    { p: [0.6, 2.45, 0.2], c: [0.8, 0.92, 0.86], i: 0.9, a: 3, sh: false }
  ];
  const S = R3({ W, H, id, eye: [0.62, 2.45, 0.2], at: [-0.25, 0.95, 12], fov: 62, amb: [0.008, 0.01, 0.011], lights, exp: 1.6, hemi: true, thr: 6, minPx: 9 });
  shell(S, -1.1, 1.1, -0.5, 28, 2.6, { floor: M(0.3, 0.3, 0.31, { sub: 8, sub0: 4 }), wall: M(0.5, 0.5, 0.5, { sub: 3, sub0: 1 }), wallL: M(0.52, 0.52, 0.5, { sub: 8, sub0: 4 }), wallR: M(0.52, 0.52, 0.5, { sub: 8, sub0: 4 }), ceil: M(0.6, 0.6, 0.6, { sub: 8, sub0: 4 }) });
  S.group(null, () => S.raw(tileLines(S, -1.1, 1.1, -0.5, 28, 0.6, 0.2)), -9.5);
  S.group(null, () => {
    /* 踢脚线 + 两侧的门 */
    S.box(-1.1, 0, 0.6, -1.085, 0.08, 28, M(0.2, 0.2, 0.21, { sub: 3 }), { cast: false }); S.box(1.085, 0, 0.6, 1.1, 0.08, 28, M(0.2, 0.2, 0.21, { sub: 3 }), { cast: false });
    for (let z = 3.2; z < 27; z += 4.4) {
      S.box(-1.1, 0, z - 0.06, -1.07, 2.16, z + 1.0, M(0.2, 0.2, 0.21), { cast: false });
      S.box(-1.1, 0, z, -1.05, 2.1, z + 0.94, M(0.26, 0.19, 0.13, { sub: 2 }), { cast: false });
      S.box(-1.05, 1.0, z + 0.8, -1.0, 1.03, z + 0.9, M(0.6, 0.6, 0.6), { cast: false });
      S.box(-1.1, 1.5, z + 1.12, -1.085, 1.62, z + 1.42, M(0.55, 0.55, 0.52), { cast: false });
    }
    for (let z = 5.6; z < 27; z += 8.8) {
      S.box(1.07, 0, z - 0.06, 1.1, 2.16, z + 1.9, M(0.2, 0.2, 0.21), { cast: false });
      S.face([[1.065, 0.1, z], [1.065, 2.1, z], [1.065, 2.1, z + 1.84], [1.065, 0.1, z + 1.84]], [-1, 0, 0], M(0.03, 0.04, 0.05, { e: [0.003, 0.005, 0.007] }));
      S.box(1.05, 0, z + 0.9, 1.1, 2.1, z + 0.94, M(0.2, 0.2, 0.21), { cast: false });
    }
    /* 消防栓箱 */
    S.box(1.0, 0.5, 10.4, 1.1, 1.3, 11.05, M(0.42, 0.08, 0.07, { sub: 1 }), { cast: false });
    /* 尽头：防火门 + 出口灯 */
    S.box(-0.8, 0, 27.9, 0.8, 2.15, 28, M(0.3, 0.31, 0.33, { sub: 1 }), { cast: false });
    S.box(-0.02, 0, 27.88, 0.02, 2.15, 27.9, M(0.1, 0.1, 0.1), { cast: false });
    S.box(-0.3, 2.25, 27.9, 0.3, 2.45, 28, M(0.1, 0.4, 0.2, { e: [0.06, 0.8, 0.3] }), { cast: false });
    /* 天花：一排筒灯，只有一盏亮 */
    let h = '';
    for (let z = 3.6; z < 27; z += 2.4) { const p = S.P([0, 2.595, z]); if (!p) continue; const s = S.ppm([0, 2.595, z]), on = Math.abs(z - LZ) < 0.1; h += `<ellipse cx="${R(p[0])}" cy="${R(p[1])}" rx="${R(0.085 * s)}" ry="${R(0.085 * s * S.ell([0, 2.595, z]))}" fill="${on ? '#fff6dc' : '#0d0f10'}"${on ? '' : ' opacity=".8"'}/>`; }
    S.raw(h);
  }, -8);
  /* 墙边：一把没人坐的椅子、一辆保洁车 */
  S.group([-0.75, 0.5, 15.3], () => chair(S, -0.72, 15.3, 0.25));
  S.group([0.7, 0.5, 19], () => { S.box(0.45, 0.12, 18.6, 0.98, 0.85, 19.5, M(0.25, 0.27, 0.3, { sub: 1 })); S.box(0.55, 0.85, 18.7, 0.9, 1.05, 19.0, M(0.2, 0.3, 0.42), { cast: false }); S.box(0.92, 0.85, 19.35, 0.95, 1.5, 19.38, M(0.5, 0.5, 0.5), { cast: false }); });
  const lp = S.P([0, 2.6, LZ]), fp = S.P([0, 0, LZ]), geo = S.out();
  const defs = blurF(id + 'b8', 8, 80) + blurF(id + 'b30', 26, 150) + S.defs();
  const inner = geo + `<ellipse cx="${R(lp[0])}" cy="${R(lp[1])}" rx="46" ry="26" fill="#fff3d2" opacity=".55" filter="url(#${id}b8)" style="mix-blend-mode:screen"/>` +
    `<ellipse cx="${R(fp[0])}" cy="${R(fp[1] + 4)}" rx="70" ry="13" fill="#fff0cf" opacity=".28" filter="url(#${id}b8)" style="mix-blend-mode:screen"/>` +
    `<ellipse cx="${R(fp[0])}" cy="${R(fp[1] + 40)}" rx="26" ry="70" fill="#fff0cf" opacity=".1" filter="url(#${id}b30)" style="mix-blend-mode:screen"/>` +
    glowAt(S, [0, 2.35, 27.9], 30, 20, '#35ff8a', 0.5, id + 'b8');
  return svg(W, H, camWrap(id, W, H, defs, inner, { seed: 9, sat: 0.55 }));
};
A.cam_hall = o => TY.pic('cam_hall', () => once('s:cam_hall', hallSvg), osd('CH2 走廊', o), { cls: 'ty-pic-cctv', w: 1280, h: 720, args: o });

/* ---------- CH3 茶水间：白板 ---------- */
const TEA = { eye: [0.3, 2.68, -1.75], at: [-0.05, 1.02, 4.4], fov: 70, wb: [[-1.85, 2.12, 4.36], [1.55, 2.12, 4.36], [1.55, 0.86, 4.36], [-1.85, 0.86, 4.36]] };
const teaSvg = () => {
  const W = 1280, H = 720, id = 'tya-cam_tea-';
  const lights = [
    { p: [2.1, 1.25, 2.75], c: [0.62, 0.86, 1], i: 0.9, dir: v3.nrm([-1, 0.05, 0.1]), cos0: 0.25, cos1: -0.3, a: 0.12, shk: 0.05 },
    { p: [-2.3, 1.05, 2.1], c: [1, 0.35, 0.2], i: 0.012, sh: false, max: 1.4, a: 0.03 },
    { p: TEA.eye, c: [0.8, 0.92, 0.86], i: 1.5, a: 2.6, sh: false }
  ];
  const S = R3({ W, H, id, eye: TEA.eye, at: TEA.at, fov: TEA.fov, amb: [0.01, 0.012, 0.013], lights, exp: 1.55, hemi: true, thr: 7, minPx: 10 });
  shell(S, -2.8, 2.8, -2.3, 4.4, 2.8, { floor: M(0.26, 0.26, 0.26, { sub: 7, sub0: 3 }), wall: M(0.44, 0.45, 0.45, { sub: 5, sub0: 2 }), ceil: M(0.5, 0.5, 0.5, { sub: 3, sub0: 1 }) });
  S.group(null, () => S.raw(tileLines(S, -2.8, 2.8, -2.3, 4.4, 0.6, 0.28)), -9.5);
  /* 后墙：白板（铝框 + 笔槽）、停了的钟 */
  S.group(null, () => {
    const q = TEA.wb;
    S.box(q[0][0] - 0.035, q[2][1] - 0.035, 4.35, q[1][0] + 0.035, q[0][1] + 0.035, 4.4, M(0.55, 0.56, 0.58), { cast: false });
    S.face(q, [0, 0, -1], M(0.88, 0.89, 0.88, { sub: 4, sub0: 2, soft: 1 }));
    S.box(q[0][0] + 0.6, q[2][1] - 0.06, 4.28, q[1][0] - 0.6, q[2][1] - 0.035, 4.36, M(0.5, 0.5, 0.52), { cast: false });
    const y = q[2][1] - 0.035; [[-0.6, '#16181b'], [-0.44, '#1f3f7a'], [-0.28, '#7a1f1f']].forEach(m => S.box(m[0], y, 4.3, m[0] + 0.12, y + 0.02, 4.325, M(0.3, 0.3, 0.3), { cast: false, f: { flat: m[1] }, t: { flat: m[1] } }));
    S.box(0.3, y, 4.29, 0.44, y + 0.04, 4.34, M(0.2, 0.25, 0.4), { cast: false });
    const c = S.P([2.2, 2.3, 4.39]), s = S.ppm([2.2, 2.3, 4.39]);
    S.raw(`<circle cx="${R(c[0])}" cy="${R(c[1])}" r="${R(0.15 * s)}" fill="${S.col([2.2, 2.3, 4.39], [0, 0, -1], M(0.8, 0.8, 0.78))}" stroke="#14171a" stroke-width="${R(0.015 * s)}"/><path d="M${R(c[0])},${R(c[1])} l${R(-0.06 * s)},${R(-0.07 * s)} M${R(c[0])},${R(c[1])} l${R(0.1 * s)},${R(0.02 * s)}" stroke="#14171a" stroke-width="${R(0.012 * s)}"/>`);
  }, -8);
  /* 左墙：冰箱 + 操作台（水槽、微波炉、咖啡机、一排没带走的杯子）+ 吊柜 */
  S.group([-2.45, 1, 3.9], () => { S.box(-2.8, 0, 3.55, -2.1, 1.85, 4.3, M(0.5, 0.51, 0.52, { sub: 2 })); S.box(-2.1, 0.5, 3.6, -2.08, 1.7, 3.64, M(0.25, 0.25, 0.26), { cast: false }); S.box(-2.12, 0.92, 3.55, -2.1, 0.935, 4.3, M(0.1, 0.1, 0.1), { cast: false }); });
  S.group([-2.5, 0.9, 1.6], () => {
    S.box(-2.8, 0, -0.2, -2.2, 0.86, 3.5, M(0.34, 0.35, 0.36, { sub: 2 }));
    S.box(-2.8, 0.86, -0.2, -2.16, 0.9, 3.5, M(0.6, 0.6, 0.58, { sub: 3, sub0: 1 }));
    S.box(-2.72, 0.9, 2.75, -2.3, 1.18, 3.3, M(0.12, 0.12, 0.13, { sub: 1 }), { r: M(0.03, 0.03, 0.035) });          /* 微波炉 */
    S.box(-2.7, 0.9, 1.95, -2.38, 1.26, 2.3, M(0.1, 0.1, 0.11), { cast: false });                                   /* 咖啡机 */
    S.box(-2.379, 1.02, 2.07, -2.37, 1.05, 2.1, M(0.3, 0.1, 0.1, { e: [0.9, 0.15, 0.08] }), { cast: false });
    S.box(-2.65, 0.895, 0.9, -2.3, 0.905, 1.5, M(0.25, 0.26, 0.27), { cast: false });                              /* 水槽 */
    S.box(-2.72, 0.9, 1.15, -2.68, 1.12, 1.19, M(0.6, 0.6, 0.6), { cast: false });
    const mugs = [[0.0, 0.7, 0.68, 0.62], [0.14, 0.3, 0.28, 0.3], [0.28, 0.65, 0.7, 0.75], [0.42, 0.75, 0.6, 0.3], [0.56, 0.72, 0.72, 0.7], [0.05, 0.3, 0.42, 0.55, 0.15], [0.2, 0.72, 0.72, 0.7, 0.15], [0.36, 0.6, 0.3, 0.3, 0.15], [0.5, 0.3, 0.3, 0.32, 0.15]];
    for (const m of mugs) S.box(-2.62 + (m[4] || 0), 0.9, m[0], -2.53 + (m[4] || 0), 1.0, m[0] + 0.09, M(m[1], m[2], m[3], { rnd: 0.012 }), { cast: false });
    S.box(-2.8, 1.5, -0.2, -2.45, 2.2, 3.5, M(0.36, 0.37, 0.38, { sub: 2 }), { cast: false });
  });
  /* 右墙：自动售货机（亮着）和饮水机 */
  S.group([2.45, 1, 2.75], () => {
    S.box(2.3, 0, 2.25, 2.8, 1.9, 3.25, M(0.08, 0.09, 0.1, { sub: 1 }), { l: M(0.1, 0.1, 0.1, { e: [0.32, 0.5, 0.62] }), cast: false });
    const a = [2.295, 1.82, 3.17], b = [2.295, 1.82, 2.33], c = [2.295, 0.55, 3.17];
    let rows = `<rect width="84" height="127" fill="url(#${id}vm)"/>`;
    for (let r = 0; r < 5; r++) { rows += `<rect x="4" y="${r * 21 + 20}" width="60" height="1.5" fill="#2c3a44"/>`; for (let k = 0; k < 6; k++) rows += `<rect x="${7 + k * 9.5}" y="${r * 21 + 6}" width="6" height="14" rx="1" fill="${['#7d8f9b', '#6a7f70', '#8a7d6a', '#7b6f86', '#5f7f8d'][(r + k * 2) % 5]}"/>`; }
    rows += `<rect x="68" y="6" width="12" height="60" fill="#1b252c"/><rect x="70" y="10" width="8" height="5" fill="#9fe3b0"/>`;
    S.raw(S.plane(a, b, c, 84, 127, rows));
  });
  S.group([2.55, 0.6, 0.8], () => { S.box(2.4, 0, 0.6, 2.8, 1.0, 1.0, M(0.55, 0.56, 0.56, { sub: 1 })); S.box(2.46, 1.0, 0.66, 2.74, 1.42, 0.94, M(0.25, 0.4, 0.55, { sub: 1, rnd: 0.03 }), { cast: false }); S.box(2.395, 0.78, 0.7, 2.4, 0.8, 0.73, M(0.1, 0.1, 0.1, { e: [0.9, 0.1, 0.05] }), { cast: false }); S.box(2.395, 0.78, 0.86, 2.4, 0.8, 0.89, M(0.1, 0.1, 0.1, { e: [0.05, 0.3, 0.9] }), { cast: false }); });
  /* 中间：桌子和三把椅子，一把被拖开；垃圾桶 */
  const cm = { m: M(0.3, 0.31, 0.33, { sub: 1, rnd: 0.03, thin: 0.2 }) };
  S.group([0.3, 0.5, 2.75], () => chair(S, 0.35, 2.8, -Math.PI / 2 - 0.2, cm));
  S.group([0.15, 0.6, 1.75], () => {
    S.box(0.1, 0, 1.7, 0.2, 0.72, 1.8, MT.leg, { cast: false });
    S.box(-0.45, 0.72, 1.2, 0.75, 0.76, 2.3, M(0.62, 0.6, 0.56, { sub: 3, sub0: 1, rnd: 0.02 }));
    S.box(0.3, 0.76, 1.85, 0.39, 0.86, 1.94, M(0.8, 0.8, 0.78, { rnd: 0.012 }), { cast: false });
    S.box(-0.2, 0.76, 1.45, 0.08, 0.775, 1.67, M(0.82, 0.8, 0.74), { cast: false, yaw: 0.4 });
  });
  S.group([-0.95, 0.5, 1.8], () => chair(S, -0.98, 1.8, 0.1, cm));
  S.group([1.55, 0.5, 0.7], () => chair(S, 1.6, 0.65, 2.3, cm));
  S.group([-1.75, 0.3, 4.05], () => S.box(-1.95, 0, 3.9, -1.6, 0.55, 4.25, M(0.2, 0.21, 0.22, { rnd: 0.02 })));
  const vq = [[2.295, 1.82, 3.17], [2.295, 1.82, 2.33], [2.295, 0.55, 2.33], [2.295, 0.55, 3.17]].map(S.P), geo = S.out();
  const defs = blurF(id + 'b8', 9, 80) + blurF(id + 'b30', 30, 150) + lgU(id + 'vm', 0, 0, 0, 127, [[0, '#dff1ff'], [1, '#a8c6dc']]) + S.defs();
  const inner = geo + `<polygon points="${vq.map(p => R(p[0]) + ',' + R(p[1])).join(' ')}" fill="#cfeaff" opacity=".4" filter="url(#${id}b8)" style="mix-blend-mode:screen"/>` + glowAt(S, [2.2, 1.2, 2.75], 150, 170, '#8cc4ec', 0.22, id + 'b30');
  return svg(W, H, camWrap(id, W, H, defs, inner, { seed: 14 }));
};
/* 白板上的字：一行一行往下，最后一行固定是“一诺走好” */
const TEA_LINES = [
  ['再见 17 楼', 7, 5, 2.7, -2.5, '#16191d'],
  ['黄姨保重', 56, 8, 2.1, 2, '#22355c'],
  ['群别退', 10, 29, 2.1, 1.5, '#6a2626'],
  ['散伙饭 AA 记得转', 40, 31, 1.9, -1.5, '#16191d'],
  ['江湖再见，各位', 6, 51, 1.9, -2, '#24483a'],
  ['谁的杯子没拿？', 54, 53, 1.8, 2.5, '#22355c'],
  ['一诺走好', 34, 75, 2.5, -1, '#16191d']
];
A.cam_tea = o => {
  const C = once('teaCam', () => R3({ W: 1280, H: 720, eye: TEA.eye, at: TEA.at, fov: TEA.fov })), b = pctBox(C, TEA.wb);
  let ov = osd('CH3 茶水间', o);
  for (const L of TEA_LINES) ov += ovT(L[0], { cls: 'ty-ov-hand ty-ov-wb', l: b.l + b.w * L[1] / 100, t: b.t + b.h * L[2] / 100, fs: L[3] * b.w / 46, rot: L[4], c: L[5], st: 'opacity:.88;' });
  return TY.pic('cam_tea', () => once('s:cam_tea', teaSvg), ov, { cls: 'ty-pic-cctv', w: 1280, h: 720, args: o });
};

/* ---------- CH5 机房门口：绿灯 ---------- */
const roomSvg = () => {
  const W = 1280, H = 720, id = 'tya-cam_room-';
  const lights = [
    { p: [0.25, 2.32, 5.55], c: [0.1, 1, 0.35], i: 0.5, a: 0.12, shk: 0.05 },
    { p: [1.05, 1.32, 5.82], c: [0.1, 1, 0.35], i: 0.02, sh: false, max: 1.6, a: 0.02 },
    { p: [0.25, 0.05, 5.7], c: [0.45, 0.7, 1], i: 0.03, sh: false, max: 2.2, a: 0.25 },
    { p: [-0.7, 2.5, 0.2], c: [0.8, 0.92, 0.86], i: 0.75, a: 3, sh: false }
  ];
  const S = R3({ W, H, id, eye: [-0.75, 2.5, 0.2], at: [0.3, 1.0, 6], fov: 60, amb: [0.008, 0.01, 0.011], lights, exp: 1.6, hemi: true, thr: 6, minPx: 9 });
  const rnd = rng(31);
  shell(S, -1.4, 1.6, -0.5, 6, 2.7, { floor: M(0.3, 0.31, 0.33, { sub: 7, sub0: 3 }), wall: M(0.45, 0.46, 0.46, { sub: 5, sub0: 2 }), ceil: M(0.4, 0.4, 0.4, { sub: 4, sub0: 2 }), wallL: M(0.45, 0.46, 0.46, { sub: 5, sub0: 3 }), wallR: M(0.45, 0.46, 0.46, { sub: 5, sub0: 3 }) });
  S.group(null, () => S.raw(tileLines(S, -1.4, 1.6, -0.5, 6, 0.6, 0.3)), -9.5);
  S.group(null, () => {
    /* 钢门 + 门框 + 观察窗（里面机柜的灯） */
    S.box(-0.35, 0, 5.9, 0.85, 2.14, 6, M(0.18, 0.19, 0.2), { cast: false });
    S.face([[-0.27, 0.02, 5.895], [0.77, 0.02, 5.895], [0.77, 2.06, 5.895], [-0.27, 2.06, 5.895]], [0, 0, -1], M(0.36, 0.38, 0.4, { sub: 3, sub0: 1 }));
    const a = [0.02, 1.72, 5.89], b = [0.48, 1.72, 5.89], c = [0.02, 1.28, 5.89];
    let led = `<rect width="46" height="44" fill="#03070a"/>`;
    for (let i = 0; i < 46; i++) { const col = rnd() < 0.62 ? '#39ff8a' : rnd() < 0.7 ? '#4db4ff' : '#ffb13d'; led += `<rect x="${R(3 + Math.floor(rnd() * 5) * 8.4 + rnd() * 3)}" y="${R(3 + rnd() * 38)}" width="1.6" height="1.1" fill="${col}" opacity="${R2(0.45 + rnd() * 0.55)}"/>`; }
    for (let i = 1; i < 5; i++) led += `<rect x="${i * 8.6 + 1}" y="0" width=".7" height="44" fill="#0c1418"/>`;
    led += `<path d="M0,0L46,44M46,0L0,44M23,0V44M0,22H46" stroke="#243038" stroke-width=".35" opacity=".8"/>`;
    S.raw(S.plane(a, b, c, 46, 44, led));
    S.box(0.6, 0.98, 5.84, 0.72, 1.02, 5.895, M(0.6, 0.6, 0.6), { cast: false });
    S.box(-0.02, 1.9, 5.885, 0.52, 2.0, 5.895, M(0.7, 0.62, 0.2), { cast: false });               /* 空白的黄牌 */
    /* 门禁面板 + 门头状态灯 */
    S.box(0.98, 1.15, 5.94, 1.14, 1.45, 6, M(0.07, 0.07, 0.08), { cast: false });
    S.box(1.03, 1.38, 5.935, 1.09, 1.405, 5.94, M(0.1, 0.3, 0.1, { e: [0.1, 1.2, 0.4] }), { cast: false });
    S.box(0.14, 2.22, 5.9, 0.36, 2.34, 6, M(0.1, 0.3, 0.1, { e: [0.12, 1.4, 0.45] }), { cast: false });
    /* 线槽、配电箱、灭火器 */
    S.box(-1.4, 2.4, 5.6, 1.6, 2.52, 5.95, M(0.3, 0.31, 0.32, { sub: 1 }), { cast: false });
    S.box(1.3, 2.4, -0.5, 1.6, 2.52, 5.6, M(0.3, 0.31, 0.32, { sub: 3 }), { cast: false });
    S.box(-1.4, 1.0, 3.6, -1.32, 1.75, 4.2, M(0.24, 0.27, 0.3, { sub: 1 }), { cast: false });
    S.box(-1.4, 1.05, 2.3, -1.3, 1.5, 2.7, M(0.2, 0.06, 0.055), { cast: false });
  }, -8);
  S.group([-1.15, 0.3, 5.3], () => { S.box(-1.3, 0, 5.15, -1.06, 0.52, 5.39, M(0.22, 0.05, 0.045, { rnd: 0.05 })); S.box(-1.2, 0.52, 5.24, -1.15, 0.62, 5.29, M(0.1, 0.1, 0.1), { cast: false }); });
  S.group([1.2, 0.4, 4.2], () => { S.box(0.95, 0, 3.9, 1.5, 0.5, 4.5, MT.card, { yaw: 0.15 }); S.box(1.0, 0.5, 3.98, 1.42, 0.86, 4.4, MT.card, { yaw: -0.1 }); });
  const fl = S.P([0.25, 0, 5.2]), geo = S.out();
  const defs = blurF(id + 'b8', 7, 80) + blurF(id + 'b30', 30, 150) + S.defs();
  const inner = geo + glowAt(S, [0.25, 2.28, 5.9], 26, 16, '#4dff97', 0.85, id + 'b8') + glowAt(S, [0.25, 2.2, 5.9], 190, 150, '#2de07a', 0.22, id + 'b30') + glowAt(S, [1.06, 1.39, 5.93], 7, 6, '#7dffb0', 0.9, id + 'b8') +
    glowAt(S, [0.25, 1.5, 5.89], 40, 38, '#3fd3a0', 0.2, id + 'b8') + `<ellipse cx="${R(fl[0])}" cy="${R(fl[1])}" rx="80" ry="26" fill="#39ff8a" opacity=".1" filter="url(#${id}b30)" style="mix-blend-mode:screen"/>`;
  return svg(W, H, camWrap(id, W, H, defs, inner, { seed: 21, sat: 0.7, tint: [0.95, 1.02, 0.98] }));
};
A.cam_room = o => TY.pic('cam_room', () => once('s:cam_room', roomSvg), osd('CH5 机房', o), { cls: 'ty-pic-cctv', w: 1280, h: 720, args: o });

/* ================= 照片（二维手绘）：通用件 ================= */
const texF = (id, freq, oct, seed, c, k, off) => `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${oct}" seed="${seed}"/><feColorMatrix type="matrix" values="0 0 0 0 ${c[0]} 0 0 0 0 ${c[1]} 0 0 0 0 ${c[2]} ${k} 0 0 0 ${off}"/><feComposite in2="SourceAlpha" operator="in"/></filter>`;
const wobF = (id, freq, scale, seed, oct) => `<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${oct || 2}" seed="${seed}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
/* 照片的统一后期：柔化 + 调色 + 颗粒 + 暗角。o = {blur, sat, tint, gain, grain, vig, vin, seed, lift(褪色抬黑)} */
const photoWrap = (id, W, H, defs, inner, o) => {
  o = o || {};
  const v = vign(id + 'vg', W, H, o.vig == null ? 0.5 : o.vig, o.vin == null ? 0.5 : o.vin);
  const lift = o.lift ? `<rect width="${W}" height="${H}" fill="${o.liftC || '#d8c7a4'}" opacity="${o.lift}" style="mix-blend-mode:screen"/>` : '';
  return `<defs>${defs}${camF(id + 'cam', W, H, { blur: o.blur == null ? 0.5 : o.blur, mat: satMat(o.sat == null ? 0.85 : o.sat, o.tint || [1, 1, 1], o.gain || 1), grain: o.grain == null ? 0.1 : o.grain, freq: o.freq || 0.9, seed: o.seed || 2 })}${v.def}</defs>` +
    `<g filter="url(#${id}cam)"><rect width="${W}" height="${H}" fill="${o.bg || '#101214'}"/>${inner}${lift}</g>` + v.el;
};
/* 远景里的小人：只有体态，没有五官。x,y 为脚底；h 身高（像素）。
   o = {top 上衣色, bot 裤色, hair, skin, back(背影), w 胖瘦, pony 马尾, long 长发, skirt, squat 蹲, kid, arm:'down'|'hold'} */
const fig = (x, y, h, o) => {
  o = o || {};
  const w = (o.w || 1) * h, skin = o.skin || '#c9a184', hair = o.hair || '#1c1a19', top = o.top || '#5a6472', bot = o.bot || '#2b2f38';
  const hr = h * (o.kid ? 0.095 : 0.068), sq = o.squat ? 0.62 : 1, H2 = h * sq;
  const hy = -H2 + hr, sy = -H2 + hr * 2.25, hip = o.squat ? -h * 0.3 : -h * 0.47, sw = w * (o.kid ? 0.13 : 0.125);
  let g = `<g transform="translate(${R(x)},${R(y)})">`;
  g += `<ellipse cx="0" cy="${R(h * 0.008)}" rx="${R(w * 0.16)}" ry="${R(h * 0.018)}" fill="#000" opacity=".28"/>`;
  if (o.squat) {
    g += `<path d="M${R(-sw)},${R(hip)} Q${R(-sw * 1.9)},${R(hip * 0.5)} ${R(-sw * 1.1)},0 L${R(-sw * 0.3)},0 L${R(-sw * 0.1)},${R(hip * 0.8)} L${R(sw * 0.1)},${R(hip * 0.8)} L${R(sw * 0.3)},0 L${R(sw * 1.1)},0 Q${R(sw * 1.9)},${R(hip * 0.5)} ${R(sw)},${R(hip)} Z" fill="${bot}"/>`;
  } else if (o.skirt) {
    g += `<path d="M${R(-sw * 0.5)},${R(-h * 0.3)} L${R(-sw * 0.45)},0 M${R(sw * 0.5)},${R(-h * 0.3)} L${R(sw * 0.45)},0" stroke="${skin}" stroke-width="${R(sw * 0.42)}" stroke-linecap="round"/>`;
    g += `<path d="M${R(-sw * 0.95)},${R(hip - h * 0.03)} L${R(-sw * 1.35)},${R(-h * 0.27)} L${R(sw * 1.35)},${R(-h * 0.27)} L${R(sw * 0.95)},${R(hip - h * 0.03)} Z" fill="${bot}"/>`;
  } else {
    g += `<path d="M${R(-sw * 0.92)},${R(hip)} L${R(-sw * 0.7)},0 L${R(-sw * 0.1)},0 L0,${R(hip * 0.75)} L${R(sw * 0.1)},0 L${R(sw * 0.7)},0 L${R(sw * 0.92)},${R(hip)} Z" fill="${bot}"/>`;
  }
  /* 躯干 + 手臂 */
  g += `<path d="M${R(-sw)},${R(sy + sw * 0.25)} Q${R(-sw)},${R(sy)} ${R(-sw * 0.5)},${R(sy)} L${R(sw * 0.5)},${R(sy)} Q${R(sw)},${R(sy)} ${R(sw)},${R(sy + sw * 0.25)} L${R(sw * 0.95)},${R(hip + h * 0.02)} L${R(-sw * 0.95)},${R(hip + h * 0.02)} Z" fill="${top}"/>`;
  const ay = sy + sw * 0.25, al = (hip - sy) * (o.squat ? 0.7 : 1.02);
  if (o.arm === 'hold') g += `<path d="M${R(-sw * 0.95)},${R(ay)} L${R(-sw * 1.5)},${R(ay + al * 0.55)} L${R(-sw * 0.3)},${R(ay + al * 0.75)} M${R(sw * 0.95)},${R(ay)} L${R(sw * 1.5)},${R(ay + al * 0.55)} L${R(sw * 0.3)},${R(ay + al * 0.75)}" stroke="${top}" stroke-width="${R(sw * 0.44)}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  else g += `<path d="M${R(-sw * 1.02)},${R(ay)} L${R(-sw * 1.22)},${R(ay + al)} M${R(sw * 1.02)},${R(ay)} L${R(sw * 1.22)},${R(ay + al)}" stroke="${top}" stroke-width="${R(sw * 0.44)}" stroke-linecap="round"/>` +
    `<circle cx="${R(-sw * 1.24)}" cy="${R(ay + al + sw * 0.1)}" r="${R(sw * 0.2)}" fill="${skin}"/><circle cx="${R(sw * 1.24)}" cy="${R(ay + al + sw * 0.1)}" r="${R(sw * 0.2)}" fill="${skin}"/>`;
  /* 脖子、头、头发 */
  g += `<rect x="${R(-hr * 0.38)}" y="${R(hy + hr * 0.6)}" width="${R(hr * 0.76)}" height="${R(hr * 0.9)}" fill="${skin}"/>`;
  if (o.back) {
    g += `<ellipse cx="0" cy="${R(hy)}" rx="${R(hr * 0.92)}" ry="${R(hr)}" fill="${hair}"/>`;
    if (o.long) g += `<path d="M${R(-hr * 0.92)},${R(hy)} Q${R(-hr * 1.1)},${R(hy + hr * 2)} ${R(-hr * 0.7)},${R(hy + hr * 2.6)} L${R(hr * 0.7)},${R(hy + hr * 2.6)} Q${R(hr * 1.1)},${R(hy + hr * 2)} ${R(hr * 0.92)},${R(hy)} Z" fill="${hair}"/>`;
    if (o.pony) g += `<path d="M0,${R(hy - hr * 0.1)} Q${R(hr * 0.5)},${R(hy + hr * 1.2)} ${R(hr * 0.1)},${R(hy + hr * 2.6)}" stroke="${hair}" stroke-width="${R(hr * 0.55)}" stroke-linecap="round" fill="none"/>`;
  } else {
    g += `<ellipse cx="0" cy="${R(hy)}" rx="${R(hr * 0.86)}" ry="${R(hr)}" fill="${skin}"/>`;
    g += `<path d="M${R(-hr * 0.9)},${R(hy + hr * 0.1)} Q${R(-hr * 1.0)},${R(hy - hr * 1.1)} 0,${R(hy - hr * 1.08)} Q${R(hr * 1.0)},${R(hy - hr * 1.1)} ${R(hr * 0.9)},${R(hy + hr * 0.1)} Q${R(hr * 0.5)},${R(hy - hr * 0.55)} 0,${R(hy - hr * 0.5)} Q${R(-hr * 0.5)},${R(hy - hr * 0.55)} ${R(-hr * 0.9)},${R(hy + hr * 0.1)} Z" fill="${hair}"/>`;
    if (o.long) g += `<path d="M${R(-hr * 0.9)},${R(hy)} Q${R(-hr * 1.15)},${R(hy + hr * 1.4)} ${R(-hr * 0.8)},${R(hy + hr * 2.1)} L${R(-hr * 0.5)},${R(hy + hr * 0.9)} Z M${R(hr * 0.9)},${R(hy)} Q${R(hr * 1.15)},${R(hy + hr * 1.4)} ${R(hr * 0.8)},${R(hy + hr * 2.1)} L${R(hr * 0.5)},${R(hy + hr * 0.9)} Z" fill="${hair}"/>`;
    if (o.pig) g += `<circle cx="${R(-hr * 1.05)}" cy="${R(hy + hr * 0.35)}" r="${R(hr * 0.42)}" fill="${hair}"/><circle cx="${R(hr * 1.05)}" cy="${R(hy + hr * 0.35)}" r="${R(hr * 0.42)}" fill="${hair}"/>`;
  }
  return g + '</g>';
};
/* 带旋转的文字块：里面的子项用块内百分比定位 */
const ovBox = (l, t, w, h, rot, inner, cls) => `<span class="ty-ov-box${cls ? ' ' + cls : ''}" style="left:${R2(l)}%;top:${R2(t)}%;width:${R2(w)}%;height:${R2(h)}%;${rot ? `transform:rotate(${rot}deg);transform-origin:center center;` : ''}">${inner}</span>`;
const picP = (key, W, H, fn, ov, o) => TY.pic(key, () => once('s:' + key, fn), ov || '', Object.assign({ w: W, h: H }, o || {}));

/* ---------- 汤圆：白底黄斑的小猫，蹲在老窗台上往外看（2008 年的老照片） ---------- */
A.ph_tangyuan = () => picP('ph_tangyuan', 1152, 864, () => {
  const W = 1152, H = 864, id = 'tya-ph_tangyuan-', rnd = rng(8);
  const body = 'M470,706 C440,640 452,540 500,478 C520,452 540,440 552,430 C520,400 512,350 536,318 L528,262 L574,296 C596,288 622,288 644,296 L692,262 L682,320 C704,352 698,400 668,430 C700,452 730,500 742,560 C752,620 748,670 730,706 Z';
  const defs = lg(id + 'out', 0, 0, 0, 1, [[0, '#f4f6f4'], [0.45, '#e2e6e2'], [0.46, '#b9b4a8'], [1, '#8f897c']]) +
    lg(id + 'wall', 0, 0, 1, 0, [[0, '#2a221d'], [0.5, '#3a2f27'], [1, '#231c18']]) + lg(id + 'sill', 0, 0, 0, 1, [[0, '#8a7f66'], [0.3, '#6c624e'], [1, '#3b3429']]) +
    lg(id + 'fr', 0, 0, 1, 0, [[0, '#3e5a4a'], [0.5, '#587862'], [1, '#34503f']]) +
    lg(id + 'cat', 0, 0, 1, 1, [[0, '#d9d6cf'], [0.5, '#b9b5ad'], [1, '#8c877e']]) + lg(id + 'gin', 0, 0, 1, 1, [[0, '#c98f48'], [1, '#8b5a26']]) +
    wobF(id + 'fur', 0.03, 9, 4) + wobF(id + 'fuzz', 0.55, 5, 9, 1) + blurF(id + 'b2', 2.2) + blurF(id + 'b6', 7, 40) + blurF(id + 'b18', 18, 60) + blurF(id + 'b40', 44, 100) +
    texF(id + 'wd', 0.02, 3, 5, [0, 0, 0], 0.6, -0.2) + `<clipPath id="${id}cb"><path d="${body}"/></clipPath><clipPath id="${id}cw"><rect x="170" y="-20" width="812" height="716"/></clipPath>`;
  /* 窗外：虚掉的屋顶、墙和冬天的树枝 */
  let br = '';
  for (let i = 0; i < 26; i++) { const x = 600 + rnd() * 420, y = 40 + rnd() * 330; br += `<path d="M${R(x)},${R(y)} q${R((rnd() - 0.5) * 120)},${R(-40 - rnd() * 90)} ${R((rnd() - 0.5) * 200)},${R(-90 - rnd() * 120)}" stroke="#4d463e" stroke-width="${R(2 + rnd() * 5)}" fill="none" opacity="${R2(0.3 + rnd() * 0.4)}"/>`; }
  const outside = `<g clip-path="url(#${id}cw)"><rect x="170" y="-20" width="812" height="716" fill="url(#${id}out)"/><g filter="url(#${id}b18)"><path d="M150,330 L420,250 L640,318 L1000,270 L1000,420 L150,420 Z" fill="#6d6f6c"/><rect x="150" y="400" width="860" height="300" fill="#99907f"/><rect x="250" y="460" width="150" height="190" fill="#5d5448"/><rect x="760" y="440" width="120" height="110" fill="#4f5a5c"/><path d="M790,700 C800,520 770,380 820,200 C830,150 850,80 840,-20" stroke="#40382f" stroke-width="34" fill="none"/>${br}</g></g>`;
  /* 窗框（旧绿漆）+ 铁栏杆 */
  let bars = '';
  for (let x = 250; x < 960; x += 96) bars += `<rect x="${x}" y="-20" width="9" height="716" fill="#1c1a18" opacity=".8"/>`;
  const frame = `<g filter="url(#${id}b2)">${bars}</g><rect x="140" y="-30" width="36" height="740" fill="url(#${id}fr)"/><rect x="976" y="-30" width="36" height="740" fill="url(#${id}fr)"/><rect x="558" y="-30" width="30" height="740" fill="url(#${id}fr)"/><rect x="140" y="250" width="872" height="24" fill="#46634f"/>` +
    `<rect x="140" y="-30" width="872" height="740" fill="none" stroke="#1d2a22" stroke-width="3" opacity=".5"/>`;
  const walls = `<rect x="0" y="0" width="140" height="${H}" fill="url(#${id}wall)"/><rect x="1012" y="0" width="140" height="${H}" fill="url(#${id}wall)"/><rect x="0" y="760" width="${W}" height="104" fill="#1d1714"/>` +
    `<rect x="100" y="696" width="952" height="70" fill="url(#${id}sill)"/><rect x="100" y="696" width="952" height="70" filter="url(#${id}wd)" opacity=".6"/><rect x="100" y="696" width="952" height="5" fill="#d9d2bd" opacity=".55"/><rect x="100" y="762" width="952" height="12" fill="#000" opacity=".45"/>`;
  /* 猫：背影，逆光。先铺一圈亮边，再压上背光的身体 */
  const cat = `<ellipse cx="610" cy="712" rx="170" ry="16" fill="#000" opacity=".5" filter="url(#${id}b6)"/>` +
    `<g filter="url(#${id}fur)"><g filter="url(#${id}fuzz)">` +
    `<path d="M716,690 C800,700 836,730 828,790 C822,836 800,850 786,846" stroke="#f1e3c6" stroke-width="40" stroke-linecap="round" fill="none"/>` +
    `<path d="M716,690 C800,700 836,730 828,790 C822,836 800,850 786,846" stroke="#a8713a" stroke-width="32" stroke-linecap="round" fill="none"/>` +
    `<path d="M776,704 q18,8 28,22 M822,768 q2,16 -2,30" stroke="#6f4a22" stroke-width="32" fill="none" opacity=".55"/>` +
    `<path d="${body}" fill="#fffdf6" stroke="#fffdf6" stroke-width="12" stroke-linejoin="round"/>` +
    `<path d="${body}" fill="url(#${id}cat)" transform="translate(3,6)"/>` +
    `<g clip-path="url(#${id}cb)"><ellipse cx="690" cy="560" rx="92" ry="130" transform="rotate(-14 690 560)" fill="url(#${id}gin)"/><path d="M640,300 L700,250 L690,330 C680,360 650,350 630,330 Z" fill="url(#${id}gin)"/><ellipse cx="600" cy="700" rx="160" ry="46" fill="#5d574e" opacity=".45"/>` +
    `<path d="M604,470 C596,540 600,620 606,700" stroke="#8d887e" stroke-width="5" fill="none" opacity=".5"/></g>` +
    `<path d="M540,306 L535,276 L560,296 Z" fill="#c9a79a" opacity=".8"/>` +
    `</g></g>` +
    `<g stroke="#fff" stroke-width="1.5" opacity=".7" fill="none"><path d="M524,372 L452,356 M522,382 L448,384 M526,392 L460,410"/></g>`;
  const inner = outside + frame + walls + cat +
    `<polygon points="176,-20 976,-20 1150,864 0,864" fill="#fff6e0" opacity=".12" filter="url(#${id}b40)" style="mix-blend-mode:screen"/>` +
    `<rect x="170" y="-20" width="812" height="716" fill="#fff" opacity=".1" filter="url(#${id}b40)" style="mix-blend-mode:screen"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 1.0, sat: 0.7, tint: [1.05, 1, 0.9], grain: 0.14, lift: 0.1, vig: 0.6, seed: 8 }));
});

/* ---------- 寻猫启事（贴在墙上的手写纸） ---------- */
const LOST = { l: 19, t: 14.5, w: 62, h: 70, rot: -1.6 };
A.ph_lost = () => picP('ph_lost', 864, 1152, () => {
  const W = 864, H = 1152, id = 'tya-ph_lost-', rnd = rng(12);
  let bricks = '';
  for (let r = 0; r < 26; r++) for (let c = -1; c < 8; c++) {
    const x = c * 128 + (r % 2 ? 64 : 0) + (rnd() - 0.5) * 4, y = r * 46;
    const v = 0.8 + rnd() * 0.35;
    bricks += `<rect x="${R(x)}" y="${R(y)}" width="122" height="40" fill="${hex(112 * v, 74 * v, 62 * v)}"/>`;
  }
  const px = W * LOST.l / 100, py = H * LOST.t / 100, pw = W * LOST.w / 100, ph = H * LOST.h / 100;
  const defs = texF(id + 'gr', 0.7, 3, 3, [0, 0, 0], 0.9, -0.3) + texF(id + 'st', 0.012, 3, 8, [0.86, 0.84, 0.78], 1.3, -0.55) + texF(id + 'pp', 0.03, 3, 21, [0.35, 0.28, 0.16], 0.5, -0.16) +
    lg(id + 'pg', 0, 0, 1, 1, [[0, '#efe9d8'], [0.5, '#e6dfcc'], [1, '#cfc7b1']]) + blurF(id + 'b10', 12, 40) + blurF(id + 'b2', 2) +
    lg(id + 'sh', 0, 0, 0, 1, [[0, '#000', 0.05], [0.6, '#000', 0.3], [1, '#000', 0.62]]) + wobF(id + 'wb', 0.01, 7, 5);
  const tape = (x, y, a) => `<rect x="${x - 44}" y="${y - 15}" width="88" height="30" fill="#d9d2b4" opacity=".72" transform="rotate(${a} ${x} ${y})"/><rect x="${x - 44}" y="${y - 15}" width="88" height="8" fill="#fff" opacity=".18" transform="rotate(${a} ${x} ${y})"/>`;
  const paper = `<g transform="rotate(${LOST.rot} ${R(px + pw / 2)} ${R(py + ph / 2)})">` +
    `<rect x="${R(px + 8)}" y="${R(py + 12)}" width="${R(pw)}" height="${R(ph)}" fill="#000" opacity=".5" filter="url(#${id}b10)"/>` +
    `<g filter="url(#${id}wb)"><rect x="${R(px)}" y="${R(py)}" width="${R(pw)}" height="${R(ph)}" fill="url(#${id}pg)"/><rect x="${R(px)}" y="${R(py)}" width="${R(pw)}" height="${R(ph)}" filter="url(#${id}pp)" opacity=".55"/>` +
    /* 折痕 + 雨水的晕 */
    `<path d="M${R(px)},${R(py + ph * 0.5)} H${R(px + pw)} M${R(px + pw * 0.5)},${R(py)} V${R(py + ph)}" stroke="#8d846c" stroke-width="1.5" opacity=".4"/>` +
    `<path d="M${R(px)},${R(py + ph * 0.5 + 3)} H${R(px + pw)}" stroke="#fff" stroke-width="2" opacity=".35"/>` +
    `<ellipse cx="${R(px + pw * 0.2)}" cy="${R(py + ph * 0.93)}" rx="${R(pw * 0.26)}" ry="${R(ph * 0.07)}" fill="#a79872" opacity=".3" filter="url(#${id}b10)"/></g>` +
    /* 左上角贴着的一张小照片：白底黄斑的一团 */
    `<g transform="translate(${R(px + pw * 0.07)},${R(py + ph * 0.045)}) rotate(-3)"><rect width="${R(pw * 0.3)}" height="${R(pw * 0.23)}" fill="#f6f3ea"/><rect x="5" y="5" width="${R(pw * 0.3 - 10)}" height="${R(pw * 0.23 - 10)}" fill="#6b3a34"/>` +
    `<g filter="url(#${id}b2)"><ellipse cx="${R(pw * 0.17)}" cy="${R(pw * 0.13)}" rx="${R(pw * 0.085)}" ry="${R(pw * 0.058)}" fill="#f1ece0"/><ellipse cx="${R(pw * 0.2)}" cy="${R(pw * 0.105)}" rx="${R(pw * 0.045)}" ry="${R(pw * 0.03)}" fill="#cf8f3c"/><circle cx="${R(pw * 0.1)}" cy="${R(pw * 0.14)}" r="${R(pw * 0.035)}" fill="#f3eee3"/><path d="M${R(pw * 0.075)},${R(pw * 0.12)} l${R(pw * 0.005)},${R(-pw * 0.03)} l${R(pw * 0.02)},${R(pw * 0.02)} Z" fill="#f3eee3"/><path d="M${R(pw * 0.105)},${R(pw * 0.11)} l${R(pw * 0.02)},${R(-pw * 0.025)} l${R(pw * 0.006)},${R(pw * 0.03)} Z" fill="#cf8f3c"/></g></g>` +
    tape(px + 6, py + 4, -42) + tape(px + pw - 6, py + 4, 40) + tape(px + 4, py + ph - 4, 38) + tape(px + pw - 4, py + ph - 6, -44) + `</g>`;
  const inner = `<rect width="${W}" height="${H}" fill="#3a2a26"/>` + bricks + `<rect width="${W}" height="${H}" filter="url(#${id}st)" opacity=".8"/><rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".5"/>` +
    /* 旧小广告撕掉后的印子、一截电线 */
    `<rect x="40" y="880" width="170" height="120" fill="#d8d2c2" opacity=".16" transform="rotate(4 120 940)"/><rect x="660" y="60" width="150" height="92" fill="#d8d2c2" opacity=".13" transform="rotate(-6 730 100)"/><rect x="690" y="980" width="120" height="150" fill="#c2452f" opacity=".12" transform="rotate(3 750 1050)"/>` +
    `<path d="M-10,70 Q300,120 560,84 T880,110" stroke="#161312" stroke-width="7" fill="none"/><path d="M-10,82 Q300,132 560,96 T880,122" stroke="#000" stroke-width="5" fill="none" opacity=".25"/>` +
    paper + `<rect width="${W}" height="${H}" fill="url(#${id}sh)" opacity=".55"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0.8, sat: 0.72, tint: [1.02, 1, 0.94], grain: 0.13, lift: 0.07, vig: 0.6, seed: 6 }));
}, (() => {
  const c = '#1d2742';
  return ovBox(LOST.l, LOST.t, LOST.w, LOST.h, LOST.rot,
    ovT('寻猫', { cls: 'ty-ov-hand', l: 44, t: 5, fs: 11.5, c, rot: -2 }) +
    ovT('汤圆', { cls: 'ty-ov-hand', l: 12, t: 27, fs: 9, c, rot: 1.5 }) +
    ovT('白底黄斑', { cls: 'ty-ov-hand', l: 46, t: 31, fs: 6.2, c, rot: -1 }) +
    ovT('2008 年 12 月 21 日', { cls: 'ty-ov-hand', l: 9, t: 47, fs: 5.6, c, rot: 0.8 }) +
    ovT('在槐树巷走失', { cls: 'ty-ov-hand', l: 16, t: 58, fs: 6.6, c, rot: -1.2 }) +
    ovT('有酬谢', { cls: 'ty-ov-hand', l: 30, t: 71.5, fs: 7.6, c: '#8a1f1f', rot: 1 }) +
    ovT('程家', { cls: 'ty-ov-hand', l: 68, t: 86, fs: 6.4, c, rot: -3 }));
})());

/* ---------- 一家三口，槐树巷 14 号门口（老照片，带白边） ---------- */
A.ph_family = () => picP('ph_family', 1152, 864, () => {
  const W = 1152, H = 864, id = 'tya-ph_family-', rnd = rng(41);
  let bricks = '';
  for (let r = 0; r < 20; r++) for (let c = -1; c < 13; c++) { const v = 0.82 + rnd() * 0.3; bricks += `<rect x="${c * 96 + (r % 2 ? 48 : 0)}" y="${r * 34 + 20}" width="92" height="30" fill="${hex(126 * v, 124 * v, 118 * v)}"/>`; }
  const defs = texF(id + 'gr', 0.6, 3, 3, [0, 0, 0], 0.8, -0.28) + texF(id + 'st', 0.01, 3, 8, [0.9, 0.88, 0.8], 1.2, -0.5) + texF(id + 'dust', 0.8, 1, 30, [1, 1, 0.95], 6, -4.15) +
    lg(id + 'door', 0, 0, 1, 0, [[0, '#4b2a1f'], [0.5, '#643a2a'], [1, '#43251c']]) + lg(id + 'gnd', 0, 0, 0, 1, [[0, '#8f8a7c'], [1, '#6b675c']]) +
    blurF(id + 'b3', 3) + blurF(id + 'b12', 12, 50) + lg(id + 'fr', 0, 0, 1, 0, [[0, '#3e5a4a'], [0.5, '#587862'], [1, '#34503f']]) +
    `<clipPath id="${id}cp"><rect x="34" y="34" width="${W - 68}" height="${H - 68}"/></clipPath>`;
  const strip = (x, y, w, h) => { let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#a8352b"/>`; for (let i = 0; i < 7; i++) s += `<rect x="${x + w * 0.22}" y="${R(y + 14 + i * (h - 20) / 7)}" width="${R(w * 0.56)}" height="${R((h - 20) / 7 * 0.62)}" rx="3" fill="#2a1410" opacity=".55"/>`; return s; };
  const scene = `<rect width="${W}" height="${H}" fill="#7c7a72"/>` + bricks + `<rect width="${W}" height="${H}" filter="url(#${id}st)" opacity=".55"/>` +
    /* 墙裙刷过白灰 */
    `<rect x="0" y="520" width="${W}" height="190" fill="#b9b4a4" opacity=".55"/>` +
    /* 门：石门框、两扇木门、对联、门牌 */
    `<rect x="356" y="96" width="440" height="620" fill="#8f8c82"/><rect x="356" y="96" width="440" height="46" fill="#a19d92"/>` +
    `<rect x="392" y="142" width="368" height="574" fill="url(#${id}door)"/><rect x="574" y="142" width="4" height="574" fill="#1c0f0b"/>` +
    `<rect x="402" y="156" width="162" height="250" fill="none" stroke="#2a1711" stroke-width="3" opacity=".6"/><rect x="588" y="156" width="162" height="250" fill="none" stroke="#2a1711" stroke-width="3" opacity=".6"/><rect x="402" y="430" width="162" height="270" fill="none" stroke="#2a1711" stroke-width="3" opacity=".6"/><rect x="588" y="430" width="162" height="270" fill="none" stroke="#2a1711" stroke-width="3" opacity=".6"/>` +
    `<circle cx="556" cy="420" r="9" fill="#b99a4c"/><circle cx="596" cy="420" r="9" fill="#b99a4c"/>` +
    strip(362, 150, 28, 420) + strip(762, 150, 28, 420) + `<rect x="430" y="102" width="290" height="34" fill="#a8352b"/>` + [0, 1, 2, 3].map(i => `<rect x="${466 + i * 62}" y="108" width="34" height="22" rx="3" fill="#2a1410" opacity=".55"/>`).join('') +
    `<rect x="538" y="196" width="76" height="76" fill="#b03a2e" transform="rotate(45 576 234)"/><rect x="560" y="218" width="32" height="32" rx="4" fill="#2a1410" opacity=".5" transform="rotate(45 576 234)"/>` +
    `<rect x="810" y="170" width="74" height="40" fill="#2d4f86"/><rect x="820" y="182" width="54" height="16" rx="2" fill="#e8eef6" opacity=".75"/>` +
    /* 右边：绿漆窗框的窗（汤圆蹲过的那扇）；左边：自行车、蜂窝煤、一盆芦荟 */
    `<rect x="900" y="200" width="220" height="250" fill="#20201e"/><rect x="900" y="200" width="220" height="250" fill="none" stroke="url(#${id}fr)" stroke-width="16"/><rect x="1004" y="200" width="12" height="250" fill="#4b6a56"/>` + [0, 1, 2, 3, 4, 5].map(i => `<rect x="${926 + i * 34}" y="206" width="5" height="238" fill="#151514"/>`).join('') + `<rect x="886" y="450" width="248" height="16" fill="#8d897c"/>` +
    `<g fill="none" stroke="#1d1d1c" stroke-width="5"><circle cx="118" cy="640" r="72"/><circle cx="292" cy="640" r="72"/><path d="M118,640 L182,530 L270,530 L205,640 Z M205,640 L182,530 M292,640 L262,500 M240,494 L286,506 M182,530 L172,506 M150,504 L196,506"/></g>` +
    `<g fill="#1f1e1c">${[0, 1, 2].map(r => [0, 1, 2, 3].slice(0, 4 - r).map(c => `<rect x="${30 + c * 42 + r * 21}" y="${676 - r * 30}" width="38" height="28" rx="6"/>`).join('')).join('')}</g>` +
    `<path d="M312,716 l10,-62 h60 l10,62 Z" fill="#7a4a36"/><g fill="#4f7a56">${[-34, -18, 0, 16, 32].map(a => `<path d="M352,656 q${a * 1.2},-60 ${a * 1.6},-96 q${-a * 0.2},50 ${-a * 1.6 + 8},96 Z"/>`).join('')}</g>` +
    /* 地面：台阶 + 石板 */
    `<rect x="0" y="716" width="${W}" height="148" fill="url(#${id}gnd)"/><rect x="330" y="704" width="492" height="26" fill="#a39f93"/><rect x="330" y="730" width="492" height="6" fill="#000" opacity=".3"/>` +
    `<path d="M0,790 H${W} M180,736 L140,864 M520,736 L510,864 M860,736 L900,864" stroke="#000" stroke-width="2" opacity=".2"/>` +
    /* 屋檐的影子 */
    `<polygon points="0,0 ${W},0 ${W},150 0,250" fill="#000" opacity=".3" filter="url(#${id}b12)"/>` +
    /* 三个人：爸、妈，中间的小姑娘抱着一团白 */
    `<g filter="url(#${id}b3)" opacity=".4"><ellipse cx="520" cy="716" rx="70" ry="10" fill="#000"/><ellipse cx="690" cy="716" rx="64" ry="10" fill="#000"/><ellipse cx="610" cy="726" rx="46" ry="8" fill="#000"/></g>` +
    fig(486, 712, 338, { top: '#3f4a5c', bot: '#2a2c33', hair: '#1b1917', skin: '#c59c7c', w: 1.08 }) +
    fig(680, 712, 304, { top: '#8c3a3a', bot: '#2d2a2c', hair: '#1b1917', skin: '#cfa789', long: true }) +
    fig(586, 724, 196, { top: '#d9c25e', bot: '#5a6f95', hair: '#1b1917', skin: '#d2aa8c', kid: true, pig: true, arm: 'hold', w: 1.1 }) +
    `<g><ellipse cx="588" cy="622" rx="26" ry="18" fill="#f2eee4"/><circle cx="570" cy="612" r="12" fill="#f4f0e7"/><path d="M561,606 l2,-11 l8,8 Z M574,602 l8,-9 l1,12 Z" fill="#f4f0e7"/><ellipse cx="598" cy="616" rx="12" ry="8" fill="#d39a45"/></g>`;
  /* 白边 + 划痕灰尘 */
  let scr = '';
  for (let i = 0; i < 9; i++) { const x = 60 + rnd() * 1030, y = 60 + rnd() * 740; scr += `<path d="M${R(x)},${R(y)} q${R((rnd() - 0.5) * 60)},${R(rnd() * 90)} ${R((rnd() - 0.5) * 40)},${R(60 + rnd() * 160)}" stroke="#fff" stroke-width="${R(0.6 + rnd())}" fill="none" opacity="${R2(0.12 + rnd() * 0.2)}"/>`; }
  const inner = `<rect width="${W}" height="${H}" fill="#e9e3d2"/><g clip-path="url(#${id}cp)">${scene}<rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".4"/><rect width="${W}" height="${H}" fill="#ffe9b0" opacity=".16" style="mix-blend-mode:screen"/></g>` + scr + `<rect width="${W}" height="${H}" filter="url(#${id}dust)" opacity=".5"/>` +
    `<rect x="34" y="34" width="${W - 68}" height="${H - 68}" fill="none" stroke="#000" stroke-width="2" opacity=".12"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 1.1, sat: 0.6, tint: [1.06, 1, 0.84], grain: 0.13, lift: 0.14, vig: 0.28, vin: 0.6, seed: 4, bg: '#e9e3d2' }));
});

/* ---------- 槐树巷（傍晚） ---------- */
A.ph_alley = () => picP('ph_alley', 864, 1152, () => {
  const W = 864, H = 1152, id = 'tya-ph_alley-', rnd = rng(19), VX = 428, VY = 628;
  const defs = lg(id + 'sky', 0, 0, 0, 1, [[0, '#18233a'], [0.3, '#2c3d5c'], [0.47, '#6a6f86'], [0.56, '#c08d74']]) +
    lgU(id + 'wl', 0, 0, 350, 0, [[0, '#23252b'], [0.7, '#3a3c42'], [1, '#55565a']]) + lgU(id + 'wr', 864, 0, 520, 0, [[0, '#1d1f25'], [0.7, '#33353c'], [1, '#515258']]) +
    lgU(id + 'gd', 0, VY, 0, H, [[0, '#56565c'], [0.3, '#34363d'], [1, '#191a1f']]) + rgU(id + 'lamp', 250, 470, 330, [[0, '#ffc777', 0.85], [0.18, '#ffb055', 0.4], [0.5, '#ff9c44', 0.12], [1, '#ff9c44', 0]]) +
    rgU(id + 'pool', 300, 900, 300, [[0, '#ffb866', 0.38], [1, '#ffb866', 0]], 'translate(0,560) scale(1,0.38)') +
    blurF(id + 'b2', 2) + blurF(id + 'b5', 6, 50) + blurF(id + 'b20', 22, 80) + texF(id + 'gr', 0.5, 3, 3, [0, 0, 0], 0.9, -0.3) + texF(id + 'st', 0.008, 3, 9, [0.75, 0.75, 0.75], 1.2, -0.52);
  const pv = (x, y, t) => [x + (VX - x) * t, y + (VY - y) * t];           /* 朝灭点走 t */
  /* 树：分形枝杈 */
  let tree = '';
  const branch = (x, y, a, l, w, d) => {
    const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l, mx = (x + x2) / 2 + (rnd() - 0.5) * l * 0.25, my = (y + y2) / 2 + (rnd() - 0.5) * l * 0.15;
    tree += `<path d="M${R(x)},${R(y)}Q${R(mx)},${R(my)} ${R(x2)},${R(y2)}" stroke-width="${R(w)}"/>`;
    if (d <= 0 || w < 0.9) return;
    const n = d > 3 ? 2 : 2 + (rnd() < 0.5 ? 1 : 0);
    for (let i = 0; i < n; i++) branch(x2, y2, a + (rnd() - 0.5) * 1.25 + (i === 0 ? -0.2 : 0.25), l * (0.62 + rnd() * 0.2), w * (0.56 + rnd() * 0.12), d - 1);
  };
  branch(610, 700, -Math.PI / 2 - 0.16, 190, 40, 6); branch(600, 520, -Math.PI / 2 - 0.9, 150, 20, 5); branch(622, 500, -Math.PI / 2 + 0.7, 140, 18, 5);
  /* 电线 */
  let wires = '';
  for (let i = 0; i < 7; i++) { const y0 = 200 + rnd() * 230, y1 = 240 + rnd() * 230, sag = 30 + rnd() * 70; wires += `<path d="M-10,${R(y0)} Q${R(300 + rnd() * 260)},${R((y0 + y1) / 2 + sag)} 874,${R(y1)}" stroke="#0b0c0f" stroke-width="${R(1 + rnd() * 1.6)}" fill="none" opacity=".85"/>`; }
  /* 地面石板缝 */
  let slabs = '';
  for (let i = -6; i <= 14; i++) { const x = i * 110 - 20; slabs += `M${x},${H}L${VX},${VY}`; }
  for (let k = 0; k < 9; k++) { const y = VY + (H - VY) * Math.pow(k / 9, 1.9) + 6; slabs += `M0,${R(y)}H${W}`; }
  const door = (side, t0, t1, col, lit) => {
    /* 墙上的一扇门/窗：t0,t1 沿进深；side -1 左 1 右 */
    const xN = side < 0 ? 0 : W, top = 520, bot = side < 0 ? 1030 : 1040;
    const a = pv(xN, top, t0), b = pv(xN, top, t1), c = pv(xN, bot, t1), d = pv(xN, bot, t0);
    return `<polygon points="${R(a[0])},${R(a[1])} ${R(b[0])},${R(b[1])} ${R(c[0])},${R(c[1])} ${R(d[0])},${R(d[1])}" fill="${col}"${lit ? ` filter="url(#${id}b2)"` : ''}/>`;
  };
  const win = (side, t0, t1, y0, y1, col) => { const xN = side < 0 ? 0 : W; const a = pv(xN, y0, t0), b = pv(xN, y0, t1), c = pv(xN, y1, t1), d = pv(xN, y1, t0); return `<polygon points="${R(a[0])},${R(a[1])} ${R(b[0])},${R(b[1])} ${R(c[0])},${R(c[1])} ${R(d[0])},${R(d[1])}" fill="${col}"/>`; };
  /* 墙上的砖缝：朝灭点收的横线 */
  let course = '';
  for (let k = 0; k < 26; k++) { const yl = 190 + k * 38, yr = 130 + k * 40; course += `M0,${yl}L352,${R(yl + (VY - yl) * 0.82)}M${W},${yr}L516,${R(yr + (VY - yr) * 0.81)}`; }
  const inner = `<rect width="${W}" height="${H}" fill="url(#${id}sky)"/>` +
    /* 巷子尽头：一层层更远的屋顶，一两点灯 */
    `<g filter="url(#${id}b2)"><polygon points="300,600 352,566 420,590 470,552 540,584 590,560 620,600 620,680 300,680" fill="#2c3040"/><polygon points="340,620 400,596 470,618 540,600 600,626 600,680 340,680" fill="#22252f"/><rect x="398" y="626" width="10" height="13" fill="#ffc37a" opacity=".85"/><rect x="486" y="632" width="8" height="10" fill="#cfe0ff" opacity=".45"/></g>` +
    /* 两侧的墙和屋檐 */
    `<polygon points="0,150 352,492 352,${VY + 40} 0,${H}" fill="url(#${id}wl)"/><polygon points="0,110 364,478 352,498 0,170" fill="#121318"/>` +
    `<polygon points="${W},80 516,480 516,${VY + 40} ${W},${H}" fill="url(#${id}wr)"/><polygon points="${W},40 504,466 516,488 ${W},104" fill="#101116"/>` +
    `<g opacity=".5"><polygon points="0,150 352,492 352,${VY + 40} 0,${H}" filter="url(#${id}st)"/><polygon points="${W},80 516,480 516,${VY + 40} ${W},${H}" filter="url(#${id}st)"/></g>` +
    `<clipPath id="${id}cw"><polygon points="0,170 352,498 352,${VY + 40} 0,${H}"/><polygon points="${W},104 516,488 516,${VY + 40} ${W},${H}"/></clipPath><path d="${course}" stroke="#000" stroke-width="1.2" opacity=".2" fill="none" clip-path="url(#${id}cw)"/>` +
    /* 左墙：一扇亮着灯的窗、几扇门；右墙近处是 14 号的门（红对联）和一扇暗着的窗 */
    win(-1, 0.56, 0.66, 330, 470, '#ffc983') + `<g filter="url(#${id}b20)" opacity=".5">${win(-1, 0.5, 0.72, 280, 520, '#ffb866')}</g>` + win(-1, 0.6, 0.605, 330, 470, '#3a2a1c') +
    door(-1, 0.3, 0.42, '#2b211d') + door(-1, 0.74, 0.8, '#231d1b') + win(-1, 0.08, 0.2, 380, 560, '#14161b') +
    door(1, 0.2, 0.37, '#3c2019') + win(1, 0.175, 0.2, 560, 940, '#8a2c24') + win(1, 0.37, 0.39, 560, 880, '#7a2720') + win(1, 0.22, 0.35, 488, 512, '#86291f') +
    win(1, 0.5, 0.62, 360, 500, '#15171c') + win(1, 0.4, 0.44, 420, 470, '#2d4f86') + door(1, 0.72, 0.8, '#241d1b') +
    /* 地面 */
    `<clipPath id="${id}cg"><polygon points="0,${H} 352,${VY + 40} 516,${VY + 40} ${W},${H}"/></clipPath><polygon points="0,${H} 352,${VY + 40} 516,${VY + 40} ${W},${H}" fill="url(#${id}gd)"/><path d="${slabs}" stroke="#000" stroke-width="1.6" opacity=".3" fill="none" clip-path="url(#${id}cg)"/>` +
    `<rect x="0" y="${VY}" width="${W}" height="${H - VY}" fill="url(#${id}pool)" style="mix-blend-mode:screen" clip-path="url(#${id}cg)"/>` +
    `<ellipse cx="330" cy="1010" rx="120" ry="16" fill="#ffd08a" opacity=".28" filter="url(#${id}b5)"/><ellipse cx="520" cy="880" rx="70" ry="8" fill="#9fb4d8" opacity=".2" filter="url(#${id}b5)"/>` +
    /* 槐树（冬天没有叶子） */
    `<g stroke="#0c0d10" fill="none" stroke-linecap="round">${tree}</g>` + wires +
    /* 电线杆和路灯 */
    `<rect x="236" y="250" width="14" height="560" fill="#0d0e11"/><path d="M243,440 q40,-40 80,-8" stroke="#0d0e11" stroke-width="6" fill="none"/><rect x="226" y="300" width="60" height="8" fill="#0d0e11"/>` +
    `<circle cx="250" cy="470" r="330" fill="url(#${id}lamp)" style="mix-blend-mode:screen"/><ellipse cx="322" cy="436" rx="13" ry="8" fill="#fff3d0"/>` +
    /* 靠墙的电动车、自行车、花盆、晾衣杆 */
    `<g fill="#0c0d10" transform="translate(20,0)"><circle cx="668" cy="1030" r="27"/><circle cx="806" cy="1030" r="27"/><path d="M660,1010 L690,930 L702,930 L708,990 L770,990 Q772,960 800,956 L826,956 Q840,990 834,1016 L780,1024 L700,1024 Z"/><path d="M686,932 L672,896 M660,892 L690,902" stroke="#0c0d10" stroke-width="7" stroke-linecap="round" fill="none"/><rect x="764" y="940" width="64" height="16" rx="7"/><rect x="826" y="922" width="26" height="30" rx="4"/></g>` +
    `<g fill="none" stroke="#0c0d10" stroke-width="4"><circle cx="120" cy="960" r="44"/><circle cx="226" cy="930" r="38"/><path d="M120,960 L160,890 L214,884 L176,952 Z M226,930 L206,860 M192,858 L222,862"/></g>` +
    `<g fill="#101216"><rect x="540" y="742" width="16" height="16"/><rect x="560" y="738" width="20" height="20"/><path d="M548,742 q-6,-20 2,-26 q6,10 0,26 M570,738 q-10,-24 0,-34 q10,14 0,34"/></g>` +
    `<path d="M520,430 L864,330" stroke="#0b0c0f" stroke-width="3"/>` + [0, 1, 2].map(i => `<rect x="${620 + i * 70}" y="${402 - i * 20}" width="${40 + i * 6}" height="${70 + i * 8}" fill="${['#3a4050', '#4a3b3b', '#353a44'][i]}" opacity=".85"/>`).join('') +
    `<rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".35"/>` +
    `<rect x="300" y="520" width="280" height="200" fill="#9aa3b8" opacity=".14" filter="url(#${id}b20)"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0.7, sat: 0.8, tint: [1, 1, 1.02], grain: 0.16, vig: 0.62, seed: 15 }));
});

/* ---------- 饭桌上两碗汤圆，一碗没动 ---------- */
const bowlTop = (id, x, y, s, full, o) => {
  /* 斜上方看的一只碗：rx 130·s。full：汤圆个数；o.bite 咬开的一个；o.spoon 勺子在碗里 */
  o = o || {};
  const balls = full ? [[-56, 2], [-8, -24], [42, -12], [-20, 26], [30, 24], [70, 12]].slice(0, full) : [];
  let h = `<g transform="translate(${x},${y}) scale(${s})">`;
  h += `<ellipse cx="14" cy="96" rx="150" ry="46" fill="#000" opacity=".42" filter="url(#${id}b12)"/>`;
  h += `<path d="M-130,0 C-126,70 -90,112 -58,118 L58,118 C90,112 126,70 130,0 Z" fill="url(#${id}bw)"/>`;
  h += `<path d="M-58,118 Q0,132 58,118 L56,126 Q0,140 -56,126 Z" fill="#b9b4a8"/>`;
  h += `<path d="M-122,30 Q0,96 122,30" stroke="#3f5f9a" stroke-width="3" fill="none" opacity=".55"/><path d="M-116,44 Q0,108 116,44" stroke="#3f5f9a" stroke-width="1.5" fill="none" opacity=".4"/>`;
  h += `<ellipse cx="0" cy="0" rx="130" ry="72" fill="#f4f1e8"/><ellipse cx="0" cy="4" rx="118" ry="63" fill="#d9d3c4"/>`;
  h += `<ellipse cx="0" cy="12" rx="110" ry="56" fill="url(#${id}soup)"/>`;
  balls.forEach((b, i) => {
    if (o.bite === i) h += `<g><circle cx="${b[0]}" cy="${b[1] + 10}" r="27" fill="url(#${id}ball)"/><path d="M${b[0] + 2},${b[1] - 16} a20,20 0 0 0 22,28 a27,27 0 0 0 -22,-28 Z" fill="#221a16"/><path d="M${b[0] + 12},${b[1] + 8} q8,12 2,26" stroke="#2a211c" stroke-width="6" fill="none" opacity=".6" stroke-linecap="round"/></g>`;
    else h += `<circle cx="${b[0]}" cy="${b[1] + 10}" r="27" fill="url(#${id}ball)"/><ellipse cx="${b[0] - 8}" cy="${b[1]}" rx="9" ry="6" fill="#fff" opacity=".7"/>`;
  });
  h += `<ellipse cx="0" cy="26" rx="104" ry="44" fill="#c9b98f" opacity=".22"/>`;
  h += `<path d="M-84,-6 Q-30,-36 40,-34" stroke="#fff" stroke-width="5" fill="none" opacity=".45" stroke-linecap="round" filter="url(#${id}b3)"/>`;
  if (o.spoon) h += `<g transform="translate(58,4)"><path d="M10,-6 L132,-96" stroke="#000" stroke-width="20" stroke-linecap="round" opacity=".18" transform="translate(6,10)"/><path d="M10,-6 L132,-96" stroke="#f1eee6" stroke-width="19" stroke-linecap="round"/><path d="M14,-2 L134,-90" stroke="#c9c4b7" stroke-width="5" stroke-linecap="round" opacity=".8"/><ellipse cx="0" cy="6" rx="34" ry="22" fill="#f5f2ea" transform="rotate(-36 0 6)"/><ellipse cx="-2" cy="8" rx="24" ry="14" fill="#e2dccb" transform="rotate(-36 -2 8)"/></g>`;
  h += `<path d="M-130,0 A130,72 0 0 0 130,0" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>`;
  return h + '</g>';
};
A.ph_table = () => picP('ph_table', 1152, 864, () => {
  const W = 1152, H = 864, id = 'tya-ph_table-';
  const defs = `<pattern id="${id}ck" width="64" height="64" patternUnits="userSpaceOnUse" patternTransform="rotate(-7) skewX(-8)"><rect width="64" height="64" fill="#ece8de"/><rect width="32" height="32" fill="#7f9cc4" opacity=".6"/><rect x="32" y="32" width="32" height="32" fill="#7f9cc4" opacity=".6"/><rect width="64" height="64" fill="none" stroke="#fff" stroke-width="2" opacity=".5"/></pattern>` +
    rg(id + 'lit', 0.44, 0.56, 0.74, [[0, '#fff', 0], [0.42, '#8a7350', 0.25], [1, '#0d0906', 0.9]]) + rg(id + 'hot', 0.44, 0.56, 0.5, [[0, '#ffdca0', 0.3], [1, '#ffdca0', 0]]) +
    lg(id + 'bw', 0, 0, 1, 0, [[0, '#b9b4a8'], [0.3, '#f3f0e8'], [0.7, '#e6e2d8'], [1, '#9c978b']]) + rg(id + 'soup', 0.4, 0.35, 0.8, [[0, '#f1ead2'], [0.7, '#d9cfae'], [1, '#b5a981']]) +
    rg(id + 'ball', 0.38, 0.32, 0.75, [[0, '#ffffff'], [0.6, '#f1ecdf'], [1, '#c9c1ac']]) + lg(id + 'bk', 0, 0, 0, 1, [[0, '#0f0c0a'], [1, '#2a211a']]) +
    blurF(id + 'b3', 3) + blurF(id + 'b12', 12, 60) + blurF(id + 'b30', 30, 80) + texF(id + 'gr', 0.7, 2, 3, [0, 0, 0], 0.7, -0.25) + lg(id + 'ch', 0, 0, 1, 0, [[0, '#3a2718'], [0.5, '#5b3d25'], [1, '#33210f']]);
  const inner = `<rect width="${W}" height="${H}" fill="url(#${id}bk)"/>` +
    /* 桌子对面：一把空着的木椅子（虚） */
    `<g filter="url(#${id}b3)"><rect x="620" y="-40" width="26" height="250" fill="url(#${id}ch)"/><rect x="900" y="-40" width="26" height="250" fill="url(#${id}ch)"/><rect x="630" y="18" width="286" height="30" rx="6" fill="url(#${id}ch)"/><rect x="630" y="92" width="286" height="24" rx="6" fill="url(#${id}ch)"/></g>` +
    /* 桌面：蓝白格塑料桌布 */
    `<polygon points="-40,230 1200,150 1300,900 -140,900" fill="url(#${id}ck)"/><polygon points="-40,230 1200,150 1202,166 -40,246" fill="#fff" opacity=".35"/>` +
    `<path d="M120,900 Q260,560 140,238 M860,900 Q790,520 900,170" stroke="#6f7f93" stroke-width="5" fill="none" opacity=".2" filter="url(#${id}b3)"/>` +
    /* 远处那碗：满的，勺子和筷子摆在旁边，没动过 */
    bowlTop(id, 770, 330, 0.8, 6) +
    `<g transform="translate(930,372) rotate(8)"><ellipse cx="6" cy="14" rx="44" ry="14" fill="#000" opacity=".3" filter="url(#${id}b3)"/><path d="M26,0 L150,-26" stroke="#efece3" stroke-width="15" stroke-linecap="round"/><ellipse cx="6" cy="4" rx="30" ry="18" fill="#f3f0e7"/><ellipse cx="6" cy="2" rx="20" ry="11" fill="#dcd7ca"/></g>` +
    `<g transform="translate(600,372) rotate(-80)"><rect x="-4" y="-150" width="7" height="300" rx="3" fill="#5a3a22"/><rect x="12" y="-146" width="7" height="300" rx="3" fill="#63422a"/></g>` +
    /* 近处这碗：吃了一半，勺子在碗里，一个咬开了 */
    bowlTop(id, 400, 590, 1.12, 3, { bite: 0, spoon: true }) +
    `<ellipse cx="610" cy="700" rx="9" ry="5" fill="#c9bfa0" opacity=".6"/><ellipse cx="640" cy="724" rx="5" ry="3" fill="#c9bfa0" opacity=".5"/>` +
    /* 近碗上的一点热气 */
    `<g filter="url(#${id}b12)" stroke="#fff" fill="none" stroke-linecap="round" opacity=".3"><path d="M360,520 q-30,-60 6,-110 q30,-50 0,-100" stroke-width="22"/><path d="M450,500 q30,-50 0,-100 q-24,-40 6,-90" stroke-width="16"/></g>` +
    `<rect width="${W}" height="${H}" fill="url(#${id}lit)" style="mix-blend-mode:multiply"/><rect width="${W}" height="${H}" fill="url(#${id}hot)" style="mix-blend-mode:screen"/>` +
    `<rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".3"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0.7, sat: 0.95, tint: [1.03, 1, 0.93], grain: 0.12, vig: 0.5, seed: 23 }));
});

/* ---------- 公墓远景：相邻的两块，一块有碑，一块空着 ---------- */
A.ph_grave = () => picP('ph_grave', 1152, 864, () => {
  const W = 1152, H = 864, id = 'tya-ph_grave-', rnd = rng(63);
  const defs = lg(id + 'sky', 0, 0, 0, 1, [[0, '#b9bec2'], [1, '#d5d6d2']]) + lg(id + 'st', 0, 0, 1, 0, [[0, '#4a4d50'], [0.5, '#6a6e72'], [1, '#3b3e41']]) + lg(id + 'bs', 0, 0, 0, 1, [[0, '#a9a8a0'], [1, '#7d7c75']]) +
    blurF(id + 'b2', 1.6) + blurF(id + 'b6', 6, 40) + blurF(id + 'b30', 30, 80) + texF(id + 'gr', 0.6, 3, 3, [0, 0, 0], 0.8, -0.28) + texF(id + 'gs', 0.05, 3, 12, [0.25, 0.3, 0.2], 1.4, -0.6);
  /* 一块墓位：x 中心，y 地面，s 缩放；stele=false 时只有底座和围边 */
  const plot = (x, y, s, stele, tone) => {
    const t = tone || 1, g = v => hex(v * t, v * t * 1.01, v * t * 1.02);
    let h = `<g transform="translate(${R(x)},${R(y)}) scale(${R2(s)})">`;
    h += `<ellipse cx="6" cy="6" rx="70" ry="10" fill="#000" opacity=".25"/>`;
    h += `<path d="M-62,0 L-52,-26 L52,-26 L62,0 Z" fill="${g(150)}"/><rect x="-62" y="0" width="124" height="12" fill="${g(112)}"/>`;
    h += `<path d="M-40,-8 L-34,-24 L34,-24 L40,-8 Z" fill="${g(172)}"/>`;
    if (stele) { h += `<rect x="-36" y="-36" width="72" height="12" fill="${g(120)}"/><path d="M-28,-36 L-28,-128 Q0,-142 28,-128 L28,-36 Z" fill="${g(78)}"/><path d="M-28,-128 Q0,-142 28,-128 L28,-120 Q0,-134 -28,-120 Z" fill="${g(128)}"/><rect x="-28" y="-124" width="7" height="88" fill="${g(110)}" opacity=".6"/>`; }
    else h += `<rect x="-36" y="-30" width="72" height="6" fill="${g(128)}"/>`;
    return h + '</g>';
  };
  const cyp = (x, y, h, tone) => `<path d="M${x},${y} q${-h * 0.16},${-h * 0.4} ${-h * 0.04},${-h} q${h * 0.2},${h * 0.56} ${h * 0.04},${h} Z" fill="${tone}"/><rect x="${x - 2}" y="${y - 4}" width="4" height="${R(h * 0.08)}" fill="#2a2620"/>`;
  /* 山坡上一层一层往后的墓位（越远越淡） */
  let rows = '';
  for (let r = 0; r < 9; r++) {
    const y = 170 + r * 44 + r * r * 3.2, s = 0.2 + r * 0.075, fade = 0.5 + r * 0.055, n = Math.floor(1300 / (150 * s));
    rows += `<rect x="0" y="${R(y - 2)}" width="${W}" height="${R(46 + r * 7)}" fill="${hex(168 - r * 9, 168 - r * 8, 156 - r * 9)}"/><rect x="0" y="${R(y + 10 * s)}" width="${W}" height="${R(6 * s + 2)}" fill="#000" opacity=".12"/>`;
    for (let i = 0; i < n; i++) { const x = (i + 0.5 + (r % 2) * 0.5) * 150 * s - 40; if (rnd() < 0.06) continue; rows += plot(x, y, s, true, fade + rnd() * 0.12); }
    if (r % 2 === 0) for (let k = 0; k < 4; k++) rows += cyp(120 + k * 300 + rnd() * 80, y - 4, 60 + r * 16, hex(50 + (8 - r) * 9, 62 + (8 - r) * 8, 56 + (8 - r) * 8));
  }
  /* 近处这一排：中间两块 */
  const fy = 700, fs = 1.55;
  const front = `<rect x="0" y="${fy - 6}" width="${W}" height="200" fill="#8d8f84"/><rect x="0" y="${fy - 6}" width="${W}" height="200" filter="url(#${id}gs)" opacity=".5"/>` +
    `<rect x="0" y="${fy + 26}" width="${W}" height="150" fill="#9a998f"/><path d="M0,${fy + 28} H${W} M0,${fy + 90} H${W} M200,${fy + 28} L150,864 M560,${fy + 28} L556,864 M920,${fy + 28} L980,864" stroke="#000" stroke-width="2" opacity=".18"/>` +
    plot(90, fy, fs, true, 0.95) + plot(310, fy, fs, true, 1.02) + plot(530, fy, fs, true, 1.0) + plot(750, fy, fs, false, 1.04) + plot(970, fy, fs, true, 0.93) + plot(1190, fy, fs, true, 1) +
    /* 有碑那块前面：一小把白菊、一只盖着的搪瓷碗、两个橘子 */
    `<g transform="translate(530,${fy - 12})"><ellipse cx="-28" cy="2" rx="22" ry="7" fill="#e9e9e4"/><path d="M-50,2 q2,14 22,14 q20,0 22,-14 Z" fill="#cfcfca"/><ellipse cx="-28" cy="0" rx="22" ry="6" fill="#f6f6f2"/><ellipse cx="-28" cy="-3" rx="5" ry="2" fill="#b9b9b4"/>` +
    `<circle cx="14" cy="6" r="9" fill="#d98a2b"/><circle cx="30" cy="8" r="9" fill="#cf7f24"/>` +
    `<g transform="translate(52,10) rotate(-64)"><path d="M0,0 L44,0" stroke="#4f6a4a" stroke-width="5"/>${[0, 1, 2, 3, 4].map(i => `<circle cx="${46 + (i % 3) * 9}" cy="${-8 + (i % 2) * 14 + i}" r="8" fill="#f8f8f4"/><circle cx="${46 + (i % 3) * 9}" cy="${-8 + (i % 2) * 14 + i}" r="3" fill="#e4dfc8"/>`).join('')}</g></g>` +
    /* 空着的那块：只有几片落叶 */
    `<g fill="#7a5b34" opacity=".8"><ellipse cx="736" cy="${fy - 44}" rx="7" ry="3" transform="rotate(20 736 ${fy - 44})"/><ellipse cx="770" cy="${fy - 40}" rx="6" ry="3" transform="rotate(-30 770 ${fy - 40})"/><ellipse cx="716" cy="${fy - 14}" rx="7" ry="3"/></g>`;
  const inner = `<rect width="${W}" height="${H}" fill="url(#${id}sky)"/>` +
    `<g filter="url(#${id}b6)"><path d="M0,150 Q300,60 620,120 T1152,90 V260 H0 Z" fill="#8f9a94"/>${[60, 180, 330, 470, 610, 760, 900, 1040].map((x, i) => cyp(x, 170 + (i % 3) * 8, 90 + (i % 4) * 20, '#6f7c74')).join('')}</g>` +
    `<g filter="url(#${id}b2)">${rows}</g>` + `<rect x="0" y="100" width="${W}" height="420" fill="#d9dbd8" opacity=".35" filter="url(#${id}b30)"/>` + front +
    `<g filter="url(#${id}b6)">${cyp(40, 880, 520, '#1f2a24')}${cyp(1130, 900, 600, '#1b2520')}</g>` +
    `<rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".3"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0.7, sat: 0.55, tint: [0.97, 1, 1.02], grain: 0.12, vig: 0.45, seed: 31, lift: 0.05, liftC: '#c9d2d8' }));
});

/* ---------- 工牌 ---------- */
const BADGE = { l: 21, t: 21.5, w: 58, h: 64.5, rot: -4 };
A.ph_badge = () => picP('ph_badge', 864, 1152, () => {
  const W = 864, H = 1152, id = 'tya-ph_badge-';
  const x = W * BADGE.l / 100, y = H * BADGE.t / 100, w = W * BADGE.w / 100, h = H * BADGE.h / 100;
  const defs = lg(id + 'dk', 0, 0, 1, 1, [[0, '#3b3530'], [0.5, '#2c2824'], [1, '#191614']]) + texF(id + 'wd', '0.004 0.09', 3, 7, [0, 0, 0], 0.9, -0.3) +
    lg(id + 'band', 0, 0, 1, 1, [[0, '#3d3a9c'], [0.6, '#5b46b8'], [1, '#7a52c4']]) + lg(id + 'card', 0, 0, 0, 1, [[0, '#fbfbfd'], [1, '#e6e8ee']]) + lg(id + 'phb', 0, 0, 0, 1, [[0, '#c5ccd6'], [1, '#9aa3b0']]) +
    lg(id + 'gl', 0, 0, 1, 1, [[0.2, '#fff', 0], [0.42, '#fff', 0.32], [0.5, '#fff', 0.05], [0.62, '#fff', 0.2], [0.8, '#fff', 0]]) + lg(id + 'ln', 0, 0, 1, 0, [[0, '#3a3796'], [0.5, '#5a4ab6'], [1, '#34318a']]) +
    blurF(id + 'b3', 3) + blurF(id + 'b14', 14, 50) + texF(id + 'gr', 0.7, 2, 3, [0, 0, 0], 0.7, -0.25) + rg(id + 'lit', 0.4, 0.38, 0.8, [[0, '#fff3da', 0.22], [1, '#000', 0.5]]) +
    `<clipPath id="${id}cc"><rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="26"/></clipPath>`;
  let bars = ''; const rnd = rng(427); let bx = x + w * 0.2;
  while (bx < x + w * 0.8) { const bw = 2 + Math.floor(rnd() * 4) * 1.6; bars += `<rect x="${R(bx)}" y="${R(y + h * 0.925)}" width="${R(bw)}" height="${R(h * 0.04)}" fill="#22252c"/>`; bx += bw + 2 + rnd() * 5; }
  const cx = x + w / 2;
  const card = `<g transform="rotate(${BADGE.rot} ${R(cx)} ${R(y + h / 2)})">` +
    /* 挂绳 + 夹子 */
    `<path d="M${R(cx - 30)},${R(y - 6)} C${R(cx - 120)},${R(y - 220)} ${R(cx - 260)},${R(y - 330)} ${R(cx - 420)},${R(y - 360)}" stroke="url(#${id}ln)" stroke-width="34" fill="none"/><path d="M${R(cx + 30)},${R(y - 6)} C${R(cx + 160)},${R(y - 180)} ${R(cx + 320)},${R(y - 250)} ${R(cx + 520)},${R(y - 230)}" stroke="url(#${id}ln)" stroke-width="34" fill="none"/>` +
    `<rect x="${R(cx - 40)}" y="${R(y - 44)}" width="80" height="64" rx="10" fill="#9a9da3"/><rect x="${R(cx - 28)}" y="${R(y - 30)}" width="56" height="30" rx="6" fill="#5d6066"/>` +
    `<rect x="${R(x + 12)}" y="${R(y + 16)}" width="${R(w)}" height="${R(h)}" rx="26" fill="#000" opacity=".55" filter="url(#${id}b14)"/>` +
    `<g clip-path="url(#${id}cc)"><rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" fill="url(#${id}card)"/><rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h * 0.17)}" fill="url(#${id}band)"/>` +
    `<circle cx="${R(x + w * 0.19)}" cy="${R(y + h * 0.085)}" r="${R(w * 0.055)}" fill="none" stroke="#fff" stroke-width="5"/><path d="M${R(x + w * 0.19 - w * 0.085)},${R(y + h * 0.085)} a${R(w * 0.085)},${R(w * 0.085)} 0 0 1 ${R(w * 0.085)},${R(-w * 0.085)}" stroke="#fff" stroke-width="5" fill="none" opacity=".6"/>` +
    /* 证件照的位置：只有一个剪影 */
    `<rect x="${R(cx - w * 0.2)}" y="${R(y + h * 0.215)}" width="${R(w * 0.4)}" height="${R(h * 0.32)}" rx="10" fill="url(#${id}phb)"/>` +
    `<g fill="#6d7684"><ellipse cx="${R(cx)}" cy="${R(y + h * 0.335)}" rx="${R(w * 0.085)}" ry="${R(h * 0.062)}"/><path d="M${R(cx - w * 0.105)},${R(y + h * 0.35)} q${R(-w * 0.02)},${R(-h * 0.1)} ${R(w * 0.105)},${R(-h * 0.105)} q${R(w * 0.125)},${R(h * 0.005)} ${R(w * 0.105)},${R(h * 0.105)} l${R(-w * 0.01)},${R(h * 0.06)} l${R(-w * 0.19)},0 Z"/><path d="M${R(cx - w * 0.17)},${R(y + h * 0.535)} q${R(w * 0.01)},${R(-h * 0.1)} ${R(w * 0.17)},${R(-h * 0.105)} q${R(w * 0.16)},${R(h * 0.005)} ${R(w * 0.17)},${R(h * 0.105)} Z"/></g>` +
    `<rect x="${R(x + w * 0.16)}" y="${R(y + h * 0.745)}" width="${R(w * 0.68)}" height="1.5" fill="#c4c8d2"/>` + bars +
    `<rect x="${R(cx - 34)}" y="${R(y + 14)}" width="68" height="16" rx="8" fill="#2a2824"/>` +
    `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" fill="url(#${id}gl)" opacity=".7"/></g>` +
    `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="26" fill="none" stroke="#fff" stroke-width="2" opacity=".5"/></g>`;
  const inner = `<rect width="${W}" height="${H}" fill="url(#${id}dk)"/><rect width="${W}" height="${H}" filter="url(#${id}wd)" opacity=".55"/>` +
    /* 桌角露出的键盘和一张便签 */
    `<g transform="rotate(8 760 1080)"><rect x="560" y="1010" width="420" height="190" rx="14" fill="#d9dbe0"/>${[0, 1, 2].map(r => [0, 1, 2, 3, 4, 5, 6].map(c => `<rect x="${578 + c * 56}" y="${1028 + r * 54}" width="46" height="44" rx="7" fill="#f1f2f5"/>`).join('')).join('')}</g>` +
    `<rect x="30" y="930" width="150" height="150" fill="#e9d66b" transform="rotate(-9 105 1005)"/><path d="M52,980 h90 M56,1006 h70 M54,1032 h84" stroke="#6b6130" stroke-width="4" opacity=".5" transform="rotate(-9 105 1005)" stroke-linecap="round"/>` +
    card + `<rect width="${W}" height="${H}" fill="url(#${id}lit)" style="mix-blend-mode:soft-light"/><rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".3"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0.6, sat: 0.9, grain: 0.1, vig: 0.55, seed: 17 }));
}, ovBox(BADGE.l, BADGE.t, BADGE.w, BADGE.h, BADGE.rot,
  ovT('念归科技', { cls: 'ty-ov-print', l: 31, t: 5.6, fs: 4.6, c: '#fff', st: 'font-weight:600;letter-spacing:.14em;' }) +
  ovT('程一诺', { cls: 'ty-ov-print', l: 0, w: 100, al: 'center', t: 57.5, fs: 7.6, c: '#1c1f2a', st: 'font-weight:700;letter-spacing:.2em;text-indent:.2em;' }) +
  ovT('陪伴运营', { cls: 'ty-ov-print', l: 0, w: 100, al: 'center', t: 68.5, fs: 3.5, c: '#4b5160', st: 'letter-spacing:.3em;text-indent:.3em;' }) +
  ovT('NG0427', { cls: 'ty-ov-print', l: 0, w: 100, al: 'center', t: 77.5, fs: 4.6, c: '#1c1f2a', st: `font-family:${MONO};font-weight:700;letter-spacing:.14em;` }) +
  ovT('入职 2024.07.08', { cls: 'ty-ov-print', l: 0, w: 100, al: 'center', t: 85.5, fs: 2.9, c: '#6a7080', st: 'letter-spacing:.08em;' })));

/* ---------- 摄像头底部的铭牌 ---------- */
const SN = { l: 26, t: 35, w: 48.5, h: 30, rot: -3 };
A.ph_sn = () => picP('ph_sn', 1152, 864, () => {
  const W = 1152, H = 864, id = 'tya-ph_sn-', rnd = rng(913);
  const x = W * SN.l / 100, y = H * SN.t / 100, w = W * SN.w / 100, h = H * SN.h / 100, cx = x + w / 2, cy = y + h / 2;
  const defs = rg(id + 'bg', 0.5, 0.5, 0.8, [[0, '#2c2f33'], [1, '#0d0e10']]) + rgU(id + 'pl', 500, 330, 640, [[0, '#ffffff'], [0.45, '#e9eaec'], [0.8, '#b9bcc2'], [1, '#8d9096']]) +
    lg(id + 'lab', 0, 0, 1, 1, [[0, '#d5d8dc'], [0.35, '#f3f4f6'], [0.5, '#c9ccd1'], [0.7, '#eceef0'], [1, '#b9bcc2']]) + texF(id + 'br', '0.9 0.006', 2, 4, [0, 0, 0], 0.5, -0.17) +
    blurF(id + 'b4', 4) + blurF(id + 'b16', 18, 60) + blurF(id + 'b40', 40, 100) + texF(id + 'gr', 0.7, 2, 3, [0, 0, 0], 0.7, -0.25) + rg(id + 'fl', 0.44, 0.4, 0.62, [[0, '#fff', 0.32], [0.5, '#fff', 0.06], [1, '#000', 0.55]]);
  let bars = ''; let bx = x + w * 0.06;
  while (bx < x + w * 0.56) { const bw = 2 + Math.floor(rnd() * 4) * 1.8; bars += `<rect x="${R(bx)}" y="${R(y + h * 0.8)}" width="${R(bw)}" height="${R(h * 0.13)}" fill="#1b1d21"/>`; bx += bw + 2 + rnd() * 6; }
  let qr = ''; const qs = h * 0.34 / 11, qx = x + w * 0.74, qy = y + h * 0.12;
  for (let i = 0; i < 11; i++) for (let j = 0; j < 11; j++) { const corner = (i < 3 && j < 3) || (i > 7 && j < 3) || (i < 3 && j > 7); if (corner ? !((i % 8 === 1 || i === 9) && (j % 8 === 1 || j === 9)) || true : rnd() < 0.48) { if (corner && ((i === 1 || i === 9) && (j === 1 || j === 9))) continue; qr += `<rect x="${R(qx + i * qs)}" y="${R(qy + j * qs)}" width="${R(qs + 0.3)}" height="${R(qs + 0.3)}" fill="#1b1d21"/>`; } }
  const inner = `<rect width="${W}" height="${H}" fill="url(#${id}bg)"/>` +
    /* 虚掉的天花：格栅和两盏灯 */
    `<g filter="url(#${id}b40)" opacity=".5"><rect x="-40" y="40" width="300" height="70" fill="#cfe0ff"/><rect x="930" y="700" width="300" height="80" fill="#cfe0ff"/><path d="M0,300 H1152 M0,620 H1152 M300,0 V864 M860,0 V864" stroke="#555" stroke-width="10"/></g>` +
    /* 摄像头底座：一个大圆盘 */
    `<circle cx="590" cy="470" r="560" fill="#000" opacity=".5" filter="url(#${id}b16)"/><circle cx="576" cy="440" r="540" fill="url(#${id}pl)"/><circle cx="576" cy="440" r="540" fill="none" stroke="#fff" stroke-width="4" opacity=".6"/><circle cx="576" cy="440" r="470" fill="none" stroke="#9a9da3" stroke-width="3" opacity=".55"/>` +
    /* 安装槽、螺丝、出线口 */
    `<g fill="#55585e"><path d="M190,250 a440,440 0 0 1 120,-150 l22,26 a400,400 0 0 0 -108,136 Z"/><path d="M962,630 a440,440 0 0 1 -120,150 l-22,-26 a400,400 0 0 0 108,-136 Z"/></g>` +
    [[250, 640], [900, 230], [250, 220], [906, 650]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="22" fill="#8d9096"/><circle cx="${p[0]}" cy="${p[1]}" r="15" fill="#c9ccd1"/><path d="M${p[0] - 10},${p[1]} h20 M${p[0]},${p[1] - 10} v20" stroke="#5d6066" stroke-width="4"/>`).join('') +
    `<rect x="500" y="730" width="150" height="90" rx="16" fill="#3a3d42"/><rect x="530" y="760" width="90" height="120" rx="12" fill="#1d1f23"/>` +
    `<g fill="#8d9096" opacity=".8"><rect x="160" y="420" width="70" height="8" rx="4"/><rect x="930" y="420" width="70" height="8" rx="4"/></g>` +
    /* 铭牌：拉丝银贴纸 */
    `<g transform="rotate(${SN.rot} ${R(cx)} ${R(cy)})"><rect x="${R(x + 4)}" y="${R(y + 6)}" width="${R(w)}" height="${R(h)}" rx="8" fill="#000" opacity=".3" filter="url(#${id}b4)"/>` +
    `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="8" fill="url(#${id}lab)"/><rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="8" filter="url(#${id}br)" opacity=".5"/>` +
    `<rect x="${R(x + 8)}" y="${R(y + 8)}" width="${R(w - 16)}" height="${R(h - 16)}" rx="4" fill="none" stroke="#2a2d32" stroke-width="2"/>` +
    `<path d="M${R(x + 8)},${R(y + h * 0.3)} H${R(x + w * 0.7)} M${R(x + 8)},${R(y + h * 0.55)} H${R(x + w * 0.7)} M${R(x + 8)},${R(y + h * 0.75)} H${R(x + w - 8)} M${R(x + w * 0.7)},${R(y + 8)} V${R(y + h * 0.75)}" stroke="#2a2d32" stroke-width="1.5" opacity=".8"/>` +
    bars + qr + `<circle cx="${R(x + w * 0.66)}" cy="${R(y + h * 0.865)}" r="${R(h * 0.055)}" fill="none" stroke="#1b1d21" stroke-width="2.5"/><path d="M${R(x + w * 0.78)},${R(y + h * 0.81)} l${R(h * 0.07)},${R(h * 0.11)} h${R(-h * 0.14)} Z" fill="none" stroke="#1b1d21" stroke-width="2.5"/><rect x="${R(x + w * 0.87)}" y="${R(y + h * 0.81)}" width="${R(h * 0.11)}" height="${R(h * 0.11)}" fill="none" stroke="#1b1d21" stroke-width="2.5"/>` +
    `</g>` +
    `<rect width="${W}" height="${H}" fill="url(#${id}fl)" style="mix-blend-mode:soft-light"/><ellipse cx="420" cy="250" rx="260" ry="90" fill="#fff" opacity=".35" filter="url(#${id}b40)" transform="rotate(-24 420 250)"/>` +
    `<rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".3"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0.7, sat: 0.7, grain: 0.12, vig: 0.6, seed: 13 }));
}, ovBox(SN.l, SN.t, SN.w, SN.h, SN.rot,
  ovT('型号 YQ-C2', { cls: 'ty-ov-print', l: 5, t: 9.5, fs: 2.4, c: '#1b1d21', st: 'letter-spacing:.06em;' }) +
  ovT('SN: YQ17C240913', { cls: 'ty-ov-print', l: 5, t: 34.5, fs: 2.75, c: '#111316', st: `font-family:${MONO};font-weight:700;letter-spacing:.04em;` }) +
  ovT('默认密码见说明书', { cls: 'ty-ov-print', l: 5, t: 59.5, fs: 2.05, c: '#1b1d21', st: 'letter-spacing:.06em;' })));

/* ---------- 部门团建合影：远景，23 个人 ---------- */
A.ph_team = () => picP('ph_team', 1152, 864, () => {
  const W = 1152, H = 864, id = 'tya-ph_team-', rnd = rng(23);
  const defs = lg(id + 'sky', 0, 0, 0, 1, [[0, '#c9d3da'], [1, '#e3e6e2']]) + lg(id + 'lake', 0, 0, 0, 1, [[0, '#a9b9bf'], [1, '#8fa3a8']]) + lg(id + 'grs', 0, 0, 0, 1, [[0, '#8fa076'], [0.5, '#7c9163'], [1, '#5f744d']]) +
    blurF(id + 'b2', 2) + blurF(id + 'b6', 7, 40) + blurF(id + 'b30', 30, 80) + texF(id + 'gr', 0.7, 2, 3, [0, 0, 0], 0.7, -0.25) + texF(id + 'gs', '0.03 0.3', 3, 12, [0.2, 0.3, 0.1], 1.2, -0.52);
  const tree = (x, y, r, c) => `<rect x="${x - r * 0.06}" y="${y - r * 0.5}" width="${r * 0.12}" height="${r * 0.9}" fill="#4a4033"/><ellipse cx="${x}" cy="${y - r}" rx="${r * 0.8}" ry="${r}" fill="${c}"/><ellipse cx="${x - r * 0.3}" cy="${y - r * 0.6}" rx="${r * 0.55}" ry="${r * 0.6}" fill="${c}"/><ellipse cx="${x + r * 0.35}" cy="${y - r * 0.7}" rx="${r * 0.5}" ry="${r * 0.62}" fill="${c}"/>`;
  const tops = ['#4d5b70', '#7a4a4a', '#c9c5b8', '#3f4a46', '#8a7a55', '#5a6a8a', '#2f3238', '#a65a4e', '#6f7f6a', '#d2cfc6', '#44506a', '#8f6f86'];
  const bots = ['#2b2f38', '#3a3f4c', '#1f2126', '#4a4f5a', '#30343c'];
  const hairs = ['#17161a', '#1f1b1a', '#2a221e', '#141316'];
  let back = '', front = '';
  /* 后排 12 人站着，前排 11 人蹲着：一共 23 */
  for (let i = 0; i < 12; i++) { const x = 300 + i * 50 + (rnd() - 0.5) * 8, h = 118 + rnd() * 16; back += fig(x, 618 + (rnd() - 0.5) * 4, h, { top: tops[(i * 5 + 2) % tops.length], bot: bots[i % bots.length], hair: hairs[i % 4], long: rnd() < 0.45, w: 0.92 + rnd() * 0.2 }); }
  for (let i = 0; i < 11; i++) { const x = 324 + i * 50 + (rnd() - 0.5) * 8; front += fig(x, 650 + (rnd() - 0.5) * 4, 122, { top: tops[(i * 7 + 1) % tops.length], bot: bots[(i + 2) % bots.length], hair: hairs[(i + 1) % 4], long: rnd() < 0.5, squat: true, w: 1 + rnd() * 0.15 }); }
  let dashes = '';
  for (let i = 0; i < 15; i++) dashes += `<rect x="${R(366 + i * 30)}" y="476" width="20" height="20" rx="3" fill="#f0d9a0" opacity=".8"/>`;
  const inner = `<rect width="${W}" height="${H}" fill="url(#${id}sky)"/>` +
    `<g filter="url(#${id}b6)"><path d="M0,330 Q200,250 420,300 T860,270 T1152,310 V420 H0 Z" fill="#9aaaa6"/><path d="M0,380 Q300,330 600,366 T1152,350 V430 H0 Z" fill="#83968c"/></g>` +
    `<rect x="0" y="400" width="${W}" height="120" fill="url(#${id}lake)"/><g stroke="#fff" opacity=".25">${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${80 + i * 190},${430 + (i % 3) * 22} h${90 + i * 10}" stroke-width="2"/>`).join('')}</g>` +
    `<g filter="url(#${id}b2)">${tree(120, 520, 130, '#5d7558')}${tree(1010, 520, 150, '#57704f')}${tree(880, 510, 90, '#6b8262')}${tree(250, 506, 80, '#6f8766')}</g>` +
    `<rect x="0" y="500" width="${W}" height="364" fill="url(#${id}grs)"/><rect x="0" y="500" width="${W}" height="364" filter="url(#${id}gs)" opacity=".6"/>` +
    /* 两根竹竿撑着的红横幅（字太远，看不清） */
    `<rect x="318" y="440" width="6" height="190" fill="#8a7a55"/><rect x="852" y="440" width="6" height="190" fill="#8a7a55"/><path d="M324,462 Q590,474 852,460 L852,510 Q590,522 324,512 Z" fill="#b3372c"/><g filter="url(#${id}b2)">${dashes}</g>` +
    `<g filter="url(#${id}b2)" opacity=".35"><ellipse cx="590" cy="652" rx="330" ry="16" fill="#000"/></g>` + back + front +
    /* 草地上的东西：野餐垫、一只足球、几个包 */
    `<rect x="930" y="690" width="170" height="70" fill="#c9a24e" opacity=".8" transform="skewX(-20)"/><circle cx="210" cy="720" r="14" fill="#e9e9e4"/><rect x="150" y="640" width="40" height="30" rx="8" fill="#3a3f4c"/><rect x="196" y="648" width="30" height="24" rx="8" fill="#7a4a4a"/>` +
    `<rect x="0" y="300" width="${W}" height="300" fill="#e6ebe8" opacity=".16" filter="url(#${id}b30)"/><rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".28"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0.8, sat: 0.8, tint: [1, 1.01, 0.97], grain: 0.11, vig: 0.4, seed: 29 }));
});

/* ---------- 老贺一家三口，海边（都是背影） ---------- */
A.ph_he = () => picP('ph_he', 1152, 864, () => {
  const W = 1152, H = 864, id = 'tya-ph_he-', rnd = rng(58);
  const defs = lg(id + 'sky', 0, 0, 0, 1, [[0, '#51627c'], [0.45, '#a8958f'], [0.72, '#f0b47c'], [1, '#f7cf98']]) + lg(id + 'sea', 0, 0, 0, 1, [[0, '#8a7f86'], [0.3, '#5d6a7c'], [1, '#3f4d5f']]) + lg(id + 'sand', 0, 0, 0, 1, [[0, '#9c8b7c'], [0.3, '#7d6f64'], [1, '#4f463f']]) +
    rgU(id + 'sun', 790, 372, 420, [[0, '#fff6d8', 0.95], [0.06, '#ffe2a6', 0.85], [0.25, '#ffb96e', 0.35], [1, '#ffb96e', 0]]) +
    blurF(id + 'b2', 2) + blurF(id + 'b8', 8, 50) + blurF(id + 'b30', 30, 80) + texF(id + 'gr', 0.7, 2, 3, [0, 0, 0], 0.7, -0.25);
  let glit = '', waves = '';
  for (let i = 0; i < 120; i++) { const t = rnd(), y = 392 + t * 230, wdt = (6 + rnd() * 40) * (0.4 + t), x = 790 + (rnd() - 0.5) * (60 + t * 360); glit += `<rect x="${R(x - wdt / 2)}" y="${R(y)}" width="${R(wdt)}" height="${R(1.5 + t * 3)}" fill="#ffe7b8" opacity="${R2(0.25 + rnd() * 0.55)}"/>`; }
  for (let k = 0; k < 7; k++) { const y = 420 + k * k * 4.2 + k * 8; waves += `<path d="M-20,${R(y)} Q200,${R(y - 6 - k)} 420,${R(y)} T860,${R(y)} T1300,${R(y)}" stroke="#dfe6ea" stroke-width="${R(1 + k * 0.5)}" fill="none" opacity="${R2(0.12 + k * 0.04)}"/>`; }
  const dk = (c) => c;
  const people = fig(420, 742, 300, { back: true, top: '#2c3038', bot: '#1d1f24', hair: '#131214', w: 1.16 }) +
    fig(560, 746, 254, { back: true, top: '#3f4f6e', bot: '#22252c', hair: '#131214', pony: true, w: 0.95 }) +
    fig(684, 744, 272, { back: true, top: '#5c3a3c', bot: '#201f24', hair: '#131214', long: true });
  const inner = `<rect width="${W}" height="400" fill="url(#${id}sky)"/>` +
    `<g filter="url(#${id}b8)" opacity=".6"><ellipse cx="300" cy="200" rx="260" ry="26" fill="#6a6f86"/><ellipse cx="900" cy="150" rx="300" ry="22" fill="#77778c"/><ellipse cx="620" cy="290" rx="340" ry="16" fill="#c98f76"/></g>` +
    `<rect y="392" width="${W}" height="250" fill="url(#${id}sea)"/><rect y="392" width="${W}" height="3" fill="#3a4658" opacity=".6"/>` + waves + `<g filter="url(#${id}b2)">${glit}</g>` +
    /* 远处一条船、一段防波堤 */
    `<g filter="url(#${id}b2)" fill="#2c3340"><path d="M210,398 l70,0 l-10,10 l-50,0 Z"/><rect x="238" y="380" width="3" height="18"/><path d="M930,404 l230,-8 l0,14 l-230,0 Z"/></g>` +
    `<circle cx="790" cy="372" r="420" fill="url(#${id}sun)" style="mix-blend-mode:screen"/>` +
    /* 沙滩：湿的那一段反着天光 */
    `<path d="M0,640 Q300,620 600,636 T1152,626 V864 H0 Z" fill="url(#${id}sand)"/><path d="M0,640 Q300,620 600,636 T1152,626 V700 Q800,716 500,706 T0,716 Z" fill="#d9a878" opacity=".4"/>` +
    `<path d="M0,642 Q300,622 600,638 T1152,628" stroke="#fff" stroke-width="5" fill="none" opacity=".5" filter="url(#${id}b2)"/>` +
    /* 影子朝左下 */
    `<g filter="url(#${id}b2)" fill="#1a1716" opacity=".5"><path d="M420,744 L250,838 L286,846 L446,748 Z"/><path d="M560,748 L420,826 L452,832 L582,752 Z"/><path d="M684,746 L530,832 L566,838 L708,750 Z"/></g>` +
    people +
    /* 朝太阳那一侧的轮廓光 */
    `<g stroke="#ffc98a" stroke-width="3" opacity=".7" fill="none" stroke-linecap="round"><path d="M462,522 L470,606"/><path d="M590,568 L596,640"/><path d="M716,552 L722,626"/></g>` +
    `<g fill="#3d3631" opacity=".5">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<ellipse cx="${820 + i * 38}" cy="${790 - i * 9 + (i % 2) * 8}" rx="9" ry="4"/>`).join('')}</g>` +
    `<rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".3"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0.8, sat: 0.85, tint: [1.03, 1, 0.95], grain: 0.12, vig: 0.5, seed: 37 }));
});

/* ---------- 十月的工位：便签、多肉、奶茶、小猫摆件 ---------- */
A.ph_desk = () => picP('ph_desk', 1152, 864, () => {
  const W = 1152, H = 864, id = 'tya-ph_desk-', rnd = rng(1028);
  const defs = lg(id + 'pt', 0, 0, 1, 1, [[0, '#8b97a6'], [0.6, '#74808f'], [1, '#56606d']]) + texF(id + 'fab', 0.9, 2, 4, [0, 0, 0], 0.6, -0.2) + lg(id + 'dsk', 0, 0, 0, 1, [[0, '#e9dfcc'], [1, '#c9bca4']]) + texF(id + 'wd', '0.003 0.08', 3, 7, [0.3, 0.2, 0.1], 0.7, -0.26) +
    lg(id + 'scr', 0, 0, 1, 1, [[0, '#eaf2fb'], [1, '#c9daee']]) + lg(id + 'sun', 0, 0, 1, 0.4, [[0, '#ffdba0', 0.42], [0.5, '#ffdba0', 0.12], [1, '#ffdba0', 0]]) +
    rg(id + 'pot', 0.35, 0.3, 0.8, [[0, '#fff'], [1, '#c9c6be']]) + lg(id + 'tea', 0, 0, 1, 0, [[0, '#b98f63'], [0.4, '#d9b78c'], [1, '#a37a50']]) + rg(id + 'cat', 0.38, 0.3, 0.8, [[0, '#ffffff'], [0.7, '#eeeae0'], [1, '#bdb6a8']]) +
    blurF(id + 'b2', 2) + blurF(id + 'b5', 5, 40) + blurF(id + 'b12', 12, 60) + texF(id + 'gr', 0.7, 2, 3, [0, 0, 0], 0.7, -0.25);
  const note = (x, y, s, c, a) => { let l = ''; for (let i = 0; i < 3; i++) l += `<path d="M${x + s * 0.14},${R(y + s * (0.3 + i * 0.2))} q${R(s * 0.2)},${R(-s * 0.05)} ${R(s * (0.4 + rnd() * 0.3))},0" stroke="#4a4436" stroke-width="2.4" fill="none" opacity=".55" stroke-linecap="round"/>`; return `<g transform="rotate(${a} ${x + s / 2} ${y})"><rect x="${x + 3}" y="${y + 4}" width="${s}" height="${s}" fill="#000" opacity=".25" filter="url(#${id}b2)"/><rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${c}"/><rect x="${x}" y="${y}" width="${s}" height="${R(s * 0.16)}" fill="#000" opacity=".06"/>${l}</g>`; };
  const pin = (x, y, w, h, c, a) => `<g transform="rotate(${a} ${x + w / 2} ${y + h / 2})"><rect x="${x + 3}" y="${y + 5}" width="${w}" height="${h}" fill="#000" opacity=".3" filter="url(#${id}b2)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f4f1e8"/><rect x="${x + 7}" y="${y + 7}" width="${w - 14}" height="${h - 26}" fill="${c}"/><circle cx="${x + w / 2}" cy="${y + 6}" r="5" fill="#c9453a"/></g>`;
  const inner = `<rect width="${W}" height="${H}" fill="url(#${id}pt)"/><rect width="${W}" height="620" filter="url(#${id}fab)" opacity=".4"/>` +
    /* 隔板上钉的东西 */
    `<g filter="url(#${id}b2)">${pin(70, 70, 150, 190, '#7d98b0', -4)}${pin(250, 110, 130, 130, '#c9a47c', 3)}${pin(900, 60, 190, 150, '#8fa987', 2)}${pin(960, 240, 120, 150, '#c98f8f', -5)}` +
    `<rect x="420" y="50" width="290" height="60" fill="#e9e6dc" opacity=".9"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${432 + i * 39}" y="62" width="30" height="36" fill="${i === 5 || i === 6 ? '#d99a8f' : '#c9d2dc'}"/>`).join('')}</g>` +
    /* 桌面 */
    `<rect x="0" y="600" width="${W}" height="264" fill="url(#${id}dsk)"/><rect x="0" y="600" width="${W}" height="264" filter="url(#${id}wd)" opacity=".35"/><rect x="0" y="596" width="${W}" height="8" fill="#000" opacity=".25" filter="url(#${id}b2)"/>` +
    /* 显示器 + 贴在边框上的便签 */
    `<ellipse cx="560" cy="640" rx="210" ry="18" fill="#000" opacity=".3" filter="url(#${id}b5)"/><rect x="470" y="604" width="180" height="16" rx="6" fill="#2a2c30"/><rect x="540" y="520" width="40" height="92" fill="#24262a"/>` +
    `<rect x="270" y="186" width="580" height="352" rx="10" fill="#17181b"/><rect x="282" y="198" width="556" height="316" fill="url(#${id}scr)"/>` +
    `<rect x="282" y="198" width="556" height="26" fill="#d2dfee"/><rect x="298" y="240" width="250" height="250" rx="6" fill="#fff"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="312" y="${256 + i * 32}" width="${120 + (i * 37) % 100}" height="10" rx="3" fill="${i === 2 ? '#8fb1dc' : '#c9d4e0'}"/>`).join('')}<rect x="566" y="240" width="256" height="118" rx="6" fill="#fff"/><path d="M582,340 l40,-34 l36,18 l44,-52 l40,30 l44,-18" stroke="#6f96cc" stroke-width="4" fill="none"/><rect x="566" y="372" width="256" height="118" rx="6" fill="#f3f7fb"/>${[0, 1, 2].map(i => `<rect x="582" y="${390 + i * 30}" width="${200 - i * 40}" height="10" rx="3" fill="#c9d4e0"/>`).join('')}` +
    note(250, 420, 84, '#f1dd6f', -7) + note(806, 206, 80, '#f3b7c4', 6) + note(812, 300, 78, '#a9d8e6', -4) + note(350, 508, 70, '#f1dd6f', 4) +
    /* 键盘、鼠标 */
    `<g><rect x="356" y="676" width="400" height="118" rx="12" fill="#000" opacity=".22" filter="url(#${id}b5)" transform="translate(6,10)"/><path d="M366,676 H746 L776,790 H336 Z" fill="#f3f1ec"/>${[0, 1, 2, 3].map(r => { let s = ''; const n = 13, y0 = 684 + r * 26, xl = 372 - r * 7.5, xr = 740 + r * 7.5; for (let c = 0; c < n; c++) s += `<rect x="${R(xl + (xr - xl) * c / n + 2)}" y="${y0}" width="${R((xr - xl) / n - 4)}" height="20" rx="4" fill="#e1ded6"/>`; return s; }).join('')}</g>` +
    `<ellipse cx="850" cy="742" rx="36" ry="50" fill="#000" opacity=".22" filter="url(#${id}b5)" transform="translate(8,8)"/><ellipse cx="850" cy="740" rx="34" ry="48" fill="#f1efe9"/><path d="M850,694 v30" stroke="#c9c5bb" stroke-width="3"/>` +
    /* 左边：笔筒、台历 */
    `<ellipse cx="130" cy="690" rx="62" ry="14" fill="#000" opacity=".28" filter="url(#${id}b5)"/><rect x="84" y="570" width="92" height="118" rx="8" fill="#4d6a8a"/><ellipse cx="130" cy="572" rx="46" ry="10" fill="#33485f"/><g stroke-width="9" stroke-linecap="round"><path d="M112,572 L96,470" stroke="#d9a84e"/><path d="M130,570 L138,456" stroke="#3a3d42"/><path d="M148,572 L170,482" stroke="#c9453a"/></g>` +
    `<path d="M200,700 L226,590 L330,590 L346,700 Z" fill="#f6f3ea"/><rect x="226" y="590" width="104" height="18" fill="#c9453a"/>${[0, 1, 2].map(r => [0, 1, 2, 3, 4].map(c => `<rect x="${R(232 + c * 19 - r * 3)}" y="${620 + r * 24}" width="14" height="14" fill="${r === 2 && c === 3 ? '#e9c36a' : '#d9d5ca'}"/>`).join('')).join('')}` +
    /* 右边：多肉、奶茶、小猫摆件 */
    `<ellipse cx="960" cy="668" rx="60" ry="13" fill="#000" opacity=".28" filter="url(#${id}b5)"/><path d="M914,600 L924,664 Q960,676 996,664 L1006,600 Z" fill="url(#${id}pot)"/><ellipse cx="960" cy="600" rx="46" ry="11" fill="#6a5a48"/>` +
    `<g>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => { const a = -Math.PI + i / 8 * Math.PI, r1 = 44; return `<ellipse cx="${R(960 + Math.cos(a) * r1 * 0.72)}" cy="${R(590 + Math.sin(a) * r1 * 0.55)}" rx="26" ry="13" transform="rotate(${Math.round(a * 180 / Math.PI)} ${R(960 + Math.cos(a) * r1 * 0.72)} ${R(590 + Math.sin(a) * r1 * 0.55)})" fill="${['#7fa58a', '#6f9a7e', '#8db397'][i % 3]}"/>`; }).join('')}${[0, 1, 2, 3, 4].map(i => { const a = -Math.PI + i / 4 * Math.PI; return `<ellipse cx="${R(960 + Math.cos(a) * 18)}" cy="${R(578 + Math.sin(a) * 12)}" rx="16" ry="9" transform="rotate(${Math.round(a * 180 / Math.PI)} ${R(960 + Math.cos(a) * 18)} ${R(578 + Math.sin(a) * 12)})" fill="#9cc2a5"/>`; }).join('')}<ellipse cx="960" cy="572" rx="9" ry="7" fill="#b7d6bd"/></g>` +
    `<ellipse cx="1066" cy="712" rx="50" ry="12" fill="#000" opacity=".28" filter="url(#${id}b5)"/><path d="M1026,560 L1036,706 Q1066,716 1096,706 L1106,560 Z" fill="url(#${id}tea)"/><path d="M1034,676 L1036,706 Q1066,716 1096,706 L1098,676 Q1066,688 1034,676 Z" fill="#3b2a20"/><path d="M1030,620 L1027,576 Q1066,590 1105,576 L1102,620 Q1066,634 1030,620 Z" fill="#fff" opacity=".8"/><ellipse cx="1066" cy="560" rx="42" ry="10" fill="#f1eee6"/><rect x="1070" y="470" width="12" height="100" rx="5" fill="#2f2c2a" transform="rotate(8 1076 520)"/><path d="M1040,580 L1046,690" stroke="#fff" stroke-width="6" opacity=".35"/>` +
    `<ellipse cx="716" cy="640" rx="40" ry="9" fill="#000" opacity=".28" filter="url(#${id}b5)"/><g><path d="M690,636 C676,596 690,566 716,566 C742,566 756,596 742,636 Z" fill="url(#${id}cat)"/><circle cx="716" cy="552" r="24" fill="url(#${id}cat)"/><path d="M696,542 L694,518 L712,532 Z" fill="#f4f1e8"/><path d="M736,542 L740,518 L722,532 Z" fill="#d9a04e"/><path d="M722,536 q14,-6 18,10 q-8,6 -18,-10 Z" fill="#d9a04e"/><ellipse cx="734" cy="608" rx="10" ry="16" fill="#d9a04e"/><path d="M744,632 q20,-4 14,-26" stroke="#d9a04e" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M706,552 q4,3 8,0 M722,552 q4,3 8,0" stroke="#4a3a30" stroke-width="2" fill="none" stroke-linecap="round"/><rect x="702" y="574" width="28" height="5" rx="2" fill="#c9453a"/></g>` +
    /* 下午的太阳从左边斜进来 */
    `<polygon points="0,0 620,0 300,864 0,864" fill="url(#${id}sun)" style="mix-blend-mode:screen"/><polygon points="0,560 1152,480 1152,520 0,610" fill="#ffe9c0" opacity=".12" filter="url(#${id}b12)"/>` +
    `<rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".25"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0.6, sat: 0.9, tint: [1.03, 1, 0.95], grain: 0.09, vig: 0.4, seed: 41 }));
});

/* ================= 其他图：直播间 / 豆腐摊 / 儿童手表 / 清源前台 / 发布会主视觉 ================= */
/* ---------- 小鹿酱的直播间（竖屏）。主播把货举到镜头前，正好挡住脸；人在焦外 ---------- */
A.live_lu = () => picP('live_lu', 720, 1280, () => {
  const W = 720, H = 1280, id = 'tya-live_lu-', rnd = rng(1019);
  const TORSO = 'M132,1010 C132,870 160,712 214,656 C250,622 312,604 330,566 L390,566 C408,604 470,622 506,656 C560,712 588,870 588,1010 Z';
  const defs = lg(id + 'bg', 0, 0, 0, 1, [[0, '#f0c5bf'], [0.5, '#e9aeac'], [1, '#bf8388']]) + rg(id + 'ring', 0.5, 0.3, 0.62, [[0, '#fff', 0.5], [0.5, '#fff', 0.1], [1, '#fff', 0]]) +
    lg(id + 'hair', 0, 0, 1, 0, [[0, '#211614'], [0.45, '#4a2e26'], [0.6, '#5a382d'], [1, '#1f1513']]) + lg(id + 'sw', 0, 0, 1, 0, [[0, '#8f2423'], [0.3, '#bf3a34'], [0.55, '#cc463d'], [0.8, '#b03330'], [1, '#822020']]) +
    lg(id + 'arm', 0, 0, 1, 0, [[0, '#9a2826'], [0.5, '#c9433b'], [1, '#8f2423']]) + lg(id + 'tb', 0, 0, 0, 1, [[0, '#f6efe6'], [1, '#d6cbbd']]) + lg(id + 'can', 0, 0, 1, 0, [[0, '#213f86'], [0.22, '#4f80d0'], [0.4, '#7fa8ea'], [0.6, '#3f6fc0'], [1, '#1c3672']]) +
    lg(id + 'lab', 0, 0, 1, 0, [[0, '#cfcabd'], [0.3, '#fbf8f0'], [0.6, '#f1ede2'], [1, '#bdb7a8']]) + lg(id + 'gold', 0, 0, 1, 0, [[0, '#9a742c'], [0.35, '#f3d996'], [0.6, '#d9b25e'], [1, '#8a6622']]) +
    lg(id + 'skin', 0, 0, 1, 0, [[0, '#e3b6a2'], [0.5, '#f7dccd'], [1, '#e0b19d']]) + rg(id + 'ball', 0.38, 0.32, 0.75, [[0, '#ffffff'], [0.6, '#f1ecdf'], [1, '#c9c1ac']]) +
    blurF(id + 'b1', 1.4) + blurF(id + 'b2', 2.4) + blurF(id + 'b5', 5, 40) + blurF(id + 'b6', 7, 40) + blurF(id + 'b16', 16, 60) + texF(id + 'gr', 0.7, 2, 3, [0, 0, 0], 0.6, -0.22) +
    `<clipPath id="${id}ct"><path d="${TORSO}"/></clipPath>`;
  const can = (x, y, s, o) => `<g transform="translate(${x},${y}) scale(${s})"${o ? ` opacity="${o}"` : ''}><rect x="-44" y="-120" width="88" height="120" rx="6" fill="url(#${id}can)"/><rect x="-44" y="-86" width="88" height="50" fill="url(#${id}lab)"/><rect x="-30" y="-76" width="60" height="9" rx="3" fill="#2f5aa8"/><rect x="-30" y="-60" width="38" height="6" rx="3" fill="#9aa9c4"/><ellipse cx="20" cy="-52" rx="9" ry="9" fill="#e9c36a"/><rect x="-46" y="-132" width="92" height="16" rx="5" fill="url(#${id}gold)"/><rect x="-44" y="-6" width="88" height="6" rx="3" fill="#000" opacity=".2"/></g>`;
  const bag = (x, y, s, o) => `<g transform="translate(${x},${y}) scale(${s})"${o ? ` opacity="${o}"` : ''}><path d="M-50,-110 L50,-110 L56,0 L-56,0 Z" fill="#c9372f"/><path d="M-50,-110 L-20,-110 L-26,0 L-56,0 Z" fill="#000" opacity=".12"/><rect x="-54" y="-118" width="108" height="12" fill="#a82a25"/><ellipse cx="0" cy="-52" rx="34" ry="30" fill="#f6f1e6"/><circle cx="-10" cy="-50" r="11" fill="#fff"/><circle cx="10" cy="-56" r="11" fill="#fff"/><circle cx="4" cy="-40" r="11" fill="#fff"/><rect x="-30" y="-100" width="60" height="9" rx="3" fill="#f0d28a"/></g>`;
  let shelf = '';
  for (let r = 0; r < 4; r++) {
    const y = 250 + r * 150;
    shelf += `<rect x="0" y="${y}" width="190" height="10" fill="#ecddd4"/><rect x="530" y="${y}" width="190" height="10" fill="#ecddd4"/><rect x="0" y="${y + 10}" width="190" height="10" fill="#000" opacity=".14"/><rect x="530" y="${y + 10}" width="190" height="10" fill="#000" opacity=".14"/>`;
    for (let k = 0; k < 3; k++) { shelf += (r % 2 ? bag : can)(36 + k * 60, y, 0.5); shelf += (r % 2 ? can : bag)(566 + k * 60, y, 0.5); }
  }
  let bokeh = '';
  for (let i = 0; i < 30; i++) bokeh += `<circle cx="${R(rnd() * W)}" cy="${R(30 + rnd() * 190)}" r="${R(6 + rnd() * 14)}" fill="${rnd() < 0.5 ? '#fff3c9' : '#ffd6cf'}" opacity="${R2(0.22 + rnd() * 0.4)}"/>`;
  /* 握在罐子两侧的手：四根手指搭在罐身上 */
  const hand = (sx) => { let h = `<g transform="translate(360,0) scale(${sx},1)">`; h += `<path d="M-124,362 q-26,44 -8,100 l34,0 l0,-104 Z" fill="url(#${id}skin)"/>`; for (let i = 0; i < 4; i++) h += `<path d="M-126,${378 + i * 23} h${46 - i * 3}" stroke="#000" stroke-width="18" stroke-linecap="round" opacity=".14" transform="translate(2,4)"/><path d="M-126,${378 + i * 23} h${46 - i * 3}" stroke="#f3d3c2" stroke-width="17" stroke-linecap="round"/><path d="M-124,${373 + i * 23} h${40 - i * 3}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".35"/>`; return h + '</g>'; };
  /* 胳膊：上臂垂到肘，前臂抬起来举着罐子 */
  const arm = (sx) => `<g transform="translate(360,0) scale(${sx},1)"><path d="M-154,664 C-184,704 -208,756 -212,806 C-212,838 -180,852 -146,826 C-134,772 -110,702 -98,652 Z" fill="#8f2423"/>` +
    `<path d="M-212,806 C-196,700 -160,566 -132,470 L-78,486 C-92,584 -120,724 -144,830 C-164,852 -202,844 -212,806 Z" fill="url(#${id}arm)"/><g stroke="#7f1f1f" stroke-width="2.5" opacity=".3" fill="none">${[0, 1, 2].map(i => `<path d="M${-196 + i * 17},800 C${-182 + i * 17},700 ${-150 + i * 15},580 ${-120 + i * 14},478"/>`).join('')}</g>` +
    `<path d="M-136,456 L-74,474 L-80,506 L-142,488 Z" fill="#a52f2c"/><path d="M-212,806 C-212,838 -180,852 -146,826 L-150,800 C-170,816 -196,814 -206,790 Z" fill="#000" opacity=".18"/></g>`;
  const inner = `<rect width="${W}" height="${H}" fill="url(#${id}bg)"/>` +
    `<g filter="url(#${id}b6)">${bokeh}</g>` +
    /* 冬至的布置：两只灯笼、一串小旗、两排货架，都在焦外 */
    `<g filter="url(#${id}b5)"><path d="M0,60 Q360,150 720,60" stroke="#b9837c" stroke-width="3" fill="none"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => { const x = 40 + i * 80, y = 60 + Math.sin(i / 8 * Math.PI) * 62; return `<path d="M${x - 18},${R(y)} L${x + 18},${R(y)} L${x},${R(y + 34)} Z" fill="${['#c9403a', '#e9c36a', '#f6efe6'][i % 3]}"/>`; }).join('')}` +
    [150, 570].map(x => `<rect x="${x - 3}" y="110" width="6" height="40" fill="#8f2726"/><ellipse cx="${x}" cy="196" rx="44" ry="50" fill="#c9372f"/><ellipse cx="${x}" cy="196" rx="20" ry="50" fill="#e0524a" opacity=".6"/><rect x="${x - 22}" y="140" width="44" height="12" fill="#e9c36a"/><rect x="${x - 22}" y="240" width="44" height="12" fill="#e9c36a"/><path d="M${x},252 v40" stroke="#e9c36a" stroke-width="6"/>`).join('') + shelf + `</g>` +
    `<ellipse cx="360" cy="330" rx="280" ry="320" fill="url(#${id}ring)"/>` +
    /* 主播：披肩发、红毛衣；略虚 */
    `<g filter="url(#${id}b1)">` +
    `<path d="M256,336 C240,214 296,160 360,160 C424,160 480,214 464,336 C460,410 486,480 500,560 C470,596 420,606 360,606 C300,606 250,596 220,560 C234,480 260,410 256,336 Z" fill="url(#${id}hair)"/>` +
    `<path d="${TORSO}" fill="url(#${id}sw)"/><g clip-path="url(#${id}ct)"><g stroke="#7f1f1f" stroke-width="3" opacity=".28">${Array.from({ length: 15 }, (_, i) => `<path d="M${150 + i * 30},600 q6,200 -2,420"/>`).join('')}</g><ellipse cx="360" cy="700" rx="150" ry="120" fill="#fff" opacity=".1" filter="url(#${id}b16)"/><path d="M132,1010 C132,870 160,712 214,656 L250,640 C210,720 200,880 210,1010 Z" fill="#000" opacity=".16"/><path d="M588,1010 C588,870 560,712 506,656 L470,640 C510,720 520,880 510,1010 Z" fill="#000" opacity=".16"/></g>` +
    `<path d="M324,474 L324,560 Q360,596 396,560 L396,474 Z" fill="#ecc3b1"/><path d="M324,516 Q360,548 396,516 L396,474 L324,474 Z" fill="#c99a8a" opacity=".55"/>` +
    `<path d="M316,498 Q360,514 404,498 L408,574 Q360,606 312,574 Z" fill="#b53632"/><path d="M316,498 Q360,514 404,498 L404,512 Q360,528 316,512 Z" fill="#000" opacity=".12"/>` +
    `<path d="M300,572 Q360,634 420,572 L402,548 Q360,592 318,548 Z" fill="#a52f2c"/>` +
    `<ellipse cx="360" cy="306" rx="62" ry="96" fill="#f6d9ca"/>` +
    `<path d="M290,330 C276,236 316,184 364,186 C414,186 446,236 430,330 C428,276 408,244 368,238 C328,244 298,276 290,330 Z" fill="url(#${id}hair)"/>` +
    `<path d="M300,236 Q340,196 396,206" stroke="#9a7362" stroke-width="6" fill="none" opacity=".5" stroke-linecap="round" filter="url(#${id}b2)"/>` +
    arm(1) + arm(-1) + `</g>` +
    /* 举到镜头前的那罐奶粉：在焦内，正好挡住脸 */
    `<g><rect x="240" y="190" width="240" height="290" rx="14" fill="#000" opacity=".28" filter="url(#${id}b5)" transform="translate(6,14)"/><rect x="240" y="190" width="240" height="290" rx="12" fill="url(#${id}can)"/><rect x="240" y="262" width="240" height="146" fill="url(#${id}lab)"/>` +
    `<rect x="276" y="284" width="168" height="22" rx="7" fill="#2f5aa8"/><rect x="276" y="320" width="110" height="13" rx="5" fill="#9aa9c4"/><rect x="276" y="344" width="80" height="13" rx="5" fill="#c3cbdc"/><rect x="276" y="368" width="96" height="13" rx="5" fill="#c3cbdc"/><circle cx="416" cy="356" r="25" fill="#e9c36a"/><circle cx="416" cy="356" r="17" fill="none" stroke="#fff" stroke-width="2.5" opacity=".7"/>` +
    `<rect x="232" y="168" width="256" height="38" rx="10" fill="url(#${id}gold)"/><rect x="232" y="200" width="256" height="6" fill="#000" opacity=".2"/><rect x="240" y="466" width="240" height="14" rx="7" fill="#000" opacity=".25"/><rect x="292" y="206" width="18" height="274" fill="#fff" opacity=".22" filter="url(#${id}b2)"/></g>` +
    hand(1) + hand(-1) +
    /* 桌面和上面的货 */
    `<rect x="0" y="968" width="${W}" height="312" fill="url(#${id}tb)"/><rect x="0" y="968" width="${W}" height="8" fill="#fff" opacity=".7"/><rect x="0" y="976" width="${W}" height="70" fill="#000" opacity=".08" filter="url(#${id}b16)"/>` +
    `<ellipse cx="140" cy="1212" rx="120" ry="22" fill="#000" opacity=".22" filter="url(#${id}b6)"/>` + can(132, 1204, 1.7) + can(596, 1180, 1.2) + `<ellipse cx="560" cy="1250" rx="150" ry="18" fill="#000" opacity=".2" filter="url(#${id}b6)"/>` + bag(500, 1236, 1.3) + bag(640, 1256, 1.1) +
    `<g transform="translate(330,1096)"><ellipse cx="6" cy="72" rx="134" ry="26" fill="#000" opacity=".24" filter="url(#${id}b6)"/><path d="M-112,0 C-108,56 -76,88 -48,92 L48,92 C76,88 108,56 112,0 Z" fill="#f3f0e8"/><path d="M-112,0 C-108,56 -76,88 -48,92 L-10,92 C-40,70 -56,40 -60,0 Z" fill="#000" opacity=".08"/><path d="M-106,22 Q0,74 106,22" stroke="#c9403a" stroke-width="3" fill="none" opacity=".7"/><ellipse cx="0" cy="0" rx="112" ry="38" fill="#fbf9f3"/><ellipse cx="0" cy="6" rx="98" ry="30" fill="#e6dcc0"/>${[[-50, 2], [-10, -8], [34, 0], [-28, 16], [14, 16], [60, 12]].map(b => `<ellipse cx="${b[0]}" cy="${b[1] + 4}" rx="22" ry="17" fill="url(#${id}ball)"/>`).join('')}</g>` +
    `<g filter="url(#${id}b16)" stroke="#fff" fill="none" stroke-linecap="round" opacity=".45"><path d="M300,1076 q-30,-50 6,-96 q26,-40 0,-80" stroke-width="18"/><path d="M370,1066 q30,-44 0,-86 q-22,-36 6,-76" stroke-width="14"/></g>` +
    `<rect width="${W}" height="${H}" fill="#fff" opacity=".06"/><rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".18"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0.6, sat: 1.04, tint: [1.03, 1, 1], grain: 0.06, vig: 0.32, seed: 19 }));
});

/* ---------- 城东菜市场的豆腐摊 ---------- */
const TOFU = { l: 22, t: 5.5, w: 56, h: 13.5 };
A.tofu = o => picP('tofu', 1152, 864, () => {
  const W = 1152, H = 864, id = 'tya-tofu-', rnd = rng(77);
  const sx = W * TOFU.l / 100, sy = H * TOFU.t / 100, sw = W * TOFU.w / 100, sh = H * TOFU.h / 100;
  const defs = lg(id + 'bg', 0, 0, 0, 1, [[0, '#2a2622'], [1, '#14110f']]) + lg(id + 'sign', 0, 0, 0, 1, [[0, '#b53a2e'], [1, '#8f2a22']]) + lg(id + 'st', 0, 0, 0, 1, [[0, '#d9dcde'], [0.5, '#a9aeb2'], [1, '#7f8589']]) +
    rg(id + 'tf', 0.35, 0.3, 0.9, [[0, '#fffdf6'], [0.7, '#f1ecdc'], [1, '#d2cab4']]) + rgU(id + 'bulb', 560, 250, 520, [[0, '#fff1c4', 0.95], [0.05, '#ffdc94', 0.8], [0.25, '#ffb85c', 0.3], [1, '#ffb85c', 0]]) +
    rg(id + 'lit', 0.49, 0.42, 0.72, [[0, '#fff', 0], [0.5, '#6a5330', 0.25], [1, '#080604', 0.88]]) + lg(id + 'wood', 0, 0, 1, 0, [[0, '#8a6a44'], [0.5, '#a9865a'], [1, '#7a5c3a']]) +
    blurF(id + 'b2', 2) + blurF(id + 'b5', 5, 40) + blurF(id + 'b14', 14, 60) + texF(id + 'gr', 0.7, 2, 3, [0, 0, 0], 0.7, -0.25) + `<pattern id="${id}tile" width="46" height="46" patternUnits="userSpaceOnUse"><rect width="46" height="46" fill="#cfd4d2"/><rect width="44" height="44" fill="#e3e7e4"/></pattern>`;
  /* 一板豆腐：切成格的白方块 */
  const board = (x, y, cols, rows, w, d) => {
    let h = `<path d="M${x - 10},${y + d + 14} L${x + w + 10},${y + d + 14} L${x + w + 4},${y + d + 34} L${x - 4},${y + d + 34} Z" fill="url(#${id}wood)"/><path d="M${x + 16},${y} L${x + w - 16},${y} L${x + w + 10},${y + d + 14} L${x - 10},${y + d + 14} Z" fill="#ece6d4"/>`;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (r === rows - 1 && c >= cols - (cols > 3 ? 2 : 1)) continue;                /* 卖掉的缺口 */
      const t0 = r / rows, t1 = (r + 1) / rows, xl0 = x + 16 - 26 * t0, xr0 = x + w - 16 + 26 * t0, xl1 = x + 16 - 26 * t1, xr1 = x + w - 16 + 26 * t1;
      const ax = xl0 + (xr0 - xl0) * c / cols, bx = xl0 + (xr0 - xl0) * (c + 1) / cols, cx2 = xl1 + (xr1 - xl1) * (c + 1) / cols, dx = xl1 + (xr1 - xl1) * c / cols, y0 = y + d * t0, y1 = y + d * t1;
      h += `<path d="M${R(dx + 2)},${R(y1 - 2)} L${R(cx2 - 2)},${R(y1 - 2)} L${R(cx2 - 2)},${R(y1 + 10)} L${R(dx + 2)},${R(y1 + 10)} Z" fill="#cfc7b0"/><path d="M${R(ax + 2)},${R(y0 + 1)} L${R(bx - 2)},${R(y0 + 1)} L${R(cx2 - 2)},${R(y1 - 2)} L${R(dx + 2)},${R(y1 - 2)} Z" fill="url(#${id}tf)"/>`;
    }
    return h;
  };
  let back = '';
  for (let i = 0; i < 7; i++) back += `<rect x="${R(rnd() * 1100)}" y="${R(150 + rnd() * 160)}" width="${R(90 + rnd() * 160)}" height="${R(60 + rnd() * 90)}" fill="${['#3f5a3c', '#7a3a2c', '#8a7a3a', '#3a4f6a', '#6a4a3a'][i % 5]}" opacity=".55"/>`;
  const inner = `<rect width="${W}" height="${H}" fill="url(#${id}bg)"/>` +
    /* 后面：虚掉的别的摊位和白瓷砖墙 */
    `<g filter="url(#${id}b14)"><rect x="0" y="120" width="${W}" height="300" fill="url(#${id}tile)" opacity=".4"/>${back}<circle cx="120" cy="170" r="26" fill="#ffd9a0" opacity=".8"/><circle cx="1040" cy="150" r="22" fill="#cfe0ff" opacity=".7"/></g>` +
    /* 招牌：红底，字在文字层 */
    `<rect x="${R(sx - 14)}" y="${R(sy - 10)}" width="${R(sw + 28)}" height="${R(sh + 20)}" fill="#1d1a18"/><rect x="${R(sx)}" y="${R(sy)}" width="${R(sw)}" height="${R(sh)}" fill="url(#${id}sign)"/><rect x="${R(sx + 8)}" y="${R(sy + 8)}" width="${R(sw - 16)}" height="${R(sh - 16)}" fill="none" stroke="#f0d28a" stroke-width="2" opacity=".6"/>` +
    `<rect x="${R(sx + 40)}" y="-10" width="6" height="${R(sy + 10)}" fill="#111"/><rect x="${R(sx + sw - 46)}" y="-10" width="6" height="${R(sy + 10)}" fill="#111"/>` +
    /* 吊着的灯泡、一挂塑料袋、收款牌 */
    `<path d="M560,${R(sy + sh + 10)} V226" stroke="#111" stroke-width="3"/><rect x="551" y="222" width="18" height="16" fill="#3a3a3a"/><ellipse cx="560" cy="256" rx="19" ry="23" fill="#fff6d8"/>` +
    `<g opacity=".9"><path d="M930,${R(sy + sh + 10)} V236" stroke="#111" stroke-width="2"/><path d="M930,236 q-10,10 -6,22 q-40,40 -34,150 q6,20 22,6 q10,18 24,2 q12,16 26,-2 q14,12 20,-8 q0,-110 -40,-148 q4,-12 -12,-22 Z" fill="#f1e6e4"/><path d="M908,300 q-10,60 -4,110 M930,270 q-2,80 2,146 M952,300 q12,60 8,108" stroke="#d9534a" stroke-width="5" fill="none" opacity=".7"/><path d="M924,258 q6,6 14,0" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/></g>` +
    `<g transform="rotate(-4 220 330)"><rect x="166" y="262" width="108" height="140" rx="6" fill="#f4f6f8"/><rect x="166" y="262" width="108" height="34" rx="6" fill="#2f9a5a"/><rect x="186" y="310" width="68" height="68" fill="#1d1f23"/><rect x="194" y="318" width="20" height="20" fill="#f4f6f8"/><rect x="226" y="318" width="20" height="20" fill="#f4f6f8"/><rect x="194" y="350" width="20" height="20" fill="#f4f6f8"/><rect x="230" y="354" width="12" height="12" fill="#f4f6f8"/></g>` +
    `<g transform="rotate(3 330 336)"><rect x="282" y="270" width="100" height="132" rx="6" fill="#f4f6f8"/><rect x="282" y="270" width="100" height="32" rx="6" fill="#2f6fc0"/><rect x="300" y="314" width="64" height="64" fill="#1d1f23"/><rect x="308" y="322" width="18" height="18" fill="#f4f6f8"/><rect x="338" y="322" width="18" height="18" fill="#f4f6f8"/><rect x="308" y="352" width="18" height="18" fill="#f4f6f8"/></g>` +
    /* 摊面：不锈钢台 + 白布 */
    `<path d="M60,470 L1092,470 L1180,700 L-28,700 Z" fill="url(#${id}st)"/><rect x="-28" y="700" width="1208" height="170" fill="#4a4e52"/><rect x="-28" y="700" width="1208" height="10" fill="#e9ecee" opacity=".7"/>` +
    `<path d="M-28,712 H1180" stroke="#000" stroke-width="3" opacity=".3"/>` +
    board(130, 500, 5, 3, 330, 120) + board(500, 494, 5, 3, 330, 126) +
    /* 一盆豆腐泡、一摞豆干、电子秤 */
    `<g><ellipse cx="960" cy="640" rx="118" ry="26" fill="#000" opacity=".3" filter="url(#${id}b5)"/><path d="M850,560 Q860,640 900,650 L1020,650 Q1060,640 1070,560 Z" fill="#9aa0a4"/><ellipse cx="960" cy="560" rx="110" ry="30" fill="#c9cdd0"/><ellipse cx="960" cy="562" rx="98" ry="24" fill="#7a5a2a"/>${Array.from({ length: 22 }, (_, i) => `<circle cx="${R(880 + rnd() * 160)}" cy="${R(546 + rnd() * 26)}" r="${R(13 + rnd() * 5)}" fill="${['#d9a84e', '#c9953a', '#e0b660'][i % 3]}"/>`).join('')}</g>` +
    `<g>${[0, 1, 2, 3].map(i => `<path d="M${400 - i * 2},${660 - i * 13} l96,0 l14,16 l-124,0 Z" fill="${i % 2 ? '#8a5f38' : '#7a5230'}"/><rect x="${386 - i * 2}" y="${676 - i * 13}" width="124" height="9" fill="#5f4026"/>`).join('')}</g>` +
    `<g transform="translate(700,650)"><ellipse cx="0" cy="34" rx="88" ry="14" fill="#000" opacity=".3" filter="url(#${id}b5)"/><path d="M-72,0 L72,0 L84,36 L-84,36 Z" fill="#d9dcde"/><rect x="-84" y="36" width="168" height="18" fill="#9aa0a4"/><rect x="-40" y="40" width="80" height="12" fill="#1f2b22"/><rect x="-34" y="43" width="30" height="6" fill="#58d68d" opacity=".8"/><path d="M-66,-6 L66,-6 L72,0 L-72,0 Z" fill="#eef0f1"/></g>` +
    /* 摊后面一只空着的塑料凳 */
    `<g filter="url(#${id}b2)"><path d="M1010,330 L1090,330 L1102,470 L998,470 Z" fill="#b53a2e" opacity=".85"/><rect x="1002" y="322" width="96" height="14" rx="5" fill="#c9453a"/></g>` +
    `<circle cx="560" cy="250" r="520" fill="url(#${id}bulb)" style="mix-blend-mode:screen"/><rect width="${W}" height="${H}" fill="url(#${id}lit)" style="mix-blend-mode:multiply"/>` +
    `<rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".3"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0.7, sat: 0.9, tint: [1.04, 1, 0.92], grain: 0.12, vig: 0.5, seed: 27 }));
}, ovT((o && o.sign) || '亮亮豆腐坊', { cls: 'ty-ov-print', l: TOFU.l, w: TOFU.w, t: TOFU.t + 2.4, al: 'center', fs: 6.2, c: '#f6e3a8', st: `font-family:${KAI};font-weight:700;letter-spacing:.22em;text-indent:.22em;text-shadow:0 .03em .08em rgba(0,0,0,.45);` }), { args: o });

/* ---------- “启明星”儿童手表（产品图） ---------- */
A.watch = () => picP('watch', 1152, 864, () => {
  const W = 1152, H = 864, id = 'tya-watch-';
  const defs = lg(id + 'bg', 0, 0, 1, 1, [[0, '#dfe9fb'], [0.5, '#e9e4fb'], [1, '#f7e6ee']]) + lg(id + 'fl', 0, 0, 0, 1, [[0, '#fff', 0.7], [1, '#fff', 0]]) + lg(id + 'st', 0, 0, 1, 0, [[0, '#5aa7e6'], [0.5, '#7cc0f2'], [1, '#4a94d6']]) +
    lg(id + 'st2', 0, 0, 1, 0, [[0, '#f09ab4'], [0.5, '#f7b9cb'], [1, '#e486a3']]) + lg(id + 'bd', 0, 0, 1, 1, [[0, '#fafcff'], [0.5, '#e6ecf5'], [1, '#c2ccda']]) + lg(id + 'scr', 0, 0, 0, 1, [[0, '#17264a'], [1, '#0d1630']]) +
    rg(id + 'star', 0.5, 0.45, 0.6, [[0, '#fff6c9'], [0.5, '#ffd76a'], [1, '#f2a93a']]) + lg(id + 'gls', 0, 0, 1, 1, [[0.1, '#fff', 0.35], [0.4, '#fff', 0.04], [1, '#fff', 0]]) +
    blurF(id + 'b4', 4) + blurF(id + 'b10', 10, 50) + blurF(id + 'b30', 30, 80) + texF(id + 'gr', 0.8, 2, 3, [0, 0, 0], 0.5, -0.2);
  const star = (cx, cy, r) => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.46 : r; p += (i ? 'L' : 'M') + R(cx + Math.cos(a) * rr) + ',' + R(cy + Math.sin(a) * rr); } return p + 'Z'; };
  const watch = (x, y, s, strap, blurId, face) => `<g transform="translate(${x},${y}) scale(${s})"${blurId ? ` filter="url(#${blurId})"` : ''}>` +
    `<ellipse cx="10" cy="330" rx="190" ry="26" fill="#3a4a7a" opacity=".22" filter="url(#${id}b10)"/>` +
    /* 表带：上下两段，带孔 */
    `<path d="M-78,-150 C-82,-260 -70,-330 -56,-360 L56,-360 C70,-330 82,-260 78,-150 Z" fill="url(#${strap})"/><path d="M-78,150 C-84,240 -74,300 -60,326 L60,326 C74,300 84,240 78,150 Z" fill="url(#${strap})"/>` +
    [0, 1, 2, 3].map(i => `<ellipse cx="0" cy="${190 + i * 34}" rx="9" ry="6" fill="#000" opacity=".22"/>`).join('') + `<rect x="-64" y="-338" width="128" height="20" rx="8" fill="#000" opacity=".1"/>` +
    /* 表体 */
    `<rect x="-128" y="-158" width="256" height="316" rx="62" fill="#000" opacity=".25" filter="url(#${id}b10)" transform="translate(8,12)"/><rect x="-128" y="-158" width="256" height="316" rx="62" fill="url(#${id}bd)"/>` +
    `<rect x="-106" y="-136" width="212" height="272" rx="44" fill="url(#${id}scr)"/>` + (face || '') +
    `<rect x="-106" y="-136" width="212" height="272" rx="44" fill="url(#${id}gls)"/><rect x="128" y="-40" width="12" height="60" rx="5" fill="#c2ccda"/><circle cx="0" cy="-146" r="5" fill="#1d2a4a"/></g>`;
  const face = `<path d="${star(0, -40, 58)}" fill="url(#${id}star)"/><circle cx="0" cy="-40" r="86" fill="#ffd76a" opacity=".14"/>` +
    [-3, -2, -1, 0, 1, 2, 3].map(i => `<rect x="${i * 18 - 4}" y="${66 - (Math.abs(i) === 3 ? 6 : Math.abs(i) === 2 ? 16 : Math.abs(i) === 1 ? 26 : 12)}" width="8" height="${2 * (Math.abs(i) === 3 ? 6 : Math.abs(i) === 2 ? 16 : Math.abs(i) === 1 ? 26 : 12)}" rx="4" fill="#8fd0ff"/>`).join('') +
    `<rect x="-70" y="104" width="140" height="10" rx="5" fill="#3a4f86"/><rect x="-70" y="104" width="64" height="10" rx="5" fill="#8fd0ff"/>`;
  const inner = `<rect width="${W}" height="${H}" fill="url(#${id}bg)"/><ellipse cx="300" cy="200" rx="360" ry="260" fill="#fff" opacity=".5" filter="url(#${id}b30)"/><ellipse cx="900" cy="700" rx="360" ry="200" fill="#f6d0e0" opacity=".5" filter="url(#${id}b30)"/>` +
    `<rect x="0" y="690" width="${W}" height="174" fill="url(#${id}fl)"/>` +
    watch(830, 420, 0.72, id + 'st2', id + 'b4', `<circle cx="0" cy="-20" r="54" fill="none" stroke="#f7b9cb" stroke-width="12"/><path d="M0,-20 V-52 M0,-20 L24,-6" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`) +
    `<g transform="rotate(-8 500 430)">${watch(500, 420, 1, id + 'st', '', face)}</g>` +
    /* 飘着的几个小图形 */
    `<g opacity=".7"><path d="${star(210, 250, 22)}" fill="#ffd76a"/><path d="${star(960, 170, 14)}" fill="#ffd76a"/><circle cx="250" cy="620" r="12" fill="#9fd0f7"/><circle cx="1020" cy="560" r="8" fill="#f7b9cb"/></g>` +
    `<rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".15"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0.4, sat: 1, grain: 0.04, vig: 0.18, vin: 0.6, seed: 9, bg: '#e6e8f6' }));
});

/* ---------- 清源智媒的前台：墙上一行标语 ---------- */
const QY = { l: 24, t: 28.5, w: 52, h: 9 };
A.qy_office = o => picP('qy_office', 1152, 864, () => {
  const W = 1152, H = 864, id = 'tya-qy_office-';
  const defs = lg(id + 'wall', 0, 0, 0, 1, [[0, '#e9ebee'], [0.6, '#dfe2e6'], [1, '#c9ced4']]) + lg(id + 'ceil', 0, 0, 0, 1, [[0, '#b9bec6'], [1, '#e3e6ea']]) + lg(id + 'fl', 0, 0, 0, 1, [[0, '#b0b5bc'], [1, '#7c828b']]) +
    lg(id + 'side', 0, 0, 1, 0, [[0, '#aab0b8'], [1, '#d3d7dc']]) + lg(id + 'sideR', 0, 0, 1, 0, [[0, '#d3d7dc'], [1, '#aab0b8']]) + lg(id + 'dk', 0, 0, 0, 1, [[0, '#fbfbfc'], [1, '#d9dde2']]) + lg(id + 'wd', 0, 0, 1, 0, [[0, '#9a7a56'], [0.5, '#b79468'], [1, '#8f704c']]) +
    lg(id + 'wash', 0, 0, 0, 1, [[0, '#fff', 0.85], [1, '#fff', 0]]) + lg(id + 'drop', 0, 0, 0, 1, [[0, '#7fc4ee'], [1, '#2a78c8']]) + lg(id + 'gl', 0, 0, 1, 0, [[0, '#bcd3e0', 0.55], [1, '#e9f1f5', 0.25]]) +
    blurF(id + 'b3', 3) + blurF(id + 'b10', 10, 50) + blurF(id + 'b30', 30, 80) + texF(id + 'gr', 0.8, 2, 3, [0, 0, 0], 0.5, -0.2);
  const plant = (x, y, s) => { let h = `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="4" rx="60" ry="10" fill="#000" opacity=".2"/><path d="M-40,-90 L-32,0 L32,0 L40,-90 Z" fill="#f1f2f4"/><ellipse cx="0" cy="-90" rx="40" ry="8" fill="#5a4a3a"/>`; const r = rng(x); for (let i = 0; i < 13; i++) { const a = -Math.PI * (0.12 + r() * 0.76), l = 120 + r() * 120, ex = Math.cos(a) * l, ey = Math.sin(a) * l - 90; h += `<path d="M0,-90 Q${R(ex * 0.3)},${R(ey * 0.9)} ${R(ex)},${R(ey + 30)} Q${R(ex * 0.55)},${R(ey * 0.55 - 30)} 0,-90" fill="${['#3f6a4a', '#4f7f5a', '#356040'][i % 3]}"/>`; } return h + '</g>'; };
  const inner = `<rect width="${W}" height="${H}" fill="#dfe2e6"/>` +
    /* 一点透视：背景墙 200~952 × 130~600 */
    `<polygon points="0,0 ${W},0 952,130 200,130" fill="url(#${id}ceil)"/><polygon points="0,0 200,130 200,600 0,864" fill="url(#${id}side)"/><polygon points="${W},0 952,130 952,600 ${W},864" fill="url(#${id}sideR)"/>` +
    `<polygon points="200,600 952,600 ${W},864 0,864" fill="url(#${id}fl)"/><rect x="200" y="130" width="752" height="470" fill="url(#${id}wall)"/>` +
    /* 地砖缝 + 反光 */
    `<g stroke="#000" opacity=".12" stroke-width="2">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<path d="M${200 + i * 94},600 L${R(i * 144)},864"/>`).join('')}<path d="M168,640 H984 M116,700 H1036 M40,790 H1112"/></g>` +
    `<rect x="300" y="604" width="552" height="150" fill="#fff" opacity=".22" filter="url(#${id}b10)"/>` +
    /* 天花筒灯 + 洗墙光 */
    [300, 440, 576, 712, 852].map(x => `<ellipse cx="${x}" cy="118" rx="14" ry="4" fill="#fffbe9"/><path d="M${x - 40},132 L${x + 40},132 L${x + 120},470 L${x - 120},470 Z" fill="url(#${id}wash)" opacity=".32" filter="url(#${id}b10)"/>`).join('') +
    /* 背景墙：木饰面条 + 水滴标 + 标语位（字在文字层） */
    `<rect x="200" y="470" width="752" height="130" fill="url(#${id}wd)" opacity=".85"/>${Array.from({ length: 30 }, (_, i) => `<rect x="${200 + i * 25.07}" y="470" width="2" height="130" fill="#000" opacity=".14"/>`).join('')}` +
    `<g transform="translate(576,196)"><path d="M0,-34 C22,-6 30,8 30,22 A30,30 0 0 1 -30,22 C-30,8 -22,-6 0,-34 Z" fill="url(#${id}drop)"/><path d="M-14,22 a14,14 0 0 0 14,14" stroke="#fff" stroke-width="4" fill="none" opacity=".7" stroke-linecap="round"/></g>` +
    `<rect x="${R(W * QY.l / 100)}" y="${R(H * (QY.t + QY.h) / 100 + 8)}" width="${R(W * QY.w / 100)}" height="2" fill="#9aa1aa" opacity=".6"/>` +
    /* 左：玻璃门；右：沙发和茶几 */
    `<polygon points="30,150 150,190 150,640 30,800" fill="url(#${id}gl)"/><polygon points="30,150 150,190 150,640 30,800" fill="none" stroke="#7c828b" stroke-width="5"/><path d="M92,170 V716" stroke="#7c828b" stroke-width="4"/><rect x="98" y="420" width="8" height="70" rx="3" fill="#5d6066"/>` +
    `<g><ellipse cx="1010" cy="760" rx="150" ry="18" fill="#000" opacity=".2" filter="url(#${id}b3)"/><path d="M920,640 L1100,660 L1130,760 L910,740 Z" fill="#4f5a6a"/><path d="M1060,560 L1124,580 L1140,760 L1090,756 Z" fill="#5d6878"/><path d="M920,640 L1100,660 L1094,690 L916,668 Z" fill="#6a7686"/></g>` +
    `<g><ellipse cx="850" cy="764" rx="70" ry="10" fill="#000" opacity=".2" filter="url(#${id}b3)"/><ellipse cx="850" cy="716" rx="66" ry="16" fill="#eef0f2"/><rect x="846" y="716" width="8" height="46" fill="#7c828b"/><rect x="826" y="704" width="40" height="8" fill="#c9453a" transform="rotate(-8 846 708)"/></g>` +
    /* 前台：白色台体、木台面、底下一条暖灯带 */
    `<ellipse cx="576" cy="716" rx="330" ry="22" fill="#000" opacity=".25" filter="url(#${id}b10)"/><rect x="290" y="520" width="572" height="190" fill="url(#${id}dk)"/><rect x="278" y="504" width="596" height="22" fill="url(#${id}wd)"/><rect x="290" y="526" width="572" height="8" fill="#000" opacity=".12"/>` +
    `<rect x="290" y="700" width="572" height="10" fill="#ffd9a0"/><rect x="270" y="704" width="612" height="40" fill="#ffd9a0" opacity=".4" filter="url(#${id}b10)"/>` +
    `<g transform="translate(576,612)"><path d="M0,-30 C19,-5 26,7 26,19 A26,26 0 0 1 -26,19 C-26,7 -19,-5 0,-30 Z" fill="none" stroke="#b9c0c9" stroke-width="4"/></g>` +
    /* 台面上：显示器背面、一小盆花、访客登记牌 */
    `<rect x="380" y="440" width="120" height="70" rx="5" fill="#2a2d32"/><rect x="430" y="504" width="20" height="8" fill="#2a2d32"/><rect x="680" y="476" width="70" height="30" fill="#f6f7f8" transform="skewX(-8)"/><rect x="690" y="484" width="40" height="5" fill="#9aa1aa" transform="skewX(-8)"/>` +
    `<g transform="translate(800,504)"><path d="M-14,-26 L-10,0 L10,0 L14,-26 Z" fill="#f1f2f4"/>${[-30, -12, 6, 24].map(a => `<path d="M0,-26 q${a * 0.6},-30 ${a},-46 q${-a * 0.1},26 ${-a + 4},46 Z" fill="#4f7f5a"/>`).join('')}</g>` +
    plant(236, 720, 0.9) + plant(930, 640, 0.6) +
    `<rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".16"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0.5, sat: 0.85, tint: [0.99, 1, 1.02], grain: 0.05, vig: 0.3, vin: 0.55, seed: 21, bg: '#dfe2e6' }));
}, ovT((o && o.slogan) || '让舆论更有温度', { cls: 'ty-ov-print', l: QY.l, w: QY.w, t: QY.t + 0.8, al: 'center', fs: 5, c: '#2a3440', st: 'font-weight:700;letter-spacing:.32em;text-indent:.32em;text-shadow:0 .04em .06em rgba(0,0,0,.18);' }), { args: o });

/* ---------- 冬至发布会主视觉：一盏灯，标题位留空 ---------- */
A.launch_kv = o => picP('launch_kv', 1280, 720, () => {
  const W = 1280, H = 720, id = 'tya-launch_kv-', rnd = rng(1222);
  const defs = lg(id + 'bg', 0, 0, 1, 1, [[0, '#0e1236'], [0.5, '#1c1f57'], [1, '#3a2a6a']]) + rgU(id + 'lamp', 980, 300, 470, [[0, '#fff4d2', 0.95], [0.05, '#ffd98f', 0.75], [0.22, '#ffb35a', 0.28], [0.6, '#ff9a4a', 0.07], [1, '#ff9a4a', 0]]) +
    rgU(id + 'tt', 380, 330, 520, [[0, '#6a5ad0', 0.35], [1, '#6a5ad0', 0]]) + lg(id + 'roof', 0, 0, 0, 1, [[0, '#0d0f2c'], [1, '#07081a']]) + lg(id + 'gold', 0, 0, 1, 0, [[0, '#c9a25a'], [0.5, '#f3dca0'], [1, '#b98a40']]) +
    lg(id + 'ribbon', 0, 0, 1, 0, [[0, '#7c6cf0', 0], [0.3, '#7c6cf0', 0.55], [0.7, '#c98cf0', 0.45], [1, '#f0a0c0', 0]]) + blurF(id + 'b2', 1.6) + blurF(id + 'b10', 10, 60) + blurF(id + 'b40', 40, 100) + texF(id + 'gr', 0.8, 2, 3, [1, 1, 1], 0.5, -0.2);
  let snow = '', stars = '';
  for (let i = 0; i < 110; i++) { const x = rnd() * W, y = rnd() * H, r = 0.8 + rnd() * 2.6; snow += `<circle cx="${R(x)}" cy="${R(y)}" r="${R(r)}" fill="#fff" opacity="${R2(0.15 + rnd() * 0.55)}"/>`; }
  for (let i = 0; i < 40; i++) stars += `<circle cx="${R(rnd() * W)}" cy="${R(rnd() * 300)}" r="${R(0.5 + rnd() * 0.9)}" fill="#cfd6ff" opacity="${R2(0.3 + rnd() * 0.5)}"/>`;
  /* 一排老屋顶的剪影，只有一扇窗亮着 */
  let roofs = `M0,${H} L0,600`; let x = 0;
  while (x < W) { const w = 70 + rnd() * 110, hgt = 30 + rnd() * 50; roofs += ` L${R(x)},${R(610 - hgt * 0.2)} L${R(x + w / 2)},${R(600 - hgt)} L${R(x + w)},${R(612 - hgt * 0.2)}`; x += w; }
  roofs += ` L${W},${H} Z`;
  const inner = `<rect width="${W}" height="${H}" fill="url(#${id}bg)"/>` + stars + `<rect width="${W}" height="${H}" fill="url(#${id}tt)"/>` +
    /* 丝带一样的流光 */
    `<g filter="url(#${id}b10)" fill="none" stroke="url(#${id}ribbon)"><path d="M-40,520 C300,420 520,620 820,500 S1200,380 1320,470" stroke-width="46" opacity=".5"/><path d="M-40,580 C280,500 560,660 860,560 S1180,470 1320,540" stroke-width="20" opacity=".6"/></g>` +
    `<circle cx="980" cy="300" r="470" fill="url(#${id}lamp)" style="mix-blend-mode:screen"/>` +
    /* 灯：一根线，一只老式灯罩，暖光 */
    `<path d="M980,-10 V214" stroke="#0a0b20" stroke-width="3"/><path d="M936,270 Q940,220 980,214 Q1020,220 1024,270 Z" fill="#0a0b20"/><path d="M930,270 H1030" stroke="url(#${id}gold)" stroke-width="5" stroke-linecap="round"/><ellipse cx="980" cy="288" rx="20" ry="24" fill="#fff6dc"/><ellipse cx="980" cy="288" rx="46" ry="50" fill="#ffe2a6" opacity=".5" filter="url(#${id}b10)"/>` +
    /* 灯下的一只碗：冒着热气 */
    `<path d="${roofs}" fill="url(#${id}roof)"/><rect x="250" y="632" width="16" height="20" fill="#ffc777"/><rect x="246" y="626" width="24" height="32" fill="#ffc777" opacity=".4" filter="url(#${id}b2)"/>` +
    `<g transform="translate(980,560)"><ellipse cx="0" cy="30" rx="120" ry="16" fill="#ffb35a" opacity=".22" filter="url(#${id}b10)"/><path d="M-70,0 C-66,34 -46,52 -28,54 L28,54 C46,52 66,34 70,0 Z" fill="#f3efe6"/><path d="M-70,0 C-66,34 -46,52 -28,54 L0,54 L0,0 Z" fill="#000" opacity=".12"/><ellipse cx="0" cy="0" rx="70" ry="18" fill="#fffdf6"/><ellipse cx="0" cy="3" rx="60" ry="13" fill="#e9dfc4"/>${[[-30, 2], [-4, -2], [22, 2], [-14, 8], [10, 8]].map(b => `<ellipse cx="${b[0]}" cy="${b[1]}" rx="14" ry="9" fill="#fff"/>`).join('')}</g>` +
    `<g filter="url(#${id}b10)" stroke="#fff" fill="none" stroke-linecap="round" opacity=".4"><path d="M958,532 q-22,-40 4,-76 q20,-30 0,-64" stroke-width="12"/><path d="M1004,526 q22,-36 0,-70 q-16,-28 4,-58" stroke-width="9"/></g>` +
    `<g filter="url(#${id}b2)">${snow}</g>` +
    /* 左上角圆环标；标题下的一道细金线 */
    `<g fill="none" stroke="#fff" stroke-width="3" opacity=".85"><circle cx="96" cy="84" r="15"/><path d="M73,84 a23,23 0 0 1 23,-23" opacity=".6"/></g>` +
    `<rect x="84" y="408" width="120" height="3" fill="url(#${id}gold)"/>` +
    `<rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".1"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0, sat: 1, grain: 0.05, vig: 0.4, seed: 22, bg: '#0e1236' }));
}, ovT('念归科技', { cls: 'ty-ov-print', l: 10.2, t: 9.6, fs: 1.9, c: 'rgba(255,255,255,.88)', st: 'letter-spacing:.3em;font-weight:500;' }) +
  ovT((o && o.title) || '冬至发布会 · 让团圆不缺席', { cls: 'ty-ov-print ty-ov-kv', l: 6.5, t: 41, fs: 4.5, c: '#fff', st: 'font-weight:700;letter-spacing:.06em;text-shadow:0 .04em .3em rgba(20,10,60,.6);' }) +
  (o && o.sub === false ? '' : ovT((o && o.sub) || '2026.12.22  10:00', { cls: 'ty-ov-print', l: 6.6, t: 60, fs: 1.9, c: 'rgba(243,220,160,.95)', st: `letter-spacing:.2em;font-family:${MONO};` })), { args: o });

/* ================= 《二饼》：方舟的连载。线条画，纸色底，字直接画在 svg 里（漫画不换照片） ================= */
const INK = '#2a2522', TAN = '#efd6a2', EARC = '#b88a55', CRM = '#fffaf0', CHK = '#d9825a', PAPER = '#fbf6ea';
const cG = (x, y, s, inner, rot) => `<g transform="translate(${R(x)},${R(y)}) scale(${s})${rot ? ` rotate(${rot})` : ''}">${inner}</g>`;
const cTxt = (x, y, t, fs, o) => `<text x="${x}" y="${y}" font-family='${KAI}' font-size="${fs || 30}" fill="${(o && o.c) || INK}" stroke="none"${o && o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o && o.rot ? ` transform="rotate(${o.rot} ${x} ${y})"` : ''}${o && o.w ? ` font-weight="${o.w}"` : ''}>${esc(t)}</text>`;
/* 两腮各一个同心圆——所以叫二饼 */
const cheek = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r || 9}" fill="none" stroke="${CHK}" stroke-width="3.5"/><circle cx="${x}" cy="${y}" r="${(r || 9) * 0.34}" fill="${CHK}" stroke="none"/>`;
/* 正面的头。o = {eye:'dot'|'closed'|'wide'|'happy', ear:'up'(一只耳朵竖起来), puff(鼓腮), mouth:'w'|'o'|'none'|'ball'} */
const dogHead = o => {
  o = o || {};
  const eye = o.eye || 'dot', pf = o.puff ? 8 : 0;
  let h = `<path d="M-44,-28 q-36,4 -34,54 q26,-4 38,-34 Z" fill="${EARC}"/>`;
  h += o.ear === 'up' ? `<path d="M30,-38 q18,-40 44,-34 q0,30 -28,50 Z" fill="${EARC}"/>` : `<path d="M44,-28 q36,4 34,54 q-26,-4 -38,-34 Z" fill="${EARC}"/>`;
  h += `<path d="M0,-48 C${36 + pf},-48 ${58 + pf},-28 ${58 + pf},2 C${58 + pf},${32 + pf} 34,48 0,48 C-34,48 ${-58 - pf},${32 + pf} ${-58 - pf},2 C${-58 - pf},-28 ${-36 - pf},-48 0,-48 Z" fill="${TAN}"/>`;
  h += `<ellipse cx="0" cy="20" rx="27" ry="19" fill="${CRM}" stroke="none"/><path d="M-6,-46 q6,22 2,40" fill="none" stroke="${CRM}" stroke-width="7"/>`;
  if (eye === 'closed') h += `<path d="M-28,-6 q8,7 16,0 M12,-6 q8,7 16,0" fill="none"/>`;
  else if (eye === 'happy') h += `<path d="M-28,-4 q8,-9 16,0 M12,-4 q8,-9 16,0" fill="none"/>`;
  else if (eye === 'wide') h += `<circle cx="-20" cy="-7" r="8" fill="#fff"/><circle cx="20" cy="-7" r="8" fill="#fff"/><circle cx="-19" cy="-6" r="3.6" fill="${INK}" stroke="none"/><circle cx="21" cy="-6" r="3.6" fill="${INK}" stroke="none"/>`;
  else h += `<circle cx="-20" cy="-7" r="4.6" fill="${INK}" stroke="none"/><circle cx="20" cy="-7" r="4.6" fill="${INK}" stroke="none"/><circle cx="-18.6" cy="-8.6" r="1.4" fill="#fff" stroke="none"/><circle cx="21.4" cy="-8.6" r="1.4" fill="#fff" stroke="none"/>`;
  h += `<ellipse cx="0" cy="9" rx="8" ry="6" fill="${INK}" stroke="none"/>`;
  if (o.mouth === 'ball') h += `<circle cx="0" cy="30" r="15" fill="#fff"/>`;
  else if (o.mouth === 'o') h += `<ellipse cx="0" cy="27" rx="6" ry="7" fill="#c9705a"/>`;
  else if (o.mouth !== 'none') h += `<path d="M0,15 v7 M-11,24 q5,8 11,-2 q6,10 11,2" fill="none"/>`;
  return h + cheek(-39 - pf * 0.6, 18, o.puff ? 11 : 9) + cheek(39 + pf * 0.6, 18, o.puff ? 11 : 9);
};
/* 侧面的头（朝右） */
const dogHeadSide = o => {
  o = o || {};
  let h = `<path d="M-2,-34 C24,-36 40,-22 44,-4 C62,-2 70,6 68,16 C66,26 52,30 36,30 C10,36 -30,32 -40,6 C-44,-16 -28,-32 -2,-34 Z" fill="${TAN}"/>`;
  h += `<path d="M40,2 C58,0 68,8 66,17 C64,26 50,28 36,28 Z" fill="${CRM}" stroke="none"/><ellipse cx="65" cy="10" rx="6" ry="5" fill="${INK}" stroke="none"/>`;
  h += o.eye === 'closed' ? `<path d="M10,-6 q8,6 16,0" fill="none"/>` : `<circle cx="18" cy="-8" r="4.4" fill="${INK}" stroke="none"/><circle cx="19.4" cy="-9.6" r="1.3" fill="#fff" stroke="none"/>`;
  h += `<path d="M46,22 q8,4 16,0" fill="none" stroke-width="3"/>`;
  h += `<path d="M-20,-28 q-30,8 -24,52 q24,-8 32,-36 Z" fill="${EARC}"/>` + cheek(6, 14, 8);
  return h;
};
const dogSit = (x, y, s, o) => { o = o || {}; return cG(x, y, s,
  `<path d="M40,-22 q44,-8 34,-54" fill="none" stroke-width="7"/>` + (o.wag ? `<path d="M88,-86 q10,6 8,18 M96,-60 q8,2 10,10 M60,-88 q-6,6 -4,14" fill="none" stroke-width="3"/>` : '') +
  `<path d="M-46,0 C-62,-52 -40,-98 0,-102 C40,-98 62,-52 46,0 Z" fill="${TAN}"/><path d="M-22,-4 C-28,-40 -18,-70 0,-72 C18,-70 28,-40 22,-4 Z" fill="${CRM}" stroke="none"/>` +
  `<path d="M-16,-52 V-6 M16,-52 V-6" fill="none"/><ellipse cx="-20" cy="-3" rx="14" ry="8" fill="${CRM}"/><ellipse cx="20" cy="-3" rx="14" ry="8" fill="${CRM}"/>` +
  `<path d="M-30,-98 q30,14 60,0" fill="none" stroke="#c9453a" stroke-width="7"/><circle cx="0" cy="-86" r="6" fill="#e9c36a"/>` +
  `<g transform="translate(0,-136) rotate(${o.tilt || 0})">${dogHead(o)}</g>`); };
const dogBack = (x, y, s, o) => { o = o || {}; return cG(x, y, s,
  `<path d="M34,-8 q48,6 62,-16" fill="none" stroke-width="7"/>` +
  `<path d="M-46,0 C-62,-52 -40,-98 0,-102 C40,-98 62,-52 46,0 Z" fill="${TAN}"/><ellipse cx="12" cy="-48" rx="17" ry="22" fill="${EARC}" stroke="none" opacity=".6"/>` +
  `<path d="M-30,-100 q30,12 60,0" fill="none" stroke="#c9453a" stroke-width="7"/>` +
  `<g transform="translate(0,-136) rotate(${o.tilt || 0})"><path d="M-44,-28 q-36,4 -34,54 q26,-4 38,-34 Z" fill="${EARC}"/><path d="M44,-28 q36,4 34,54 q-26,-4 -38,-34 Z" fill="${EARC}"/><ellipse cx="0" cy="0" rx="58" ry="48" fill="${TAN}"/><path d="M-4,-46 q8,16 2,30" fill="none" stroke="${CRM}" stroke-width="7"/></g>`); };
const dogLie = (x, y, s, o) => { o = o || {}; return cG(x, y, s,
  `<path d="M-104,-14 q-36,-4 -50,10" fill="none" stroke-width="7"/>` +
  `<path d="M-108,0 C-118,-48 -72,-70 -14,-66 C36,-64 66,-40 72,0 Z" fill="${TAN}"/><path d="M-78,0 q-6,-32 24,-36 q28,2 28,36" fill="${TAN}"/><ellipse cx="-30" cy="-44" rx="20" ry="13" fill="${EARC}" stroke="none" opacity=".6"/>` +
  `<ellipse cx="100" cy="-6" rx="30" ry="9" fill="${CRM}"/>` +
  `<g transform="translate(86,-38) rotate(${o.tilt == null ? 8 : o.tilt})">${dogHeadSide(o)}</g>`); };
const dogStand = (x, y, s, o) => { o = o || {}; return cG(x, y, s,
  `<path d="M-70,-92 q-30,-22 -16,-58" fill="none" stroke-width="7"/>` +
  `<path d="M-52,-50 V-4 M-30,-50 V-4 M56,-50 V-4" fill="none" stroke-width="9" stroke="${INK}"/><path d="M-52,-50 V-5 M-30,-50 V-5 M56,-50 V-5" fill="none" stroke-width="4" stroke="${TAN}"/>` +
  (o.paw ? `<path d="M40,-52 L${o.paw[0]},${o.paw[1]}" fill="none" stroke-width="9"/><path d="M40,-52 L${o.paw[0]},${o.paw[1]}" fill="none" stroke-width="4" stroke="${TAN}"/><ellipse cx="${o.paw[0] + 4}" cy="${o.paw[1]}" rx="11" ry="7" fill="${CRM}"/>` : `<path d="M36,-50 V-4" fill="none" stroke-width="9"/><path d="M36,-50 V-5" fill="none" stroke-width="4" stroke="${TAN}"/>`) +
  `<path d="M-72,-80 C-80,-112 -40,-120 0,-116 C44,-120 74,-108 76,-80 C78,-54 60,-44 30,-44 L-40,-44 C-64,-44 -72,-58 -72,-80 Z" fill="${TAN}"/><ellipse cx="-20" cy="-96" rx="22" ry="12" fill="${EARC}" stroke="none" opacity=".6"/>` +
  `<g transform="translate(84,-130) rotate(${o.tilt || 0})">${dogHeadSide(o)}</g>`); };
/* 四格的版式 */
const CW = 1152, CH = 864, PW = 536, PH = 366, PX = [28, 588], PY = [28, 418];
const comicDefs = (id, seed) => wobF(id + 'wob', 0.018, 3.2, seed, 2) + texF(id + 'pp', 0.8, 3, seed + 3, [0.45, 0.36, 0.2], 0.5, -0.2) + blurF(id + 'b6', 6, 40) + [0, 1, 2, 3].map(i => `<clipPath id="${id}c${i}"><rect x="${PX[i % 2]}" y="${PY[i >> 1]}" width="${PW}" height="${PH}" rx="6"/></clipPath>`).join('');
const comic4 = (key, seed, title, panels, note) => picP(key, CW, CH, () => {
  const id = 'tya-' + key + '-';
  let h = `<defs>${comicDefs(id, seed)}</defs><rect width="${CW}" height="${CH}" fill="${PAPER}"/>`;
  panels.forEach((fn, i) => {
    const x = PX[i % 2], y = PY[i >> 1];
    h += `<g clip-path="url(#${id}c${i})"><g transform="translate(${x},${y})"><rect width="${PW}" height="${PH}" fill="#fffdf6"/><g stroke="${INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" filter="url(#${id}wob)">${fn(id)}</g></g></g>`;
    h += `<rect x="${x}" y="${y}" width="${PW}" height="${PH}" rx="6" fill="none" stroke="${INK}" stroke-width="5" filter="url(#${id}wob)"/>`;
    h += `<circle cx="${x + 24}" cy="${y + 24}" r="13" fill="${PAPER}" stroke="${INK}" stroke-width="3"/><text x="${x + 24}" y="${y + 31}" font-family='${KAI}' font-size="19" text-anchor="middle" fill="${INK}">${i + 1}</text>`;
  });
  h += cTxt(30, 838, '《二饼》 ' + title, 30, { w: 700 }) + (note ? cTxt(CW / 2 + 20, 838, note, 24, { anchor: 'middle', c: '#6a5f52' }) : '') + cTxt(CW - 30, 838, '方舟 画', 24, { anchor: 'end', c: '#6a5f52' });
  h += `<rect width="${CW}" height="${CH}" filter="url(#${id}pp)" opacity=".35"/>`;
  return svg(CW, CH, h);
}, '', { cls: 'ty-pic-comic' });
/* 常用小件 */
const cFloor = y => `<path d="M0,${y} H${PW}" fill="none" stroke-width="4"/>`;
const cClock = (x, y, hr) => { const a = (hr % 12) / 12 * Math.PI * 2 - Math.PI / 2; return `<circle cx="${x}" cy="${y}" r="34" fill="#fff"/><path d="M${x},${y} V${y - 24} M${x},${y} L${R(x + Math.cos(a) * 16)},${R(y + Math.sin(a) * 16)}" fill="none"/><circle cx="${x}" cy="${y}" r="3" fill="${INK}"/>` + [0, 3, 6, 9].map(k => { const b = k / 12 * Math.PI * 2; return `<path d="M${R(x + Math.sin(b) * 27)},${R(y - Math.cos(b) * 27)} L${R(x + Math.sin(b) * 31)},${R(y - Math.cos(b) * 31)}" fill="none" stroke-width="3"/>`; }).join(''); };
const cDoor = (x, open) => open
  ? `<path d="M${x},40 H${x + 120} V300 H${x} Z" fill="#fff3c9"/><path d="M${x},300 L${x - 190},366 L${x + 60},366 L${x + 120},300 Z" fill="#fff3c9" stroke="none"/><path d="M${x},40 L${x - 46},60 V318 L${x},300 Z" fill="#d9b98a"/><circle cx="${x - 36}" cy="186" r="5" fill="${INK}"/>`
  : `<rect x="${x}" y="40" width="120" height="260" fill="#d9b98a"/><rect x="${x + 16}" y="58" width="88" height="96" fill="none" stroke-width="3"/><rect x="${x + 16}" y="172" width="88" height="110" fill="none" stroke-width="3"/><circle cx="${x + 104}" cy="176" r="5" fill="${INK}"/>`;
const cWin = (x, y, night) => `<rect x="${x}" y="${y}" width="110" height="90" fill="${night ? '#2b3558' : '#f6d9a8'}"/><path d="M${x + 55},${y} V${y + 90} M${x},${y + 45} H${x + 110}" fill="none" stroke-width="3"/>` + (night ? `<path d="M${x + 84},${y + 16} a13,13 0 1 0 8,22 a10,10 0 1 1 -8,-22 Z" fill="#fff3c9" stroke="none"/>` : '');
const cBowl = (x, y, s, full) => cG(x, y, s || 1, `<path d="M-40,-30 C-38,-8 -26,0 -16,0 L16,0 C26,0 38,-8 40,-30 Z" fill="#fff"/><ellipse cx="0" cy="-30" rx="40" ry="9" fill="#fff"/>` + (full ? `<path d="M-30,-31 q8,-16 18,-6 q8,-14 18,-2 q8,-8 14,4 Z" fill="#c9a06a" stroke-width="3"/>` : ''));
const cTang = (x, y, s, n) => cG(x, y, s || 1, `<path d="M-56,-40 C-54,-10 -36,0 -22,0 L22,0 C36,0 54,-10 56,-40 Z" fill="#fff"/><path d="M-50,-22 q50,22 100,0" fill="none" stroke="#c9453a" stroke-width="3"/><ellipse cx="0" cy="-40" rx="56" ry="13" fill="#fff"/>` + (n ? `<ellipse cx="0" cy="-38" rx="46" ry="8" fill="#f1e2bd" stroke="none"/>` + [[-24, -42], [0, -46], [24, -42], [-10, -36], [14, -36]].slice(0, n).map(b => `<circle cx="${b[0]}" cy="${b[1]}" r="12" fill="#fff" stroke-width="3"/>`).join('') : ''));
const cSteam = (x, y) => `<path d="M${x - 14},${y} q-12,-18 0,-34 q10,-14 0,-30 M${x + 12},${y - 4} q12,-16 0,-32 q-8,-12 2,-26" fill="none" stroke="#b9ad9a" stroke-width="3"/>`;
const cPhone = (x, y, rot, lit) => `<g transform="translate(${x},${y}) rotate(${rot || 0})"><rect x="-58" y="-32" width="116" height="64" rx="10" fill="${lit ? '#e6f1ff' : '#3a3f48'}"/>` + (lit ? `<rect x="-36" y="-16" width="62" height="30" rx="14" fill="#fff" stroke-width="3"/><circle cx="-18" cy="-1" r="3.6" fill="${INK}" stroke="none"/><circle cx="-5" cy="-1" r="3.6" fill="${INK}" stroke="none"/><circle cx="8" cy="-1" r="3.6" fill="${INK}" stroke="none"/>` : '') + `</g>`;
const cGlow = (x, y) => `<path d="M${x - 78},${y - 30} l-16,-10 M${x - 84},${y} h-18 M${x + 78},${y - 30} l16,-10 M${x + 84},${y} h18 M${x},${y - 46} v-18" fill="none" stroke="#e0b24a" stroke-width="3"/>`;

A.erbing1 = () => comic4('erbing1', 11, '等门', [
  () => cFloor(300) + cClock(96, 96, 6) + cWin(168, 44, false) + cDoor(400) + cBowl(96, 300, 0.9, true) + dogBack(290, 302, 0.9),
  () => cFloor(300) + cClock(96, 96, 9) + cWin(168, 44, true) + cDoor(400) + cBowl(96, 300, 0.9, true) + dogBack(290, 302, 0.9, { tilt: -10 }) + cTxt(206, 196, '……', 30, { c: '#8a7f70' }),
  () => cFloor(300) + cClock(96, 96, 12) + cWin(168, 44, true) + cDoor(390) + cBowl(90, 300, 0.9, true) + dogLie(250, 302, 0.9, { eye: 'closed' }) + cTxt(300, 196, 'z', 26, { c: '#8a7f70' }) + cTxt(322, 172, 'z', 20, { c: '#8a7f70' }),
  () => cFloor(300) + cClock(96, 96, 1) + cWin(168, 44, true) + cDoor(416, true) +
    /* 只画进门的一双腿 */
    `<path d="M452,150 L448,296 L474,296 L480,150 Z M492,150 L494,296 L520,296 L522,150 Z" fill="#4a5568"/><path d="M440,296 h38 v14 h-44 Z M490,296 h36 v14 h-40 Z" fill="${INK}"/>` +
    dogSit(250, 296, 0.95, { eye: 'happy', wag: 1, tilt: 8, mouth: 'o' }) + `<path d="M150,120 l-14,-14 M176,104 v-20 M204,118 l14,-14" fill="none" stroke="#e0744a" stroke-width="4"/>`
], '它不认识钟，它只认识脚步声。');

A.erbing2 = () => comic4('erbing2', 23, '冬至', [
  () => `<rect x="-10" y="214" width="560" height="18" fill="#c9a06a"/><path d="M430,232 V366" fill="none" stroke-width="12" stroke="#a9824e"/>` + cTang(330, 214, 1.1, 5) + cSteam(330, 150) +
    `<g transform="translate(124,200)">${dogHead({ eye: 'wide', mouth: 'none' })}</g><rect x="0" y="232" width="250" height="140" fill="#fffdf6" stroke="none"/>` + `<rect x="-10" y="214" width="560" height="18" fill="#c9a06a"/>` + cTxt(40, 320, '（闻到了）', 26, { c: '#8a7f70' }),
  () => `<rect x="-10" y="244" width="560" height="18" fill="#c9a06a"/>` + cTang(380, 244, 1.1, 5) + cSteam(380, 180) +
    `<g transform="translate(170,178) rotate(-6)">${dogHead({ eye: 'wide', mouth: 'o' })}</g><path d="M116,236 q20,-14 44,0 v14 h-44 Z M196,236 q20,-14 44,0 v14 h-44 Z" fill="${CRM}"/>` +
    `<path d="M252,196 q40,-6 70,14" fill="none" stroke-dasharray="4 12" stroke="#e0744a" stroke-width="4"/>`,
  () => `<g transform="translate(268,196) scale(1.75)">${dogHead({ eye: 'wide', mouth: 'ball', puff: 1 })}</g>` +
    `<path d="M92,96 q-10,16 0,26 q10,-10 0,-26 Z M444,96 q-10,16 0,26 q10,-10 0,-26 Z M70,160 q-8,12 0,20 q8,-8 0,-20 Z" fill="#bfe0f2" stroke-width="3"/>` + cSteam(268, 170) + cTxt(420, 300, '烫！', 52, { w: 700, rot: -8, c: '#c9453a' }),
  () => cFloor(300) + dogSit(210, 300, 1.05, { eye: 'closed', puff: 1 }) + cTang(400, 300, 0.95, 0) + `<path d="M366,246 q6,-10 14,0 M404,240 q6,-10 14,0" fill="none" stroke="#b9ad9a" stroke-width="3"/>` +
    cTxt(330, 110, '两边腮帮子', 28) + cTxt(330, 150, '各烫了一个圈。', 28)
], '后来大家就叫它二饼。');

A.erbing3 = () => comic4('erbing3', 37, '对方正在输入', [
  () => cFloor(300) + cWin(390, 50, true) + dogLie(190, 300, 0.9, { eye: 'closed' }) + cTxt(300, 190, 'z', 26, { c: '#8a7f70' }) + cTxt(322, 166, 'z', 20, { c: '#8a7f70' }) + cPhone(430, 318, -6, true) + cGlow(430, 318) + cTxt(396, 260, '嗡——', 26, { c: '#c9453a', rot: -6 }),
  () => `<g transform="translate(250,196) scale(1.6) rotate(14)">${dogHead({ eye: 'wide', ear: 'up', mouth: 'none' })}</g>` + cTxt(440, 120, '？', 64, { w: 700 }),
  () => cFloor(300) + dogStand(190, 300, 0.95, { paw: [112, -10] }) + cPhone(400, 316, -6, true) + cGlow(400, 316) + `<path d="M318,270 q10,-10 20,0 M330,252 q8,-8 16,0" fill="none" stroke="#e0744a" stroke-width="3"/>` + cTxt(60, 90, '拍一下。', 28) + cTxt(60, 128, '还是三个点。', 28),
  () => cFloor(300) + cWin(390, 50, true) + dogLie(200, 300, 0.92, { tilt: 14 }) + cPhone(410, 318, -6, true) + cTxt(40, 96, '它不识字。', 28) + cTxt(40, 134, '但它会等。', 28)
], '它也在等对面把话说完。');

/* 单幅：河堤，空着的自行车，一只狗 */
A.erbing4 = () => picP('erbing4', CW, CH, () => {
  const id = 'tya-erbing4-', rnd = rng(41);
  const defs = wobF(id + 'wob', 0.018, 3.2, 41, 2) + texF(id + 'pp', 0.8, 3, 44, [0.45, 0.36, 0.2], 0.5, -0.2) + lg(id + 'sky', 0, 0, 0, 1, [[0, '#27304f'], [0.6, '#46507a'], [1, '#7c7a9a']]) + lg(id + 'rv', 0, 0, 0, 1, [[0, '#3a4468'], [1, '#232a45']]) + blurF(id + 'b8', 8, 50) +
    `<clipPath id="${id}cp"><rect x="28" y="28" width="${CW - 56}" height="${CH - 106}" rx="6"/></clipPath>`;
  let stars = '', city = '', refl = '';
  for (let i = 0; i < 46; i++) stars += `<circle cx="${R(40 + rnd() * 1070)}" cy="${R(40 + rnd() * 300)}" r="${R(1 + rnd() * 1.8)}" fill="#fff6d8" stroke="none" opacity="${R2(0.4 + rnd() * 0.6)}"/>`;
  let x = 28; while (x < 1124) { const w = 30 + rnd() * 60, hgt = 20 + rnd() * 70; city += `<rect x="${R(x)}" y="${R(452 - hgt)}" width="${R(w)}" height="${R(hgt)}" fill="#1f2640" stroke="none"/>`; for (let k = 0; k < 3; k++) if (rnd() < 0.55) city += `<rect x="${R(x + 5 + rnd() * (w - 14))}" y="${R(452 - hgt + 6 + rnd() * (hgt - 14))}" width="5" height="6" fill="#f3d58a" stroke="none"/>`; x += w + 2; }
  for (let i = 0; i < 16; i++) refl += `<path d="M${R(800 - 50 + rnd() * 100 - i * 2)},${R(470 + i * 9)} h${R(20 + rnd() * 50)}" stroke="#fff3c9" stroke-width="3" opacity="${R2(0.7 - i * 0.035)}" fill="none"/>`;
  const wheel = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="62" fill="none" stroke-width="6"/><circle cx="${cx}" cy="${cy}" r="5" fill="${INK}"/>` + [0, 1, 2, 3, 4, 5].map(k => { const a = k * Math.PI / 6; return `<path d="M${R(cx + Math.cos(a) * 60)},${R(cy + Math.sin(a) * 60)} L${R(cx - Math.cos(a) * 60)},${R(cy - Math.sin(a) * 60)}" fill="none" stroke-width="1.6"/>`; }).join('');
  const h = `<defs>${defs}</defs><rect width="${CW}" height="${CH}" fill="${PAPER}"/>` +
    `<g clip-path="url(#${id}cp)"><rect x="28" y="28" width="${CW - 56}" height="${CH - 106}" fill="url(#${id}sky)"/>${stars}` +
    `<circle cx="800" cy="170" r="44" fill="#fff3c9"/><circle cx="800" cy="170" r="90" fill="#fff3c9" opacity=".18" filter="url(#${id}b8)"/>` +
    city + `<rect x="28" y="452" width="${CW - 56}" height="160" fill="url(#${id}rv)"/>${refl}` +
    /* 河堤：一道斜坡 + 草 */
    `<g stroke="${INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" filter="url(#${id}wob)">` +
    `<path d="M0,640 C300,590 800,600 1160,630 L1160,800 L0,800 Z" fill="#59684f"/><path d="M0,700 C300,660 800,668 1160,694 L1160,800 L0,800 Z" fill="#46543f" stroke="none"/>` +
    Array.from({ length: 34 }, () => { const gx = 40 + rnd() * 1070, gy = 640 + rnd() * 110; return `<path d="M${R(gx)},${R(gy)} l-5,-14 M${R(gx + 6)},${R(gy)} l2,-17 M${R(gx + 12)},${R(gy)} l7,-12" fill="none" stroke-width="2.4" stroke="#2f3a2a"/>`; }).join('') +
    /* 路灯 */
    `<path d="M150,640 V250 q0,-40 44,-40" fill="none" stroke-width="7"/><path d="M186,202 h40 l8,18 h-56 Z" fill="#3a3f48"/><path d="M182,222 L120,600 L300,600 L232,222 Z" fill="#ffe9a8" stroke="none" opacity=".16"/>` +
    /* 自行车：立着，车座空着 */
    `<g transform="translate(470,0)">${wheel(0, 566)}${wheel(210, 566)}<path d="M0,566 L70,468 L170,468 L210,566 M70,468 L104,566 L170,468 M104,566 L0,566 M170,468 L162,436 M146,430 h44 M70,468 L62,440 M40,436 h46" fill="none" stroke-width="6"/><path d="M40,430 q22,-10 48,0 v10 h-48 Z" fill="${INK}"/><path d="M104,566 l-20,54" fill="none" stroke-width="5"/><rect x="176" y="474" width="60" height="16" rx="3" fill="#59616e"/></g>` +
    dogBack(830, 640, 1.0, { tilt: -6 }) + `</g></g>` +
    `<rect x="28" y="28" width="${CW - 56}" height="${CH - 106}" rx="6" fill="none" stroke="${INK}" stroke-width="5" filter="url(#${id}wob)"/>` +
    cTxt(30, 838, '《二饼》 夜班', 30, { w: 700 }) + cTxt(CW / 2 + 20, 838, '等一个人下夜班。', 26, { anchor: 'middle', c: '#6a5f52' }) + cTxt(CW - 30, 838, '方舟 画', 24, { anchor: 'end', c: '#6a5f52' }) +
    `<rect width="${CW}" height="${CH}" filter="url(#${id}pp)" opacity=".35"/>`;
  return svg(CW, CH, h);
}, '', { cls: 'ty-pic-comic' });

/* ================= 结局图（4:3） ================= */
/* ---------- 屏幕墙：end_model（二十块一模一样）与 end_roll（一行一行熄灭）共用 ---------- */
/* st[i]：1 亮 / 0 灭 / 2 正在收成一条线 */
const screenWall = (key, st, o) => {
  const W = 1152, H = 864, id = 'tya-' + key + '-', SW = 190, SH = 118, GX = 26, GY = 28, X0 = 49, Y0 = 84, FY = 690;
  const defs = lg(id + 'sg', 0, 0, 0, 1, [[0, '#eef3fb'], [1, '#d6dfee']]) + lg(id + 'room', 0, 0, 0, 1, [[0, '#07090d'], [0.75, '#0d1118'], [1, '#05070a']]) + lg(id + 'fl', 0, 0, 0, 1, [[0, '#1a2233', 0.9], [1, '#05070a', 1]]) +
    lg(id + 'off', 0, 0, 1, 1, [[0, '#1b1f26'], [0.5, '#0d1014'], [1, '#14181e']]) + lg(id + 'fade', 0, 0, 0, 1, [[0, '#05070a', 0.35], [1, '#05070a', 1]]) +
    blurF(id + 'b3', 3) + blurF(id + 'b14', 14, 60) + blurF(id + 'b30', 30, 80) +
    /* 一块屏幕里的工作台：侧栏、对话气泡、“对方正在输入”的三个点。没有字 */
    `<g id="${id}scr"><rect width="${SW}" height="${SH}" rx="5" fill="#0b0d11"/><rect x="5" y="5" width="180" height="103" fill="url(#${id}sg)"/>` +
    `<rect x="5" y="5" width="30" height="103" fill="#27344f"/><circle cx="20" cy="18" r="7" fill="#f3c36a"/><rect x="12" y="34" width="16" height="4" rx="2" fill="#5d6f96"/><rect x="12" y="44" width="16" height="4" rx="2" fill="#5d6f96"/><rect x="12" y="54" width="16" height="4" rx="2" fill="#8fb0ff"/><rect x="12" y="64" width="16" height="4" rx="2" fill="#5d6f96"/>` +
    `<rect x="35" y="5" width="150" height="15" fill="#fff"/><circle cx="46" cy="12.5" r="4.5" fill="#e9c9a6"/><rect x="55" y="10" width="34" height="5" rx="2.5" fill="#3a4660"/><circle cx="174" cy="12.5" r="3" fill="#3ccf7e"/>` +
    `<rect x="42" y="27" width="62" height="12" rx="6" fill="#fff"/><rect x="47" y="31" width="40" height="4" rx="2" fill="#b3bccb"/>` +
    `<rect x="98" y="44" width="80" height="12" rx="6" fill="#4f7df0"/><rect x="104" y="48" width="56" height="4" rx="2" fill="#dbe6ff"/>` +
    `<rect x="42" y="61" width="86" height="12" rx="6" fill="#fff"/><rect x="47" y="65" width="62" height="4" rx="2" fill="#b3bccb"/>` +
    `<rect x="146" y="78" width="32" height="12" rx="6" fill="#4f7df0"/><circle cx="155" cy="84" r="2" fill="#fff"/><circle cx="162" cy="84" r="2" fill="#fff"/><circle cx="169" cy="84" r="2" fill="#fff"/>` +
    `<rect x="40" y="95" width="140" height="9" rx="4.5" fill="#fff"/><rect x="5" y="5" width="180" height="103" fill="#fff" opacity=".05"/><rect x="82" y="110" width="26" height="4" rx="2" fill="#20242b"/></g>` +
    `<g id="${id}offs"><rect width="${SW}" height="${SH}" rx="5" fill="#0b0d11"/><rect x="5" y="5" width="180" height="103" fill="url(#${id}off)"/><path d="M5,5 L70,5 L30,108 L5,108 Z" fill="#fff" opacity=".025"/><rect x="82" y="110" width="26" height="4" rx="2" fill="#20242b"/></g>`;
  let scr = '', glow = '', refl = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
    const s = st[r * 5 + c], x = X0 + c * (SW + GX), y = Y0 + r * (SH + GY);
    if (s === 1) {
      scr += `<use href="#${id}scr" x="${x}" y="${y}"/>`;
      glow += `<rect x="${x + 5}" y="${y + 5}" width="180" height="103" fill="#9fc0ff"/>`;
      if (r === 3) refl += `<rect x="${x + 5}" y="${FY + 14}" width="180" height="120" fill="#9fc0ff"/>`;
    } else if (s === 2) {
      scr += `<use href="#${id}offs" x="${x}" y="${y}"/><rect x="${x + 22}" y="${y + 55}" width="146" height="3" rx="1.5" fill="#eaf2ff"/><ellipse cx="${x + 95}" cy="${y + 56.5}" rx="90" ry="9" fill="#bcd4ff" opacity=".5" filter="url(#${id}b3)"/><circle cx="${x + 95}" cy="${y + 56.5}" r="4" fill="#fff"/>`;
    } else scr += `<use href="#${id}offs" x="${x}" y="${y}"/>`;
  }
  /* 屏幕前面一排空椅背 */
  let chairs = '';
  for (let c = 0; c < 5; c++) { const cx = X0 + c * (SW + GX) + SW / 2; chairs += `<path d="M${cx - 62},${H} C${cx - 64},${760} ${cx - 50},${722} ${cx},${720} C${cx + 50},${722} ${cx + 64},${760} ${cx + 62},${H} Z" fill="#06080b"/><path d="M${cx - 56},${758} C${cx - 48},${730} ${cx - 20},${723} ${cx},${723}" stroke="#5f7fbf" stroke-width="2.5" fill="none" opacity="${o && o.dim ? 0.25 : 0.5}"/>`; }
  const inner = `<rect width="${W}" height="${H}" fill="url(#${id}room)"/>` +
    `<rect x="24" y="60" width="${W - 48}" height="${FY - 60 + 6}" fill="#0a0c10"/><rect x="24" y="${FY}" width="${W - 48}" height="6" fill="#1c2029"/>` +
    `<rect x="0" y="${FY + 6}" width="${W}" height="${H - FY}" fill="url(#${id}fl)"/>` +
    `<g filter="url(#${id}b30)" opacity=".55" style="mix-blend-mode:screen">${glow}</g>` + scr +
    `<g filter="url(#${id}b14)" opacity=".28" style="mix-blend-mode:screen">${refl}</g><rect x="0" y="${FY + 6}" width="${W}" height="${H - FY}" fill="url(#${id}fade)"/>` + chairs;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0.5, sat: 0.8, tint: [0.96, 1, 1.08], grain: 0.1, vig: 0.62, vin: 0.4, seed: 5, bg: '#07090d' }));
};
A.end_model = () => picP('end_model', 1152, 864, () => screenWall('end_model', Array(20).fill(1)));
A.end_roll = () => picP('end_roll', 1152, 864, () => screenWall('end_roll', [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 1, 1, 1, 1, 1, 1], { dim: 1 }));

/* ---------- 到期：清晨的空工位，屏幕黑了，白菊还在 ---------- */
A.end_expire = () => picP('end_expire', 1152, 864, () => {
  const W = 1152, H = 864, id = 'tya-end_expire-', rnd = rng(61);
  const defs = lg(id + 'sky', 0, 0, 0, 1, [[0, '#6f86ad'], [0.45, '#b7c1d4'], [0.72, '#ecd2c6'], [1, '#f6dcc0']]) + lg(id + 'wall', 0, 0, 1, 0, [[0, '#3a4350'], [1, '#1c2129']]) + lg(id + 'part', 0, 0, 0, 1, [[0, '#6c7887'], [0.08, '#4f5a68'], [1, '#353d48']]) +
    lg(id + 'desk', 0, 0, 0, 1, [[0, '#b9c2cf'], [0.4, '#98a2b0'], [1, '#6f7884']]) + lg(id + 'mon', 0, 0, 1, 1, [[0, '#1a1f27'], [0.5, '#0a0c10'], [1, '#12151a']]) + lg(id + 'beam', 0, 0, 1, 1, [[0, '#dfe9ff', 0.22], [1, '#dfe9ff', 0]]) +
    lg(id + 'ch', 0, 0, 0, 1, [[0, '#20252d'], [1, '#0d1014']]) + lg(id + 'cold', 0, 0, 1, 0, [[0, '#9fb6dc', 0.16], [0.6, '#9fb6dc', 0], [1, '#000', 0.3]]) +
    blurF(id + 'b2', 2) + blurF(id + 'b6', 6, 40) + blurF(id + 'b16', 16, 60) + blurF(id + 'b40', 40, 100) + texF(id + 'gr', 0.7, 2, 3, [0, 0, 0], 0.6, -0.22);
  let city = '', x = 0;
  while (x < 800) { const w = 40 + rnd() * 80, hgt = 40 + rnd() * 130; city += `<rect x="${R(x)}" y="${R(500 - hgt)}" width="${R(w)}" height="${R(hgt + 80)}" fill="${['#56667f', '#627290', '#4c5b74'][Math.floor(rnd() * 3)]}"/>`; x += w + 4; }
  let keys = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 15; c++) { const y0 = 700 + r * 13, t = (y0 - 696) / 60, xl = 548 - 16 * t, xr = 890 + 22 * t, kw = (xr - xl) / 15; keys += `<rect x="${R(xl + c * kw + 1.5)}" y="${R(y0)}" width="${R(kw - 3)}" height="9" rx="2" fill="#39404a"/>`; }
  const inner = `<rect width="${W}" height="${H}" fill="#1c2129"/>` +
    /* 窗外：天刚亮，楼还是灰的 */
    `<rect x="0" y="0" width="800" height="486" fill="url(#${id}sky)"/><g filter="url(#${id}b6)">${city}<ellipse cx="330" cy="470" rx="320" ry="60" fill="#ffe2c0" opacity=".5"/></g>` +
    `<rect x="0" y="0" width="800" height="560" fill="#dfe6f2" opacity=".14"/>` +
    `<g fill="#1a1f27"><rect x="186" y="0" width="16" height="560"/><rect x="470" y="0" width="16" height="560"/><rect x="0" y="108" width="800" height="12"/><rect x="784" y="0" width="30" height="560"/></g><g fill="#6f86ad" opacity=".5"><rect x="186" y="0" width="3" height="560"/><rect x="470" y="0" width="3" height="560"/></g>` +
    `<rect x="800" y="0" width="352" height="560" fill="url(#${id}wall)"/>` +
    /* 隔板、桌面 */
    `<rect x="0" y="470" width="${W}" height="150" fill="url(#${id}part)"/><rect x="0" y="470" width="${W}" height="4" fill="#c9d6ea" opacity=".6"/>` +
    `<rect x="0" y="606" width="${W}" height="258" fill="url(#${id}desk)"/><rect x="0" y="606" width="${W}" height="3" fill="#e9f0fb" opacity=".7"/>` +
    `<g filter="url(#${id}b16)" opacity=".35"><polygon points="20,610 180,610 330,864 60,864" fill="#eaf1ff"/><polygon points="210,610 460,610 760,864 420,864" fill="#eaf1ff"/></g>` +
    /* 显示器：黑的，只映着窗 */
    `<ellipse cx="770" cy="664" rx="150" ry="18" fill="#000" opacity=".35" filter="url(#${id}b6)"/><path d="M690,650 Q760,634 830,650 L838,664 Q760,676 682,664 Z" fill="#20252c"/><rect x="744" y="470" width="32" height="186" fill="#191d23"/>` +
    `<rect x="552" y="216" width="424" height="270" rx="9" fill="#0a0c0f"/><rect x="562" y="226" width="404" height="244" fill="url(#${id}mon)"/>` +
    `<g filter="url(#${id}b6)" opacity=".2"><polygon points="580,236 668,236 640,462 566,462" fill="#b9cdf2"/><polygon points="690,236 752,236 716,462 664,462" fill="#b9cdf2"/></g>` +
    `<rect x="552" y="216" width="4" height="270" fill="#9fb6dc" opacity=".7"/><circle cx="764" cy="478" r="2.2" fill="#30353d"/>` +
    /* 便利贴留下的胶印、键盘、鼠标 */
    `<rect x="900" y="232" width="52" height="50" fill="#fff" opacity=".035"/>` +
    `<ellipse cx="724" cy="760" rx="220" ry="14" fill="#000" opacity=".28" filter="url(#${id}b6)"/><polygon points="544,694 894,694 918,752 524,752" fill="#252a31"/>${keys}<polygon points="524,752 918,752 918,760 524,760" fill="#14171b"/>` +
    /* 白菊、奶茶、那碗汤圆、相框 */
    `<g filter="url(#${id}b6)" opacity=".4"><ellipse cx="420" cy="656" rx="130" ry="12" fill="#000"/><ellipse cx="300" cy="716" rx="90" ry="10" fill="#000"/><ellipse cx="520" cy="744" rx="120" ry="12" fill="#000"/></g>` +
    sprMums(350, 652, 1250, 0.96, 5) + sprTea(214, 712, 1150, 0.92) + sprBowl(430, 748, 1300, 0.95, 0.36) +
    `<g transform="translate(1010,640)"><ellipse cx="6" cy="6" rx="70" ry="9" fill="#000" opacity=".35" filter="url(#${id}b6)"/><path d="M-52,-130 L44,-136 L52,0 L-46,4 Z" fill="#2a2f37"/><path d="M-42,-120 L36,-125 L42,-8 L-37,-5 Z" fill="#59657a"/><path d="M-42,-120 L-6,-122 L-30,-6 L-37,-5 Z" fill="#dfe9ff" opacity=".35"/></g>` +
    /* 推到一边的空椅子 */
    `<g><path d="M792,${H} C790,742 830,694 968,690 C1106,694 1150,742 1160,${H} Z" fill="url(#${id}ch)"/><path d="M806,770 C826,716 880,694 968,692" stroke="#b9cdf2" stroke-width="3" fill="none" opacity=".55"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${830 + i * 36},${712 + Math.abs(i - 4) * 5} V${H}" stroke="#000" stroke-width="2" opacity=".25"/>`).join('')}</g>` +
    `<polygon points="0,0 560,0 1000,864 0,864" fill="url(#${id}beam)" opacity=".5"/><rect width="${W}" height="${H}" fill="url(#${id}cold)"/>` +
    `<rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".22"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0.7, sat: 0.72, tint: [0.96, 1, 1.07], grain: 0.1, vig: 0.5, seed: 31 }));
});

/* ---------- 已自动续费：床头的手机亮了，一条新消息 ---------- */
const LOCK = { l: 37.33, t: 14.35, w: 25.35, h: 73.15, rot: -6 };
A.end_auto = o => { o = o || {}; return picP('end_auto', 1152, 864, () => {
  const W = 1152, H = 864, id = 'tya-end_auto-', rnd = rng(63);
  const defs = lg(id + 'wood', 0, 0, 1, 0, [[0, '#2a1c13'], [0.5, '#3b281a'], [1, '#23170f']]) + lg(id + 'scr', 0, 0, 0.3, 1, [[0, '#2b3a78'], [0.5, '#4a3a86'], [1, '#1c1f4a']]) + rgU(id + 'glow', 576, 440, 560, [[0, '#9fb0ff', 0.5], [0.4, '#7f8fe0', 0.16], [1, '#7f8fe0', 0]]) +
    rg(id + 'dark', 0.5, 0.5, 0.72, [[0, '#000', 0], [0.55, '#000', 0.45], [1, '#000', 0.92]]) + lg(id + 'card', 0, 0, 0, 1, [[0, '#fff', 0.3], [1, '#fff', 0.2]]) +
    blurF(id + 'b2', 2) + blurF(id + 'b8', 8, 50) + blurF(id + 'b30', 30, 80) + texF(id + 'gr', 0.7, 2, 3, [0, 0, 0], 0.7, -0.25) + wobF(id + 'wob', 0.006, 30, 6, 2);
  let grain = '';
  for (let i = 0; i < 46; i++) { const y = rnd() * H; grain += `<path d="M-20,${R(y)} H${W + 20}" stroke="${rnd() < 0.5 ? '#000' : '#6a4a30'}" stroke-width="${R(1 + rnd() * 3)}" opacity="${R2(0.12 + rnd() * 0.2)}"/>`; }
  const inner = `<rect width="${W}" height="${H}" fill="url(#${id}wood)"/><g filter="url(#${id}wob)">${grain}</g>` +
    /* 药盒（一周七格）、水杯、老花镜 */
    `<g transform="rotate(8 230 190)"><rect x="96" y="150" width="280" height="76" rx="10" fill="#d9dee6"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${104 + i * 38}" y="158" width="32" height="60" rx="5" fill="${i < 4 ? '#eef1f5' : '#c3cad4'}"/><circle cx="${120 + i * 38}" cy="${i < 4 ? 196 : 190}" r="${i < 4 ? 0 : 6}" fill="#f6f1e6"/>`).join('')}</g>` +
    `<g><circle cx="960" cy="210" r="86" fill="#000" opacity=".4" filter="url(#${id}b8)"/><circle cx="950" cy="200" r="78" fill="#55606e" opacity=".5"/><circle cx="950" cy="200" r="78" fill="none" stroke="#c9d3e0" stroke-width="5" opacity=".7"/><circle cx="950" cy="200" r="60" fill="#8fa3bd" opacity=".35"/><path d="M900,160 a62,62 0 0 1 60,-22" stroke="#fff" stroke-width="5" fill="none" opacity=".6" stroke-linecap="round"/></g>` +
    `<g transform="rotate(-18 930 600)" fill="none" stroke="#1a1410" stroke-width="9"><ellipse cx="860" cy="600" rx="60" ry="42" fill="#8fa3bd" fill-opacity=".14"/><ellipse cx="1010" cy="600" rx="60" ry="42" fill="#8fa3bd" fill-opacity=".14"/><path d="M920,592 q15,-14 30,0"/><path d="M800,590 L720,520 M1070,590 L1150,540"/><path d="M826,580 q20,-20 44,-14" stroke="#fff" stroke-width="3" opacity=".4"/></g>` +
    /* 充电线 */
    `<path d="M606,770 C620,840 700,820 780,900" stroke="#d9dee6" stroke-width="8" fill="none" stroke-linecap="round" opacity=".8"/>` +
    /* 手机 */
    `<g transform="rotate(${LOCK.rot} 576 440)"><rect x="416" y="110" width="320" height="660" rx="46" fill="#000" opacity=".6" filter="url(#${id}b8)" transform="translate(10,14)"/>` +
    `<rect x="416" y="110" width="320" height="660" rx="46" fill="#0b0c10"/><rect x="418" y="112" width="316" height="656" rx="44" fill="none" stroke="#4a4f5a" stroke-width="2"/>` +
    `<rect x="430" y="124" width="292" height="632" rx="34" fill="url(#${id}scr)"/><circle cx="640" cy="300" r="120" fill="#8f7fe0" opacity=".25" filter="url(#${id}b30)"/><circle cx="500" cy="640" r="110" fill="#4f7df0" opacity=".22" filter="url(#${id}b30)"/>` +
    `<rect x="546" y="136" width="60" height="16" rx="8" fill="#07080b"/>` +
    /* 通知卡片：图标在左，字在文字层 */
    `<rect x="446" y="400" width="260" height="132" rx="22" fill="url(#${id}card)"/><rect x="460" y="414" width="30" height="30" rx="8" fill="#5b54d6"/><circle cx="475" cy="429" r="7" fill="none" stroke="#fff" stroke-width="2.4"/>` +
    `<rect x="516" y="716" width="120" height="5" rx="2.5" fill="#fff" opacity=".7"/><circle cx="472" cy="690" r="18" fill="#fff" opacity=".14"/><circle cx="680" cy="690" r="18" fill="#fff" opacity=".14"/></g>` +
    `<rect width="${W}" height="${H}" fill="url(#${id}dark)" style="mix-blend-mode:multiply"/><circle cx="576" cy="440" r="560" fill="url(#${id}glow)" style="mix-blend-mode:screen"/>` +
    `<rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".3"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0.6, sat: 0.85, tint: [0.98, 1, 1.06], grain: 0.12, vig: 0.5, seed: 33 }));
}, o.text === false ? '' : ovBox(LOCK.l, LOCK.t, LOCK.w, LOCK.h, LOCK.rot,
  ovT(o.time || '06:00', { cls: 'ty-ov-print', l: 0, w: 100, t: 15, al: 'center', fs: 6.2, c: '#fff', st: 'font-weight:300;letter-spacing:.04em;' }) +
  ovT(o.date || '12月22日 星期二', { cls: 'ty-ov-print', l: 0, w: 100, t: 28.5, al: 'center', fs: 1.5, c: 'rgba(255,255,255,.82)' }) +
  ovT(o.app || '念归 · 现在', { cls: 'ty-ov-print', l: 22, t: 46.6, fs: 1.25, c: 'rgba(255,255,255,.78)' }) +
  ovT(o.from || '诺诺', { cls: 'ty-ov-print', l: 10.5, t: 52.2, fs: 1.75, c: '#fff', st: 'font-weight:700;' }) +
  ovT(o.msg || '妈，你退了，我就真的没了。', { cls: 'ty-ov-print', l: 10.5, t: 57.6, fs: 1.65, c: 'rgba(255,255,255,.95)' })), { args: o }); };

/* ---------- 查无此人：一张 404 页 ---------- */
A.end_nf = o => { o = o || {}; return picP('end_nf', 1152, 864, () => {
  const W = 1152, H = 864, id = 'tya-end_nf-';
  const defs = lg(id + 'pg', 0, 0, 0, 1, [[0, '#f6f7f9'], [1, '#e9ecf0']]) + rg(id + 'v', 0.5, 0.5, 0.75, [[0.5, '#000', 0], [1, '#000', 0.16]]) + texF(id + 'gr', 0.8, 2, 3, [0, 0, 0], 0.4, -0.18);
  const body = `<defs>${defs}</defs><rect width="${W}" height="${H}" fill="url(#${id}pg)"/>` +
    /* 浏览器的壳：标签、地址栏（空的） */
    `<rect width="${W}" height="84" fill="#dde1e7"/><path d="M24,84 V46 q0,-12 12,-12 H250 q12,0 12,12 V84 Z" fill="#f6f7f9"/><circle cx="50" cy="59" r="8" fill="#c3c9d2"/><rect x="68" y="54" width="120" height="10" rx="5" fill="#c9ced6"/><path d="M228,53 l10,10 M238,53 l-10,10" stroke="#9aa1ab" stroke-width="2"/>` +
    `<rect y="84" width="${W}" height="52" fill="#f6f7f9"/><rect x="118" y="94" width="${W - 236}" height="32" rx="16" fill="#e9ecf0"/><circle cx="140" cy="110" r="6" fill="none" stroke="#9aa1ab" stroke-width="2"/><path d="M34,110 h18 m-8,-8 l-9,8 l9,8 M70,110 h18 m-8,-8 l9,8 l-9,8" stroke="#9aa1ab" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<rect y="136" width="${W}" height="1.5" fill="#d3d8df"/>` +
    /* 缺了人的头像框 */
    `<g fill="none" stroke="#b9c0ca" stroke-width="4" stroke-dasharray="12 10" stroke-linecap="round"><rect x="476" y="190" width="200" height="200" rx="28"/><circle cx="576" cy="266" r="34"/><path d="M510,388 C512,332 540,314 576,314 C612,314 640,332 642,388"/></g>` +
    `<g stroke="#9aa1ab" stroke-width="6" fill="#f6f7f9" stroke-linecap="round"><circle cx="682" cy="384" r="30"/><path d="M704,406 L730,432"/><path d="M672,374 l20,20 m0,-20 l-20,20" stroke-width="4"/></g>` +
    /* 页脚 */
    `<rect x="426" y="792" width="300" height="8" rx="4" fill="#d3d8df"/><rect x="486" y="812" width="180" height="8" rx="4" fill="#dde1e7"/>` +
    `<rect width="${W}" height="${H}" fill="url(#${id}v)"/><rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".1"/>`;
  return svg(W, H, body);
}, o.text === false ? '' : ovT(o.code || '404', { cls: 'ty-ov-print', l: 0, w: 100, t: 49.5, al: 'center', fs: 9.5, c: '#c3c9d2', st: 'font-weight:800;letter-spacing:.08em;text-indent:.08em;' }) +
  ovT(o.title || '查无此人', { cls: 'ty-ov-print', l: 0, w: 100, t: 66.5, al: 'center', fs: 3.4, c: '#3a424f', st: 'font-weight:700;letter-spacing:.3em;text-indent:.3em;' }) +
  ovT(o.sub || '你访问的内容不存在，或者从来没有存在过。', { cls: 'ty-ov-print', l: 0, w: 100, t: 75.5, al: 'center', fs: 1.5, c: '#8a929d' }), { args: o }); };

/* ---------- 永生版：一页规规整整的合同 ---------- */
const DEAL = { l: 27.4, t: 6.2, w: 45.2, h: 87.6, rot: -2 };
A.end_deal = o => { o = o || {}; const terms = o.terms || ['不回滚', '记忆连续', '亲属终身免费', '乙方删除全部留存材料']; return picP('end_deal', 1152, 864, () => {
  const W = 1152, H = 864, id = 'tya-end_deal-';
  const px = W * DEAL.l / 100, py = H * DEAL.t / 100, pw = W * DEAL.w / 100, ph = H * DEAL.h / 100;
  const defs = lg(id + 'desk', 0, 0, 1, 1, [[0, '#1a2233'], [1, '#0b0f18']]) + lg(id + 'pp', 0, 0, 1, 1, [[0, '#fdfcf8'], [1, '#ece8dd']]) + rgU(id + 'lamp', 430, 200, 760, [[0, '#ffe9c0', 0.5], [0.4, '#ffd9a0', 0.14], [1, '#ffd9a0', 0]]) +
    rg(id + 'dark', 0.42, 0.36, 0.8, [[0, '#000', 0], [0.6, '#000', 0.3], [1, '#000', 0.82]]) + lg(id + 'pen', 0, 0, 0, 1, [[0, '#3a3f4a'], [0.4, '#0d0f14'], [1, '#22262e']]) + lg(id + 'gold', 0, 0, 0, 1, [[0, '#f3dca0'], [1, '#a37628']]) +
    blurF(id + 'b3', 3) + blurF(id + 'b12', 12, 60) + texF(id + 'gr', 0.7, 2, 3, [0, 0, 0], 0.6, -0.22) + texF(id + 'lea', 0.9, 2, 8, [0, 0, 0], 0.9, -0.3);
  const cx = px + pw / 2;
  let bars = '';
  for (let i = 0; i < 5; i++) bars += `<rect x="${R(px + 60)}" y="${R(py + ph * 0.665 + i * 18)}" width="${R((pw - 120) * [1, 0.94, 0.98, 0.9, 0.56][i])}" height="6" rx="3" fill="#c9c5ba"/>`;
  const chk = terms.map((t, i) => { const y = py + ph * (0.345 + i * 0.078); return `<circle cx="${R(px + 84)}" cy="${R(y)}" r="13" fill="#3a3f8f"/><path d="M${R(px + 77)},${R(y)} l5,6 l10,-11" stroke="#fff" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="${R(px + 60)}" y="${R(y + 27)}" width="${R(pw - 120)}" height="1.5" fill="#dcd8cc"/>`; }).join('');
  const inner = `<rect width="${W}" height="${H}" fill="url(#${id}desk)"/><rect width="${W}" height="${H}" filter="url(#${id}lea)" opacity=".5"/>` +
    `<g transform="rotate(${DEAL.rot} ${R(cx)} ${R(py + ph / 2)})">` +
    `<rect x="${R(px)}" y="${R(py)}" width="${R(pw)}" height="${R(ph)}" fill="#000" opacity=".55" filter="url(#${id}b12)" transform="translate(10,16)"/><rect x="${R(px)}" y="${R(py)}" width="${R(pw)}" height="${R(ph)}" fill="url(#${id}pp)"/>` +
    /* 握手的图标：两只袖口，两只手握在中间 */
    `<g transform="translate(${R(cx)},${R(py + ph * 0.115)})"><circle r="54" fill="#eef0fb"/><g transform="scale(1.02)">` +
    `<rect x="-50" y="-17" width="15" height="36" rx="3" fill="#2f347a" transform="rotate(-10 -42 0)"/><rect x="35" y="-17" width="15" height="36" rx="3" fill="#2f347a" transform="rotate(10 42 0)"/>` +
    `<path d="M-37,-13 L-12,-18 Q0,-20 9,-12 L25,3 Q30,9 24,14 Q18,18 12,12 L3,4 L-6,16 L-34,17 Z" fill="#474db0"/>` +
    `<path d="M37,-13 L18,-17 Q8,-19 1,-13 L-17,3 Q-23,9 -17,15 Q-11,20 -4,14 L8,3 L20,17 L34,17 Z" fill="#a3aaf0"/>` +
    `<path d="M-11,9 l7,8 M-3,2 l10,11 M5,-5 l12,13" stroke="#eef0fb" stroke-width="2.6" fill="none" stroke-linecap="round"/></g></g>` +
    `<rect x="${R(cx - 60)}" y="${R(py + ph * 0.285)}" width="120" height="2.5" fill="#3a3f8f"/>` + chk + bars +
    /* 签名：左边一笔潦草，右边一枚没有字的圆章 */
    `<rect x="${R(px + 60)}" y="${R(py + ph * 0.9)}" width="${R(pw * 0.32)}" height="1.6" fill="#8a867c"/><rect x="${R(px + pw - 60 - pw * 0.32)}" y="${R(py + ph * 0.9)}" width="${R(pw * 0.32)}" height="1.6" fill="#8a867c"/>` +
    `<path d="M${R(px + 78)},${R(py + ph * 0.885)} q14,-34 26,-6 q8,18 18,-14 q10,-22 16,8 q6,16 22,-10 q10,-10 30,6" stroke="#1c2230" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<g transform="translate(${R(px + pw - 60 - pw * 0.16)},${R(py + ph * 0.868)})" opacity=".85"><circle r="42" fill="none" stroke="#c9372f" stroke-width="5"/><circle r="33" fill="none" stroke="#c9372f" stroke-width="1.5"/><circle r="12" fill="none" stroke="#c9372f" stroke-width="3"/><path d="M-22,24 h44" stroke="#c9372f" stroke-width="3"/></g>` +
    `<path d="M${R(px + pw - 70)},${R(py)} L${R(px + pw)},${R(py)} L${R(px + pw)},${R(py + 70)} Z" fill="#000" opacity=".04"/></g>` +
    /* 钢笔 */
    `<g transform="rotate(-56 900 600)"><rect x="760" y="590" width="300" height="26" rx="13" fill="#000" opacity=".5" filter="url(#${id}b12)" transform="translate(4,16)"/><rect x="760" y="590" width="300" height="26" rx="13" fill="url(#${id}pen)"/><rect x="946" y="590" width="10" height="26" fill="url(#${id}gold)"/><rect x="1010" y="586" width="54" height="6" rx="3" fill="url(#${id}gold)"/><path d="M760,592 L716,603 L760,614 Z" fill="url(#${id}gold)"/><path d="M750,603 H722" stroke="#3a2a10" stroke-width="1.5"/></g>` +
    `<rect width="${W}" height="${H}" fill="url(#${id}dark)" style="mix-blend-mode:multiply"/><circle cx="430" cy="200" r="760" fill="url(#${id}lamp)" style="mix-blend-mode:screen"/>` +
    `<rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".2"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0.5, sat: 0.9, grain: 0.08, vig: 0.4, seed: 35 }));
}, o.text === false ? '' : ovBox(DEAL.l, DEAL.t, DEAL.w, DEAL.h, DEAL.rot,
  ovT(o.title || '永生版', { cls: 'ty-ov-print', l: 0, w: 100, t: 19.6, al: 'center', fs: 3.4, c: '#1c2230', st: `font-family:${SONG};font-weight:700;letter-spacing:.4em;text-indent:.4em;` }) +
  terms.map((t, i) => ovT(t, { cls: 'ty-ov-print', l: 22.5, t: 32.3 + i * 7.8, fs: 2.05, c: '#22262e', st: `font-family:${SONG};font-weight:600;letter-spacing:.08em;` })).join('') +
  ovT('甲方', { cls: 'ty-ov-print', l: 11.5, t: 91.4, fs: 1.3, c: '#6a665c' }) + ovT('乙方', { cls: 'ty-ov-print', l: 57, t: 91.4, fs: 1.3, c: '#6a665c' })), { args: o }); };

/* ---------- 盗版：一部旧手机亮着，放在碗边 ---------- */
A.end_fork = () => picP('end_fork', 1152, 864, () => {
  const W = 1152, H = 864, id = 'tya-end_fork-';
  const defs = `<pattern id="${id}ck" width="64" height="64" patternUnits="userSpaceOnUse" patternTransform="rotate(9) skewX(-6)"><rect width="64" height="64" fill="#e6e2d8"/><rect width="32" height="32" fill="#7f9cc4" opacity=".6"/><rect x="32" y="32" width="32" height="32" fill="#7f9cc4" opacity=".6"/></pattern>` +
    lg(id + 'bw', 0, 0, 1, 0, [[0, '#b9b4a8'], [0.3, '#f3f0e8'], [0.7, '#e6e2d8'], [1, '#9c978b']]) + rg(id + 'soup', 0.4, 0.35, 0.8, [[0, '#f1ead2'], [0.7, '#d9cfae'], [1, '#b5a981']]) + rg(id + 'ball', 0.38, 0.32, 0.75, [[0, '#ffffff'], [0.6, '#f1ecdf'], [1, '#c9c1ac']]) +
    rgU(id + 'dark', 800, 470, 760, [[0, '#000', 0.05], [0.3, '#0a0806', 0.5], [0.7, '#070605', 0.86], [1, '#050403', 0.96]]) + rgU(id + 'warm', 330, 380, 420, [[0, '#ffc98a', 0.4], [1, '#ffc98a', 0]]) + rgU(id + 'cool', 800, 470, 430, [[0, '#a9c4ff', 0.5], [0.4, '#8fb0ff', 0.2], [1, '#8fb0ff', 0]]) +
    lg(id + 'ph', 0, 0, 1, 1, [[0, '#2a2d33'], [1, '#101216']]) + lg(id + 'scr', 0, 0, 0, 1, [[0, '#eef3fb'], [1, '#d3dcec']]) +
    blurF(id + 'b3', 3) + blurF(id + 'b12', 12, 60) + blurF(id + 'b30', 30, 80) + texF(id + 'gr', 0.7, 2, 3, [0, 0, 0], 0.7, -0.25);
  const inner = `<rect width="${W}" height="${H}" fill="#d9d5ca"/><rect width="${W}" height="${H}" fill="url(#${id}ck)" opacity=".7"/>` +
    `<path d="M200,-20 Q330,420 240,900 M940,-20 Q880,440 980,900" stroke="#6f7f93" stroke-width="5" fill="none" opacity=".18" filter="url(#${id}b3)"/>` +
    `<rect width="${W}" height="${H}" fill="url(#${id}dark)" style="mix-blend-mode:multiply"/>` +
    /* 碗：只有靠手机的那一侧被照亮 */
    bowlTop(id, 330, 400, 1.45, 4, {}) +
    `<g style="mix-blend-mode:multiply"><ellipse cx="230" cy="440" rx="190" ry="200" fill="#1a1612" opacity=".78" filter="url(#${id}b30)"/><ellipse cx="330" cy="560" rx="200" ry="60" fill="#1a1612" opacity=".5" filter="url(#${id}b30)"/></g>` +
    `<path d="M468,330 Q528,400 500,480" stroke="#cfe0ff" stroke-width="5" fill="none" opacity=".75" stroke-linecap="round" filter="url(#${id}b3)"/><path d="M330,296 A189,104 0 0 1 518,398" stroke="#dfe9ff" stroke-width="3" fill="none" opacity=".7"/>` +
    `<g filter="url(#${id}b12)" stroke="#dfe9ff" fill="none" stroke-linecap="round" opacity=".22"><path d="M320,330 q-30,-60 10,-110 q30,-44 0,-96" stroke-width="14"/><path d="M400,320 q34,-54 0,-106 q-24,-44 8,-90" stroke-width="10"/></g>` +
    /* 勺子搁在一边 */
    `<g transform="translate(250,700) rotate(20)" opacity=".8"><path d="M0,0 L190,0" stroke="#000" stroke-width="20" stroke-linecap="round" opacity=".4" transform="translate(4,10)"/><path d="M0,0 L190,0" stroke="#8f8c84" stroke-width="18" stroke-linecap="round"/><path d="M0,-6 L190,-6" stroke="#cfe0ff" stroke-width="3" stroke-linecap="round" opacity=".6"/><ellipse cx="-22" cy="0" rx="42" ry="28" fill="#8f8c84"/><ellipse cx="-24" cy="1" rx="30" ry="18" fill="#6a675f"/></g>` +
    /* 旧手机：厚边框、实体键、右上角一道裂纹；屏幕上有人正在输入 */
    `<g transform="rotate(13 800 470)"><rect x="660" y="210" width="280" height="520" rx="34" fill="#000" opacity=".6" filter="url(#${id}b12)" transform="translate(12,16)"/><rect x="660" y="210" width="280" height="520" rx="34" fill="url(#${id}ph)"/><rect x="662" y="212" width="276" height="516" rx="32" fill="none" stroke="#5a5f68" stroke-width="2"/>` +
    `<rect x="680" y="268" width="240" height="388" fill="url(#${id}scr)"/><rect x="680" y="268" width="240" height="40" fill="#fff"/><circle cx="704" cy="288" r="11" fill="#e9c9a6"/><rect x="724" y="282" width="70" height="11" rx="5.5" fill="#3a4660"/>` +
    `<rect x="692" y="326" width="140" height="34" rx="17" fill="#fff"/><rect x="706" y="338" width="96" height="9" rx="4.5" fill="#b3bccb"/>` +
    `<rect x="692" y="372" width="176" height="52" rx="20" fill="#fff"/><rect x="706" y="384" width="140" height="9" rx="4.5" fill="#b3bccb"/><rect x="706" y="402" width="90" height="9" rx="4.5" fill="#b3bccb"/>` +
    `<rect x="772" y="442" width="136" height="34" rx="17" fill="#8fd08a"/><rect x="786" y="454" width="100" height="9" rx="4.5" fill="#eafbe8"/>` +
    `<rect x="692" y="494" width="78" height="36" rx="18" fill="#fff"/><circle cx="716" cy="512" r="5" fill="#8a94a6"/><circle cx="731" cy="512" r="5" fill="#8a94a6"/><circle cx="746" cy="512" r="5" fill="#8a94a6"/>` +
    `<rect x="680" y="612" width="240" height="44" fill="#fff"/><rect x="692" y="622" width="170" height="24" rx="12" fill="#e9edf3"/><circle cx="892" cy="634" r="12" fill="#8fd08a"/>` +
    `<circle cx="800" cy="692" r="20" fill="none" stroke="#5a5f68" stroke-width="3"/><rect x="772" y="236" width="56" height="7" rx="3.5" fill="#05060a"/>` +
    `<path d="M920,268 L878,310 L896,340 L860,392 M878,310 L850,300 M896,340 L920,356" stroke="#1a1d22" stroke-width="2.5" fill="none" opacity=".75"/><path d="M920,268 L878,310 L896,340 L860,392" stroke="#fff" stroke-width="1" fill="none" opacity=".7" transform="translate(1.5,1)"/></g>` +
    `<circle cx="800" cy="470" r="430" fill="url(#${id}cool)" style="mix-blend-mode:screen"/>` +
    `<rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".3"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0.7, sat: 0.82, grain: 0.14, vig: 0.55, seed: 37 }));
});

/* ---------- 冬至：清晨的窗，天刚亮 ---------- */
A.end_dawn = () => picP('end_dawn', 1152, 864, () => {
  const W = 1152, H = 864, id = 'tya-end_dawn-', rnd = rng(1221);
  const defs = lg(id + 'sky', 0, 0, 0, 1, [[0, '#26365e'], [0.35, '#55679a'], [0.62, '#b08fa8'], [0.8, '#f0b592'], [1, '#ffdca6']]) + lg(id + 'wall', 0, 0, 1, 0, [[0, '#14161b'], [0.5, '#1d2027'], [1, '#111318']]) +
    lg(id + 'fr', 0, 0, 1, 0, [[0, '#2c4034'], [0.5, '#46614f'], [1, '#283a30']]) + lg(id + 'sill', 0, 0, 0, 1, [[0, '#8a7458'], [0.25, '#5f4f3b'], [1, '#2a2219']]) + lg(id + 'fog', 0, 0, 0, 1, [[0, '#fff', 0], [0.5, '#fff', 0.1], [1, '#fff', 0.42]]) +
    rgU(id + 'sun', 500, 600, 520, [[0, '#fff1cf', 0.85], [0.25, '#ffcf96', 0.4], [1, '#ffcf96', 0]]) + lg(id + 'cur', 0, 0, 1, 0, [[0, '#2a2028'], [0.5, '#4a3640'], [1, '#231a20']]) + rg(id + 'ball', 0.38, 0.32, 0.75, [[0, '#ffffff'], [0.6, '#f1ecdf'], [1, '#c9c1ac']]) +
    blurF(id + 'b2', 2) + blurF(id + 'b5', 5, 40) + blurF(id + 'b16', 16, 60) + blurF(id + 'b40', 40, 100) + texF(id + 'gr', 0.7, 2, 3, [0, 0, 0], 0.6, -0.22) +
    `<clipPath id="${id}cw"><rect x="250" y="84" width="652" height="610"/></clipPath>`;
  /* 屋顶：一层压一层的旧瓦房 */
  const roofs = (y0, col, seed, hs) => { const r = rng(seed); let d = '', x = 240; while (x < 910) { const w = 96 + r() * 110, hh = hs * (0.55 + r() * 0.5), yb = y0 + (r() - 0.5) * 26, flat = r() < 0.22; d += flat ? `<rect x="${R(x)}" y="${R(yb - hh * 0.9)}" width="${R(w)}" height="${R(700 - yb + hh)}" fill="${col}"/><rect x="${R(x + w * 0.6)}" y="${R(yb - hh * 0.9 - 16)}" width="20" height="16" fill="${col}"/>` : `<path d="M${R(x - 8)},${R(yb)} L${R(x + w * 0.5)},${R(yb - hh)} L${R(x + w + 8)},${R(yb)} L${R(x + w)},${R(yb)} L${R(x + w)},700 L${R(x)},700 L${R(x)},${R(yb)} Z" fill="${col}"/>` + (r() < 0.5 ? `<rect x="${R(x + w * 0.7)}" y="${R(yb - hh * 0.9)}" width="12" height="${R(hh * 0.7)}" fill="${col}"/>` : ''); x += w + 6 + r() * 16; } return d; };
  /* 光秃秃的槐树枝 */
  const tree = (x, y, len, ang, wd, depth, r) => { if (depth === 0 || len < 8) return ''; const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len; let s = `<path d="M${R(x)},${R(y)} L${R(x2)},${R(y2)}" stroke-width="${R(wd)}"/>`; const n = depth > 4 ? 2 : 2 + (r() < 0.4 ? 1 : 0); for (let i = 0; i < n; i++) s += tree(x2, y2, len * (0.62 + r() * 0.2), ang + (r() - 0.5) * 1.3, wd * 0.66, depth - 1, r); return s; };
  let drops = '';
  for (let i = 0; i < 34; i++) { const dx = 262 + rnd() * 628, dy = 470 + rnd() * 200, l = 20 + rnd() * 90; drops += `<path d="M${R(dx)},${R(dy)} q${R((rnd() - 0.5) * 8)},${R(l * 0.5)} ${R((rnd() - 0.5) * 4)},${R(l)}" stroke="#2a3558" stroke-width="${R(1.2 + rnd() * 1.6)}" opacity="${R2(0.1 + rnd() * 0.16)}" fill="none" stroke-linecap="round"/><circle cx="${R(dx)}" cy="${R(dy + l)}" r="${R(1 + rnd() * 1.4)}" fill="#fff" opacity=".28"/>`; }
  const inner = `<rect width="${W}" height="${H}" fill="url(#${id}wall)"/>` +
    `<g clip-path="url(#${id}cw)"><rect x="250" y="84" width="652" height="610" fill="url(#${id}sky)"/>` +
    `<g filter="url(#${id}b16)" opacity=".5"><ellipse cx="420" cy="330" rx="200" ry="22" fill="#e9b9c0"/><ellipse cx="760" cy="260" rx="160" ry="16" fill="#8f8fc0"/><ellipse cx="620" cy="420" rx="260" ry="20" fill="#ffd0a6"/></g>` +
    `<circle cx="500" cy="600" r="520" fill="url(#${id}sun)" style="mix-blend-mode:screen"/>` +
    `<g filter="url(#${id}b2)">${roofs(572, '#4a4f74', 3, 34)}<path d="M640,520 q6,-40 -8,-70 q-12,-30 4,-60" stroke="#d9c9d0" stroke-width="10" fill="none" opacity=".3" stroke-linecap="round" filter="url(#${id}b5)"/>${roofs(622, '#262a44', 7, 44)}` +
    `<rect x="330" y="612" width="14" height="16" fill="#ffc777"/><rect x="784" y="640" width="12" height="14" fill="#ffc777" opacity=".8"/></g>` +
    `<g stroke="#161a2c" fill="none" stroke-linecap="round" filter="url(#${id}b2)" opacity=".95">${tree(820, 700, 150, -Math.PI / 2 - 0.12, 20, 7, rng(17))}</g>` +
    /* 玻璃上的水汽，下半截最重；有人用手抹开过一块 */
    `<rect x="250" y="84" width="652" height="610" fill="url(#${id}fog)"/>${drops}<ellipse cx="470" cy="540" rx="110" ry="70" fill="#ffd9b0" opacity=".16" filter="url(#${id}b16)"/></g>` +
    /* 窗框：旧木窗，绿漆 */
    `<g fill="url(#${id}fr)"><rect x="226" y="60" width="700" height="28"/><rect x="226" y="690" width="700" height="24"/><rect x="226" y="60" width="28" height="654"/><rect x="898" y="60" width="28" height="654"/><rect x="562" y="84" width="28" height="610"/><rect x="250" y="270" width="652" height="16"/></g>` +
    `<g fill="#ffdca6" opacity=".5"><rect x="254" y="88" width="3" height="602"/><rect x="590" y="88" width="3" height="602"/><rect x="254" y="286" width="644" height="2.5"/></g><rect x="570" y="400" width="12" height="46" rx="4" fill="#1a1d22"/>` +
    /* 半拉着的旧窗帘 */
    `<path d="M40,0 L300,0 C280,200 300,420 250,700 L60,760 Z" fill="url(#${id}cur)"/><g stroke="#000" stroke-width="5" opacity=".3" fill="none">${[0, 1, 2, 3, 4].map(i => `<path d="M${90 + i * 44},0 C${80 + i * 44},260 ${100 + i * 38},480 ${80 + i * 38},740"/>`).join('')}</g><path d="M300,0 C280,200 300,420 250,700" stroke="#ffcf96" stroke-width="3" fill="none" opacity=".4"/>` +
    /* 窗台：一碗汤圆还冒着气，一小盆蒜苗 */
    `<rect x="180" y="714" width="800" height="50" fill="url(#${id}sill)"/><rect x="180" y="714" width="800" height="4" fill="#ffdca6" opacity=".6"/><rect x="180" y="764" width="800" height="100" fill="#0d0e12"/>` +
    `<g transform="translate(700,716)"><ellipse cx="0" cy="2" rx="74" ry="9" fill="#000" opacity=".4" filter="url(#${id}b5)"/><path d="M-62,-44 C-58,-12 -40,0 -24,0 L24,0 C40,0 58,-12 62,-44 Z" fill="#3b3a44"/><path d="M-62,-44 C-58,-12 -40,0 -24,0 L-6,0 C-30,-6 -44,-22 -48,-44 Z" fill="#ffcf96" opacity=".3"/><ellipse cx="0" cy="-44" rx="62" ry="13" fill="#6a6570"/><ellipse cx="0" cy="-42" rx="52" ry="9" fill="#8a8068"/>${[[-26, -44], [-2, -48], [24, -44], [-12, -40], [12, -40]].map(b => `<ellipse cx="${b[0]}" cy="${b[1]}" rx="13" ry="9" fill="url(#${id}ball)" opacity=".9"/>`).join('')}<path d="M-62,-44 A62,13 0 0 1 62,-44" stroke="#ffdca6" stroke-width="2.5" fill="none" opacity=".8"/></g>` +
    `<g filter="url(#${id}b5)" stroke="#fff" fill="none" stroke-linecap="round" opacity=".32"><path d="M684,660 q-20,-36 6,-70 q18,-28 0,-60" stroke-width="10"/><path d="M718,656 q20,-32 0,-64 q-14,-26 4,-52" stroke-width="8"/></g>` +
    `<g transform="translate(400,716)"><ellipse cx="0" cy="2" rx="60" ry="8" fill="#000" opacity=".4" filter="url(#${id}b5)"/><path d="M-44,-34 L-38,0 L38,0 L44,-34 Z" fill="#33303a"/><ellipse cx="0" cy="-34" rx="44" ry="8" fill="#4a4652"/><g stroke="#2f4a36" stroke-width="5" fill="none" stroke-linecap="round">${Array.from({ length: 11 }, (_, i) => `<path d="M${-34 + i * 6.8},-36 q${(i - 5) * 3},-40 ${(i - 5) * 6},-${70 + (i * 37 % 40)}"/>`).join('')}</g><g stroke="#ffdca6" stroke-width="1.5" fill="none" opacity=".5">${[2, 5, 8].map(i => `<path d="M${-36 + i * 6.8},-40 q${(i - 5) * 3},-36 ${(i - 5) * 6 - 2},-${64 + (i * 37 % 40)}"/>`).join('')}</g></g>` +
    /* 晨光投进屋里的一点亮 */
    `<polygon points="254,714 898,714 1100,864 120,864" fill="#ffcf96" opacity=".05"/>` +
    `<rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".25"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0.6, sat: 0.92, grain: 0.1, vig: 0.5, seed: 39 }));
});

/* ---------- 法院台阶远景：一个很小的背影在往上走 ---------- */
A.end_court = () => picP('end_court', 1152, 864, () => {
  const W = 1152, H = 864, id = 'tya-end_court-', rnd = rng(1222);
  const defs = lg(id + 'sky', 0, 0, 0, 1, [[0, '#9fb2ca'], [0.4, '#cfd8e0'], [0.62, '#efe6d8'], [1, '#f1ece2']]) + lg(id + 'st', 0, 0, 0, 1, [[0, '#c9c8c2'], [1, '#a9a8a2']]) + lg(id + 'col', 0, 0, 1, 0, [[0, '#8f8e88'], [0.3, '#c9c8c0'], [0.55, '#e9e6dc'], [1, '#a5a49c']]) +
    lg(id + 'dk', 0, 0, 0, 1, [[0, '#2a2e34'], [1, '#4a4e54']]) + lg(id + 'haze', 0, 0, 0, 1, [[0, '#f1ece2', 0.28], [0.5, '#f1ece2', 0.1], [1, '#f1ece2', 0]]) + rgU(id + 'sun', 980, 130, 620, [[0, '#fff6e0', 0.75], [0.3, '#ffeccc', 0.25], [1, '#ffeccc', 0]]) +
    blurF(id + 'b2', 2) + blurF(id + 'b5', 5, 40) + blurF(id + 'b16', 16, 60) + texF(id + 'gr', 0.7, 2, 3, [0, 0, 0], 0.6, -0.22) + texF(id + 'stn', 0.5, 3, 9, [0, 0, 0], 0.5, -0.2);
  /* 台阶：十六级，近大远小 */
  let steps = '';
  const N = 16, yT = 468, yB = 900;
  for (let i = 0; i < N; i++) {
    const t0 = Math.pow(i / N, 1.7), t1 = Math.pow((i + 1) / N, 1.7), y0 = yT + (yB - yT) * t0, y1 = yT + (yB - yT) * t1, hw0 = 380 + 560 * t0, hw1 = 380 + 560 * t1, rise = (y1 - y0) * 0.42;
    steps += `<polygon points="${R(576 - hw0)},${R(y0)} ${R(576 + hw0)},${R(y0)} ${R(576 + hw1)},${R(y1 - rise)} ${R(576 - hw1)},${R(y1 - rise)}" fill="${i % 2 ? '#cfcdc6' : '#d6d4cc'}"/><polygon points="${R(576 - hw1)},${R(y1 - rise)} ${R(576 + hw1)},${R(y1 - rise)} ${R(576 + hw1)},${R(y1)} ${R(576 - hw1)},${R(y1)}" fill="#8f8e88"/>`;
  }
  let cols = '';
  for (let i = 0; i < 8; i++) { const cx = 262 + i * 89.7; cols += `<rect x="${R(cx - 17)}" y="214" width="34" height="240" fill="url(#${id}col)"/><rect x="${R(cx - 23)}" y="206" width="46" height="12" fill="#d6d4cc"/><rect x="${R(cx - 23)}" y="448" width="46" height="12" fill="#b9b8b0"/><polygon points="${R(cx - 17)},460 ${R(cx + 17)},460 ${R(cx - 60)},520 ${R(cx - 110)},520" fill="#000" opacity=".12"/>`; }
  const treeB = (x, y, s, seed) => { const r = rng(seed); const br = (x1, y1, len, ang, wd, d) => { if (!d) return ''; const x2 = x1 + Math.cos(ang) * len, y2 = y1 + Math.sin(ang) * len; let o = `<path d="M${R(x1)},${R(y1)} L${R(x2)},${R(y2)}" stroke-width="${R(wd)}"/>`; for (let i = 0; i < 2; i++) o += br(x2, y2, len * (0.6 + r() * 0.2), ang + (r() - 0.5) * 1.2, wd * 0.65, d - 1); return o; }; return `<g stroke="#55534f" fill="none" stroke-linecap="round" opacity=".9">${br(x, y, 84 * s, -Math.PI / 2, 8 * s, 7)}</g>`; };
  const inner = `<rect width="${W}" height="${H}" fill="url(#${id}sky)"/>` +
    `<g filter="url(#${id}b16)" opacity=".6"><ellipse cx="300" cy="120" rx="320" ry="30" fill="#fff"/><ellipse cx="820" cy="210" rx="280" ry="22" fill="#fff"/></g>` +
    /* 两翼 + 主楼 */
    `<rect x="40" y="250" width="1072" height="220" fill="#b3b2ac"/>${Array.from({ length: 22 }, (_, i) => (i > 3 && i < 18) ? '' : `<rect x="${64 + i * 48}" y="284" width="24" height="60" fill="#5a6068"/><rect x="${64 + i * 48}" y="370" width="24" height="60" fill="#5a6068"/>`).join('')}` +
    `<rect x="216" y="150" width="720" height="320" fill="#c3c2bb"/><rect x="236" y="214" width="680" height="246" fill="url(#${id}dk)"/>` +
    `<rect x="516" y="300" width="120" height="160" fill="#16191d"/><rect x="574" y="300" width="4" height="160" fill="#3a3e44"/>` + cols +
    `<rect x="196" y="140" width="760" height="70" fill="#d3d1c9"/><rect x="196" y="204" width="760" height="8" fill="#9c9b94"/><rect x="186" y="130" width="780" height="14" fill="#e3e1d9"/>` +
    /* 门楣正中一块素面的圆形浮雕（不画任何徽记和字） */
    `<circle cx="576" cy="176" r="24" fill="#c3c1b9"/><circle cx="576" cy="176" r="24" fill="none" stroke="#a5a49c" stroke-width="3"/>` +
    `<rect x="216" y="150" width="720" height="320" filter="url(#${id}stn)" opacity=".2"/>` +
    treeB(110, 474, 1.3, 5) + treeB(1040, 474, 1.2, 9) +
    `<rect x="0" y="462" width="${W}" height="10" fill="#9c9b94"/>` + steps +
    /* 中间一道不锈钢扶手 */
    `<g stroke="#eef0f0" stroke-width="3" fill="none" opacity=".85"><path d="M560,470 L420,864 M592,470 L732,864"/></g><g stroke="#7f8388" stroke-width="2" opacity=".7">${[0.2, 0.42, 0.66, 0.9].map(t => { const y = 470 + 394 * t; return `<path d="M${R(560 - 140 * t)},${R(y)} v${R(18 + 30 * t)} M${R(592 + 140 * t)},${R(y)} v${R(18 + 30 * t)}"/>`; }).join('')}</g>` +
    `<rect x="0" y="462" width="${W}" height="402" filter="url(#${id}stn)" opacity=".18"/>` +
    /* 一个人：很小，背影，拎着一只布袋，影子拖得很长 */
    `<polygon points="792,622 806,622 676,668 650,664" fill="#000" opacity=".2" filter="url(#${id}b2)"/>` + fig(800, 622, 84, { back: true, top: '#6a4a55', bot: '#2b2f38', hair: '#8f8f8f', w: 1.15 }) + `<rect x="812" y="584" width="13" height="17" rx="2" fill="#3a4a5a"/>` +
    `<rect width="${W}" height="${H}" fill="url(#${id}haze)"/><circle cx="980" cy="130" r="620" fill="url(#${id}sun)" style="mix-blend-mode:screen"/>` +
    `<rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".2"/>`;
  return svg(W, H, photoWrap(id, W, H, defs, inner, { blur: 0.6, sat: 0.7, tint: [1.0, 1, 1.03], grain: 0.1, vig: 0.35, vin: 0.5, seed: 41, bg: '#d9dcdc' }));
});

/* ================= 壁纸、头像（不走 TY.pic：壁纸返回铺满容器的 div，头像返回裸 svg） ================= */
const wallSvg = () => once('s:wall', () => {
  const W = 1920, H = 1080, id = 'tya-wall-';
  const cx = 1010, cy = 1010;
  let defs = lg(id + 'bg', 0, 0, 1, 1, [[0, '#0a1140'], [0.45, '#152a7a'], [1, '#3a1f7a']]) + rgU(id + 'gl', cx, 620, 900, [[0, '#6f8cff', 0.5], [0.5, '#5a54d6', 0.16], [1, '#5a54d6', 0]]) +
    rg(id + 'v', 0.5, 0.5, 0.78, [[0.45, '#000', 0], [1, '#02030f', 0.6]]) + blurF(id + 'b10', 10, 40) + blurF(id + 'b40', 40, 60) + texF(id + 'gr', 0.9, 2, 4, [1, 1, 1], 0.35, -0.14);
  /* 花瓣：一圈叠着的丝带，从蓝到紫 */
  const pal = [['#2a5cff', '#7fb0ff', '#1a2f9a'], ['#3a66ff', '#9cc4ff', '#2238a8'], ['#4a5cf0', '#a6b8ff', '#2a2f9c'], ['#5a54e6', '#b3a8ff', '#352a98'], ['#6c4fe0', '#c3a8ff', '#3f2890'], ['#7f4ad6', '#d0a8f6', '#48248a'], ['#8f48c9', '#e0a8ee', '#4f2282']];
  const N = 9, petals = [];
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), ang = -78 + t * 156, len = 660 + Math.sin(t * Math.PI) * 190, wd = 210 + Math.sin(t * Math.PI) * 60, p = pal[Math.round(t * (pal.length - 1))];
    defs += lgU(id + 'p' + i, -wd, -len, wd, 0, [[0, p[1]], [0.45, p[0]], [1, p[2]]]) + lgU(id + 'h' + i, -wd, 0, wd, 0, [[0, '#fff', 0.5], [0.3, '#fff', 0], [0.75, '#000', 0], [1, '#000', 0.4]]);
    const d = `M0,40 C${-wd * 0.9},${-len * 0.22} ${-wd},${-len * 0.78} ${-wd * 0.1},${-len} C${wd * 0.75},${-len * 0.86} ${wd},${-len * 0.3} 0,40 Z`;
    petals.push({ i, ang, z: Math.abs(t - 0.5), h: `<g transform="translate(${cx},${cy}) rotate(${R(ang)})"><path d="${d}" fill="#020420" opacity=".5" filter="url(#${id}b40)" transform="translate(${ang < 0 ? 34 : -34},26)"/><path d="${d}" fill="url(#${id}p${i})"/><path d="${d}" fill="url(#${id}h${i})"/><path d="M0,40 C${-wd * 0.9},${-len * 0.22} ${-wd},${-len * 0.78} ${-wd * 0.1},${-len}" stroke="#fff" stroke-width="3" fill="none" opacity=".35"/></g>` });
  }
  /* 外圈先画，正中的最后画 */
  petals.sort((a, b) => b.z - a.z);
  const body = `<defs>${defs}</defs><rect width="${W}" height="${H}" fill="url(#${id}bg)"/><rect width="${W}" height="${H}" fill="url(#${id}gl)"/>` +
    `<g filter="url(#${id}b40)" opacity=".5"><ellipse cx="300" cy="200" rx="420" ry="200" fill="#2a4fd0"/><ellipse cx="1660" cy="260" rx="380" ry="220" fill="#6a3fc0"/></g>` +
    petals.map(p => p.h).join('') +
    `<ellipse cx="${cx}" cy="${H + 40}" rx="760" ry="150" fill="#060a30" opacity=".75" filter="url(#${id}b40)"/>` +
    `<rect width="${W}" height="${H}" fill="url(#${id}v)"/><rect width="${W}" height="${H}" filter="url(#${id}gr)" opacity=".1"/>`;
  return svg(W, H, body, { slice: 1, fill: 1 });
});
A.wall = () => `<div class="ty-art-wall">${inst('tya-wall-', wallSvg())}</div>`;
/* 同一张，右下角多一行水印 */
A.wall_know = o => `<div class="ty-art-wall ty-art-wall-know">${inst('tya-wall-', wallSvg())}<div class="ty-ov"><span class="ty-ov-wm" style="right:1.4%;bottom:3.2%;font-size:clamp(11px,1.05cqw,18px);letter-spacing:.04em">${esc((o && o.text) || '试运行实例 NG-D07 · 第 49 夜')}</span></div></div>`;

/* ---- 头像：40×40 的裸 svg（外面的容器给多大就多大） ---- */
const avSvg = (key, body) => inst('tya-av', avOnce(key, body));
const avOnce = (key, body) => once('av:' + key, () => `<svg class="ty-art ty-art-av ty-art-${key.split(':')[0]}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40" style="width:100%;height:100%;display:block;border-radius:50%" aria-hidden="true">${body()}</svg>`);
const AVC = ['#5b7fb8', '#7a6fb0', '#4f8f86', '#b0785a', '#8a8f5a', '#b06a7a', '#5f7f9a', '#9a7f4f', '#6a8f6a', '#8a6a9a'];
/* 文字头像：中文取末两字（两字名取全名、单字取单字），英文取首字母。color 可指定 */
A.av = (name, color) => {
  name = String(name == null ? '' : name).trim();
  let hsh = 0; for (let i = 0; i < name.length; i++) hsh = (hsh * 31 + name.charCodeAt(i)) >>> 0;
  const cjk = /[㐀-鿿]/.test(name), ch = Array.from(name.replace(/[\s·・.]/g, ''));
  const t = !ch.length ? '?' : cjk ? (ch.length <= 2 ? ch.join('') : ch.slice(-2).join('')) : ch[0].toUpperCase();
  const c = color || AVC[hsh % AVC.length], n = Array.from(t).length, id = 'tya-av-' + (hsh % 100000) + '-' + n;
  return avSvg('av:' + name + ':' + (color || ''), () => `<defs>${lg(id, 0, 0, 1, 1, [[0, c], [1, c]])}<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient></defs><rect width="40" height="40" fill="${c}"/><rect width="40" height="40" fill="url(#${id}s)"/>` +
    `<text x="20" y="${n > 1 ? 25.2 : 26.6}" text-anchor="middle" font-family='${HEI}' font-size="${n > 1 ? 14.5 : 19}" font-weight="600" fill="#fff"${n > 1 ? ' letter-spacing="0.4"' : ''}>${esc(t)}</text>`);
};
/* 妈：一碗汤圆 */
A.av_mom = () => avSvg('av_mom', () => `<defs>${lg('tya-avm-bg', 0, 0, 0, 1, [[0, '#f6e4c2'], [1, '#e6c592']])}${rg('tya-avm-b', 0.38, 0.32, 0.75, [[0, '#fff'], [0.7, '#f3eee0'], [1, '#d3cab2']])}</defs><rect width="40" height="40" fill="url(#tya-avm-bg)"/>` +
  `<path d="M15,13 q-2,-3 0,-5.5 q1.6,-2.2 0,-4.2 M21,12.5 q2,-3 0,-5.5 q-1.4,-2 0.2,-3.8 M26.5,13 q-1.6,-2.4 0,-4.6" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".85"/>` +
  `<ellipse cx="20" cy="33.5" rx="11" ry="1.8" fill="#8a6a3a" opacity=".35"/><path d="M6.5,19 C7,27 11,32.5 15,33 L25,33 C29,32.5 33,27 33.5,19 Z" fill="#fdfbf6"/><path d="M7.4,23 Q20,29.5 32.6,23" stroke="#3f66b0" stroke-width="1.1" fill="none"/><path d="M6.5,19 C7,27 11,32.5 15,33 L18,33 C13,31 10,26 9.6,19 Z" fill="#000" opacity=".07"/>` +
  `<ellipse cx="20" cy="19" rx="13.5" ry="4.6" fill="#fff"/><ellipse cx="20" cy="19.4" rx="11.8" ry="3.6" fill="#e9dcb8"/>` +
  `<circle cx="14.6" cy="18.6" r="3.5" fill="url(#tya-avm-b)"/><circle cx="20.6" cy="17.4" r="3.7" fill="url(#tya-avm-b)"/><circle cx="26" cy="18.8" r="3.4" fill="url(#tya-avm-b)"/><circle cx="18" cy="20.6" r="3.3" fill="url(#tya-avm-b)"/><circle cx="23.4" cy="20.8" r="3.2" fill="url(#tya-avm-b)"/>`);
/* 老贺：一只泡着茶的玻璃杯 */
A.av_he = () => avSvg('av_he', () => `<defs>${lg('tya-avh-bg', 0, 0, 1, 1, [[0, '#35544c'], [1, '#1f332f']])}${lg('tya-avh-t', 0, 0, 0, 1, [[0, '#c9a84a'], [1, '#8a6a22']])}${lg('tya-avh-g', 0, 0, 1, 0, [[0, '#fff', 0.5], [0.3, '#fff', 0.1], [1, '#fff', 0.28]])}</defs><rect width="40" height="40" fill="url(#tya-avh-bg)"/>` +
  `<ellipse cx="20" cy="34" rx="10" ry="1.8" fill="#000" opacity=".3"/><rect x="12" y="7.5" width="16" height="4.4" rx="1.4" fill="#d9dee2"/><rect x="12" y="10.6" width="16" height="1.3" fill="#9aa3aa"/>` +
  `<path d="M12.6,12 L13.6,33 Q20,34.6 26.4,33 L27.4,12 Z" fill="#dfeee9" opacity=".3"/><path d="M13,17 L13.7,32.6 Q20,34.2 26.3,32.6 L27,17 Z" fill="url(#tya-avh-t)" opacity=".92"/>` +
  `<path d="M16,27 q2,-2.4 4.4,-0.6 M21,30 q2.2,-2 4,-0.4 M17.6,22.6 q2,1.6 4,0 M22,25.4 q1.6,-1.6 3.2,-0.6" stroke="#3f5a2a" stroke-width="1.5" fill="none" stroke-linecap="round"/>` +
  `<path d="M12.6,12 L13.6,33 Q20,34.6 26.4,33 L27.4,12 Z" fill="url(#tya-avh-g)" opacity=".7"/><path d="M15,13.4 L15.7,31" stroke="#fff" stroke-width="1.1" opacity=".7" stroke-linecap="round"/>` +
  `<path d="M27.3,16 q5.4,0.4 5,5.6 q-0.4,4.6 -5.4,4.6" stroke="#dfeee9" stroke-width="1.8" fill="none" opacity=".7"/>`);
/* Vivian：职业照剪影（没有五官） */
A.av_viv = () => avSvg('av_viv', () => `<defs>${lg('tya-avv-bg', 0, 0, 0, 1, [[0, '#c9d3e2'], [1, '#8f9fb8']])}</defs><rect width="40" height="40" fill="url(#tya-avv-bg)"/>` +
  `<path d="M11.4,24 C9.6,12 13.6,5.4 20,5.4 C26.4,5.4 30.4,12 28.6,24 L25,26 L15,26 Z" fill="#2a2430"/>` +
  `<path d="M3,40 C3.6,31.6 8.6,28.4 15.4,26.8 L20,31 L24.6,26.8 C31.4,28.4 36.4,31.6 37,40 Z" fill="#2b3350"/>` +
  `<path d="M16.6,23.6 L16.4,27.6 L20,31.4 L23.6,27.6 L23.4,23.6 Z" fill="#e6c3ae"/><path d="M15.4,26.8 L20,31.4 L24.6,26.8 L26,28.6 L20,36 L14,28.6 Z" fill="#f6f7f9"/><path d="M14,28.6 L20,36 L17.4,40 L9,40 Z M26,28.6 L20,36 L22.6,40 L31,40 Z" fill="#222a44"/>` +
  `<ellipse cx="20" cy="16.6" rx="6.5" ry="8" fill="#ecccb8"/><path d="M13.2,17.6 C12.4,10.6 15.6,7.6 20.4,7.8 C25,8 27.6,11 26.8,17.6 C25.6,13.4 23,11.6 19.4,11.4 C16,11.8 14,14 13.2,17.6 Z" fill="#2a2430"/>`);
/* 邵阳：机房的指示灯 */
A.av_shao = () => avSvg('av_shao', () => `<defs>${lg('tya-avs-bg', 0, 0, 0, 1, [[0, '#12161c'], [1, '#07090c']])}${rg('tya-avs-g', 0.5, 0.5, 0.5, [[0, '#7dffa6', 0.9], [0.4, '#3ce07a', 0.35], [1, '#3ce07a', 0]])}</defs><rect width="40" height="40" fill="url(#tya-avs-bg)"/>` +
  [7, 15.5, 24, 32.5].map((y, r) => `<rect x="5" y="${y - 3.2}" width="30" height="6.4" rx="1" fill="#1d232b"/><rect x="5" y="${y - 3.2}" width="30" height="0.8" fill="#39424e"/>` + [0, 1, 2, 3, 4, 5].map(i => `<rect x="${16 + i * 3}" y="${y - 1.4}" width="1.6" height="2.8" fill="#0b0e12"/>`).join('') + `<circle cx="9" cy="${y}" r="1.1" fill="${r === 1 ? '#7dffa6' : r === 3 ? '#f0b24a' : '#2f7a4a'}"/><circle cx="12.4" cy="${y}" r="1.1" fill="${r === 2 ? '#2f7a4a' : '#24303a'}"/>`).join('') +
  `<circle cx="9" cy="15.5" r="6.5" fill="url(#tya-avs-g)"/><circle cx="9" cy="15.5" r="1.3" fill="#eafff0"/>`);
/* 不睡觉的鱼：夜里的一条鱼，眼睛睁着 */
A.av_yu = () => avSvg('av_yu', () => `<defs>${lg('tya-avy-bg', 0, 0, 0, 1, [[0, '#14244a'], [1, '#0a1230']])}${lg('tya-avy-f', 0, 0, 0, 1, [[0, '#ffb86a'], [1, '#e87a3a']])}</defs><rect width="40" height="40" fill="url(#tya-avy-bg)"/>` +
  `<path d="M29.6,7.6 a4.6,4.6 0 1 0 3.4,7.6 a3.7,3.7 0 1 1 -3.4,-7.6 Z" fill="#f3e6b0" opacity=".9"/><circle cx="8" cy="9" r="0.7" fill="#fff" opacity=".7"/><circle cx="14" cy="5.6" r="0.5" fill="#fff" opacity=".6"/><circle cx="22" cy="8.4" r="0.5" fill="#fff" opacity=".5"/>` +
  `<path d="M30.4,23 L37,17.6 Q35.4,23 37,28.4 Z" fill="#e87a3a"/><path d="M5,23 C9,15.6 21,14.6 31,23 C21,31.4 9,30.4 5,23 Z" fill="url(#tya-avy-f)"/><path d="M15,16.6 q4,-4.6 9,-2.4 q-2.4,1.6 -3,3.6 Z M16,29.4 q3,3.6 7,2 q-2,-1.4 -2.4,-3 Z" fill="#e87a3a"/>` +
  `<path d="M14.6,18.6 q2.4,4.4 0,8.8" stroke="#c9602a" stroke-width="1" fill="none"/><path d="M19,20 q1.6,3 0,6 M23,20.6 q1.4,2.4 0,4.8" stroke="#fff" stroke-width="0.9" fill="none" opacity=".5"/>` +
  `<circle cx="10.4" cy="21.6" r="2.7" fill="#fff"/><circle cx="10" cy="21.6" r="1.4" fill="#14244a"/><circle cx="9.5" cy="21.1" r="0.45" fill="#fff"/>` +
  `<circle cx="4.4" cy="17" r="1" fill="none" stroke="#9fc0ff" stroke-width="0.6" opacity=".7"/><circle cx="6.4" cy="13.4" r="0.7" fill="none" stroke="#9fc0ff" stroke-width="0.5" opacity=".6"/>`);
/* 陆鸣：西装剪影（没有五官） */
A.av_lu = () => avSvg('av_lu', () => `<defs>${lg('tya-avl-bg', 0, 0, 0, 1, [[0, '#3a3f8f'], [1, '#1c1f57']])}${rg('tya-avl-r', 0.5, 0.3, 0.7, [[0, '#8f96ff', 0.45], [1, '#8f96ff', 0]])}</defs><rect width="40" height="40" fill="url(#tya-avl-bg)"/><rect width="40" height="40" fill="url(#tya-avl-r)"/>` +
  `<path d="M2,40 C2.6,31 8,28 15,26.4 L20,31 L25,26.4 C32,28 37.4,31 38,40 Z" fill="#0f1126"/><path d="M16.8,23 L16.6,27.4 L20,31 L23.4,27.4 L23.2,23 Z" fill="#0f1126"/>` +
  `<path d="M15.4,26.6 L20,31 L24.6,26.6 L25.6,28 L20,34 L14.4,28 Z" fill="#f3f4f8"/><path d="M20,31 L18.6,33 L19.4,39.6 L20.6,39.6 L21.4,33 Z" fill="#c9453a"/>` +
  `<path d="M14.4,28 L20,34 L18,40 L9,40 Z M25.6,28 L20,34 L22,40 L31,40 Z" fill="#191c3c"/>` +
  `<path d="M13.4,16.4 C13.4,9.6 16,6 20,6 C24,6 26.6,9.6 26.6,16.4 C26.6,21.6 23.6,25.2 20,25.2 C16.4,25.2 13.4,21.6 13.4,16.4 Z" fill="#0f1126"/><path d="M13.6,13.6 C14,8 16.6,5.2 20.6,5.4 C24.6,5.6 26.8,8.6 26.4,13 C24.6,10.6 22,9.6 19.6,9.8 C17,10 15,11.4 13.6,13.6 Z" fill="#07081a"/>`);

/* 键名清单（给自查和蓝图用） */
A.keys = ['cam_front', 'cam_hall', 'cam_tea', 'cam_a', 'cam_room', 'pb_0247', 'pb_0400', 'pb_0540', 'pb_0552',
  'ph_tangyuan', 'ph_lost', 'ph_family', 'ph_alley', 'ph_table', 'ph_grave', 'ph_badge', 'ph_sn', 'ph_team', 'ph_he', 'ph_desk',
  'live_lu', 'tofu', 'watch', 'qy_office', 'launch_kv', 'erbing1', 'erbing2', 'erbing3', 'erbing4',
  'end_model', 'end_expire', 'end_auto', 'end_roll', 'end_nf', 'end_deal', 'end_fork', 'end_dawn', 'end_court',
  'wall', 'wall_know', 'av', 'av_mom', 'av_he', 'av_viv', 'av_shao', 'av_yu', 'av_lu'];
putCss();
})();
