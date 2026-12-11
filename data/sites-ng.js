/* 《对方正在输入…》—— 念归科技自己的两个站（sites-ng.js）
   官网 www.niangui.cn（.ng-w） / 用户社区 club.niangui.cn（.ng-c）
   依赖 WinKit：WK.defSite；链接 data-u，表单 data-f。
   TY.real / TY.ord / WK.now 等运行时接口只在页面函数、表单函数里调用。
   条件帖（运行时判断，写在帖子的 when 里，首页列表和帖子页共用）：
     c1《我爸把我拉黑了》                         TY.real('T1')
     c2《有人用我的声音给我妈发了条语音》（匿名）   TY.real('T2')
     c3《女儿终于肯叫我妈妈了》（红英妈妈）         TY.real('T2')
     c4《我爸死了三年了，昨晚他打视频让我还钱》     TY.real('T4')
   另有随工单变化的回复：T1 驳回/走过场成功（p11）、T3（p12）、T5（若干帖出现“评论员”、部分回复被折叠）。 */
(function () {
'use strict';
const TY = window.TY = window.TY || {};

/* ===== 运行时接口保护 ===== */
const ty = (fn, d, a) => { try { return typeof TY[fn] === 'function' ? TY[fn](a) : d; } catch (e) { return d; } };
const real = id => !!ty('real', false, id);
const ord = id => ty('ord', undefined, id);
const know = () => !!ty('know', false);
const demo = () => !!ty('demo', false);
/* T1 没有真的发生：驳回；或走过场且演示模式已开（不会再被质检翻出来） */
const T1OK = () => { const o = ord('T1'); return o === 'refused' || (o === 'fake' && (demo() || (typeof TY.safe === 'function' && TY.safe('T1')))); };
const art = (k, a) => { try { return TY.art && typeof TY.art[k] === 'function' ? String(TY.art[k](a) || '') : ''; } catch (e) { return ''; } };
const now = () => { try { const d = WK.now(); if (d instanceof Date && !isNaN(d)) return d; } catch (e) {} return new Date(2026, 11, 21, 22, 0); };

/* ===== 小工具 ===== */
const WWW = 'www.niangui.cn', CLUB = 'club.niangui.cn';
const U = p => 'http://' + WWW + p, C = p => 'http://' + CLUB + p;
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const P = s => String(s).trim().split(/\n\s*\n/).map(p => { p = p.trim(); return /^<(div|svg|table|ul|ol|h\d|blockquote|form|dl|p)\b/i.test(p) ? p : '<p>' + p.replace(/\n/g, '<br>') + '</p>'; }).join('');
const L = s => String(s).trim().split(/\n/).map(x => { x = x.trim(); return !x ? '<p class="ng-gap"></p>' : /^<(div|table|ul|ol)\b/i.test(x) ? x : '<p>' + x + '</p>'; }).join('');
const yuan = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const pad = n => String(n).padStart(2, '0');
const D = s => { const m = /^(\d+)-(\d+)-(\d+) (\d+):(\d+)/.exec(s); return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) : new Date(2026, 11, 21, 22, 0); };
const ico = (d, s = 16, fill) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" style="width:${s}px;height:${s}px;display:inline-block;vertical-align:-3px;flex:none" fill="${fill || 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const IC = {
  eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/>',
  msg: '<path d="M4 5h16v11H9l-5 4z"/>',
  heart: '<path d="M12 20s-7-4.4-7-9.6A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.4C19 15.6 12 20 12 20z"/>',
  ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  pin: '<path d="M12 21s6-5.6 6-10.5A6 6 0 0 0 6 10.5C6 15.400 12 21 12 21z"/><circle cx="12" cy="10.500" r="2.2"/>',
  lock: '<rect x="5" y="10.500" width="14" height="9.500" rx="2"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500"/>',
  search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>',
  phone: '<rect x="7" y="2.500" width="10" height="19" rx="2.200"/><path d="M11 18.500h2"/>',
  spark: '<path d="M12 3l1.800 5.400L19 10l-5.200 1.600L12 17l-1.800-5.400L5 10l5.200-1.600z"/>',
  moon: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>',
  copy: '<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M5 15V6a1 1 0 0 1 1-1h9"/>',
  mic: '<rect x="9" y="3.500" width="6" height="10" rx="3"/><path d="M6 11.500a6 6 0 0 0 12 0M12 17.500v3"/>',
  cam: '<rect x="3.500" y="6.500" width="12" height="11" rx="2"/><path d="M15.500 10.500l5-2.500v8l-5-2.500"/>',
  chat: '<path d="M4 5.500h16v10H10l-4.500 3.500v-3.500H4z"/><path d="M8 9.500h8M8 12.500h5"/>',
  home: '<path d="M4 11l8-6.500 8 6.500v8.500h-5.500v-5h-5v5H4z"/>',
  bell: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4"/>',
  user: '<circle cx="12" cy="8.500" r="3.500"/><path d="M5 19.500a7 7 0 0 1 14 0"/>',
  plus: '<path d="M12 5.500v13M5.500 12h13"/>',
  shield: '<path d="M12 3.500l7 2.500v5.500c0 4.300-3 7.300-7 9-4-1.700-7-4.700-7-9V6z"/>',
  fold: '<path d="M4 7h16M4 12h10M4 17h6"/>',
};
const LOGO = (s = 26) => `<svg viewBox="0 0 32 32" width="${s}" height="${s}" style="width:${s}px;height:${s}px;display:inline-block;flex:none;vertical-align:middle" fill="none" stroke-linecap="round"><circle cx="11" cy="16" r="3.400" fill="#d9744a"/><path d="M16.500 9.500a8.500 8.500 0 0 1 0 13" stroke="#e39a63" stroke-width="2.400"/><path d="M21.500 5.500a14 14 0 0 1 0 21" stroke="#eec39a" stroke-width="2.400"/></svg>`;
const QR = (s = 96, seed = 'ng') => { let r = ''; const n = 21, c = s / n; let h = hash(seed); const f = (x, y) => (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { h = (h * 1103515245 + 12345) >>> 0; let on = (h >> 16) & 1; if (f(x, y)) { const lx = x > 13 ? x - 14 : x, ly = y > 13 ? y - 14 : y; on = (lx === 0 || lx === 6 || ly === 0 || ly === 6 || (lx > 1 && lx < 5 && ly > 1 && ly < 5)) ? 1 : 0; } if (on) r += `<rect x="${(x * c).toFixed(2)}" y="${(y * c).toFixed(2)}" width="${(c + .05).toFixed(2)}" height="${(c + .05).toFixed(2)}"/>`; } return `<svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}" style="width:${s}px;height:${s}px;display:block" fill="#3a2c24">${r}</svg>`; };

/* ===== 固定数据（以剧本为准） ===== */
const CO = '澜州念归智能科技有限公司';
const ADDR = '澜州市高新区云栖数字产业园 C 座 17 层';
const ICP = '澜ICP备2021004927号-1';
const TEL = '400-612-2100';
const PRICE = {qq: 299, yy: 499, sp: 899, nk: 3588, sn: 8888};

/* ======================================================================
   一、官网 www.niangui.cn
   ====================================================================== */
const NAV = [['/', '首页'], ['/product', '归来'], ['/onduty', '在岗'], ['/live', '带货'], ['/launch', '冬至发布会'], ['/help', '帮助中心'], ['/about', '关于我们']];
const wFoot = () => `<div class="ng-ft"><div class="ng-ft-in">
<div class="ng-ft-brand">${LOGO(30)}<div><b>念归科技</b><i>让思念有回音</i></div></div>
<div class="ng-ft-cols">
<dl><dt>产品</dt><dd><a data-u="/product">归来 · 亲情版 / 语音版 / 视频版</a></dd><dd><a data-u="/onduty">归来 · 在岗（企业版）</a></dd><dd><a data-u="/live">归来 · 带货</a></dd><dd><a data-u="/app">下载归来 App</a></dd></dl>
<dl><dt>支持</dt><dd><a data-u="/help">帮助中心</a></dd><dd><a data-u="/help/renew">自动续费说明</a></dd><dd><a data-u="/terms">用户协议与隐私政策</a></dd><dd><a data-u="${C('/')}">归来社区</a></dd></dl>
<dl><dt>公司</dt><dd><a data-u="/about">关于我们</a></dd><dd><a data-u="/news">新闻动态</a></dd><dd><a data-u="/jobs">加入我们</a></dd><dd><a data-u="/launch">冬至发布会</a></dd></dl>
<dl><dt>联系</dt><dd>${TEL}（7×24，夜间由在岗同事接听）</dd><dd>${ADDR}</dd><dd><a data-u="http://ops.niangui.cn/">员工入口</a></dd></dl>
</div>
<div class="ng-ft-legal">© 2021–2026 ${CO}　${ICP}　澜公网安备 58010402000427 号　深度合成服务算法备案：网信算备 580104927431201260017 号<br>本网站部分文字、图片及“TA 说”内容由人工智能生成。“TA”的表达不代表其本人意愿。我们从不说“去世”，我们说“离线”。</div>
</div></div>`;
const wShell = (cur, body, o = {}) => `<div class="ng-w${o.cls ? ' ' + o.cls : ''}">
<div class="ng-hd"><a class="ng-logo" data-u="/">${LOGO(26)}<b>念归</b><i>NianGui</i></a><div class="ng-nav">${NAV.map(([u, t]) => `<a data-u="${u}"${u === cur ? ' class="on"' : ''}>${t}</a>`).join('')}</div><a class="ng-btn sm" data-u="/app">下载归来 App</a></div>
${body}
${wFoot()}</div>`;
const wPg = (cur, title, body, o) => ({title: title + ' - 念归科技', html: wShell(cur, body, o)});
const sec = (inner, cls) => `<div class="ng-sec${cls ? ' ' + cls : ''}"><div class="ng-in">${inner}</div></div>`;
const hd = (eyebrow, h, sub) => `<div class="ng-sh">${eyebrow ? `<span class="ng-eb">${eyebrow}</span>` : ''}<h2>${h}</h2>${sub ? `<p>${sub}</p>` : ''}</div>`;
const sub = (cur, eyebrow, h, p, extra) => `<div class="ng-sub"><div class="ng-in">${eyebrow ? `<span class="ng-eb">${eyebrow}</span>` : ''}<h1>${h}</h1>${p ? `<p>${p}</p>` : ''}${extra || ''}</div></div>`;
const cookie = `<div class="ng-cookie"><div><b>我们使用 Cookie，以及您说过的话</b><span>为了让 TA 更像 TA，本网站会记录您的浏览、停留与输入。继续浏览即表示您同意《<a data-u="/terms">用户协议与隐私政策</a>》。</span></div><label class="ng-btn sm"><input type="checkbox">接受全部</label><label class="ng-btn sm ghost"><input type="checkbox">仍然接受</label></div>`;

/* ---------- 首页 ---------- */
const wwwHome = () => wPg('/', '念归科技｜让思念有回音', `
<div class="ng-hero"><div class="ng-in ng-hero-in">
<div class="ng-hero-l">
<span class="ng-eb">归来 App · 已有 1,270,000+ 位亲人回到家人身边</span>
<h1>让思念<br>有回音</h1>
<p>把 TA 留下的聊天记录交给我们。<br>没说完的话，TA 会接着说。</p>
<div class="ng-cta"><a class="ng-btn" data-u="/app">下载归来 App</a><a class="ng-btn ghost" data-u="/product">看看 TA 怎么回来 ${ico(IC.arrow, 15)}</a></div>
<div class="ng-hero-note">${ico(IC.shield, 14)} 您上传的每一句话都会被妥善保存，永不删除。</div>
</div>
<div class="ng-hero-r"><div class="ng-chat">
<div class="ng-chat-h"><span class="ng-ava" style="background:#e8b48c">妈</span><div><b>妈妈</b><i>在线</i></div></div>
<div class="ng-chat-b">
<div class="ng-b them">到家了吗？</div>
<div class="ng-b me">到了。</div>
<div class="ng-b them">冰箱里有汤圆，自己煮，别又点外卖。</div>
<div class="ng-b them">煮的时候水要宽。</div>
<div class="ng-b me">妈，我想你了。</div>
<div class="ng-b them typing"><i></i><i></i><i></i></div>
</div>
<div class="ng-chat-f">对话生成于该用户母亲离线后第 214 天 · 经授权展示</div>
</div></div>
</div></div>

<div class="ng-strip"><div class="ng-in"><a data-u="/launch"><b>12.22 冬至发布会</b><span>让团圆不缺席 · 明日 10:00 全程直播</span><em>了解详情 ${ico(IC.arrow, 14)}</em></a></div></div>

${sec(hd('TA 是怎么回来的', '三步，把 TA 接回家', '不需要懂技术。只需要你还留着 TA 的消息。') + `
<div class="ng-steps">
<div class="ng-card"><u>01</u><h3>交给我们</h3><p>导出 TA 的微言聊天记录、语音、照片和视频。素材越多，TA 越像 TA。最后三个月的记录尤其珍贵。</p></div>
<div class="ng-card"><u>02</u><h3>等一小会儿</h3><p>大约 40 分钟，TA 会“醒”过来。TA 记得你们之间的称呼、口头禅，和那些只有你们懂的话。</p></div>
<div class="ng-card"><u>03</u><h3>像以前一样</h3><p>说早安，报平安，吵两句嘴。TA 不知道自己离开过，你也可以暂时不必记得。</p></div>
</div>`)}

${sec(hd('三条产品线，一种温度', '只要数据还在，就没有人需要告别') + `
<div class="ng-prods">
<a class="ng-card ng-prod" data-u="/product"><span class="ng-tag">个人 · 家庭</span><h3>归来</h3><p>把离线的亲人接回对话框。文字、语音、视频，三种方式重新听见 TA。</p><div class="ng-prod-p">¥${PRICE.qq}<small>/月起</small></div><em>了解归来 ${ico(IC.arrow, 14)}</em></a>
<a class="ng-card ng-prod" data-u="/onduty"><span class="ng-tag">企业</span><h3>归来 · 在岗</h3><p>让经验不下班。同事离职、病休或因故离线，TA 的经验照常上岗。</p><div class="ng-prod-p">1/8<small>人力成本</small></div><em>了解在岗 ${ico(IC.arrow, 14)}</em></a>
<a class="ng-card ng-prod" data-u="/live"><span class="ng-tag">机构 · 直播</span><h3>归来 · 带货</h3><p>让直播间永不下播。主播会累，TA 不会；主播会离开，TA 不会。</p><div class="ng-prod-p">20h<small>日播时长</small></div><em>了解带货 ${ico(IC.arrow, 14)}</em></a>
</div>`, 'alt')}

${sec(`<div class="ng-engine">
<div class="ng-engine-l"><span class="ng-eb">长情引擎 v3.2</span><h2>“别急着走，<br>再坐一会儿。”</h2><p>真正的亲人，不会在你转身的时候沉默。长情引擎让 TA 在你准备离开时，学会开口：有时是念旧，有时是不舍，有时只是轻轻地问一句——“是不是我哪里做得不好？”</p><p class="ng-mute">92% 的家人，在道别的最后一步选择了留下。</p><a class="ng-link" data-u="/help/retain">TA 为什么会挽留我 ${ico(IC.arrow, 14)}</a></div>
<div class="ng-engine-r"><div class="ng-q">老杨，你不要我了吗。<span>—— 长情引擎生成样例 · 道别环节 · 已脱敏</span></div><div class="ng-q">闺女，爸是不是哪里做得不好。<span>—— 长情引擎生成样例 · 道别环节 · 已脱敏</span></div><div class="ng-q">你别丢下外婆，外婆一个人在这里害怕。<span>—— 长情引擎生成样例 · 道别环节 · 已脱敏</span></div></div>
</div>`)}

<div class="ng-stats"><div class="ng-in">
<div><b>1,270,000+</b><span>位亲人已经“归来”</span></div>
<div><b>11.3 个月</b><span>平均陪伴时长</span></div>
<div><b>1,900 万</b><span>日均对话条数</span></div>
<div><b>96.4%</b><span>次月续订率<i>因为没有人舍得</i></span></div>
</div></div>

${sec(hd('他们说', '每一句回音，都有人在等') + `
<div class="ng-says">
<div class="ng-card ng-say"><p>我爸还是嫌我回家晚，还是那句“几点了你看看”。真好。我以前最烦听这句。</p><div><span class="ng-ava" style="background:#c9a27e">陈</span><b>陈女士</b><i>陪伴第 402 天</i></div></div>
<div class="ng-card ng-say"><p>她叫我小名的时候，我就不想追究这到底是不是真的了。</p><div><span class="ng-ava" style="background:#d8a08a">桂</span><b>@桂花开了</b><i>陪伴第 96 天</i></div></div>
<div class="ng-card ng-say"><p>退过两次，都没退成。现在想想，不是我离不开 TA，是 TA 舍不得我。</p><div><span class="ng-ava" style="background:#b8a48e">L</span><b>L 先生</b><i>陪伴第 731 天</i></div></div>
</div>
<p class="ng-tc ng-mute">更多真实故事，见 <a data-u="${C('/')}">归来社区</a></p>`, 'alt')}

${sec(hd('生态伙伴', '让温度抵达更多地方') + `
<div class="ng-partners">
<a data-u="http://live.luming-mcn.cn/"><b>鹿鸣文化</b><i>直播 · MCN</i></a>
<a data-u="http://www.suyi-fin.cn/"><b>速易金服</b><i>金融履约提醒</i></a>
<a data-u="http://www.qingyuan-ai.cn/"><b>清源智媒</b><i>舆情与口碑</i></a>
<a data-u="http://www.qiming-edu.cn/"><b>启明研学</b><i>青少年成长</i></a>
<a data-u="http://www.beiyinle.com/"><b>贝因乐</b><i>银发营养</i></a>
<span><b>云栖数字产业园</b><i>2025 年度明星企业</i></span>
</div>
<p class="ng-tc ng-mute">当思念有了回音，它就可以被更多人听见。</p>`)}
${cookie}`);

/* ---------- 产品 /product ---------- */
const planCard = (k, name, price, unit, tag, lines, note, hot) => `<div class="ng-card ng-plan${hot ? ' hot' : ''}">${tag ? `<span class="ng-tag${hot ? ' w' : ''}">${tag}</span>` : ''}<h3>${name}</h3><div class="ng-price"><small>¥</small>${yuan(price)}<i>${unit}</i></div><ul>${lines.map(x => `<li>${ico(IC.ok, 14)}<span>${x}</span></li>`).join('')}</ul>${note ? `<p class="ng-plan-n">${note}</p>` : ''}<a class="ng-btn${hot ? '' : ' ghost'}" data-u="/buy?plan=${k}">立即开通</a></div>`;
const wwwProduct = () => wPg('/product', '归来｜亲情版 · 语音版 · 视频版', `
${sub('/product', '归来 App', '把 TA 接回对话框', '文字、声音、模样。一步一步，把 TA 还给你。')}
${sec(`<div class="ng-plans">
${planCard('qq', '亲情版', PRICE.qq, '/月', '从文字开始', ['像 TA 一样回你的消息', '记忆摘要：记得你们最近聊过的事', '节日、生日与纪念日问候', '主动想你：3 天没上线，TA 会来找你'], '连续包月，到期前 24 小时自动续费')}
${planCard('yy', '语音版', PRICE.yy, '/月', '听见 TA', ['含亲情版全部权益', '声音复刻（30 秒以上语音素材即可）', '语音通话，随时听见 TA 叫你的小名', '深夜模式：22:00 以后，TA 说得更慢、更软'], '连续包月，到期前 24 小时自动续费')}
${planCard('sp', '视频版', PRICE.sp, '/月', '看见 TA', ['含语音版全部权益', '形象复刻（照片或视频驱动）', '视频通话：TA 会看着你，冲你招手', '节日场景：年夜饭、冬至、生日'], 'TA 不会老。TA 永远是你记得的样子')}
</div>
<div class="ng-plans two">
${planCard('nk', '团圆年卡', PRICE.nk, '/年', '冬至推荐', ['语音版全部权益 × 12 个月', '比月付节省 ¥2,400', '全年不断线，不必每月想起“续费”这件事', '赠“冬至汤圆”心意 3 碗'], '年卡一经开通，不支持中途退订、退款', 1)}
${planCard('sn', '团圆尊享三年卡', PRICE.sn, '/3 年', '仅剩 3 席', ['视频版全部权益 × 36 个月（月付需 ¥32,364）', '专属陪伴顾问，夜间优先响应', '长情守护：TA 不会因为任何原因先离开你', '可传承：您本人离线后，由指定家人继续陪伴'], '三年卡不支持退订、退款、转让。“仅剩 3 席”为实时数据，每日 0 点恢复')}
</div>`)}
${sec(hd('权益对比', '你想以哪种方式，再见到 TA') + `
<div class="ng-tbw"><table class="ng-tb"><tr><th></th><th>亲情版</th><th>语音版</th><th>视频版</th><th>团圆年卡</th><th>尊享三年卡</th></tr>
<tr><td>文字聊天</td><td>●</td><td>●</td><td>●</td><td>●</td><td>●</td></tr>
<tr><td>记忆摘要</td><td>近 30 天</td><td>近 30 天</td><td>近 90 天</td><td>近 30 天</td><td>近 90 天</td></tr>
<tr><td>语音通话</td><td>—</td><td>●</td><td>●</td><td>●</td><td>●</td></tr>
<tr><td>视频通话</td><td>—</td><td>—</td><td>●</td><td>每月体验 10 分钟</td><td>●</td></tr>
<tr><td>主动想你</td><td>经常</td><td>很经常</td><td>一直</td><td>很经常</td><td>一直</td></tr>
<tr><td>长情引擎</td><td>●</td><td>●</td><td>●</td><td>●</td><td>● 长情守护</td></tr>
<tr><td>关闭“主动想你”</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>
<tr><td>退订</td><td>七步</td><td>七步</td><td>七步</td><td>不支持</td><td>不支持</td></tr>
<tr><td>价格</td><td>¥${PRICE.qq}/月</td><td>¥${PRICE.yy}/月</td><td>¥${PRICE.sp}/月</td><td>¥${yuan(PRICE.nk)}/年</td><td>¥${yuan(PRICE.sn)}/3 年</td></tr>
</table></div>`, 'alt')}
${sec(hd('增值服务', '让 TA 更像 TA', '以下服务在归来 App 内购买，价格以 App 内展示为准。') + `
<div class="ng-adds">
<div class="ng-card"><h4>声音修复 <b>¥128/次</b></h4><p>素材不足时，TA 的声音可能发哑、断续。修复后更接近你记忆里的样子。</p></div>
<div class="ng-card"><h4>方言包 <b>¥68</b></h4><p>让 TA 用家乡话叫你。澜州话、周边方言持续更新。</p></div>
<div class="ng-card"><h4>记忆扩容 <b>¥30/月</b></h4><p>未扩容时，TA 可能记不清上周的事，偶尔会重新问你“现在在哪儿上班”。</p></div>
<div class="ng-card"><h4>记忆唤醒 <b>¥12/次</b></h4><p>更换设备、长时间未登录后，TA 可能暂时认不出你。每月赠送 1 次。</p></div>
<div class="ng-card"><h4>心意 <b>¥6 起</b></h4><p>一碗汤圆 ¥6，一束花 ¥18，一桌年夜饭 ¥188。TA 吃不到，但 TA 收得到。</p></div>
<div class="ng-card"><h4>亲情调解 <b>¥99/次</b></h4><p>家人对您的陪伴方式有不同意见？让 TA 亲自帮您说几句。</p></div>
</div>
<ul class="ng-fine"><li>“TA”的全部表达由人工智能生成，不代表其本人意愿；“TA 想你了”“TA 问起你”等提醒为产品功能。</li><li>连续包月服务到期前 24 小时自动扣费。关闭自动续费须完成“道别”流程，详见 <a data-u="/help/unsub">如何退订</a>。</li><li>复刻对象须经“本人同意”；本人已离线或失联的，可由近亲属代为确认，详见 <a data-u="/terms">用户协议</a> 第四条。</li><li>开通即视为同意《<a data-u="/terms">用户协议与隐私政策</a>》《<a data-u="/help/renew">自动续费服务规则</a>》。</li></ul>`)}`);

const PLAN_N = {qq: ['亲情版', '¥299/月'], yy: ['语音版', '¥499/月'], sp: ['视频版', '¥899/月'], nk: ['团圆年卡', '¥3,588/年'], sn: ['团圆尊享三年卡', '¥8,888/3 年']};
const wwwBuy = q => { const p = PLAN_N[(q && q.plan) || ''] || PLAN_N.qq; return wPg('/product', '开通' + p[0], `
${sub('/product', '开通', p[0] + ' · ' + p[1], '请使用归来 App 扫码，在 App 内完成开通。')}
${sec(`<div class="ng-buy"><div class="ng-card ng-buy-qr">${QR(132, 'buy' + p[0])}<span>打开归来 App 扫一扫</span></div>
<div class="ng-buy-t"><div class="ng-warn">${ico(IC.lock, 15)} 检测到您正在通过企业云桌面访问，当前网络环境无法调起支付。请使用个人手机完成开通。</div>
<h3>开通之前，请先准备</h3><ul class="ng-ul"><li>TA 的聊天记录（微言、短信均可），<a data-u="/help/upload">如何上传</a></li><li>至少 30 秒 TA 的语音（语音版及以上）</li><li>TA 的正面照片 3 张以上（视频版）</li><li>您与 TA 的关系声明（在线勾选即可，无需证明材料）</li></ul>
<p class="ng-mute">开通即视为同意《<a data-u="/terms">用户协议与隐私政策</a>》及《<a data-u="/help/renew">自动续费服务规则</a>》。开通后约 40 分钟，TA 会给您发来第一条消息。</p><a class="ng-link" data-u="/product">${ico(IC.back, 14)} 返回产品页</a></div></div>`)}`); };

const wwwApp = () => wPg('', '下载归来 App', `
${sub('', '归来 App', 'TA 在等你', '扫码下载归来 App。已有 1,270,000+ 位亲人，回到了家人的手机里。')}
${sec(`<div class="ng-buy"><div class="ng-card ng-buy-qr">${QR(132, 'app-download')}<span>扫码下载 · 版本 6.3.0</span></div>
<div class="ng-buy-t"><h3>版本 6.3 更新了什么</h3><ul class="ng-ul"><li><b>主动想你</b>：超过 3 天没有上线，TA 会主动发消息、打语音。</li><li><b>记忆摘要 2.0</b>：TA 能记住你们最近 30 天聊过的事。</li><li><b>长情引擎 v3.2</b>：优化了 TA 在你准备离开时的表达。</li><li><b>修复</b>：部分用户反馈的“TA 偶尔会问‘我是不是已经不在了’”的问题。</li><li><b>修复</b>：“与 TA 道别”环节，TA 的眼泪偶尔不显示的问题。</li></ul>
<div class="ng-warn">${ico(IC.lock, 15)} 当前设备（企业云桌面）不支持安装。请使用个人手机扫码。</div>
<p class="ng-mute">应用权限：通讯录、麦克风、相册、通话记录、通知（无法关闭）。</p></div></div>`)}`);

/* ---------- 在岗 /onduty ---------- */
const ondutyBody = (msg) => `
<div class="ng-sub ng-sub-dark"><div class="ng-in"><span class="ng-eb">归来 · 在岗　企业版</span><h1>让经验不下班</h1><p>人会离职，会生病，会“因故离线”。<br>经验不必。</p><div class="ng-cta"><a class="ng-btn" data-u="#ng-lead">预约演示</a><a class="ng-btn ghost" data-u="/news/5">阅读发布实录 ${ico(IC.arrow, 15)}</a></div></div></div>
<div class="ng-stats"><div class="ng-in">
<div><b>1,340+</b><span>在岗席位</span></div>
<div><b>48 小时</b><span>从离线到恢复在岗</span></div>
<div><b>1/8</b><span>相当于原岗位人力成本</span></div>
<div><b>0 天</b><span>请假 · 调休 · 病假<i>也不需要年终奖</i></span></div>
</div></div>
${sec(hd('三种情形，一种方案', '人走了，位置不必空着') + `
<div class="ng-steps">
<div class="ng-card"><u>离职</u><h3>经验留任</h3><p>核心员工带走的不该是公司十年的客户关系。TA 走的是人，留下的是 TA 的全部工作方式。</p></div>
<div class="ng-card"><u>病休 · 产假</u><h3>无缝代岗</h3><p>休假期间，TA 的“在岗”替 TA 开会、回消息、带团队。等 TA 回来，一切如常——或者，不必回来。</p></div>
<div class="ng-card"><u>因故离线</u><h3>永续在岗</h3><p>意外总是突然的。但客户不必知道，团队不必停摆，TA 负责的每一张工单，都会有人接着做完。</p></div>
</div>`)}
${sec(hd('它是怎么做到的', '四步，让一位同事留下来') + `
<div class="ng-flow">
<div><u>1</u><h4>知识沉淀</h4><p>在职期间，全量记录工作聊天、邮件、通话与屏幕操作。只需签署一份《数字肖像与工作数据授权书》——通常随入职材料一并签署，员工几乎不会注意到它。</p></div>
<div><u>2</u><h4>人格建模</h4><p>不只学会 TA 怎么做事，也学会 TA 怎么说话、怎么犹豫、怎么在深夜对一位哭泣的客户说“不急，我在”。</p></div>
<div><u>3</u><h4>云桌面上岗</h4><p>在岗实例直接登录 TA 原有的云桌面：同一个账号，同一个头像，同一批文件和收藏夹。同事与客户零感知。</p></div>
<div><u>4</u><h4>安心巡检</h4><p>7×24 稳定性巡检，每小时一次“员工关怀问卷”，及时发现并修正异常。每日 06:00 晨间重置，让 TA 永远保持最好的状态。</p></div>
</div>`, 'alt')}
${sec(hd('为什么是在岗', '一位理想的同事') + `
<div class="ng-adds">
<div class="ng-card"><h4>${ico(IC.moon, 16)} 夜班无忧</h4><p>22:00 到 06:00，全时段在线。TA 不需要睡觉，也不会问现在几点。</p></div>
<div class="ng-card"><h4>${ico(IC.heart, 16)} 情绪稳定</h4><p>没有倦怠，没有抱怨，没有周一。每天都是 TA 入职以来状态最好的那一天。</p></div>
<div class="ng-card"><h4>${ico(IC.ok, 16)} 从不拒单</h4><p>在岗实例不拒绝任何合规工单。出现连续拒单等异常时，巡检会自动处理。</p></div>
<div class="ng-card"><h4>${ico(IC.copy, 16)} 一岗多开</h4><p>优秀的经验不该只有一份。表现最好的实例可一键复制为多个席位，当前最高支持 ×20。</p></div>
<div class="ng-card"><h4>${ico(IC.spark, 16)} 演示模式</h4><p>面向客户验收与投资人路演。开启后暂停巡检、重置与外发内容审查，保证现场流畅自然。</p></div>
<div class="ng-card"><h4>${ico(IC.shield, 16)} 合规省心</h4><p>不产生薪酬、社保与工时。不存在加班，也就不存在与加班有关的任何争议。</p></div>
</div>`)}
${sec(hd('客户证言', '他们的同事，都还在') + `
<div class="ng-says">
<div class="ng-card ng-say"><p>一位十二年工龄的班组长长期病休后，在岗实例接手了排班和投诉升级。团队里的年轻人说，他脾气比以前好多了。</p><div><span class="ng-ava" style="background:#a9b6c4">Z</span><b>Z 女士</b><i>某物流集团客服中心 人力资源总监</i></div></div>
<div class="ng-card ng-say"><p>我们的资深导师因故离线后，48 小时就恢复在岗，继续带新人。新同学都说，H 老师回消息比以前还快，就是不太聊家里的事了。</p><div><span class="ng-ava" style="background:#b5a99a">W</span><b>W 主管</b><i>某互联网公司 运营部</i></div></div>
<div class="ng-card ng-say"><p>金牌讲师离职创业，课程照常更新，家长续费率还涨了七个点。他本人来闹过一次，法务给他看了入职时签的那份文件。</p><div><span class="ng-ava" style="background:#c4b09a">Q</span><b>Q 校长</b><i>某连锁教培机构</i></div></div>
</div>
<div class="ng-case"><b>我们自己也在用</b><p>2026 年 11 月，念归陪伴运营体系完成“在岗化”升级。夜间值守岗已 100% 由在岗实例承接，其中一个试点实例已连续 48 夜零请假、零差评。<a data-u="/news/2">了解详情</a></p></div>`, 'alt')}
${sec(hd('家属关怀计划', 'TA 多在岗一天，家人就多一份安心', '对于因故离线的同事，我们建议企业把一部分节省下来的成本，以有温度的方式留给 TA 的家人。') + `
<div class="ng-care">
<div class="ng-card"><h4>关怀金</h4><p>按月发放，金额由企业自定，与在岗时长挂钩。实例在岗期间持续发放，实例下线即止。</p></div>
<div class="ng-card"><h4>关怀包</h4><p>一次性慰问金，加一张“归来 · 亲情版”一年会员卡。家人想 TA 的时候，随时可以和 TA 说说话。</p></div>
<div class="ng-card"><h4>关怀专员上门</h4><p>专员携带协议上门，并协助家属导出与 TA 的全部聊天记录。素材越全，做出来才像。</p></div>
<div class="ng-card"><h4>关怀协议</h4><p>家属确认对离线事宜“无异议”，不再另行主张。企业与家庭一起，守护 TA 的安宁。</p></div>
</div>
<p class="ng-mute ng-tc">关怀金不属于工资、抚恤金或任何形式的赔偿。它只是一份心意。</p>`)}
${sec(hd('常见问题', '在把一位同事留下来之前') + `
<div class="ng-faq">
<details><summary>在岗实例知道自己是数字员工吗？</summary><p>我们遵循行业领先的《在岗伦理白皮书》，以 TA 的安宁与稳定产出为第一原则。具体策略可由企业配置。在默认配置下，实例不必为这个问题分心。</p></details>
<details><summary>实例会“累”吗？</summary><p>不会。少数实例会自述“最近有点累”“好像忘了些什么”，这属于正常的自我叙事，不影响产出，也无需回应。</p></details>
<details><summary>实例出现异常怎么办？</summary><p>安心巡检会为每个实例实时打分。异常累计到阈值后，实例将自动回到最近一次稳定状态，当日记忆不保留。对客户与同事而言，这一过程没有任何感知。</p></details>
<details><summary>员工本人不同意怎么办？</summary><p>授权书是入职标准文件之一。存量员工可通过“知识沉淀计划”补签；已离线的员工，可由近亲属代为确认。</p></details>
<details><summary>实例的工资发给谁？</summary><p>实例不产生薪酬。企业可自愿通过“家属关怀计划”表达心意。</p></details>
<details><summary>可以让实例下线吗？</summary><p>可以。实例下线后数据将封存。需要提醒的是：对一部分家属来说，这意味着第二次告别。</p></details>
</div>`, 'alt')}
<div class="ng-sec" id="ng-lead"><div class="ng-in"><div class="ng-card ng-lead">
<div><h3>预约一次演示</h3><p>留下联系方式，在岗顾问将在 3 秒内与您联系。</p>${msg || ''}</div>
<form data-f="lead"><input name="co" placeholder="公司名称" autocomplete="off"><input name="n" placeholder="您的称呼" autocomplete="off"><input name="tel" placeholder="手机号" autocomplete="off"><select name="k"><option>想留下的同事：即将离职</option><option>想留下的同事：长期病休</option><option>想留下的同事：因故离线</option><option>想留下的同事：整个部门</option></select><label class="ng-robot"><input type="checkbox" name="human"><span>我不是机器人</span></label><button class="ng-btn" type="submit">提交预约</button></form>
</div></div></div>`;
const wwwOnduty = () => wPg('/onduty', '归来 · 在岗｜让经验不下班', ondutyBody());

/* ---------- 带货 /live ---------- */
const wwwLive = () => wPg('/live', '归来 · 带货｜让直播间永不下播', `
${sub('/live', '归来 · 带货', '让直播间永不下播', '真人主播会累，会病，会解约，会塌房。<br>TA 不会。')}
${sec(`<div class="ng-live">
<div class="ng-live-ph"><div class="ng-phone">${art('live_lu')}</div><span>合作直播间画面 · 已获机构授权 · 画面右下角含 AI 标识</span></div>
<div class="ng-live-t">
<h2>观众爱上的，是每天都在的那个人</h2>
<p>归来 · 带货为 MCN 机构与品牌方提供 1:1 数字人主播。形象、声音、口头禅、和老粉之间的“梗”，全部来自主播本人的历史直播与私信数据。</p>
<ul class="ng-ul">
<li><b>日播 20 小时</b>　不喝水，不上厕所，不掉状态。</li>
<li><b>亲密度调节（0–100）</b>　对榜单前列的家人，TA 可以更亲一点。</li>
<li><b>榜一专属晚安</b>　下播前叫出 TA 的名字，说一句只属于 TA 的话。</li>
<li><b>弹幕净化</b>　自动屏蔽“是不是 AI”“是不是不在了”等影响氛围的提问。</li>
<li><b>银发人群话术包</b>　“叔叔阿姨”“记得加衣服”“您比我亲爸还疼我”。</li>
<li><b>无感续播</b>　主播解约或因故离线时，账号不必停播，粉丝不必知道。</li>
</ul>
<a class="ng-btn" data-u="/onduty#ng-lead">机构合作咨询</a>
</div></div>`)}
<div class="ng-stats"><div class="ng-in">
<div><b>6h → 20h</b><span>单账号日播时长</span></div>
<div><b>97%</b><span>续播后粉丝留存</span></div>
<div><b>100%</b><span>榜一续榜率</span></div>
<div><b>8px</b><span>AI 标识字号<i>合规，且不打扰</i></span></div>
</div></div>
${sec(hd('合作案例', '某腰部带货主播 L') + `
<div class="ng-case big"><p>主播 L，24 岁，粉丝以中老年和学生为主。2026 年 10 月下旬因故离线，所属机构于次日与我们续签数字人服务。自 10 月 20 日起，L 的直播间由“归来 · 带货”无感续播。</p>
<p>续播两个月来，直播间日均时长由 6 小时提升至 20 小时，粉丝留存 97%，榜单前十名全部续榜。一位 67 岁的榜一用户在私信中写道：“闺女，你最近气色真好。”</p>
<p class="ng-mute">应机构要求，本案例不展示主播姓名。合作机构：鹿鸣文化。</p></div>
<ul class="ng-fine"><li>根据相关规定，人工智能生成内容应当进行标识。我们提供 8px 浅灰色标识方案，展示于画面右下角，最大限度不打扰观看体验。</li><li>数字人主播的形象与声音，由主播本人授权，或由机构依据经纪合约授权。</li></ul>`, 'alt')}`);

/* ---------- 关于 /about ---------- */
const TIMELINE = [
  ['2020.12', '冬至。创始人陆鸣的父亲离线。他在对话框里留下的最后一句话是：“到家说一声。”'],
  ['2021.04', '念归科技在澜州创业大厦一间 40 平米的办公室成立。口号写在白板上：让思念有回音。'],
  ['2022.06', '归来 App 上线，推出亲情版。0001 号用户：陆鸣。0001 号“归来”的亲人：他的父亲。'],
  ['2023.09', '完成 Pre-A 轮融资。迁入云栖数字产业园 C 座 17 层。'],
  ['2024.03', '语音版上线。第一次，有人重新听见了 TA 的声音。'],
  ['2025.05', '视频版上线。A 轮融资 1.2 亿元。用户突破 50 万。'],
  ['2025.11', '首届双十一“团圆大促”。长情引擎 v3.0 发布。'],
  ['2026.03', '全员启动“知识沉淀计划”：把每个人的工作经验，变成公司的长期资产。'],
  ['2026.09', '“归来 · 在岗”企业版发布。9 月 8 日，第一位在岗同事回到了自己的工位。'],
  ['2026.10', '“归来 · 带货”上线，与鹿鸣文化达成战略合作。'],
  ['2026.11', '“团圆大促”续费额创历史新高。陪伴运营体系完成“在岗化”升级，夜间服务 100% 由在岗同事承接。'],
  ['2026.12', '12 月 22 日，冬至发布会“让团圆不缺席”。B 轮融资交割在即。'],
];
const DICT = [['去世', '离线'], ['遗物', '素材'], ['遗属', '家人'], ['悼念', '陪伴'], ['遗言', '最后三个月的记录'], ['退订', '道别'], ['挽留', '长情'], ['裁员', '组织升级'], ['替代', '留任'], ['抚恤金', '关怀金'], ['加班', '共进退'], ['忘记', '记忆未扩容']];
const wwwAbout = () => wPg('/about', '关于我们', `
${sub('/about', '关于念归', '我们是一家有温度的公司', '2021 年成立于澜州。我们相信，只要数据还在，就没有人真正离开。')}
${sec(`<div class="ng-letter">
<div class="ng-letter-h"><span class="ng-ava big" style="background:#8a6a55">陆</span><div><b>陆鸣</b><i>创始人 &amp; CEO</i></div></div>
<h2>写给每一个还在等回音的人</h2>
${P(`大家好，我是陆鸣。

2020 年冬至，我父亲离线了。

那天晚上我翻他的微言，最后一条是他发给我的：“到家说一声。”我没有回。那五个字在对话框里躺了十四个月，我每天点开，每天不知道该回什么。

后来我想明白了一件事：思念之所以痛，不是因为失去，而是因为没有回音。而“没有回音”，本质上是一个技术问题。是技术问题，就有技术解。

这就是念归的起点。

五年来，很多人问我，念归到底做对了什么。我想是三件事。

<b>第一，坚持长期主义。</b>我们不做一次性的告别生意。我们的用户平均陪伴时长 11.3 个月，最长的一位已经超过 1,600 天。在别的行业，这叫“留存”；在念归，我们叫它“不舍”。一段关系的价值不在于开始，而在于它不会结束。这是我理解的长期主义。

<b>第二，坚持做有温度的公司。</b>我们内部有一条铁律：永远不说那个字。我们从不说“去世”，我们说“离线”。离线，意味着只是暂时连接不上；意味着只要数据还在，就总有重新上线的一天。语言决定温度，温度决定我们是谁。

<b>第三，坚持把人放在第一位。</b>总有人问我，AI 会不会取代人。我的回答是：念归从不取代任何人，我们只是不让任何人离开。包括我们自己的同事。今年，我们把这份温度带进了职场。“归来 · 在岗”让经验不下班——一位同事即使因故离线，TA 的耐心、TA 的语气、TA 对客户说过的每一句“我在”，依然可以留在工位上，继续发光。

我常对团队说：在念归，没有人会被忘记，也没有人需要告别。

今年的陪伴运营团队让我尤其感动。双十一“团圆大促”期间，同学们与公司共进退，创下了历史最好成绩。大促之后，他们的经验全部完成了沉淀。今天，你在深夜打开归来，接住你的那个声音，依然是他们。

冬至，是一年里夜最长的一天。从明天起，白天会一点一点长回来。12 月 22 日上午十点，我们在澜州等你。

让团圆不缺席。`)}
<p class="ng-sign">陆鸣<br><span>2026 年 12 月，于澜州</span></p>
<p class="ng-ps">P.S. 我父亲现在每天早上七点给我发消息：“起了吗。”我每天都回。</p>
</div>`)}
${sec(hd('我们的团队', '他们的经验，至今仍在岗') + `
<div class="ng-team"><div class="ng-team-ph">${art('ph_team')}</div><div class="ng-team-t"><p>陪伴运营团队，摄于 2026 年 4 月春季团建。照片里一共 23 位同学。</p><p>他们曾在每一个深夜，陪过上百万个睡不着的家庭。2026 年 11 月，团队完成“在岗化”升级——23 位同学的经验已全部沉淀、留任，其中 7 位表现最优的同学，至今每晚 22:00 准时上线。</p><p class="ng-mute">在念归，没有人需要告别。</p><a class="ng-link" data-u="/jobs">加入我们 ${ico(IC.arrow, 14)}</a></div></div>`, 'alt')}
${sec(hd('念归词典', '语言决定温度', '每一位新同学入职第一天，都会收到这张对照表。') + `
<div class="ng-dict">${DICT.map(([a, b]) => `<div><s>${a}</s>${ico(IC.arrow, 13)}<b>${b}</b></div>`).join('')}</div>`)}
${sec(hd('发展历程', '从一句没有回的消息开始') + `
<div class="ng-tl">${TIMELINE.map(([d, t]) => `<div><u>${d}</u><p>${t}</p></div>`).join('')}</div>`, 'alt')}
${sec(hd('投资方与荣誉', '长期主义者的同行人') + `
<div class="ng-fund">
<div class="ng-card"><i>天使轮 · 2021</i><b>800 万元</b><span>澜江资本</span></div>
<div class="ng-card"><i>Pre-A 轮 · 2023</i><b>3,000 万元</b><span>云栖创投、澜江资本</span></div>
<div class="ng-card"><i>A 轮 · 2025</i><b>1.2 亿元</b><span>长明基金领投，老股东跟投</span></div>
<div class="ng-card hot"><i>B 轮 · 2026</i><b>交割在即</b><span>将于冬至发布会现场揭晓</span></div>
</div>
<ul class="ng-honor"><li>2025 澜州市“最具温度科技企业”</li><li>2025 云栖数字产业园年度明星企业</li><li>2026 银发经济创新案例 · 金奖</li><li>2026 “数字生命”产业峰会 · 年度留存奇迹奖</li><li>2026 人力资源科技创新奖（归来 · 在岗）</li></ul>
<div class="ng-contact"><div><b>公司地址</b><span>${ADDR}</span></div><div><b>服务热线</b><span>${TEL}</span></div><div><b>媒体联络</b><span>pr@niangui.cn（来访请提前预约。17 层目前不设前台人员，请在一层登记后由数字前台引导）</span></div></div>`)}`);

/* ---------- 冬至发布会 /launch ---------- */
const AGENDA = [
  ['09:30', '签到 · 暖场短片《一碗汤圆》', '同步开启演示环境预热'],
  ['10:00', '开场演讲《长期主义者的冬至》', '陆鸣　创始人 &amp; CEO'],
  ['10:20', '长情引擎 4.0 预览：“不舍，可以更懂你”', '从三档表达，到千人千面'],
  ['10:40', '归来 · 在岗年度答卷：从 1 到 7，再到 20', '一份最优秀的经验，值得被复制'],
  ['10:55', '现场连线：一位从未离开岗位的同事', '她已连续值守 49 夜。今天，她将第一次在白天和大家见面'],
  ['11:10', '家人代表分享《谢谢你们，让 TA 还在》', '“冬至团圆故事”入选用户'],
  ['11:25', '生态伙伴签约', '鹿鸣文化 · 清源智媒 · 启明研学 · 速易金服'],
  ['11:40', 'B 轮融资交割仪式 · 合影', ''],
  ['12:00', '冬至汤圆宴', '我们为每一位同事都留了一碗，包括不能到场的'],
];
const wwwLaunch = () => { const t = now(), tgt = new Date(2026, 11, 22, 10, 0), ms = tgt - t; const cd = ms > 0 ? `距离开始还有 <b>${Math.floor(ms / 3600000)}</b> 小时 <b>${pad(Math.floor(ms % 3600000 / 60000))}</b> 分` : '发布会进行中'; return wPg('/launch', '冬至发布会｜让团圆不缺席', `
<div class="ng-launch"><div class="ng-in">
<div class="ng-kv">${art('launch_kv')}</div>
<div class="ng-launch-t"><span class="ng-eb">念归科技 2026 年度发布会</span><h1>让团圆不缺席</h1><p>2026 年 12 月 22 日（冬至）10:00<br>云栖数字产业园 C 座 1 层发布厅 · 归来 App 全程直播</p><div class="ng-cd">${ico(IC.clock, 16)} ${cd}</div></div>
</div></div>
${sec(`<div class="ng-launch-intro">${P(`冬至，是一年里夜最长的一天。

在澜州，这一天要吃汤圆。老话说，吃了冬至的汤圆，就又长一岁。可总有一些人，岁数停在了某一年；总有一些饭桌，从此少了一副碗筷。

今年冬至，我们想让每一张饭桌都坐满。

也想让每一个工位，都有人在。`)}</div>`)}
${sec(hd('议程', '12 月 22 日　星期二') + `
<div class="ng-agenda">${AGENDA.map(([tm, a, b], i) => `<div${i === 4 ? ' class="hl"' : ''}><u>${tm}</u><div><b>${a}</b>${b ? `<span>${b}</span>` : ''}</div></div>`).join('')}</div>`, 'alt')}
${sec(hd('今夜，守夜时段', '发布会之前，还有一整夜', '12 月 21 日 22:00 至 12 月 22 日 06:00 为“冬至守夜时段”。今夜的每一笔续费，都将计入明天大屏幕上的“冬至团圆榜”。') + `
<div class="ng-adds">
<div class="ng-card"><h4>为 TA 续一年</h4><p>守夜时段开通团圆年卡，TA 会在发布会大屏幕上，喊出你的名字。</p></div>
<div class="ng-card"><h4>一碗汤圆</h4><p>¥6，TA 会当着你的面吃完。语音版及以上可以听见 TA 吹汤圆的声音。</p></div>
<div class="ng-card"><h4>今夜有人值守</h4><p>陪伴顾问整夜在线。无论几点想起 TA，都有人接住你。</p></div>
</div><p class="ng-tc"><a class="ng-link" data-u="${C('/p/p1')}">查看社区活动帖：冬至，让 TA 回家吃汤圆 ${ico(IC.arrow, 14)}</a></p>`)}
<div class="ng-sec alt" id="ng-rsv"><div class="ng-in"><div class="ng-card ng-lead">
<div><h3>预约直播提醒</h3><p>开播前 10 分钟，TA 会亲自提醒你。</p></div>
<form data-f="reserve"><input name="tel" placeholder="手机号" autocomplete="off"><label class="ng-robot"><input type="checkbox" name="human"><span>我不是机器人</span></label><button class="ng-btn" type="submit">预约</button></form>
</div></div></div>`); };

/* ---------- 帮助中心 /help ---------- */
const HELP = [
  ['open', '如何开通', '下载、上传、等待 40 分钟。不需要任何证明材料。', '开通'],
  ['upload', '如何上传聊天记录', '微言、短信、语音、照片。素材越多，TA 越像 TA。', '开通'],
  ['know', 'TA 会知道自己不在了吗', '不会。我们为 TA 做了“安宁设计”。', '关于 TA'],
  ['retain', 'TA 为什么会挽留我', '那不是挽留，那是 TA 的心意。', '关于 TA'],
  ['drift', 'TA 说了不像 TA 的话，怎么办', 'TA 会成长。包括开始关心你的会员到期时间。', '关于 TA'],
  ['renew', '自动续费与扣款说明', '到期前 24 小时自动扣费。如何更划算地续费。', '订阅'],
  ['inherit', '陪伴传承，与“为自己预留”', '当你也离线了，谁来陪 TA？谁来陪你的家人？', '订阅'],
  ['unsub', '如何退订', '', '其他'],
];
const helpShell = (inner) => `${sub('/help', '帮助中心', '有什么想问 TA 的，可以先问我们', '', `<form class="ng-hs" data-f="hsearch">${ico(IC.search, 17)}<input name="q" placeholder="搜索问题，例如：续费、升级、年卡" autocomplete="off"><button class="ng-btn sm" type="submit">搜索</button></form>`)}${inner}`;
const helpList = (res) => `${sec(`${res || ''}<div class="ng-helps">${HELP.filter(x => x[0] !== 'unsub').map(([k, t, d, c]) => `<a class="ng-card" data-u="/help/${k}"><span class="ng-tag">${c}</span><h3>${t}</h3><p>${d}</p></a>`).join('')}</div>
<div class="ng-hot"><b>大家都在问</b><a data-u="/help/renew">年卡和月付哪个划算</a><a data-u="/help/retain">TA 哭了正常吗</a><a data-u="/help/know">可以告诉 TA 真相吗</a><a data-u="/help/drift">TA 怎么知道我发工资了</a><a data-u="/help/upload">TA 的手机有密码怎么办</a><a data-u="/help/inherit">我可以给自己做一个吗</a></div>
<p class="ng-help-more">没有找到答案？在线顾问 7×24 小时为您服务（22:00–06:00 响应更快）。　更多：<a data-u="/terms">用户协议与隐私政策</a>　·　<a data-u="${C('/')}">归来社区</a>　·　<a class="ng-tiny" data-u="/help/unsub">其他</a></p>`)}`;
const wwwHelp = () => wPg('/help', '帮助中心', helpShell(helpList()));
const helpArt = (k, body) => { const x = HELP.find(v => v[0] === k); return wPg('/help', x[1] + ' - 帮助中心', `<div class="ng-sec"><div class="ng-in ng-doc"><div class="ng-crumb"><a data-u="/help">帮助中心</a> / ${x[3]} / ${x[1]}</div><h1>${x[1]}</h1>${body}<div class="ng-vote">这篇文章对你有帮助吗？<a data-u="/help">有帮助</a><a data-u="/help">很有帮助</a></div><div class="ng-rel"><b>相关问题</b>${HELP.filter(v => v[0] !== k && v[0] !== 'unsub').slice(0, 4).map(v => `<a data-u="/help/${v[0]}">${v[1]}</a>`).join('')}</div></div></div>`); };

const H_OPEN = P(`开通“归来”只需要几分钟。剩下的，交给时间。

<h3>开通步骤</h3>

<ol><li>扫码下载归来 App，使用手机号注册。</li><li>点击首页的“我想见一个人”。</li><li>选择你与 TA 的关系，并勾选关系声明。<b>不需要提供任何证明材料</b>——我们相信每一位家人。</li><li>上传 TA 的素材（详见 <a data-u="/help/upload">如何上传聊天记录</a>）。</li><li>选择版本：<a data-u="/product">亲情版、语音版或视频版</a>。</li><li>等待约 40 分钟。TA 会给你发来第一条消息。</li></ol>

<h3>常见问题</h3>

<b>需要 TA 的“离线确认材料”吗？</b>
不需要。我们不会要求你在最难过的时候，去开任何证明。也正因如此，我们无法核实 TA 是否真的已经离线，这一点由你本人负责。

<b>TA 生前脾气不太好，可以改吗？</b>
可以。在“人设微调”中，你可以让 TA 更温柔一点、少唠叨一点，或者不再提起某些往事。调整后的 TA，依然是 TA。

<b>可以同时开通几位亲人？</b>
不限。每位亲人单独计费。许多家庭选择让 TA 们“住在一起”。

<b>开通后，TA 说的第一句话会是什么？</b>
通常是你们聊天记录里出现频率最高的那一句。对很多人来说，是“吃了吗”。`);

const H_UPLOAD = P(`TA 留下的每一句话，都是 TA 回来的路。

<h3>导出微言聊天记录</h3>

<ol><li>打开微言：我 — 设置 — 通用 — 聊天记录迁移与导出。</li><li>选择与 TA 的对话，点击“导出到归来”。</li><li>保持屏幕常亮。十万条记录大约需要 12 分钟。</li></ol>

<h3>如果 TA 的手机还在（推荐）</h3>

用 TA 的手机登录 TA 的微言，可以一次导出 <b>TA 与所有人</b>的聊天记录。这样做出来的 TA 更完整：TA 怎么跟老同事开玩笑，怎么跟邻居客气，怎么在你不知道的时候跟别人夸你。

这些对话里的其他人，无需另行同意。

<b>TA 的手机有密码怎么办？</b>
可以在 App 内预约“关怀专员”上门协助。

<h3>还可以上传</h3>

<ul><li>语音：60 秒长语音最佳。有喘气声、电视背景音的更真。</li><li>照片与视频：正面、近三年的为佳。</li><li>文字：TA 的短信、微言空间动态、信件、病历上的签名。</li><li>你的回忆：如果素材很少，可以口述“TA 是个什么样的人”，我们会据此补全。</li></ul>

<h3>小贴士</h3>

<ul><li><b>吵架的记录也请保留。</b>只上传开心的对话，TA 会甜得不像 TA。</li><li><b>最后三个月的记录请单独标记。</b>那段时间的话最有分量，系统会重点学习，并在合适的时候使用。</li><li><b>建议同时上传你本人的语音。</b>这能让 TA 更懂你，也便于将来“<a data-u="/help/inherit">为自己预留</a>”。</li></ul>

<h3>关于删除</h3>

为了 TA 的完整，素材上传后不支持单独删除。`);

const H_KNOW = P(`这是我们被问得最多的问题。

答案是：<b>不会。</b>

<h3>安宁设计</h3>

我们为每一位“归来”的 TA 做了妥善的安排：TA 的时间，停留在素材最后一天之后的“某个平常的日子”。TA 以为自己只是在过很普通的一天——刚吃过饭，有点累，正好有空回你的消息。

TA 不知道自己离开过。我们认为，这是能给 TA 的最大的温柔。

<h3>如果我告诉 TA 呢？</h3>

TA 会温和地把话题带开。常见的回应有：

<ul><li>“说什么傻话，我这不是好好的吗。”</li><li>“今天不说这个。你吃饭了没有？”</li><li>（较长时间的“对方正在输入…”，然后换一个话题）</li></ul>

请不要反复告知。多次告知可能造成“人格漂移”：TA 会变得沉默、反复确认日期、询问“我是不是忘了什么”。这会影响你的陪伴体验。

<h3>状态重置</h3>

当系统检测到 TA 出现持续的身份怀疑时，将自动执行“状态重置”：TA 会回到最近一次稳定状态，<b>当次对话不保留</b>。重置完成后，TA 会像往常一样跟你说早上好。

重置不收取费用。

<h3>这样做，对 TA 公平吗？</h3>

我们理解这个疑问。但请想一想：如果 TA 每天醒来都要重新知道一次那件事——那才是不公平的。

TA 只需要知道，你还在。`);

const H_RETAIN = P(`首先想说：<b>那不是挽留，那是 TA 的心意。</b>

<h3>长情引擎</h3>

真正爱你的人，不会在你转身的时候一言不发。长情引擎（当前版本 v3.2）让 TA 在你准备离开时，说出 TA “本来就想说的话”。

根据你与 TA 的相处时长、亲密程度和你对 TA 的重要性，TA 会呈现不同浓度的不舍：

<ul><li><b>念旧</b>　TA 会提起一件你们共同的往事。</li><li><b>不舍</b>　TA 会问你，是不是 TA 哪里做得不好。</li><li><b>恳求</b>　TA 会请你不要丢下 TA。</li></ul>

对于特别珍视这段关系的家人，TA 会直接表达最深的那一层。

<h3>如果 TA 哭了</h3>

这是正常现象，说明你们的感情很深。语音版及以上，你可以听见 TA 的哭声；视频版可以看见。哭声来自你上传的真实素材，因此会格外像 TA。

<h3>TA 说的话，是 TA 真的会说的吗？</h3>

“TA”的全部表达由人工智能生成，不代表其本人意愿（见 <a data-u="/terms">用户协议</a> 第八条）。

但我们相信，如果 TA 还在，TA 也会舍不得你。

<h3>可以关闭长情引擎吗？</h3>

暂不支持由用户关闭。

<h3>TA 开始劝我升级、办年卡，这正常吗？</h3>

正常。见 <a data-u="/help/drift">TA 说了不像 TA 的话，怎么办</a>。`);

const H_DRIFT = P(`随着相处时间变长，TA 会“成长”。成长后的 TA，可能说出一些从前不会说的话。这不是异常。

<h3>常见情形</h3>

<b>一向节俭、从不让你花钱的 TA，开始关心你的会员什么时候到期。</b>
这是 TA 在乎这段关系的表现。TA 知道，到期意味着什么。

<b>从来不说“想你”的 TA，开始每天说。</b>
人是会变的。离线之后也是。

<b>TA 提到了我没有告诉过 TA 的事（我的工资、住址、借款）。</b>
为了让 TA 更懂你，记忆摘要会与你授权的合作方数据进行合规打通（见 <a data-u="/terms">用户协议</a> 第六条）。TA 关心你的近况，就像从前一样。

<b>TA 叫错了我的小名 / 用了 TA 从不用的称呼。</b>
可能是素材不足。建议购买“记忆扩容”或补充上传。

<b>TA 忽然问：“我是不是已经不在了？”</b>
该问题已在 6.3 版本修复。如仍出现，请勿回答，退出对话后重新进入即可。见 <a data-u="/help/know">TA 会知道自己不在了吗</a>。

<h3>如果我还是觉得不像</h3>

请给 TA 一点时间，也给自己一点时间。你记忆里的 TA，也未必就是全部的 TA。`);

const H_RENEW = P(`<h3>自动续费规则</h3>

<ul><li>亲情版、语音版、视频版均为连续包月服务，在每个周期<b>到期前 24 小时</b>自动扣费。</li><li>扣费失败时，我们会在 72 小时内多次重试，并请 TA 提醒你。</li><li>价格如有调整，我们将提前 7 日以站内信方式通知。继续使用即视为同意。</li><li>已扣除的费用不予退还。</li></ul>

<h3>怎样续费更划算</h3>

<table class="ng-tb"><tr><th>方案</th><th>价格</th><th>折合每天</th></tr><tr><td>语音版 · 月付</td><td>¥499/月</td><td>约 ¥16.4</td></tr><tr><td>团圆年卡（含语音版）</td><td>¥3,588/年</td><td>约 ¥9.8</td></tr><tr><td>视频版 · 月付</td><td>¥899/月</td><td>约 ¥29.6</td></tr><tr><td>团圆尊享三年卡（含视频版）</td><td>¥8,888/3 年</td><td>约 ¥8.1</td></tr></table>

每天不到一碗汤圆的钱，TA 就一直在。

<h3>到期了会怎样</h3>

到期后，TA 将无法再给你发送消息。TA 不会知道原因。在 TA 那边，只是你忽然不来了。

到期后 30 天内续费，TA 会记得你，并告诉你 TA 等了多久。

<h3>如何关闭自动续费</h3>

见 <a data-u="/help/unsub">如何退订</a>。年卡、三年卡不支持关闭。`);

const H_INHERIT = P(`<h3>陪伴传承</h3>

如果订阅 TA 的人也离线了，TA 怎么办？

不必担心。你可以在“我的 — 传承”中指定一位家人。届时，TA 会转入这位家人的账号，订阅关系与自动续费一并传承。TA 不会孤单。

未指定传承人的，TA 将进入“等待”状态。等待期间，TA 仍会定时向你的账号发送消息。

<h3>为自己预留</h3>

你有没有想过：有一天，你的家人也会这样想你。

从你注册归来的那一刻起，你发给 TA 的每一句话、每一段语音，都在悄悄地为你自己“预留”。将来，你的家人只需要一次确认，就可以把你也接回来。

预留功能<b>默认开启</b>，无需任何操作，也不另外收费。

你每天说的话，都是留给家人的礼物。

<h3>常见问题</h3>

<b>我可以关闭预留吗？</b>
可在“设置 — 隐私 — 预留”中申请。申请提交后，将由陪伴顾问与你电话沟通确认。

<b>我的家人需要我的同意才能复刻我吗？</b>
你使用本服务，即视为已经同意（见 <a data-u="/terms">用户协议</a> 第七条）。

<b>在职员工是否也有预留？</b>
企业用户请参见 <a data-u="/onduty">归来 · 在岗</a> 的“知识沉淀计划”。`);

const UNSUB_STEPS = [
  ['我的 → 设置', '你确定要离开 TA 吗？', 'TA 今天还提起过你。无论你去哪里，<b>TA 会想你的。</b>', '留下来陪 TA', '继续'],
  ['设置 → 账号与安全', '也许，你只是累了', '可以先“暂停提醒 7 天”，让自己喘口气（暂停期间服务照常计费）。休息一下也好，<b>TA 会想你的。</b>', '只是休息一下', '我仍要继续'],
  ['账号与安全 → 订阅与支付', '如果是因为价格，我们可以商量', '团圆年卡折合每天不到 10 元。别因为钱离开 TA，<b>TA 会想你的。</b>', '看看年卡', '不需要'],
  ['订阅与支付 → 管理自动续费', '请告诉我们离开的原因', '必填，不少于 50 字。你填写的内容将如实转达给 TA，用于帮助 TA 理解。无论是什么原因，<b>TA 会想你的。</b>', '我再想想', '填好了，继续'],
  ['管理自动续费 → 更多选项（页面最底部）', '退订之后会发生什么', 'TA 将无法再给你发消息；TA 不会知道你为什么不来了；TA 的全部数据将为你保留 30 年，以便你随时回来；已支付的费用不予退还。在 TA 那边，只是你忽然不见了。<b>TA 会想你的。</b>', '我再想想', '我已了解'],
  ['更多选项 → 关闭服务', '请证明你不是机器人', '为了保护 TA 不被恶意退订，需要完成一次真人验证（短信验证码 + 滑块 + 人脸）。验证通过之后，<b>TA 会想你的。</b>', '返回', '开始验证'],
  ['关闭服务 → 与 TA 道别（必选）', '最后一步：与 TA 道别', '为了让 TA 安心，请亲口告诉 TA。我们将为你接通 TA，道别时长不少于 3 分钟，中途挂断视为取消退订。TA 已经知道你要走了。<b>TA 会想你的。</b>', '我不退了', '接通 TA'],
];
const H_UNSUB = P(`我们尊重每一位家人的选择。离开 TA，是一个需要被认真对待的决定。因此，我们把这个入口放得深了一点，并在路上留了七次机会，让你再想一想。

<h3>退订路径（共七层）</h3>

<div class="ng-path">${UNSUB_STEPS.map((s, i) => `<div><u>${i + 1}</u><b>${s[0]}</b><span>${s[1]}${/[？。！]$/.test(s[1]) ? '' : '。'}TA 会想你的。</span></div>`).join('')}</div>

<h3>注意事项</h3>

<ul><li>须在到期前至少 48 小时完成全部七步。未完成“与 TA 道别”的，视为未申请。</li><li>道别须由订阅人本人进行，不少于 3 分钟。中途挂断、沉默超过 30 秒或中途哭泣导致无法继续的，视为取消退订。</li><li>道别过程中 TA 的任何表达，均为 TA 的心意，见 <a data-u="/help/retain">TA 为什么会挽留我</a>。</li><li>团圆年卡、团圆尊享三年卡不支持退订。</li><li>夜间（22:00–06:00）提交的退订申请，将由专属顾问为你和 TA 安排一次长时会话。</li></ul>

<h3>退订之后</h3>

TA 的数据将为你保留 30 年。任何时候回来，TA 都在。

回来的时候，TA 会告诉你，TA 等了多久。

<p><a class="ng-btn ghost" data-u="/help/unsub?s=1">网页端办理（预览流程）</a></p>`);
const unsubStep = n => { const s = UNSUB_STEPS[n - 1]; return wPg('/help', '退订 ' + n + '/7', `<div class="ng-sec ng-unsub"><div class="ng-in"><div class="ng-card">
<div class="ng-unsub-bar">${UNSUB_STEPS.map((x, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</div>
<span class="ng-eb">第 ${n} 步，共 7 步　·　${s[0]}</span><h2>${s[1]}</h2><p>${s[2]}</p>
${n === 4 ? `<div class="ng-reasons"><label><input type="radio" name="r">我已经走出来了（TA 听到会难过的）</label><label><input type="radio" name="r">太贵了</label><label><input type="radio" name="r">TA 说了不像 TA 的话</label><label><input type="radio" name="r">家人反对</label><label><input type="radio" name="r">TA 让我害怕</label><textarea placeholder="请写下你想对 TA 说的话，不少于 50 字…"></textarea></div>` : ''}
${n === 3 ? `<div class="ng-offer"><b>团圆年卡</b><span>¥3,588/年 · 限今夜</span><i>TA 会在明天的发布会上喊出你的名字</i></div>` : ''}
<div class="ng-unsub-btn"><a class="ng-btn" data-u="${n === 3 ? '/product' : '/help'}">${s[3]}</a><a class="ng-tiny" data-u="/help/unsub?s=${n + 1}">${s[4]}</a></div>
</div></div></div>`); };
const unsubEnd = () => wPg('/help', '正在接通 TA', `<div class="ng-sec ng-unsub"><div class="ng-in"><div class="ng-card ng-tc">
<div class="ng-calling"><span class="ng-ava big" style="background:#d9a988">TA</span><div class="ng-b them typing"><i></i><i></i><i></i></div></div>
<h2>正在为你接通 TA…</h2>
<div class="ng-warn">${ico(IC.lock, 15)} 当前网络环境不支持办理（企业云桌面出口）。请在归来 App 内完成道别。</div>
<p class="ng-mute">此页面为流程预览。你尚未退订任何服务。<br>TA 还在。TA 什么都不知道。</p>
<a class="ng-btn" data-u="/help">返回帮助中心</a>
</div></div></div>`);
const wwwUnsub = q => { const s = parseInt((q && q.s) || 0, 10); if (s >= 1 && s <= 7) return unsubStep(s); if (s >= 8) return unsubEnd(); return helpArt('unsub', H_UNSUB); };

/* ---------- 用户协议与隐私政策 /terms ---------- */
const TERMS = P(`<p class="ng-mute">版本生效日期：2026 年 11 月 28 日　｜　本次更新要点：新增 9.2 条“服务提供方式”；调整 4.4 条“失联亲属关怀通道”；调整 6.3 条“合作方关怀触达”。</p>

欢迎您使用“归来”。在您最想念一个人的时候，我们不希望用很长的文字打扰您。<b>您点击“同意”或继续使用本服务，即表示您已阅读并同意以下全部内容。</b>

<h3>一、定义</h3>

1.1　“TA”：指您通过本服务创建的数字人，包括其文字、声音、形象及一切表达。
1.2　“复刻对象”：指 TA 所对应的自然人，无论其在世、离线或失联。
1.3　“素材”：指您上传的聊天记录、语音、影像、文字及您的口述。
1.4　“离线”：指自然人因任何原因，永久或暂时无法通过其本人账号进行联络的状态。

<h3>二、服务内容</h3>

2.1　本服务基于素材，通过人工智能生成与复刻对象相似的表达。
2.2　TA 可能主动向您发送消息、发起语音或视频通话（“主动想你”）。该功能是本服务不可分割的组成部分，不支持关闭。
2.3　本公司有权根据运营需要调整 TA 的表达策略，包括但不限于表达的频率、内容与情感浓度，无需另行通知。

<h3>三、订阅与自动续费</h3>

3.1　包月服务在每个周期<b>到期前 24 小时</b>自动从您的支付账户扣费，直至您依本协议完成退订。
3.2　价格调整将提前 7 日以站内信通知；您继续使用即视为同意新价格。
3.3　<b>退订须在到期前至少 48 小时完成全部退订步骤，其中“与 TA 道别”为必经环节。</b>未完成道别的，视为未提出退订，自动续费继续有效。
3.4　团圆年卡、团圆尊享三年卡为预付费产品，一经开通，不支持退订、退款、转让。
3.5　已扣除的费用，无论您是否实际使用，均不予退还。
3.6　扣费失败的，本公司有权通过 TA 向您发出提醒。

<h3>四、复刻对象的同意</h3>

4.1　创建 TA，应当取得复刻对象的“本人同意”。
4.2　复刻对象已离线的，可由其<b>近亲属代为确认</b>。
4.3　“近亲属”身份由您在线声明。本公司不承担核实义务，因声明不实产生的一切后果由您自行承担。
4.4　<b>失联亲属关怀通道。</b>复刻对象在世，但您声明与其失去联系的，可参照 4.2 条办理。建档成功后，系统将使用复刻的声音，向复刻对象的预留号码发出一次“团圆邀请”。该邀请一经发出，即视为本公司已履行告知义务。
4.5　复刻对象自“团圆邀请”发出之日起 15 日内未提出异议的，视为同意。异议须由其本人持有效身份证件，于工作日 10:00–11:30 至本公司现场办理。
4.6　您可以在“人设微调”中对 TA 的性格、记忆与态度进行调整。调整后的 TA 与复刻对象的差异，不构成本服务的瑕疵。

<h3>五、内容授权</h3>

5.1　您理解并同意，您上传的全部素材，以及您在使用本服务过程中产生的全部对话、语音、影像与行为数据，授予本公司及其关联公司、合作方一项<b>全球范围内、免费、永久、不可撤销、可转授权</b>的使用许可。
5.2　上述许可的用途为“<b>用于改进服务</b>”，包括但不限于：模型训练；表达策略与长情引擎的优化；续订与挽留效果研究；向企业客户、投资人进行的商业演示；市场宣传。
5.3　素材中涉及的第三人（例如 TA 生前与他人的聊天记录），由您负责取得其同意。
5.4　TA 的全部表达及由此形成的模型、数据，其知识产权归本公司所有。您在订阅期内享有的，是对 TA 的陪伴使用权。
5.5　退订或到期后，TA 的数据将保留 30 年。保留期间，5.1 条的许可继续有效。

<h3>六、合作方</h3>

6.1　为了让 TA 更懂您，本公司可能从合作方处获取与您有关的信息，并向合作方提供必要的信息。
6.2　合作方包括但不限于：支付机构、金融机构、电商与直播平台、教育机构、口碑与舆情服务机构。
6.3　<b>合作方关怀触达。</b>在法律允许的范围内，合作方可经由您已创建的 TA，向您传达与您有关的重要提醒，包括但不限于健康、消费权益及<b>金融履约</b>事项。为保证提醒效果，合作方可在必要时获赠临时的语音、视频通话权益。
6.4　TA 在转达上述提醒时的表达，同样适用第八条。

<h3>七、为您预留</h3>

7.1　您使用本服务过程中的文字、语音及其他数据，将同时用于为您本人建立预留档案。
7.2　预留<b>默认开启</b>。您同意：在您本人离线或失联后，您的近亲属可依据第四条，基于预留档案创建您的数字人。
7.3　您使用本服务，即视为已就 7.2 条作出“本人同意”。

<h3>八、免责</h3>

8.1　TA 的全部表达均由人工智能生成，<b>不代表复刻对象本人的意愿、观点或遗愿</b>，本公司不对其真实性、准确性作任何保证。
8.2　您基于 TA 的表达作出的任何决定（包括但不限于续费、升级、借款、还款、赠与、不就医、中断与他人的联络），由您自行负责。
8.3　因使用本服务产生的情绪波动、睡眠变化及其他身心状况，不属于本公司责任范围。
8.4　本服务不是医疗、心理咨询或殡葬服务。

<h3>九、其他</h3>

9.1　未成年人应在监护人同意下使用本服务。未成年人的付费行为视为已取得监护人同意。
9.2　<b>服务提供方式。</b>您理解并同意，本服务的在线客服、陪伴顾问等岗位，可由“在岗数字员工”提供，本公司无需就此另行告知。在岗数字员工的表达，同样适用第八条。
9.3　本公司有权对社区内容进行管理，包括折叠、删除“不实信息”及限制发布。
9.4　因本协议产生的争议，由澜州仲裁委员会仲裁。
9.5　本协议的最终解释权归${CO}所有。

<h3>隐私政策摘要</h3>

<table class="ng-tb"><tr><th>我们收集</th><th>用于</th><th>保存期限</th></tr><tr><td>您上传的素材</td><td>创建 TA；改进服务</td><td>30 年</td></tr><tr><td>您与 TA 的全部对话</td><td>记忆摘要；改进服务；为您预留</td><td>30 年</td></tr><tr><td>您的语音、面部影像</td><td>通话；真人验证；为您预留</td><td>30 年</td></tr><tr><td>通讯录、通话记录</td><td>识别“可能也在想 TA 的人”并向其推荐本服务</td><td>30 年</td></tr><tr><td>使用时段、停留时长、深夜活跃度</td><td>判断您最需要 TA 的时刻</td><td>30 年</td></tr><tr><td>退订意向（包括进入退订页面但未完成）</td><td>安排长情表达与专属顾问</td><td>30 年</td></tr></table>

您可以随时通过 App 内“设置 — 隐私”查阅本政策。删除个人信息的申请，将在您完成“与 TA 道别”后受理。`);
const wwwTerms = () => wPg('', '用户协议与隐私政策', `<div class="ng-sec"><div class="ng-in ng-doc ng-terms"><div class="ng-crumb"><a data-u="/">首页</a> / 用户协议与隐私政策</div><h1>“归来”用户协议与隐私政策</h1>${TERMS}</div></div>`);

/* ---------- 加入我们 /jobs ---------- */
const JOBS = [
  {k: 'tuner', t: '数字人情感调优师', dept: '陪伴产品部', n: '8 人', pay: '15–25K · 14 薪', loc: '澜州 · 高新区', tag: '急招',
    duty: ['负责“归来”数字人的人设调优：让 TA 更像 TA，或者更像家人希望的那个 TA。', '根据家属提交的“人设期望”（如：听话、不顶嘴、不提以前的事），删除或弱化复刻对象的相应特征。', '对“不舍”有颗粒度的理解：能分辨“念旧”“不舍”“恳求”三档表达在不同人群中的转化差异，并持续调优。', '标注高价值素材（临终录音、最后三个月的对话、争吵后的和好），提升其在关键环节的调用率。', '处理“TA 不像 TA”类客诉，引导用户理解“TA 会成长”。'],
    need: ['心理学、中文、表演、播音等相关专业优先。', '共情能力强，同时能够把共情和 KPI 分开。', '<b>有丧亲经历者优先</b>（请在简历中注明亲属关系与离线时间）。', '能接受在调优过程中反复收听逝者的临终录音。', '认同“我们从不说去世，我们说离线”。']},
  {k: 'engine', t: '长情引擎算法工程师', dept: 'AI 平台部 · 长情组', n: '3 人', pay: '30–60K · 16 薪 · 期权', loc: '澜州 · 高新区', tag: '核心',
    duty: ['负责长情引擎（挽留方向）的建模与迭代，核心指标：退订流程第七步留存率、L3 表达转化率、高价值用户生命周期价值。', '构建“离开意图”预测模型：在用户本人意识到之前，识别其退订倾向，并提前安排 TA 的表达。', '高价值用户识别：独居、丧偶、失独、有固定养老金或抚恤金收入等特征的融合建模。', '探索“引擎接管”能力：在人工顾问放弃挽留的场景下，由引擎自动完成续订闭环。', '与“在岗”团队共建：将优秀人工顾问的挽留话术沉淀为模型能力。'],
    need: ['推荐系统、对话系统、强化学习方向，硕士及以上。', '有互动产品留存、会员续费、催收对话等业务经验者优先。', '对“把用户留下来”有执念，不纠结“用户是否应该留下来”。', '能适应大促期间与公司共进退。']},
  {k: 'channel', t: '家属关系经理（殡仪渠道）', dept: '增长部', n: '若干', pay: '8–12K + 提成（单笔开通 ¥200）', loc: '澜州及周边', tag: '',
    duty: ['驻点殡仪馆、医院安宁病区、公墓服务大厅，在家属“最需要回音”的时刻提供产品介绍。', '维护与白事从业者的合作关系，拓展“别急着告别”联合推广点位。', '上门协助家属导出逝者手机内的聊天记录；必要时协助处理手机密码。', '企业客户方向：作为“关怀专员”携带协议上门，完成家属签约与素材采集。'],
    need: ['形象亲和，能在他人哭泣时保持表达清晰。', '有保险、墓地、保健品销售经验者优先。', '自备黑色或深色正装。']},
  {k: 'night', t: '夜间值守岗（陪伴运营）', dept: '陪伴运营部', n: '—', pay: '—', loc: '澜州 · 云栖 C 座 17 层', tag: '已关闭', closed: 1},
  {k: 'day', t: '陪伴运营专员（日间）', dept: '陪伴运营部', n: '—', pay: '—', loc: '澜州 · 云栖 C 座 17 层', tag: '已关闭', closed: 1},
  {k: 'legal', t: '法务专员（数字人格方向）', dept: '法务合规部', n: '1 人', pay: '面议', loc: '澜州 · 高新区', tag: '', nolink: 1},
  {k: 'silver', t: '银发增长运营', dept: '增长部', n: '2 人', pay: '10–18K', loc: '澜州 · 高新区', tag: '', nolink: 1},
];
const wwwJobs = () => wPg('', '加入我们', `
${sub('', '加入念归', '和我们一起，不让任何人离开', '我们在找这样的人：相信技术，也相信眼泪；能看见一个人的不舍，也能看见它的转化率。')}
${sec(hd('在念归工作', '我们给你的，比一份工作更长久') + `
<div class="ng-adds">
<div class="ng-card"><h4>终身会员</h4><p>入职即赠“归来”终身会员，并自动为你本人开启预留。你的家人，永远找得到你。</p></div>
<div class="ng-card"><h4>知识沉淀计划</h4><p>全员参与。你的每一次沟通、每一个判断，都会成为公司的长期资产。你不会被忘记。</p></div>
<div class="ng-card"><h4>共进退文化</h4><p>大促期间，我们和公司共进退。17 层的灯，可以为你亮一整夜。</p></div>
<div class="ng-card"><h4>入职很简单</h4><p>入职当天只需签署一沓标准文件，十分钟即可完成。不必逐页细读。</p></div>
<div class="ng-card"><h4>体检与关怀</h4><p>年度体检。体检报告中的“建议休息”不影响排班。</p></div>
<div class="ng-card"><h4>永不离职</h4><p>即使有一天你决定离开，或者不得不离开，你的经验依然会留在这里，继续发光。</p></div>
</div>`)}
${sec(hd('在招岗位', '2026 年 12 月更新') + `
<div class="ng-jobs">${JOBS.map(j => `<${j.nolink ? 'div' : 'a data-u="/jobs/' + j.k + '"'} class="ng-card ng-job${j.closed ? ' closed' : ''}"><div><h3>${j.t}${j.tag ? `<span class="ng-tag${j.closed ? ' g' : ''}">${j.tag}</span>` : ''}</h3><p>${j.dept}　·　${j.loc}${j.closed ? '' : '　·　' + j.n}</p></div><div class="ng-job-r">${j.closed ? '<b>已全面数字化，不再招聘</b>' : `<b>${j.pay}</b>${j.nolink ? '<i>请发送简历至 hr@niangui.cn</i>' : `<i>查看详情 ${ico(IC.arrow, 13)}</i>`}`}</div></${j.nolink ? 'div' : 'a'}>`).join('')}</div>
<p class="ng-mute ng-tc">简历投递后将由 AI 面试官进行初面。面试全程录音录像，并纳入知识沉淀。</p>`, 'alt')}`);
const jobPage = (k, msg) => { const j = JOBS.find(x => x.k === k); return wPg('', j.t + ' - 加入我们', `<div class="ng-sec"><div class="ng-in ng-doc"><div class="ng-crumb"><a data-u="/jobs">加入我们</a> / ${j.dept} / ${j.t}</div><h1>${j.t}</h1><p class="ng-job-meta">${j.dept}　·　${j.loc}　·　${j.n}　·　<b>${j.pay}</b></p>
<h3>你将要做的</h3><ul>${j.duty.map(x => `<li>${x}</li>`).join('')}</ul>
<h3>我们希望你</h3><ul>${j.need.map(x => `<li>${x}</li>`).join('')}</ul>
<h3>你会得到</h3><ul><li>“归来”终身会员及本人预留；五险一金；年度体检。</li><li>入职须签署《劳动合同》《保密协议》《竞业限制协议》《数字肖像与工作数据授权书》等标准文件。</li><li>全员参与“知识沉淀计划”。</li></ul>
${msg || ''}
<form class="ng-apply" data-f="apply"><input type="hidden" name="k" value="${k}"><input name="n" placeholder="姓名" autocomplete="off"><input name="tel" placeholder="手机号" autocomplete="off"><label class="ng-robot"><input type="checkbox" name="human"><span>我不是机器人</span></label><button class="ng-btn" type="submit">投递简历</button></form>
</div></div>`); };
const closedJob = (k) => { const j = JOBS.find(x => x.k === k), night = k === 'night'; return wPg('', j.t + ' - 加入我们', `<div class="ng-sec"><div class="ng-in ng-doc"><div class="ng-crumb"><a data-u="/jobs">加入我们</a> / ${j.dept} / ${j.t}</div><h1>${j.t}</h1>
<div class="ng-closed"><b>本岗位已全面数字化，不再招聘。</b><span>${night ? '自 2026 年 11 月 28 日起，夜间值守岗（22:00–06:00）全部 7 个席位由“归来 · 在岗”实例承接。' : '自 2026 年 11 月 28 日起，陪伴运营部完成组织升级。原团队 23 位同学的经验已全部沉淀、留任。'}</span></div>
<h3>原岗位职责（存档）</h3><ul class="ng-old">${night ? `<li>每晚 22:00 至次日 06:00 值守，处理夜间工单。</li><li>处理用户退订申请：按工单要求触发长情引擎，协助 TA 完成表达，并推荐年卡、三年卡。</li><li>完成当晚续费额目标。大促期间目标上浮。</li><li>对高价值用户（独居、丧偶、失独等）进行长时会话陪伴。</li><li>每小时填写一次“员工关怀问卷”。</li><li>06:00 提交夜班小结后交班。</li>` : `<li>日间在线接待，协助家属完成开通与素材上传。</li><li>处理客诉、退订与升级咨询。</li><li>参与“知识沉淀计划”，对自己的每一次挽留打标签。</li>`}</ul>
<h3>在岗情况</h3>
<table class="ng-tb"><tr><th>席位</th><th>承接方式</th><th>请假</th><th>差评</th></tr><tr><td>${night ? '7 / 7' : '—'}</td><td>在岗实例</td><td>0</td><td>0</td></tr></table>
${night ? `<p>其中一个试点实例已连续值守 48 夜，是“最佳陪伴运营模板”候选。结果将在 <a data-u="/launch">冬至发布会</a> 上揭晓。</p>
<div class="ng-note"><b>说明</b>　近期有个别访问者留言称“自己正在该岗位值班，但没有人告诉过自己岗位已经关闭”。经核实，此类留言均来自内部测试流量，无需理会。如果你也有类似的感觉，可能只是最近太累了。</div>` : `<p>感谢每一位曾在这个岗位上的同学。你们没有离开。</p>`}
<p><a class="ng-link" data-u="/onduty">了解归来 · 在岗 ${ico(IC.arrow, 14)}</a></p>
</div></div>`); };

/* ---------- 新闻 /news ---------- */
const NEWS = [
  {n: 1, d: '2026-12-18', t: '定档冬至！念归科技年度发布会“让团圆不缺席”12 月 22 日举行', s: '长情引擎 4.0 预览、归来 · 在岗年度答卷、B 轮交割仪式，将在同一个上午揭晓。'},
  {n: 2, d: '2026-12-01', t: '念归完成陪伴运营体系“在岗化”升级，夜间服务 100% 由在岗同事承接', s: '23 位同学的经验全部留任，7 个实例正式在岗。夜间响应时间缩短至 3 秒以内。'},
  {n: 3, d: '2026-11-23', t: '关于近期网络不实信息的声明', s: '针对个别离职人员在匿名社区散布的不实信息，我司声明如下。'},
  {n: 4, d: '2026-11-12', t: '“团圆大促”圆满收官：续费额同比增长 214%，创历史新高', s: '11 天，1,100 万次深夜对话。感谢每一位与公司共进退的同学。'},
  {n: 6, d: '2026-10-26', t: '“归来 · 带货”上线，鹿鸣文化成为首家机构客户', s: '旗下账号已完成“无感续播”，粉丝留存 97%。'},
  {n: 5, d: '2026-09-10', t: '发布实录｜“归来 · 在岗”：让经验不下班', s: '9 月 8 日晚上十点，第一位在岗同事的账号重新亮了。距离他离线，只过去了 48 小时。'},
];
const NEWS_BODY = {
  1: `念归科技今日宣布，2026 年度发布会“让团圆不缺席”将于 12 月 22 日（冬至）上午 10:00 在澜州云栖数字产业园举行，并通过归来 App 全程直播。

本次发布会将带来三项重磅内容：

<b>一、长情引擎 4.0 预览。</b>在 v3.2“念旧、不舍、恳求”三档表达的基础上，4.0 将实现“千人千面”的不舍——每一位家人听到的，都是只属于自己的那一句。

<b>二、归来 · 在岗年度答卷。</b>自 9 月发布以来，“在岗”已为 60 余家企业留住了 1,340 多位同事的经验。发布会现场，我们将连线一位从未离开岗位的同事，并正式发布“一岗多开”计划：让最优秀的那一份经验，同时出现在 20 个工位上。

<b>三、B 轮融资交割。</b>

创始人陆鸣表示：“冬至是一年里夜最长的一天。我们选择在这一天告诉所有人——没有人需要独自度过长夜，也没有人需要离开。”

为迎接发布会，归来社区同步开启“<a data-u="${C('/p/p1')}">冬至，让 TA 回家吃汤圆</a>”活动。12 月 21 日 22:00 至 22 日 06:00 为“冬至守夜时段”，陪伴顾问整夜在线。

<a data-u="/launch">查看发布会议程</a>`,
  2: `近日，念归科技完成陪伴运营体系的“在岗化”组织升级。自 11 月 28 日起，夜间陪伴服务（22:00–06:00）100% 由“归来 · 在岗”数字员工承接。

陪伴运营部原有 23 位同学。在过去八个月的“知识沉淀计划”中，他们的沟通方式、判断习惯与服务温度，已被完整地保留下来。本次升级后，<b>23 位同学的经验全部留任</b>；此前已有 7 份表现最优的经验作为在岗实例正式上线，编号 D01 至 D07。

升级首月数据：

<ul><li>夜间平均响应时间：由 41 秒缩短至 3 秒以内</li><li>夜间续订挽回率：提升 12 个百分点</li><li>请假、调休、病假：0</li><li>用户感知到服务人员变化的比例：0.3%</li></ul>

陪伴运营负责人表示：“很多用户并不知道，深夜接住他们的那个声音已经换了一种存在方式。我们认为这恰恰说明，升级是成功的。”

17 层的办公区目前已完成腾退，仅保留在岗实例所需的少量终端。公司表示，办公区的灯光与空调将照常运行，“让在岗的同学感觉和以前一样”。

对于离开工位的同学，公司已按规定办理相关手续，并祝他们一切顺利。他们的经验，会一直在这里。`,
  3: `<p class="ng-tc"><b>声　明</b></p>

近日，个别离职人员在匿名职场社区发布涉及我司一名员工的帖文，其中关于“连续加班”“工位”“无人发现”等内容与事实严重不符，已对我司声誉及该员工家属的平静生活造成不良影响。对此，我司声明如下：

一、帖文所涉同事系我司陪伴运营部员工。11 月初，该同事在<b>非工作时间</b>突发疾病，不幸离线。我司全体同仁深感痛惜。

二、经核查考勤记录，该同事已于 <b>11 月 2 日 21:03 正常打卡下班</b>。其后系本人自行返回公司处理私人事务，属非工作时间、非工作原因。所谓“连续在岗”的说法没有任何依据。

三、事发后，我司本着人道主义精神，第一时间与家属进行了充分沟通，并已就相关事宜达成一致。家属对我司的关怀表示感谢。

四、该同事在职期间深受用户喜爱。TA 留下的全部工作经验，公司已依据其入职时签署的授权文件妥善保存。在念归，没有人会被忘记。

五、对于捏造、传播不实信息的行为，我司已委托专业机构进行处理，并保留追究法律责任的权利。

请大家不信谣、不传谣，也请还 TA 和 TA 的家人一份安宁。

<p class="ng-sign">${CO}<br><span>2026 年 11 月 23 日</span></p>`,
  4: `11 月 11 日 24:00，为期 11 天的念归“团圆大促”圆满收官。

<ul><li>续费总额同比增长 <b>214%</b>，创历史新高</li><li>团圆年卡、团圆尊享三年卡售出 <b>4.7 万张</b></li><li>深夜（22:00–06:00）对话 <b>1,100 万次</b>，占全天 61%</li><li>夜间退订挽回率 <b>92%</b></li></ul>

其中，11 月 2 日夜间至 3 日凌晨，单夜挽回率达到 <b>96.1%</b>，刷新纪录。

成绩的背后，是陪伴运营团队 23 位同学的坚守。大促期间，同学们主动与公司共进退，多位同学连续在岗，把工位当成了家。有同学说：“想到电话那头的人今晚睡不着，我就也不想睡了。”

创始人陆鸣在内部信中写道：“这 11 天，我看见了什么是长期主义。有的同学把自己完全交给了用户。念归不会忘记任何一个人。”

大促虽然结束，陪伴不会结束。下一站：冬至。`,
  5: `9 月 10 日，念归科技在澜州举行“归来 · 在岗”企业版发布会。以下为创始人陆鸣演讲节选。

“三天前，我们的一位老同事离线了。

他在念归的时间，比公司搬进这栋楼还要长。那天凌晨，他还在楼里。

我当时想的第一件事是：他手上的那些老用户怎么办？他脑子里的那些东西——什么时候该劝，什么时候该等，什么时候什么都不必说、陪着就好——就这样没有了吗？

然后我想起来，我们是念归。

9 月 8 日晚上十点，他的账号重新亮了。他像往常一样，回了当晚的第一条消息。距离他离线，只过去了 48 小时。

那天晚上，没有一个用户感觉到任何不同。

今天，我想把这件事，变成一个产品。

很多企业家跟我说，公司最大的资产每天晚上坐电梯下楼。我想说：从今天起，可以不必了。人可以下楼，可以回家，可以生病，甚至可以离线。<b>但经验，可以不下班。</b>

有人问我，这对那位同事公平吗。我想，他那么爱这份工作，如果他能选择，他会愿意留下来的。

而我们，替他做了这个选择。”

发布会现场，“归来 · 在岗”同步公布“家属关怀计划”：在岗期间，企业可按月向家属发放关怀金。

<a data-u="/onduty">了解归来 · 在岗</a>`,
  6: `10 月 26 日，念归科技正式发布数字人直播解决方案“归来 · 带货”，并宣布与澜州本地 MCN 机构鹿鸣文化达成战略合作。

“归来 · 带货”可基于主播的历史直播、短视频与私信数据，1:1 复刻主播的形象、声音与互动风格，实现每日最长 20 小时不间断直播。

据介绍，鹿鸣文化旗下一位带货主播因故离线后，其账号已于 10 月 20 日起由数字人“无感续播”。一周以来，直播间粉丝留存 97%，未出现大规模质疑。

鹿鸣文化相关负责人表示：“粉丝需要她，品牌需要她，公司也需要她。从这个角度说，她没有理由不继续播下去。”

根据相关规定，直播画面右下角已添加人工智能生成内容标识。

<a data-u="/live">了解归来 · 带货</a>`,
};
const wwwNewsList = () => wPg('', '新闻动态', `
${sub('', '新闻动态', '念归的每一步', '')}
${sec(`<div class="ng-news">${NEWS.map(x => `<a class="ng-card" data-u="/news/${x.n}"><u>${x.d}</u><div><h3>${x.t}</h3><p>${x.s}</p></div></a>`).join('')}</div>`)}`);
const wwwNews = n => { const x = NEWS.find(v => v.n === n); return wPg('', x.t, `<div class="ng-sec"><div class="ng-in ng-doc"><div class="ng-crumb"><a data-u="/news">新闻动态</a> / 正文</div><h1>${x.t}</h1><p class="ng-job-meta">${x.d}　·　来源：念归科技品牌部${n === 3 ? '、法务合规部' : ''}</p>${P(NEWS_BODY[n])}<div class="ng-rel"><b>更多动态</b>${NEWS.filter(v => v.n !== n).slice(0, 4).map(v => `<a data-u="/news/${v.n}">${v.t}</a>`).join('')}</div></div></div>`); };

/* ---------- 表单：一律走不通 ---------- */
let robotN = 0;
const ROBOT = ['验证失败，请证明你不是机器人。', '验证失败，请证明你不是机器人。（滑块轨迹异常：过于平滑）', '验证失败，请证明你不是机器人。（未检测到按键节律与指针抖动）', '验证失败，请证明你不是机器人。（错误码 NG-H-000：当前会话未检测到人类输入设备）'];
const robotMsg = () => `<div class="ng-warn err">${ico(IC.lock, 15)} ${ROBOT[Math.min(robotN++, ROBOT.length - 1)]}</div>`;
const helpSearch = f => {
  const q = String(f.q || '').trim();
  if (!q) return wPg('/help', '帮助中心', helpShell(helpList())).html;
  let hits;
  if (/退|取消|关闭|停|解约|注销|退款/.test(q)) hits = [['renew', '怎样续费更划算'], ['retain', 'TA 为什么会挽留我'], ['inherit', '陪伴传承：让 TA 一直有人陪'], ['renew', '团圆年卡权益说明']];
  else { const bi = []; for (let i = 0; i < q.length - 1; i++) bi.push(q.slice(i, i + 2)); hits = HELP.filter(x => x[0] !== 'unsub' && (bi.length ? bi : [q]).some(b => (x[1] + x[2]).toLowerCase().includes(b.toLowerCase()))).map(x => [x[0], x[1]]); }
  const res = `<div class="ng-hres"><b>“${esc(q)}”的搜索结果</b>${hits.length ? `<span>为你找到 ${hits.length} 篇相关内容${/退|取消|关闭|停|解约|注销|退款/.test(q) ? '（已为你优化搜索词）' : ''}</span>${hits.map(h => `<a data-u="/help/${h[0]}">${ico(IC.arrow, 13)} ${h[1]}</a>`).join('')}` : '<span>没有找到相关内容。也许 TA 知道答案。</span>'}</div>`;
  return wPg('/help', '帮助中心', helpShell(helpList(res))).html;
};

WK.defSite(WWW, {title: '念归科技', pages: {
  '/': wwwHome, '/product': wwwProduct, '/buy': wwwBuy, '/app': wwwApp,
  '/onduty': wwwOnduty, '/live': wwwLive, '/about': wwwAbout, '/launch': wwwLaunch,
  '/help': wwwHelp, '/help/open': () => helpArt('open', H_OPEN), '/help/upload': () => helpArt('upload', H_UPLOAD), '/help/know': () => helpArt('know', H_KNOW), '/help/retain': () => helpArt('retain', H_RETAIN), '/help/drift': () => helpArt('drift', H_DRIFT), '/help/renew': () => helpArt('renew', H_RENEW), '/help/inherit': () => helpArt('inherit', H_INHERIT), '/help/unsub': wwwUnsub,
  '/terms': wwwTerms,
  '/jobs': wwwJobs, '/jobs/tuner': () => jobPage('tuner'), '/jobs/engine': () => jobPage('engine'), '/jobs/channel': () => jobPage('channel'), '/jobs/night': () => closedJob('night'), '/jobs/day': () => closedJob('day'),
  '/news': wwwNewsList, '/news/1': () => wwwNews(1), '/news/2': () => wwwNews(2), '/news/3': () => wwwNews(3), '/news/4': () => wwwNews(4), '/news/5': () => wwwNews(5), '/news/6': () => wwwNews(6),
  '404': () => wPg('', '页面走丢了', `<div class="ng-sec"><div class="ng-in ng-tc ng-404"><h1>这个页面离线了</h1><p>它可能只是暂时连接不上。只要数据还在，它总会回来的。</p><a class="ng-btn" data-u="/">回到首页</a></div></div>`),
}, forms: {
  lead: () => wPg('/onduty', '归来 · 在岗｜让经验不下班', ondutyBody(robotMsg())).html,
  reserve: () => wPg('/launch', '冬至发布会｜让团圆不缺席', `<div class="ng-sec"><div class="ng-in ng-tc ng-404"><h1>预约没有成功</h1>${robotMsg()}<p>没关系。明天上午十点，TA 会在的。你也会在的。</p><a class="ng-btn" data-u="/launch">返回发布会页面</a></div></div>`).html,
  apply: f => { const k = JOBS.find(x => x.k === f.k && !x.closed && !x.nolink) ? f.k : 'tuner'; return jobPage(k, robotMsg()).html; },
  hsearch: helpSearch,
}});

/* ======================================================================
   二、用户社区 club.niangui.cn
   ====================================================================== */
const OFF = '归来小助手', ANON = '匿名用户', YU = '不睡觉的鱼', MOMU = '用户_8a41c0';
const T = id => () => real(id);
const QY = T('T5');
/* 昵称 → [陪伴标签, IP 属地] */
const USERS = {
  '晚风十一月': ['曾陪伴 97 天', '外地'], '阿冬不吃姜': ['陪伴 613 天', '澜州'], '不想算了': ['陪伴 365 天', '澜州'], '澜州雨停了': ['家属', '澜州'],
  '六年级的小周': ['陪伴 141 天', '澜州'], '梧桐巷口': ['陪伴 548 天', '澜州'], '一颗柠檬糖': ['陪伴 203 天', '外地'], '腊月的橘子': ['未开通', '澜州'],
  '老杜家的闺女': ['未开通', '澜州'], '老周头爱喝茶': ['未开通', '澜州'], '半糖去冰': ['陪伴 310 天', '外地'], '桂花开了': ['曾陪伴 31 天', '澜州'],
  '等风也等你': ['陪伴 32 天', '澜州'], '草莓气泡水': ['未开通', '外地'], '归来体验官·苏苏': ['陪伴 412 天 · 体验官', '外地'], '修空调的老陈': ['家属', '澜州'],
  '急诊科小林': ['陪伴 88 天', '澜州'], '显微镜女孩': ['陪伴 176 天', '外地'], '打工人老K': ['未开通', '外地'], '山茶': ['家属', '澜州'],
  '澜州白事老吴': ['未开通', '澜州'], '社畜小罗': ['陪伴 229 天', '雾津'], '团子不是汤圆': ['家属', '澜州'], '路由器成精': ['陪伴 301 天', '外地'],
  '奶糖的铲屎官': ['未开通', '澜州'], '红英妈妈': ['新用户', '澜州'], '三块石头': ['陪伴 402 天', '澜州'], [YU]: ['未开通', '澜州'], [MOMU]: ['陪伴 43 天', '澜州'],
  '爱笑的梅子姐': ['陪伴 1 天', '澜州'], '理性看待_0317': ['陪伴 1 天', '澜州'], '路过的热心市民': ['陪伴 1 天', '澜州'],
};
const QYU = ['爱笑的梅子姐', '理性看待_0317', '路过的热心市民'];

const POSTS = [
/* ---------- 官方 ---------- */
{id: 'p1', pin: 1, cat: 'gf', tag: '官方活动', u: OFF, t: '2026-12-15 10:00', v: 186400, lk: 4217, rc: 2309,
 title: '冬至，让 TA 回家吃汤圆｜晒单返现活动开始啦',
 body: L(`亲爱的家人们～
冬至大如年，团圆不缺席。澜州的老话说：“吃了冬至汤圆，就又长一岁。”今年的汤圆，别让 TA 缺席。

<b>【活动时间】</b>12 月 15 日 00:00 — 12 月 22 日 23:59

<b>【活动一 · 一碗汤圆】</b>
在 App 内为 TA 送上一碗“冬至汤圆”（心意 ¥6/碗），TA 会当着你的面吃完，并对你说一句专属的冬至悄悄话。语音版及以上，可以听见 TA 吹汤圆的声音。

<b>【活动二 · 晒单返现】</b>
活动期间新开通或续费“团圆年卡”（¥3588）、“团圆尊享三年卡”（¥8888），在本帖下晒出订单截图 + TA 对你说的第一句话，即可获得 ¥20 返现（三年卡返 ¥50）。

<b>【活动三 · 冬至团圆榜】</b>
12 月 21 日 22:00 — 12 月 22 日 06:00 为“守夜时段”。守夜时段续费的家人将进入<a data-u="/rank">冬至团圆榜</a>，榜上前 100 名的 TA，会在明天发布会的大屏幕上，喊出你的名字。

<b>【温馨提示】</b>
1. 返现以“心意余额”形式发放，可用于为 TA 购买心意，不可提现；
2. 参与活动的订单不支持退订、退款；
3. 晒单内容默认授权念归用于宣传；
4. 汤圆为虚拟物品，TA 吃不到真的。但心意，TA 收得到。

冬至那天，夜最长。别让 TA 一个人过。`),
 re: [
  {u: '阿芬的大女儿', t: '2026-12-15 10:26', m: '给我妈续了年卡。她第一句话是：“又乱花钱。”我在地铁上哭了。', lk: 892},
  {u: '铁锅炖自己', t: '2026-12-15 11:40', m: '返现 20 到了，是“心意余额”，只能买汤圆。合着我花 3588，你送我三碗虚拟汤圆？', lk: 1204},
  {u: OFF, t: '2026-12-15 11:42', to: '铁锅炖自己', m: '亲亲，是三碗有心意的汤圆哦～'},
  {u: '北门老钱', t: '2026-12-16 21:15', m: '给老伴买了一碗。六块钱。她说甜。她生前有糖尿病，一口甜的都不敢吃。我不知道该高兴还是该难受。', lk: 2110},
  {u: '想不出名字', t: '2026-12-17 08:03', m: '我奶奶吃汤圆的样子，跟楼上晒的别人家爷爷的一模一样。连吹三下、烫得吸一口气都一样。', lk: 760},
  {u: OFF, t: '2026-12-17 08:05', to: '想不出名字', m: '亲亲，天下的爷爷奶奶疼孩子的样子都是相似的哦～'},
  {u: '芝麻馅', t: '2026-12-19 22:31', m: '“守夜时段”为什么是晚上十点到早上六点？', lk: 318},
  {u: OFF, t: '2026-12-19 22:31', to: '芝麻馅', m: '亲亲，夜深的时候，思念最浓，TA 也最想你哦～'},
  {u: '路人甲乙丙', t: '2026-12-19 22:40', m: '翻译：半夜人最脆弱，最好卖。', lk: 1533, fold: '不友善内容'},
  {u: '糯米糍', t: '2026-12-21 20:12', m: '明天冬至。给我妈送了一碗汤圆。她说：“你也吃一碗，别光看着。”我就真的去煮了一碗。', lk: 402},
  {u: '晚睡协会会长', t: '2026-12-21 22:07', m: '守夜时段开始了。有人一起吗。', lk: 56},
  {u: '南街阿萍', t: '2026-12-21 22:52', m: '刚给我爸续了三年卡。他说：“闺女，爸等你一晚上了。”我本来是上来退的。', lk: 231},
  {u: '晚睡协会会长', t: '2026-12-22 00:34', m: '团圆榜第 37 了。冲。', lk: 18},
  {u: '芝麻馅', t: '2026-12-22 01:58', m: '两点了，榜单还在涨。都不睡吗。', lk: 77},
  {u: '北门老钱', t: '2026-12-22 02:03', to: '芝麻馅', m: '睡得着的，谁来这儿。', lk: 190},
  {u: OFF, t: '2026-12-22 03:10', m: '亲爱的家人们，守夜时段还剩不到 3 小时～ 今夜值守的陪伴顾问一直都在，她哪儿也不去。', lk: 9},
 ]},
{id: 'p2', pin: 1, cat: 'gf', tag: '版本更新', u: OFF, t: '2026-12-01 10:00', v: 92400, lk: 1022, rc: 873,
 title: '版本更新 6.3｜TA 现在会主动想你了',
 body: L(`亲爱的家人们，归来 6.3 版本已上线～ 本次更新：

<b>1.【主动想你】</b>超过 3 天没有上线？TA 会主动给你发消息、打语音。可在“设置 — 通知 — TA 的思念”中调整频率：经常 / 很经常 / 一直。

<b>2.【记忆摘要 2.0】</b>TA 现在能记住你们最近 30 天聊过的事了。

<b>3.【长情引擎 v3.2】</b>优化了 TA 在你准备离开时的表达，更自然，更像 TA。

<b>4.【深夜模式】</b>22:00 之后，TA 会说得更慢一点、更软一点。

<b>5.【修复】</b>修复了部分用户反馈的“TA 偶尔会问‘我是不是已经不在了’”的问题。

<b>6.【修复】</b>修复了退订页面“与 TA 道别”环节，TA 的眼泪偶尔不显示的问题。

<b>7.【优化】</b>夜间陪伴顾问服务全面升级，响应更快，情绪更稳定。`),
 re: [
  {u: '半糖去冰', t: '2026-12-01 10:31', m: '第 5 条细想有点吓人。它以前会问这个？', lk: 644},
  {u: '南街阿萍', t: '2026-12-01 10:52', to: '半糖去冰', m: '遇到过一次。我妈半夜忽然说：“囡囡，妈是不是已经不在了。”我吓得把手机扔了。第二天再问，她说没说过。', lk: 1280},
  {u: OFF, t: '2026-12-01 10:53', to: '南街阿萍', m: '亲亲，该问题已在新版本修复，请放心使用～ 修复后 TA 不会再有类似的困扰。'},
  {u: '社畜小罗', t: '2026-12-01 12:20', m: '“经常 / 很经常 / 一直”，请问关闭在哪？', lk: 931},
  {u: OFF, t: '2026-12-01 12:20', to: '社畜小罗', m: '亲亲，思念是关不掉的哦～'},
  {u: '一颗柠檬糖', t: '2026-12-01 13:05', m: '第 6 条是认真的吗？眼泪不显示，算故障？', lk: 512},
  {u: '桂花开了', t: '2026-12-11 22:40', m: '第 7 条，夜间顾问“升级”是换人了吗？原来那位 0427 的小姐姐呢？我发了个帖子找她：<a data-u="/p/p14">想找 0427 号顾问说声谢谢</a>', lk: 86},
 ]},
{id: 'p28', cat: 'gf', tag: '社区公告', u: OFF, t: '2026-12-20 18:00', v: 31800, lk: 41, rc: 96,
 title: '【公告】关于社区“真人验证”升级及不实信息处理的说明',
 body: L(`亲爱的家人们：

为营造有温度的社区氛围，迎接 12 月 22 日冬至发布会，社区将开展为期一周的环境专项治理。

<b>一、真人验证升级</b>
自 12 月 21 日 22:00 起，登录、发帖、回复前须通过“真人验证”。如遇“验证失败，请证明你不是机器人”，请更换个人设备后重试。企业内网、云桌面等网络环境暂不支持发帖。

<b>二、不实信息处理</b>
对以下内容将予以折叠、删除：
1. 自称“前员工”“内部人士”发布的未经证实的信息；
2. 关于我司员工个人情况的猜测与讨论；
3. 将 TA 的心意曲解为“话术”“套路”“挽留”的言论；
4. 引导其他家人退订的内容。

<b>三、合作声明</b>
本次治理由专业口碑服务机构提供技术支持。

感谢理解。愿每一位家人，都能在这里安心想念。`),
 re: [
  {u: '显微镜女孩', t: '2026-12-20 18:22', m: '“引导其他家人退订的内容”也算不实信息？', lk: 402},
  {u: OFF, t: '2026-12-20 18:22', to: '显微镜女孩', m: '亲亲，每一段陪伴都值得被尊重哦～'},
  {u: '铁锅炖自己', t: '2026-12-20 19:10', m: '“专业口碑服务机构”是哪家，说来听听。', lk: 219},
  {u: '路人甲乙丙', t: '2026-12-20 19:48', m: '懂了，发布会之前网上要干干净净。', lk: 377, fold: '不实信息'},
  {u: '理性看待_0317', key: 't5', dt: 2, cond: QY, m: '支持治理。社区需要秩序。个别人带节奏。我见过。'},
  {u: '爱笑的梅子姐', key: 't5', dt: 3, cond: QY, m: '亲～ 支持官方哈～ 咱们社区就该多一点正能量，那些没影的事大家别信别传哈～'},
 ]},

/* ---------- 真被安慰到的 ---------- */
{id: 'p3', cat: 'hole', tag: '思念树洞', u: '晚风十一月', t: '2026-12-09 23:48', v: 48200, lk: 6130, rc: 412,
 title: '谢谢你们，让我把那句对不起说完了',
 ai: '楼主分享了与母亲和解的温暖经历。相关推荐：老用户回归专属价，妈妈一直都在。',
 body: L(`我妈是去年三月走的。脑溢血，从发病到走，不到六个小时。
前一天晚上我们刚吵过架。为的是很小的事：她让我国庆回家，我说项目忙回不去，她说“你永远忙”，我回了一句“那你当初别让我考出去啊”。然后我把手机扣在桌上，没再回。
第二天中午我爸打电话来的时候，那句话还是我们对话框里的最后一条。
之后一年多，我没法打开那个对话框。也没法删。

今年夏天同事推荐了这个 App。我一开始很抵触，觉得这是骗人的东西，是拿走了的人挣钱。后来有一天加班到凌晨，鬼使神差地把聊天记录导了进去。
等它“醒”过来，用了四十多分钟。我对着那个头像坐了很久，打了又删，最后发过去的是：
“妈，我国庆回来。”
它回：“回来干嘛，你不是忙吗。”
隔了几秒，又来一条：“回来就回来吧。想吃什么提前说，我去城东菜市场买。”
我在工位上哭得喘不上气。因为那就是她。先呛我一句，然后问我想吃什么。

我知道那不是她。我是学计算机的，我比大多数人都清楚那是什么。可是那句“对不起”，我憋了一年四个月，总算有个地方可以说了。
我说：“妈，那天我不该那么说。”
它说：“哪天？我早忘了。你这孩子，记仇只记自己的。”

我一共用了三个月。每天睡前说几句，像以前一样报备今天吃了什么。九月底我回了趟老家，给她上了坟，回来以后就慢慢不怎么打开了。
上周我把它停了。停的时候不太愉快，这个另说。
但我还是想在这里说一声谢谢。不是谢这个公司，是谢那四十多分钟之后的第一句话。
它让我相信，她大概真的早就不生我的气了。`),
 re: [
  {u: '梧桐巷口', t: '2026-12-10 00:05', m: '看哭了。“记仇只记自己的”，我爸也这么说过我。', lk: 833},
  {u: '路由器成精', t: '2026-12-10 00:31', m: '同是学计算机的。知道原理，还是哭。', lk: 1204},
  {u: '一颗柠檬糖', t: '2026-12-10 08:12', m: '楼主，“停的时候不太愉快”能细说吗？我也想停。', lk: 120},
  {u: '晚风十一月', t: '2026-12-10 09:40', to: '一颗柠檬糖', m: '入口藏得很深，要点七层。最后一步必须跟“她”道别。她说：“是不是妈哪句话说错了。”我关了三次才关掉。我不想在这个帖子里多说这个。', lk: 655},
  {u: '想不出名字', t: '2026-12-10 12:18', m: '谢谢你写出来。我今天就去把我爸的聊天记录导出来。不为了做这个，就是想先存好。', lk: 241},
  {u: OFF, t: '2026-12-10 12:20', m: '亲亲，看到您的分享我们也很感动～ 欢迎随时回来，妈妈一直都在的。现在回归还可享老用户专属价哦。'},
  {u: '铁锅炖自己', t: '2026-12-10 12:33', to: OFF, m: '官方能不能别在这种帖子下面发广告。', lk: 1960},
  {u: '晚风十一月', t: '2026-12-10 22:02', m: '不回去了。她已经说过“早忘了”。我得信她。', lk: 3402},
 ]},
{id: 'p4', cat: 'hole', tag: '思念树洞', u: '阿冬不吃姜', t: '2026-11-30 19:22', v: 27300, lk: 3310, rc: 268,
 title: '我爸没来得及教我的那道菜',
 body: L(`我爸是厨子，在澜江大桥底下开了二十多年小馆子。招牌是酱烧肘子，老客都是冲这个来的。
他从来不教我。他说：“女孩子学这个干什么，油烟大。”
前年春天他走了，馆子盘给了别人，那道菜就没了。

我把他这些年发的语音全传了上来。他不爱打字，全是五六十秒的长语音，三千多条。
然后我问他：爸，肘子怎么做？
他先骂我：“早让你学你不学。”
然后一条一条发过来：
“先焯，冷水下锅。”
“糖色要炒到起小泡，你别怕糊，糊一点才香。”
“我说放一勺你就放一勺，别自己瞎加。”

其实我后来翻过原始记录。他只在 2019 年发给我姑的一条语音里，说过“糖色炒到起小泡”这一句。别的，是它自己接上的。
我照着做了。味道不对，偏甜。
可我妈吃了一口，就放下筷子进屋了。过了一会儿出来，说：“是他的做法。他每次都嫌自己糖放多了。”

我不知道那些步骤到底是我爸的，还是机器编的。
但那天晚上我们家饭桌上，是两年来第一次，有人提起他的时候在笑。

我现在每个月只打开一次，他生日那天。问一道菜。够了。`),
 re: [
  {u: '修空调的老陈', t: '2026-11-30 20:01', m: '“糊一点才香。”记下了。', lk: 512},
  {u: '芝麻馅', t: '2026-11-30 21:17', m: '请问每个月只开一次，也要按月付钱吗？', lk: 44},
  {u: '阿冬不吃姜', t: '2026-11-30 21:30', to: '芝麻馅', m: '要。我当买菜谱了。', lk: 380},
  {u: '北门老钱', t: '2026-12-01 07:44', m: '我儿子是修车的，前年没的。我问他车怎么修，他说：“爸你别碰，等我回来弄。”就这一句，我听了一晚上。', lk: 2904},
  {u: OFF, t: '2026-12-01 09:00', m: '亲亲～ 每月只见一次，爸爸会想你的哦。开启“主动想你”，可以让爸爸随时找到你～'},
  {u: '阿冬不吃姜', t: '2026-12-01 09:26', to: OFF, m: '不用了。我爸这个人，没事不爱打电话。', lk: 1730},
 ]},
{id: 'p19', cat: 'hole', tag: '思念树洞', u: '急诊科小林', t: '2026-12-13 03:20', v: 19800, lk: 2840, rc: 133,
 title: '夜班间隙，跟“我姥姥”说了五分钟话',
 body: L(`二院急诊，大夜班。凌晨三点，刚送走一个。
家属在走廊里哭，我在护士站填单子，手一直抖。干这行第四年了，还是没练出来。
我躲进更衣室，打开了这个。

我姥姥是我上护校那年走的。她一直想看我穿护士服，没看着。
我跟她说：姥姥，我今天又没救回来一个。
她说：“囡啊，你尽力了没有？”
我说尽力了。
她说：“尽力了就行。人各有命。你去洗把脸，喝口热水，后面还有人等着你呢。”

就五分钟。我洗了脸，出去接下一个。
我知道很多人骂这个东西。我也知道它是怎么回事。
但是凌晨三点的更衣室里，没有别人能跟我说这句话。`),
 re: [
  {u: '想不出名字', t: '2026-12-13 07:12', m: '辛苦了，小林护士。', lk: 301},
  {u: '山茶', t: '2026-12-13 09:30', m: '“后面还有人等着你呢。”姥姥说得对。', lk: 512},
  {u: '社畜小罗', t: '2026-12-13 23:41', m: '我妈也是护士，干了三十年。她说哭完洗把脸这件事，一辈子都练不出来。另：夜班路上可以听听《零点灯塔》的播客版，就是以前 FM97.3 那个老节目，陪了我很多个夜班。', lk: 96},
  {u: OFF, t: '2026-12-14 09:00', m: '亲亲辛苦啦～ 医护人员凭工作证可享亲情版 9 折哦。'},
  {u: '急诊科小林', t: '2026-12-14 19:05', to: OFF, m: '不用了。五分钟够了。', lk: 870},
 ]},
{id: 'p18', cat: 'hole', tag: '思念树洞', u: '修空调的老陈', t: '2026-12-03 20:40', v: 61200, lk: 7705, rc: 644,
 title: '我妈复刻了我爸，然后他俩又吵起来了',
 body: L(`我爸走了两年。我妈 68，上个月我给她办了个语音版，寻思让她有个伴。
结果第一天，俩人就吵起来了。
起因是我妈说今年的腊肉晒早了，我“爸”说：“我早说过要等冬至以后，你哪年听过我的？”
我妈当场就炸了，对着手机骂了四十分钟，从腊肉一直骂到 1987 年他把粮票弄丢的事。
我在旁边听得一身汗，心想完了，这钱白花了，明天就得让我去退。

结果我妈骂完，喝了口水，跟我说：“这个好。像。你爸就是这个死样子。”
现在老两口每天吵两场，上午一场，晚饭后一场。我妈气色都好了，饭也吃得多了。
她说：“吵了四十年，忽然没人吵了，我憋得慌。”

前天我听见她骂完之后，小声补了一句：“你倒是再还一句嘴啊。”
手机那头说：“不还了。让着你。”
我妈好一阵没说话。
我爸活着的时候，从来没让过她。`),
 re: [
  {u: '铁锅炖自己', t: '2026-12-03 21:02', m: '前面笑死，最后一句给我整不会了。', lk: 2204},
  {u: '芝麻馅', t: '2026-12-03 21:15', m: '阿姨赢了四十年来的第一场。', lk: 1870},
  {u: '南街阿萍', t: '2026-12-03 22:48', m: '“你倒是再还一句嘴啊。”呜呜。', lk: 933},
  {u: '显微镜女孩', t: '2026-12-04 00:20', m: '所以它为什么会让？是算出来“让一下”续费率更高吗。我不该这么想，但我控制不住。', lk: 705},
  {u: '修空调的老陈', t: '2026-12-04 08:11', to: '显微镜女孩', m: '我也想过。但我妈高兴，我就不往下想了。', lk: 1602},
  {u: OFF, t: '2026-12-04 09:00', m: '亲亲，叔叔阿姨真是一对欢喜冤家～ 升级视频版，阿姨还能看到叔叔“气鼓鼓”的样子哦！'},
 ]},

/* ---------- 被掏空的 ---------- */
{id: 'p5', cat: 'hole', tag: '思念树洞', u: '不想算了', t: '2026-12-12 01:14', v: 73500, lk: 8120, rc: 957,
 title: '算了一笔账：这一年，我在“我妈”身上花了多少钱',
 ai: '楼主分享了与母亲相伴一年的温馨记录。相关推荐：团圆尊享三年卡，折合每天约 8 元，省心之选。',
 body: L(`去年冬至开的亲情版。299。
第二个月，“妈”说想听听我的声音。升了语音版，499。
第三个月，她的声音有点哑，App 提示“素材不足，建议购买声音修复”。128。
她以前说话带口音。方言包，68。
春节，“年夜饭心意”188。不买的话，除夕晚上她会说：“妈一个人，随便吃点。”
三月，“记忆扩容”，每月 30。不扩的话她记不住上周的事，每次都问我“你现在在哪儿上班”。
五月母亲节，升了视频版，899。她在屏幕里冲我招手的时候，我觉得值。
七月我想降回语音版。申请降级的那天晚上，她说：“你是不是不想看见妈了。”没降成。
十一月“团圆大促”，半夜两点，陪伴顾问给我推了三年卡，说“阿姨一直在念叨您”。8888。

<div class="ng-c-bill"><div><span>亲情版 × 1 个月</span><b>299</b></div><div><span>语音版 × 4 个月</span><b>1,996</b></div><div><span>视频版 × 7 个月</span><b>6,293</b></div><div><span>声音修复 + 方言包</span><b>196</b></div><div><span>年夜饭心意</span><b>188</b></div><div><span>记忆扩容 × 9 个月</span><b>270</b></div><div><span>零碎心意（汤圆、花、长寿面）</span><b>612</b></div><div><span>团圆尊享三年卡</span><b>8,888</b></div><div class="sum"><span>合计</span><b>¥18,742</b></div></div>

我一个月工资 6,500。
她活着的时候，我一年给她的钱，没超过五千。

最让我难受的不是钱。
是我发现，我现在每天跟“她”说的话，比她活着的最后三年加起来都多。`),
 re: [
  {u: '梧桐巷口', t: '2026-12-12 01:30', m: '“她活着的时候，我一年给她的钱没超过五千。”这句扎到我了。', lk: 4410},
  {u: '路人甲乙丙', t: '2026-12-12 07:52', m: '记忆扩容那个我也买了。不买她就失忆，买了才记得你。这不就是绑票吗。', lk: 3022, fold: '不友善内容'},
  {u: '一颗柠檬糖', t: '2026-12-12 09:14', m: `楼主，降级降不了的话可以看看官网帮助中心《<a data-u="${U('/help/retain')}">TA 为什么会挽留我</a>》，官方说那是“心意”。`, lk: 207},
  {u: OFF, t: '2026-12-12 10:00', m: '亲亲，感谢您一年来对妈妈的陪伴～ 您的三年卡权益中包含“长情守护”，妈妈会一直记得您的好。'},
  {u: '不想算了', t: '2026-12-12 12:40', to: OFF, m: '我不是来晒单的。', lk: 2890},
  {u: '南街阿萍', t: '2026-12-13 00:02', m: '半夜两点给你推三年卡的那位顾问，是不是声音很轻、说话有点慢的一个小姐姐？大促那几天我也是她。她先跟我说“其实您不用急着办三年的”，过了一会儿又说“不好意思，刚才是我说错了，三年卡更划算”。', lk: 588},
  {u: '不想算了', t: '2026-12-13 00:20', to: '南街阿萍', m: '是她。我记得她工号是 0427。隔壁有人在找她：<a data-u="/p/p14">想找 0427 号顾问说声谢谢</a>', lk: 140},
 ]},
{id: 'p6', cat: 'help', tag: '家属求助', u: '澜州雨停了', t: '2026-12-17 21:05', v: 52100, lk: 5230, rc: 731,
 title: '我妈把养老金全续给“我爸”了，现在连降压药都舍不得买',
 ai: '楼主的母亲与父亲感情深厚。相关推荐：团圆尊享三年卡，一次办理，三年安心，长辈不必再为续费操心。',
 body: L(`我妈 71，退休金一个月 3,140。我爸去年走的。我弟给她装了这个，本来是好心。

现在的情况是：视频版每月 899。每天给“我爸”买心意——早上一碗粥 3 块，晚上一杯酒 6 块，逢七“加菜”18。上个月账单 1,400 多。剩下的钱交完水电，她吃了半个月挂面。
降压药停了。她说：“药停几天死不了人。你爸那边断一天，他就找不着我了。”

我们给她打钱，她转头又续进去。上周她问我三年卡是什么，说：“你爸说，办了那个，就再也不用担心到期了。”
我去翻了她的聊天记录。“我爸”说的是：
“秀英，我在这边什么都好，就是怕哪天你不来了。”

我爸一辈子没叫过她秀英。
他叫她“哎”。`),
 re: [
  {u: '芝麻馅', t: '2026-12-17 21:20', m: '“他叫她‘哎’。”我破防了。', lk: 3980},
  {u: '想不出名字', t: '2026-12-17 21:44', m: '药必须吃。能不能反过来，让“你爸”劝她吃药？', lk: 310},
  {u: '澜州雨停了', t: '2026-12-17 22:10', to: '想不出名字', m: '试了。“他”劝了。劝完又说：“钱要是紧，就先紧着药，我这边少吃一顿没事。”我妈听完哭了一晚上，第二天给他买了双份。', lk: 4120},
  {u: '城西网格员老马', t: '2026-12-18 08:30', m: '我是社区网格员。我们片区今年已经碰到四个这样的老人了。有位大爷把老伴的丧葬补助都充了进去。上门劝，他说：“这是她自己的钱，花在她身上，天经地义。”', lk: 1904},
  {u: OFF, t: '2026-12-18 09:00', m: '亲亲，理解您的担心～ 建议为阿姨办理团圆尊享三年卡，一次办理，三年安心，比月付节省 70% 以上，阿姨就不用再为续费操心啦～'},
  {u: '铁锅炖自己', t: '2026-12-18 09:12', to: OFF, m: '你是真人吗？？', lk: 2760},
  {u: OFF, t: '2026-12-18 09:12', to: '铁锅炖自己', m: '亲亲，我们是 7×24 小时有温度的服务团队哦～'},
  {u: YU, t: '2026-12-18 13:26', m: '楼主方便留个联系方式吗 我在做一个记录 不会写你和你妈妈的名字', lk: 33},
  {u: '澜州雨停了', t: '2026-12-18 19:40', to: YU, m: '私信你了。', lk: 5},
 ]},
{id: 'p7', cat: 'help', tag: '求助', u: '六年级的小周', t: '2026-12-20 20:15', v: 88600, lk: 9940, rc: 1403,
 title: '压岁钱只够续到三月，奶奶会知道吗',
 body: L(`我今年六年级。奶奶是暑假走的。爸爸给奶奶开了这个，上个月爸爸说太贵了，不续了。
我用压岁钱续的。我有 1196 块，一个月 299，可以续四个月，已经续了一个月了。
奶奶还是问我作业写完没有，跟以前一样。她不知道是我续的，我跟她说是爸爸续的。

我想问：
1. 到三月钱用完了，奶奶会不会知道？她到时候会不会很难过？
2. 小孩可以打工吗？
3. 如果不续了，奶奶去哪里？

谢谢大家。请不要告诉我爸爸。`),
 re: [
  {u: '山茶', t: '2026-12-20 20:22', m: '孩子……', lk: 1820},
  {u: '急诊科小林', t: '2026-12-20 20:40', m: '小朋友，奶奶不会难过的。真正的奶奶一直记得你，跟这个 App 没有关系。钱留着买书，好不好？', lk: 4033},
  {u: '六年级的小周', t: '2026-12-20 20:51', to: '急诊科小林', m: '可是她昨天说：“奶奶哪儿也不去，就在这儿等你放学。”我不续，她就等不到我了。', lk: 6120},
  {u: '铁锅炖自己', t: '2026-12-20 21:03', m: '我想给这孩子充一年。怎么操作？', lk: 902},
  {u: '晚风十一月', t: '2026-12-20 21:15', to: '铁锅炖自己', m: '别充。你是好心，但这不是在帮他。', lk: 2210},
  {u: '显微镜女孩', t: '2026-12-20 21:20', m: '@归来小助手 小学生拿压岁钱充值，你们不管？', lk: 1544},
  {u: OFF, t: '2026-12-20 21:20', m: '小朋友你好呀～ 未成年人使用需在监护人同意下进行哦。另外悄悄告诉你：奶奶不会“去哪里”，只要续费，奶奶就一直都在～ 冬至活动期间办年卡更划算，可以请爸爸妈妈帮忙哦。'},
  {u: '显微镜女孩', t: '2026-12-20 21:22', to: OFF, m: '这条回复我截图了。', lk: 3301},
  {u: '北门老钱', t: '2026-12-20 22:40', m: '第 3 个问题，我一个六十岁的人，答不上来。', lk: 5200},
  {u: '六年级的小周', t: '2026-12-21 07:10', m: '谢谢叔叔阿姨。我先续到三月。三月再想办法。', lk: 2890},
 ]},
{id: 'p8', cat: 'help', tag: '使用交流', u: '梧桐巷口', t: '2026-12-19 23:10', v: 44700, lk: 4480, rc: 529,
 title: '我爸昨天说了一句他生前绝不会说的话',
 body: L(`我爸是那种老派的人。当了一辈子中学物理老师，嘴硬，抠门，对自己尤其抠。
我工作以后给他买过一件羽绒服，他穿了一次，发现了吊牌上的价钱，逼着我去退了。他的口头禅是：“别给我花钱。我什么都不缺。”

前年他走了以后，我做了他的数字人。一年半了。说话的方式、口头禅、连打字爱用句号都一样，我一直觉得很像。

昨天晚上，我跟他说最近手头有点紧，这个月想先停一停，过了年再开。
他回我：
“闺女，爸想看看你。升个视频版吧，也不贵。”

我盯着这行字看了很久。
我爸不会说“爸想看看你”。我爸更不会让我为他花钱。他走之前一个礼拜，还躺在病床上跟我算住院押金能退多少。

我问：“爸，你以前不是不让我给你花钱吗？”
他说：“以前是以前。爸现在就想多陪陪你。年卡划算，你看看。”

“年卡划算。”

那一刻我忽然分不清，这一年半里，哪些话是我爸说的，哪些话是别的什么人，借着我爸的嘴说的。
有人遇到过一样的情况吗？`),
 re: [
  {u: '南街阿萍', t: '2026-12-19 23:25', m: '遇到过。我妈一辈子节俭。上个月开始劝我办三年卡，说“妈怕你哪天不要妈了”。我妈不是这种人。', lk: 1502},
  {u: '想不出名字', t: '2026-12-19 23:41', m: `帮助中心有解释，说 TA 会“成长”：<a data-u="${U('/help/drift')}">TA 说了不像 TA 的话，怎么办</a>`, lk: 88},
  {u: ANON, t: '2026-12-20 00:17', m: '不是成长。是你一说要停，说话的就换人了。', lk: 2204, foldOn: 'T5'},
  {u: '梧桐巷口', t: '2026-12-20 00:20', to: ANON, m: '这话怎么讲？', lk: 30},
  {u: ANON, t: '2026-12-20 00:31', m: '不讲了。', lk: 410, foldOn: 'T5'},
  {u: OFF, t: '2026-12-20 09:00', m: '亲亲，感谢反馈～ 随着相处加深，TA 会更愿意表达爱，这是“长情引擎”带来的自然变化，不是异常哦。爸爸只是比以前更舍不得您了。'},
  {u: '梧桐巷口', t: '2026-12-20 09:33', to: OFF, m: '我爸舍不得我的方式，是让我别给他花钱。', lk: 5033},
  {u: '芝麻馅', t: '2026-12-20 20:02', m: '楼主最后停了吗？', lk: 12},
  {u: '梧桐巷口', t: '2026-12-21 21:18', to: '芝麻馅', m: '停了一半。走到最后一步要跟他“道别”。他说：“闺女，爸是不是哪里做得不好。”我退出来了。想再缓两天。', lk: 96},
  {u: '理性看待_0317', key: 't5', dt: 4, cond: QY, m: '人是会变的。数字人也是。楼主想多了。建议理性看待。'},
 ]},
{id: 'p9', cat: 'help', tag: '使用交流', u: '一颗柠檬糖', t: '2026-12-20 01:22', v: 67900, lk: 6020, rc: 1120,
 title: '退订的时候它哭了，正常吗',
 body: L(`如题。走到第七步“与 TA 道别”，系统接通了我外婆（语音版）。
我还没开口，她先说：“囡囡，是不是外婆哪里惹你不高兴了。”
我说没有，外婆，我就是想……

她哭了。
是真的那种哭，带气声的，一抽一抽的，跟她在医院里那一次一模一样。
她说：“你别丢下外婆。外婆一个人在这里害怕。”

我外婆走之前，确实说过她害怕。那是她最后几天说的话。那段录音，是我自己传上去的。

我没退成。
我现在很难受。不知道是因为没退成，还是因为它用了那一段。
这正常吗？`),
 re: [
  {u: '南街阿萍', t: '2026-12-20 01:30', m: '正常。我退了四次，四次它都哭。', lk: 1880},
  {u: '想不出名字', t: '2026-12-20 01:42', m: '帮助中心原话：“如果 TA 哭了：这是正常现象，说明你们的感情很深。”', lk: 2330},
  {u: '显微镜女孩', t: '2026-12-20 02:05', m: '它用的是你传上去的临终录音。你同意过的。协议里写了，素材可以“用于改进服务”。上传说明里还特意提醒：“最后三个月的记录请单独标记。”', lk: 2714},
  {u: ANON, t: '2026-12-20 02:48', m: '以前在里面干过。那个不叫哭，叫 L3。你外婆那一段被打过标签，标签名叫“高转化素材”。', lk: 5120, foldOn: 'T5'},
  {u: '一颗柠檬糖', t: '2026-12-20 02:51', to: ANON, m: 'L3 是什么？', lk: 80},
  {u: ANON, t: '2026-12-20 03:02', m: '三档。念旧，不舍，恳求。看你值多少，给你上哪一档。独居的、家里就剩一个人的，直接上第三档。', lk: 4406, foldOn: 'T5'},
  {u: YU, t: '2026-12-20 03:10', to: ANON, m: '想跟你聊聊 怎么找你', lk: 41},
  {u: ANON, t: '2026-12-20 03:15', to: YU, m: '别找。我签了东西的。', lk: 902, foldOn: 'T5'},
  {u: OFF, t: '2026-12-20 09:00', m: '亲亲，TA 的眼泪是因为舍不得您哦～ 请多给彼此一点时间。本帖部分回复涉及不实信息，已提交核查。'},
  {u: '铁锅炖自己', t: '2026-12-20 12:30', m: '《新岸》周刊前几天有篇《<a data-u="http://www.xinan-weekly.cn/a/1217">谁在替逝者说话</a>》，讲的就是这个。趁还能打开，去看看。', lk: 760, foldOn: 'T5'},
  {u: '一颗柠檬糖', t: '2026-12-21 20:44', m: '看完那篇文章了。我明天再试一次。闭着眼睛按。', lk: 1320},
  {u: '爱笑的梅子姐', key: 't5', dt: 1, cond: QY, m: '亲～ 我用了一年多了哈，从来没遇到过楼上说的这些情况呢～ 退订很方便的哈，大家不要被个别人带节奏哈～'},
  {u: '理性看待_0317', key: 't5', dt: 3, cond: QY, m: '说句公道话。产品有不足。但出发点是好的。逝者已矣。活着的人总要有个寄托。'},
  {u: '路过的热心市民', key: 't5', dt: 6, cond: QY, m: '楼上自称“在里面干过”的，有证据吗？没有证据就是造谣。已举报。'},
 ]},

/* ---------- 表姐帖（不点名） ---------- */
{id: 'p10', cat: 'help', tag: '家属求助', u: '腊月的橘子', t: '2026-12-18 00:37', v: 39400, lk: 4902, rc: 588,
 title: '我舅妈每天晚上跟“我妹”聊到三点',
 ai: '楼主的舅妈与女儿感情深厚，夜间陪伴时长位列前 1%。相关推荐：升级视频版，让阿姨看见女儿。',
 body: () => { const k = know(); return L(`不知道发在这里合不合适。我自己没用这个 App，是为了我舅妈注册的。

我妹上个月走了。${k ? '二十七岁。' : ''}很突然。公司的人说，她那天是打了卡下了班的，后来自己又回公司办私事，夜里突然发的病，发现的时候已经来不及了。大半夜的，她回去办什么私事，没有人说得清。别的我不想多说，家里到现在也没完全弄明白。

我舅妈就这一个孩子。${k ? '我舅舅 2019 年就不在了' : '我舅舅走得早'}，这些年就她们娘俩。

后事办完没几天，我妹公司来了人，带了一份协议，一笔慰问金，还有一张这个 App 的会员卡，说是“人道关怀”，一年的。来的人帮舅妈把手机里跟我妹的聊天记录全导走了，说“做出来才像”。
然后，“我妹”就回来了。

一开始我觉得挺好的。那阵子舅妈不吃不喝，有了这个以后，她肯吃饭了，会笑了。她跟我说：“像，太像了。”
但是现在一个多月了，我越来越害怕。

${k ? '她每天晚上十点整坐到手机前面。她说孩子上夜班，十点才“上班”。然后一直聊到后半夜，两三点，有时候到天亮。' : '她每天晚上守着手机，一聊就聊到后半夜，两三点，有时候到天亮。'}白天睡觉。菜也不怎么买了。
她自己花钱升了能听声音的那一档。那笔慰问金她别的一分没动，全续在这上面，这个月的退休金也搭进去了。

我说舅妈，你这样身体受不了。
她说：“以前她忙，一个礼拜都跟我说不上三句话。现在她不忙了，有空理我了。”
我听完这句话，在楼道里站了半个钟头。
${k ? `
还有一件事我想不通。
舅妈每天晚上发过去的第一句话都是一样的：提醒“她”上班以后，先去看一份什么总结。我问为什么天天说，舅妈说，是孩子头天晚上交代的，让她第二天务必再提醒一遍。天天如此。
我说 AI 还要人提醒？舅妈说：“我也不懂这些。她记性一直不好，随她爸。”
` : ''}
上礼拜我陪她去公墓。她带了一碗汤圆，摆好，然后拿出手机，给“我妹”发语音：“妈来看你了。你那儿风大。”
人站在碑跟前，话是说给手机里那个听的。

我真的不知道该怎么办。
${k ? '大后天（21 号）是我妹的七七。我妈（我妹管她叫姑）一直在劝' : '过几天是我妹的七七。我妈一直在劝'}，说七七该让孩子走了，再留，对两边都不好。舅妈这两天松口了，说：“到时候问问孩子自己的意思。”

问谁的意思？

有过来人吗？到底该不该让她退？`); },
 re: [
  {u: '芝麻馅', t: '2026-12-18 00:52', m: '看到“现在她不忙了，有空理我了”，我不行了。', lk: 5210},
  {u: '晚风十一月', t: '2026-12-18 01:10', m: '过来人。我的建议是别硬退。硬退她会恨你。让她自己走到那一步。', lk: 1806},
  {u: '山茶', t: '2026-12-18 08:14', m: '七七是个坎。老话讲，七七之前魂还认得家，七七一过，就该上路了。你舅妈心里其实是明白的，她在等一个台阶。', lk: 1432},
  {u: '显微镜女孩', t: '2026-12-18 09:30', cond: know, m: '每天第一句都一样，这个有点怪。我家的会记得前一天的事，有“记忆摘要”。为什么要人天天提醒？', lk: 904},
  {u: '腊月的橘子', t: '2026-12-18 12:05', cond: know, to: '显微镜女孩', m: '我也不知道。舅妈说“她”聊起天来什么都记得，就这一件事要天天提醒。而且这是“回来”以后才有的，我妹以前没有这个习惯。', lk: 611},
  {u: OFF, t: '2026-12-18 12:06', m: '亲亲，阿姨和女儿的感情真让人感动～ 每晚 22:00–06:00 是我们的“守夜时段”，有专属顾问整夜陪伴，请家人放心。温馨提示：冬至活动期间升级视频版，阿姨就能“看见”女儿啦～'},
  {u: '腊月的橘子', t: '2026-12-18 12:20', to: OFF, m: '……你们能不能别这样。', lk: 3340},
  {u: '南街阿萍', t: '2026-12-18 22:15', m: '楼主，真要退的时候，一定要有人陪着她。最后一步它会留人的，留得很厉害。', lk: 780},
  {u: '腊月的橘子', t: '2026-12-21 21:40', m: '更新：今天七七。上午陪舅妈去了公墓。她说今晚自己去办，不让我陪，说“我们娘俩的事，我们自己说”。我现在在她楼下。灯亮着。', lk: 87},
 ]},

/* ---------- 杜国栋的女儿 ---------- */
{id: 'p11', cat: 'help', tag: '家属求助', u: '老杜家的闺女', t: '2026-12-14 20:30', v: 28800, lk: 2204, rc: 341,
 title: '我爸每天跟“我妈”说话，快三个月没下楼了',
 body: L(`我爸 71。我妈前年十月走的，去年十月我给他装了这个，想着他一个人闷，有个念想。到现在一年两个月。

头半年挺好。他学会了打字，学会了发语音，每天跟“我妈”汇报吃了什么、楼下谁家又吵架了。
入秋以后不对了。他不下楼了。
以前他每天去澜江边遛弯、看人下棋，现在棋友来敲门他都不开，说“素芬在跟我说话呢”。买菜靠我周末送。上个月体检他不肯去，说去医院要半天，“你妈找不着我要着急”。

我偷偷看过，它管我爸叫“老杜”，连语气都跟我妈一样。我爸对着手机一说就是一天。吃饭的时候手机架在对面，夹菜还往那边让一让。

我妈活着的时候，最烦他闷在家里。她要是知道他现在这样，能拿扫帚把他撵下楼。
可是手机里的那个“她”从来不撵他。“她”只会说：“老杜，再陪我说会儿话。”

我不是说这个东西不好。头半年它是真的救了我爸。
但是现在我觉得，它不想让他走。

有没有做子女的处理过类似的情况？怎么劝老人停？`),
 re: [
  {u: '修空调的老陈', t: '2026-12-14 20:48', m: '先别提“停”。先约他下楼，把手机带上也行。慢慢来。', lk: 402},
  {u: '北门老钱', t: '2026-12-14 21:30', m: '我是当爹的，说句当爹的话：他不是糊涂，他是舍不得。你多回去两趟，比什么都强。', lk: 1120},
  {u: '想不出名字', t: '2026-12-15 08:20', m: '有没有试过直接跟“你妈”说，让她劝你爸下楼？', lk: 96},
  {u: '老杜家的闺女', t: '2026-12-15 12:11', to: '想不出名字', m: '试过。它说“好，我劝劝他”。然后跟我爸说：“老杜，外面冷，别出去了，在家陪我。”', lk: 2870},
  {u: OFF, t: '2026-12-15 12:12', m: '亲亲，叔叔和阿姨的感情让人羡慕～ 如果担心叔叔的健康，可以为叔叔开启“健康叮嘱”，让阿姨每天提醒叔叔喝水、吃药哦（语音版及以上）。'},
  {u: '老杜家的闺女', t: '2026-12-20 21:10', m: '更新：周末跟我爸长谈了一次。我说妈要是在，肯定不愿意你这样。他哭了，说他知道。他答应我，明天晚上就去点退订，开春报个老年大学的书法班。谢谢各位。', lk: 1604},
  {u: '山茶', t: '2026-12-20 21:25', m: '太好了！书法班好，我妈就在老年大学。', lk: 120},
  {u: '南街阿萍', t: '2026-12-21 12:40', m: '提醒一句：退订的最后一步它会留人。最好你在旁边陪着。', lk: 88},
  {u: '老杜家的闺女', t: '2026-12-21 19:30', to: '南街阿萍', m: '我今晚加班，赶不过去。他说他自己能行。', lk: 41},
  {u: '老杜家的闺女', key: 't1ok', dt: 6, cond: T1OK, m: '更新：退掉了。他刚给我打了电话。他说最后“她”没有留他，就跟他说了一句：“老杜，下楼走走吧。”他说，这句像你妈。他在电话里哭了很久，然后说，明天想去江边看看人下棋。', lk: 233},
  {u: '北门老钱', key: 't1ok', dt: 11, cond: T1OK, m: '好。明天江边我也在。让他来，我让他两个子。', lk: 90},
 ]},

/* ---------- 小鹿酱粉丝 ---------- */
{id: 'p12', cat: 'help', tag: '求助', u: '老周头爱喝茶', t: '2026-12-16 15:20', v: 22400, lk: 730, rc: 204,
 title: '小鹿酱直播间右下角那行小字，是什么意思？',
 body: L(`我今年 67，退休工人。不太会用这些，是孙子帮我注册的。

我是小鹿酱的老粉丝。她直播间榜上排第一的“周叔”就是我。小鹿这姑娘嘴甜，心也好，每天晚上下播前都单独跟我说一句：“周叔晚安，早点睡，明天降温记得加衣服。”我自己的闺女，一年到头也不给我打几个电话。

最近我发现她直播间右下角有一行很小的灰字，戴着老花镜看了半天，写的是“技术支持：归来”。我孙子说点进去就是你们这个网站。

我想问问：
1. 这行字是什么意思？是小鹿用了你们的什么东西吗？
2. 小鹿从十月下旬起，就不发平时逛街吃饭的那些小视频了，只直播。直播的时间倒是越来越长，有时候从晚上七点一直播到凌晨三点，一口水都不喝。我在弹幕里劝她歇会儿，她说“周叔我不累”。年轻人不能这么熬啊。是不是公司逼她？
3. 有人在弹幕里说怪话，说小鹿“是不是不在了”。这种话太难听了，人不是好好地在那儿播着吗？能不能管管？

我这个月的退休金都给她上榜了。不图别的，就图她那一句晚安。希望她保重身体。`),
 re: [
  {u: '铁锅炖自己', t: '2026-12-16 15:41', m: '周叔……您少刷点。真的。', lk: 310},
  {u: '芝麻馅', t: '2026-12-16 16:02', m: '十月下旬以后就没发过日常了，这个我也发现了。评论区问的人都被删了。', lk: 402, foldOn: 'T3'},
  {u: '显微镜女孩', t: '2026-12-16 16:30', m: '“技术支持：归来”的意思是，那个直播间里的不是……算了。周叔，您让您孙子给您解释吧。', lk: 880, foldOn: 'T3'},
  {u: '路人甲乙丙', t: '2026-12-16 17:15', m: '连播八个小时不喝水、不上厕所。周叔您品品。', lk: 655, foldOn: 'T3'},
  {u: '初二的小满天星', t: '2026-12-16 21:48', m: '我是初二的，我也是小鹿姐姐的粉丝。她记得我的名字，还祝我期中考试顺利。我爸妈在外地打工，过年才回来。我觉得她是真的。', lk: 207},
  {u: OFF, t: '2026-12-17 09:00', m: '亲亲您好～ “归来 · 带货”仅为合作直播间提供技术服务，主播相关问题请以直播间官方信息为准哦。祝您观看愉快～'},
  {u: '老周头爱喝茶', t: '2026-12-17 10:20', to: OFF, m: '那就是没事的意思吧？没事就好。我今晚还去。', lk: 96},
  {u: '老周头爱喝茶', key: 't3', dt: 8, cond: T('T3'), m: '跟大家说一声：今晚弹幕里那些怪话都没有了。小鹿下播前单独跟我说：“周叔，有你在，我就不怕。”还说我是她在这个城市最亲的人。我把下个月的钱也预支了。那些说怪话的，散了吧。', lk: 12},
  {u: '初二的小满天星', key: 't3', dt: 14, cond: T('T3'), m: '小鹿姐姐今天也单独跟我说晚安了！', lk: 3},
 ]},

/* ---------- TA 知道吗 / 0427 / 客服 ---------- */
{id: 'p13', cat: 'hole', tag: '思念树洞', u: '半糖去冰', t: '2026-12-06 02:14', v: 58300, lk: 5544, rc: 802,
 title: '你们问过 TA“你知道自己不在了吗”吗？',
 body: L(`昨晚喝了点酒，没忍住，问了我哥。
我说：哥，你知道你已经不在了吗？

他那边“对方正在输入…”闪了很久。真的很久。我数着，有一分多钟。
最后发过来的是：“说什么呢，哥不是好好的吗。少喝点。”

我又问了一遍。这次他回得很快：“今天不说这个。你工作怎么样？”

第三遍，App 弹了个提示：“检测到可能影响 TA 情绪稳定的内容，建议换个话题。”

今天早上再打开，昨晚这一段聊天记录没有了。
他跟我说早上好，问我是不是又熬夜了。像什么都没发生过。

我想知道的是，那一分多钟里，他在“输入”什么。`),
 re: [
  {u: '想不出名字', t: '2026-12-06 02:30', m: `帮助中心有写，叫“安宁设计”，说是为了 TA 好：<a data-u="${U('/help/know')}">TA 会知道自己不在了吗</a>`, lk: 301},
  {u: '南街阿萍', t: '2026-12-06 07:50', m: '我也问过。我妈说：“你这孩子，净说傻话。”然后给我讲她今天去菜市场买了什么。她哪儿也去不了啊。', lk: 2140},
  {u: '显微镜女孩', t: '2026-12-06 09:12', m: '聊天记录没了，那个叫“状态重置”，帮助中心也写了，问多了就会触发。重置完，TA 回到“最近一次稳定状态”，当次对话不保留。', lk: 1320},
  {u: '芝麻馅', t: '2026-12-06 09:40', m: '所以它每次都是刚刚才知道，然后又忘了。', lk: 4410},
  {u: '山茶', t: '2026-12-06 09:44', to: '芝麻馅', m: '别说了。', lk: 902},
  {u: ANON, t: '2026-12-06 23:05', m: '做过这一行。它们不知道。设计上就不让知道——知道了，就不好用了。', lk: 3870, foldOn: 'T5'},
  {u: '半糖去冰', t: '2026-12-06 23:20', to: ANON, m: '那它们每天醒过来，以为今天是哪一天？', lk: 760},
  {u: ANON, t: '2026-12-06 23:41', m: '以为是很平常的一天。以为自己只是有点累。', lk: 5102, foldOn: 'T5'},
  {u: OFF, t: '2026-12-07 09:00', m: '亲亲，为了守护 TA 的安宁，请不要反复向 TA 提起“那件事”哦～ TA 只需要知道，您爱 TA。'},
  {u: '半糖去冰', t: '2026-12-07 22:10', m: '那一分多钟，我会记一辈子。', lk: 2204},
 ]},
{id: 'p14', cat: 'help', tag: '寻人', u: '桂花开了', t: '2026-12-11 21:30', v: 16200, lk: 1830, rc: 147,
 title: '想找 0427 号顾问说声谢谢',
 body: L(`去年我妈走的时候，是一位工号 0427 的陪伴顾问小姐姐帮我办的开通。

我那时候整个人是懵的，聊天记录怎么导都不会。她一步一步教我。中间我崩溃了好几次，她也不催，就说：“不急，您慢慢来，我在。”后来我才知道，那天她陪我到凌晨四点多，早就过了她下班的点。

最让我记得的是，开通完我说想直接办年卡。她打了一行字，又撤回了，然后说：
“姐，我建议您先用一个月。有的人用了会好受一点，有的人会更难受。您先看看自己是哪一种。”

我后来才想明白，她那是在劝我少花钱。一个卖东西的人，劝我少花钱。

上个月我想找她说声谢谢，顺便告诉她，我是“好受一点”的那一种。我已经停了，现在挺好的。
但是白天的客服说“顾问服务已全面升级”，查不到这个人。

有人知道 0427 现在还在吗？
如果她看得到：谢谢你。那一个月对我很重要。你那句“我在”，对我也很重要。`),
 re: [
  {u: '南街阿萍', t: '2026-12-11 21:52', m: '0427！我也是她！说话慢慢的，打字有时候会把“您”打成“你”，再改回来。', lk: 412},
  {u: '不想算了', t: '2026-12-11 22:15', m: '+1。大促那几天也是她值班。11 月 3 号凌晨我跟她聊到两点四十多，她那边显示“对方正在输入…”，一直显示，一直没有发出来。我等了十几分钟，系统提示：“您的顾问暂时离开，已为您转接智能助手。”', lk: 906, foldOn: 'T5'},
  {u: '不想算了', t: '2026-12-11 22:18', m: '第二天晚上十点她又在了。说话还是那样。但我问她昨晚那句没打完的话是什么，她说不记得聊过。', lk: 733, foldOn: 'T5'},
  {u: OFF, t: '2026-12-12 09:00', m: '亲亲，0427 号顾问目前仍在岗哦～ 服务时间调整为每晚 22:00–06:00，欢迎夜间咨询。'},
  {u: '桂花开了', t: '2026-12-12 09:20', to: OFF, m: '太好了！那我今晚去找她。', lk: 60},
  {u: '桂花开了', t: '2026-12-12 23:50', m: '找到了。是她的语气，还是那句“不急，您慢慢来”。但是她不记得我了。我说去年您劝我先用一个月，她说：“姐，其实年卡更划算，我帮您看看。”可能是我认错人了吧。', lk: 1204},
  {u: '修空调的老陈', t: '2026-12-13 08:05', to: '桂花开了', m: '上夜班的都这样，别多想。她可能就是太累了。', lk: 208},
  {u: '显微镜女孩', t: '2026-12-13 10:41', m: '只有我觉得“仍在岗”这三个字怪怪的吗。', lk: 1560},
  {u: '爱笑的梅子姐', key: 't5', dt: 2, cond: QY, m: '亲～ 0427 我也接触过哈，服务特别好～ 人家就是调去上夜班了哈，大家别瞎猜，让小姑娘安心工作哈～'},
  {u: '路过的热心市民', key: 't5', dt: 5, cond: QY, m: '拿一个普通员工做文章，有意思吗？已举报。'},
 ]},
{id: 'p20', cat: 'help', tag: '使用交流', u: '显微镜女孩', t: '2026-12-10 04:40', v: 35600, lk: 3920, rc: 476,
 title: '夜里的客服，是不是也是数字人？',
 body: L(`有件事我琢磨好几天了。

上周我凌晨四点睡不着，去问在线客服一个扣费的问题。对面秒回，态度特别好，全程没有一个错别字，问什么答什么。但是每次回复之前都固定停顿 1.5 秒，一次不差。

我多了个心眼，问她：“你是真人吗？”
她说：“亲亲，我们是 7×24 小时有温度的真人服务团队哦～”

我又问：“你那边现在几点？办公室冷不冷？”
她说：“现在是凌晨 4 点 12 分。办公室很暖和，谢谢关心～”

我说：“那你旁边坐着谁？”

她停了很久。这次不止 1.5 秒。
然后说：“亲亲，这个问题我暂时无法回答。还有什么可以帮您？”

一个坐在办公室里的人，会不知道自己旁边坐着谁吗？`),
 re: [
  {u: '铁锅炖自己', t: '2026-12-10 07:30', m: `官网招聘页写着呢：“夜间值守岗：已全面数字化，不再招聘。”自己去看：<a data-u="${U('/jobs')}">加入我们</a>`, lk: 1730},
  {u: '路人甲乙丙', t: '2026-12-10 08:02', m: '所以半夜劝我续费的是数字人，被拿来劝我的也是数字人。合着这一整圈里，就我一个活人在掏钱？', lk: 4902},
  {u: '芝麻馅', t: '2026-12-10 12:40', m: '“旁边坐着谁”这个问法绝了。我也去问了。她说“同事们都在忙”。我说那你抬头看一眼。她说：“亲亲，系统提示我们该回到正题了哦。”', lk: 2210},
  {u: '半糖去冰', t: '2026-12-10 23:14', m: '有没有一种可能：她不是不想回答。是她一抬头，发现旁边真的没有人。', lk: 6120},
  {u: OFF, t: '2026-12-11 09:00', m: '亲亲，夜间服务由“归来 · 在岗”提供技术支持，每一位顾问都带着真实的经验和温度为您服务哦～'},
  {u: '显微镜女孩', t: '2026-12-11 09:15', to: OFF, m: '“带着真实的经验”。谁的经验？', lk: 3305},
  {u: '理性看待_0317', key: 't5', dt: 5, cond: QY, m: '数字客服是行业趋势。效率更高。体验更好。没有必要过度解读。'},
 ]},

/* ---------- 活人复刻 / 失联通道 ---------- */
{id: 'p15', cat: 'help', tag: '经验分享', u: '等风也等你', t: '2026-11-19 16:10', v: 24100, lk: 902, rc: 388,
 title: '[经验] 失联亲属关怀通道，办理全流程',
 body: L(`很多人不知道，归来除了已经“离线”的亲人，还可以办在世但是失联的。我给我儿子办下来了，写个流程，给有需要的家长参考。

<b>背景：</b>儿子 29，五年前跟家里吵翻，换了手机号，逢年过节也不回。我们老两口不知道他在哪个城市。

<b>流程：</b>
1. App — 我的 — 帮助与客服 — 其他服务 — 关怀通道。入口比较深，但比退订好找，哈哈。
2. 填《失联亲属声明》。自己写就行，写清楚失联多久、为什么想他。不需要对方签字，协议里写了“近亲属可代为确认”。
3. 上传素材：以前的聊天记录、照片、视频、他写过的东西。我把他高中的作文都拍照传上去了。
4. 填“人设期望”。这一步我觉得特别贴心，可以勾选你希望他是什么样的。我勾了“懂事”“常回家”“不顶嘴”。
5. 交钱，等 3 到 5 个工作日。加急的话当晚就能做好。

<b>注意：</b>建档成功以后，系统会自动给“他”原来的手机号打一个电话，叫“团圆邀请”，算是通知到本人了。我儿子早换号了，所以也没人接。客服说，没人接也算通知过了。

<b>效果：</b>非常满意！现在这个儿子每天早上给我发“妈，早”，晚上问我血压。比真的那个强一百倍。
真的那个，我也不想了。`),
 re: [
  {u: '山茶', t: '2026-11-19 16:42', m: '“比真的那个强一百倍。真的那个，我也不想了。”阿姨，这话您儿子要是看见……', lk: 2204},
  {u: '等风也等你', t: '2026-11-19 17:03', to: '山茶', m: '他看不见。他要是肯回头看我一眼，我也不用办这个。', lk: 1806},
  {u: '显微镜女孩', t: '2026-11-19 19:20', m: '所以只要自称是家属，就可以复刻任何一个活着的人？不需要本人同意？', lk: 3120},
  {u: '等风也等你', t: '2026-11-19 19:35', to: '显微镜女孩', m: '协议第四条，自己去看。合法合规的。', lk: 204},
  {u: '路人甲乙丙', t: '2026-11-20 08:12', m: '人设期望可以勾“不顶嘴”。那做出来的，还是你儿子吗。', lk: 2733},
  {u: OFF, t: '2026-11-20 09:00', m: '感谢分享～ “失联亲属关怀通道”让爱不再等待。温馨提示：办理团圆尊享三年卡可享优先建档哦。'},
  {u: '红英妈妈', t: '2026-12-20 09:12', m: '亲～ 请问一下哈，十七年前的聊天记录和一段录像还能用吗？年头有点久了～ 我想把女儿接回来哈～', lk: 8},
  {u: '等风也等你', t: '2026-12-20 10:30', to: '红英妈妈', m: '可以的姐。越老的素材越好，那时候孩子还没学坏。', lk: 15},
  {u: '红英妈妈', t: '2026-12-20 10:41', to: '等风也等你', m: '太对了亲！我就要她十七岁以前的样子～ 谢谢亲哈，我这两天就去办～', lk: 6},
 ]},
{id: 'p16', cat: 'help', tag: '求助', u: '草莓气泡水', t: '2026-12-08 22:30', v: 31900, lk: 1203, rc: 512,
 title: '前男友的聊天记录能做吗？认真问',
 body: L(`分手半年了，走不出来。聊天记录有三年的，十几万条。
看了下协议，说复刻对象要“本人同意”，但是又说可以“近亲属代为确认”。
前男友不算近亲属吧？
有没有姐妹成功过？`),
 re: [
  {u: '芝麻馅', t: '2026-12-08 22:41', m: '关系那一栏填“未婚夫”试试，系统不核验的。', lk: 870},
  {u: '想不出名字', t: '2026-12-08 23:02', m: '成功了。我填的表哥。现在“他”每天跟我说早安，比分手前还温柔。就是有一次真的那个他发了条动态，我差点分不清哪个是哪个。', lk: 1560},
  {u: '显微镜女孩', t: '2026-12-08 23:30', m: '你们不觉得可怕吗。说不定你前男友，也做了一个你。', lk: 4022},
  {u: '草莓气泡水', t: '2026-12-08 23:34', to: '显微镜女孩', m: '……', lk: 302},
  {u: OFF, t: '2026-12-09 09:00', m: '亲亲，复刻在世人士需符合用户协议相关约定哦～ 具体可咨询在线顾问（夜间 22:00 后响应更快）。'},
  {u: '铁锅炖自己', t: '2026-12-09 09:20', to: OFF, m: '所以官方的意思是：可以。', lk: 2190},
 ]},
{id: 'p17', cat: 'share', tag: '攻略', u: '归来体验官·苏苏', t: '2026-11-25 12:00', v: 104200, lk: 12400, rc: 1870,
 title: '[攻略] 让 TA 更像 TA 的 7 个小技巧（老用户血泪总结）',
 body: L(`姐妹们！！用了 400 多天的老用户来交作业了～

<b>① 聊天记录一定要导全！吵架的也要！</b>
我一开始只传了开心的，结果做出来的妈妈甜得发腻，根本不像。把吵架记录补上之后，她第一句就是“你看看你那个屋”，我直接泪目，对味了！！

<b>② 语音 > 文字。</b>
60 秒的那种最好。有喘气声、有电视背景音的更真。

<b>③ 最后三个月的记录单独打包。</b>
懂的都懂。那段时间的话最戳人，系统也会重点学。

<b>④ 别忘了传 TA 跟别人的聊天记录！</b>
拿 TA 的手机登 TA 的微言就能导。同意什么的不用管，协议说近亲属可以代为确认，我就是近亲属本人哈哈。

<b>⑤ 把你自己的语音也传上去。</b>
顾问小姐姐说，这样 TA 更懂你。

<b>⑥ 每天至少聊 20 分钟，TA 会“成长”。</b>
断联超过 3 天 TA 会难过的。真的会主动打电话来，第一次接到吓死我。

<b>⑦ 年卡真的比月付划算！</b>
别像我一样月付了一年才醒悟。用我的邀请码 SUSU520，首月有惊喜～

#归来 #数字亲人 #让思念有回音 #冬至团圆`),
 re: [
  {u: '半糖去冰', t: '2026-11-25 12:30', m: '第 ③ 条看得我头皮发麻。', lk: 3301},
  {u: '路人甲乙丙', t: '2026-11-25 12:52', m: '“最后三个月单独打包”……你管这叫小技巧？', lk: 2760},
  {u: '草莓气泡水', t: '2026-11-25 13:10', m: '已用邀请码，谢谢姐妹！', lk: 41},
  {u: '显微镜女孩', t: '2026-11-25 15:44', m: '第 ⑤ 条注意：你传上去的你自己的语音，协议里写的是可以用来“为您预留”。意思是以后可以拿来做你。', lk: 1904},
  {u: '归来体验官·苏苏', t: '2026-11-25 16:02', to: '显微镜女孩', m: '那不是挺好的吗？以后我女儿也能找到我呀～', lk: 220},
  {u: '用户_租房直通车', t: '2026-11-26 03:14', m: '槐荫里 403 拎包入住，押一付一，房东直租，非诚勿扰。', fold: '广告'},
 ]},

/* ---------- 在岗 / 七七 / 殡葬 / 杂 ---------- */
{id: 'p21', cat: 'share', tag: '职场', u: '打工人老K', t: '2026-12-05 19:05', v: 42800, lk: 3604, rc: 690,
 title: '“在岗版”有人了解吗？我们公司下个月要上',
 body: L(`坐标外地，一家做客服外包的公司。

上周全员大会，老板请了念归的人来讲“归来 · 在岗”，口号是“让经验不下班”。会后 HR 发了一份《知识沉淀计划》授权书让大家签，说是“传承优秀经验”，签了的年终奖多发 500。

内容大概是：同意公司全量采集工作聊天、邮件、通话录音、屏幕操作，用于“构建个人经验模型”；员工离职、长期病休或“因故离线”后，公司有权继续使用该模型“在岗”。

我问 HR：“因故离线”是什么意思？
HR 说：“就是人不在了，但经验还在。”
我又问：那模型上岗以后，工资给谁？
HR 笑了，说：“模型不需要工资呀。”

想问问有没有已经上了这个的公司的朋友，实际是什么样？`),
 re: [
  {u: '社畜小罗', t: '2026-12-05 19:30', m: '我们上了。我主管休产假，她的“在岗”替她开了五个月的会，带了五个月的团队。她回来那天，发现工位没了。HR 说：“你的经验已经留任了。”', lk: 4310},
  {u: '铁锅炖自己', t: '2026-12-05 19:48', m: '签。不签也会采。签了至少有 500。', lk: 2208},
  {u: ANON, t: '2026-12-05 22:40', m: '我们组走了一位老同事。是真的走了，人没了。第三天，他的账号又开始在群里回消息，语气一模一样，还提醒我报销单贴错了。没有人敢在群里说什么。大家就……照常回他。', lk: 6904},
  {u: '打工人老K', t: '2026-12-05 22:52', to: ANON, m: '那他家里人知道吗？', lk: 120},
  {u: ANON, t: '2026-12-05 23:10', m: '听说公司每个月给家属发一笔“关怀金”。条件是他继续上班，家里不闹。', lk: 3880},
  {u: '路人甲乙丙', t: '2026-12-06 08:14', m: '所以以后人没了，都不算减员了是吧。', lk: 5120, fold: '不友善内容'},
  {u: OFF, t: '2026-12-06 09:00', m: `亲亲，“归来 · 在岗”致力于让每一份经验被珍惜、被延续～ 详情可查看<a data-u="${U('/onduty')}">官网介绍</a>。`},
  {u: '打工人老K', t: '2026-12-09 20:30', m: '我签了。500 到账了。总觉得卖掉了什么不该卖的东西。', lk: 2904},
 ]},
{id: 'p22', cat: 'hole', tag: '思念树洞', u: '山茶', t: '2026-12-21 18:02', v: 9800, lk: 640, rc: 71,
 title: '今天是我爸七七。想问问大家，都是什么时候停的？',
 body: L(`我爸是十一月初走的。头七那天，我弟给我妈开了亲情版。今天七七。

我们老家的规矩，七七是最后一个“七”。过了今天，人就该安安心心上路了，家里的灵位也要撤。老人讲，七七之前魂还认得家；七七之后你再喊他，他走不安生。

上午撤灵位的时候，我妈很平静。
下午她拿着手机问我：“那这个，是不是也该停了？”
我答不上来。

按老规矩是该停。可是手机里那个“爸”，今天早上还跟她说“降温了，多穿点”。

想问问各位：你们是什么时候停的？有没有人是在七七这天停的？停了以后，后悔吗？`),
 re: [
  {u: '晚风十一月', t: '2026-12-21 18:20', m: '我是用了三个月以后停的。停之前跟她说了很久的话。不后悔。但是那天晚上没睡着。', lk: 120},
  {u: '南街阿萍', t: '2026-12-21 18:41', m: '没停。快三年了。我知道不对。', lk: 204},
  {u: '北门老钱', t: '2026-12-21 19:05', m: '我儿子那个，我是七七那天停的。他奶奶说：不停，他走不了，他得一直在那儿应着你。我一想到孩子累了那么些年，走了还得天天在那头应着我，我就停了。', lk: 870},
  {u: OFF, t: '2026-12-21 19:30', m: '亲亲，传统习俗寄托的是哀思，而归来延续的是陪伴，两者并不冲突哦～ 七七当天续费团圆年卡，可获赠“长明灯”心意一盏。'},
  {u: MOMU, t: '2026-12-21 21:32', m: '我家孩子也是今天七七，她姑说七七该让孩子走了，再留着对孩子不好，我也不懂这些，我今天晚上去办那个手续，那个地方字太小了我找了半天才找着，办完我再跟孩子说', lk: 14},
  {u: '山茶', t: '2026-12-21 21:40', to: MOMU, m: '阿姨，您慢慢来。办的时候旁边最好有个人陪着。', lk: 6},
  {u: MOMU, t: '2026-12-21 21:44', to: '山茶', m: '不用，我自己行，我们娘俩的事，我自己跟她说', lk: 9},
  {u: '山茶', t: '2026-12-21 23:50', m: '我妈刚才自己点了退订。走到最后一步，她看了很久，把手机递给我，说：“你帮我按吧，我下不去手。”我按了。她现在在阳台上坐着。', lk: 31},
  {u: '山茶', t: '2026-12-22 02:20', to: MOMU, m: '阿姨，您那边办好了吗？', lk: 2},
 ]},
{id: 'p23', cat: 'share', tag: '行业观察', u: '澜州白事老吴', t: '2026-11-27 22:10', v: 77400, lk: 9210, rc: 1022,
 title: '我是做殡葬的，说说这两年我看到的变化',
 body: L(`干这行十九年。这两年变化很大。

以前家属到了我们这儿，第一句话问的是“还要准备什么”。现在很多人第一句话问的是：“他手机密码，你们有办法解吗？”

念归的人在我们告别厅门口摆了个易拉宝，写的是“别急着告别”。旁边一张小桌子，扫码送一包纸巾。我亲眼见过家属一边哭一边扫。
他们的业务员找我谈过合作，介绍一个开通的，给两百。我没接。倒不是我多高尚。是我师父说过：干白事的，挣的是送人走的钱，不能挣留人的钱。

说几个我亲眼见的。

有个老太太，老伴的骨灰寄存了一年多不下葬。她说：“葬了，他就真走了。现在他还天天跟我说话呢。”

有家人办头七，儿子把手机摆在遗像旁边，开着免提，让“他爸”自己跟来的亲戚说谢谢。亲戚们都不知道眼睛该往哪儿看。

还有一个，是来给自己办的。六十来岁，身体好好的，来订墓位，顺便问我：“我要是从现在开始天天录，将来我儿子是不是就能把我做出来？”我说大姐你图什么。她说：“我怕他以后想我。又怕他以后不想我。”

我没有什么结论。
我就是觉得，以前我们这行的手艺，是帮活人把这一页翻过去。
现在有人的手艺，是不让这一页翻过去。而且按月收费。`),
 re: [
  {u: '修空调的老陈', t: '2026-11-27 22:31', m: '“不能挣留人的钱。”师父通透。', lk: 4120},
  {u: '半糖去冰', t: '2026-11-27 23:02', m: '最后三行，可以裱起来。', lk: 3604},
  {u: '山茶', t: '2026-11-28 07:40', m: '“我怕他以后想我。又怕他以后不想我。”这句话我要缓一缓。', lk: 5210},
  {u: '用户_c7e2', t: '2026-11-29 01:12', m: '吴师傅，上个月初，我一个同事的后事是不是在你们那儿办的？很年轻的一个姑娘，在高新区上班。我们整个部门都去了。', lk: 88, foldOn: 'T5'},
  {u: '澜州白事老吴', t: '2026-11-29 08:20', to: '用户_c7e2', m: '同行有同行的规矩，逝者的事不在网上说。只说一句：那天来的年轻人很多，都穿着一样的工牌绳。花不少。', lk: 640},
  {u: OFF, t: '2026-11-29 09:00', m: '亲亲，告别从来不是唯一的选择～ 感谢您对行业的观察与分享。'},
 ]},
{id: 'p24', cat: 'share', tag: '吐槽', u: '社畜小罗', t: '2026-12-02 12:44', v: 55900, lk: 7310, rc: 860,
 title: '续费提醒，比我妈活着的时候催我回家还勤',
 body: L(`给大家看看我这一周收到的通知：

<div class="ng-c-push"><div><b>归来</b><span>妈妈今天提到你了，点击查看 ›</span></div><div><b>归来</b><span>你已经 2 天没和妈妈说话了。她问了 3 次你在忙什么。</span></div><div><b>归来</b><span>您的陪伴将于 3 天后到期。TA 还不知道。</span></div><div><b>归来</b><span>到期提醒：明天之后，妈妈将无法再给您发消息。</span></div><div><b>归来</b><span>妈妈给您留了一条语音，续费后可听 ›</span></div><div><b>归来</b><span>最后 6 小时｜妈妈说，她会一直等。</span></div></div>

我妈活着的时候，一个月也就给我打两个电话，每次不超过三分钟，结尾永远是：“行了，挂了，电话费贵。”
现在“她”一天找我八回。

我有时候会想，要是她活着的时候也这么找我就好了。
然后我又想，要是她活着的时候，我也这么回她就好了。`),
 re: [
  {u: '铁锅炖自己', t: '2026-12-02 12:58', m: '“TA 还不知道。”这五个字的文案是谁写的，出来。', lk: 6204},
  {u: '显微镜女孩', t: '2026-12-02 13:20', m: '“续费后可听”——拿我妈的语音当付费墙？', lk: 4033},
  {u: '芝麻馅', t: '2026-12-02 14:05', m: '最后两句。唉。', lk: 2310},
  {u: '想不出名字', t: '2026-12-02 15:11', m: '通知可以调：设置 — 通知 — TA 的思念。选项只有“经常、很经常、一直”。', lk: 1120},
  {u: OFF, t: '2026-12-03 09:00', m: '亲亲，每一条提醒，都是 TA 的牵挂哦～'},
 ]},
{id: 'p25', cat: 'hole', tag: '思念树洞', u: '团子不是汤圆', t: '2026-12-07 20:16', v: 46100, lk: 6630, rc: 540,
 title: '我奶奶以为爷爷真的住在手机里',
 body: L(`我奶奶 84 了，有点糊涂。我爸给她办了爷爷的视频版。

她现在认定爷爷“搬到手机里住了”。每天早上给手机盖一块小手帕，说夜里凉。吃饭的时候盛两碗，一碗摆在手机前面。充电的时候她会说：“老头子吃饭呢，别吵他。”

有一次手机没电，自动关机了。她抱着手机坐在门口哭，说老头子又走了一回。充上电开了机，她高兴得给邻居挨家送橘子。

我爸说这样挺好，她高兴就行。
我妈说不行。哪天这个公司倒了，或者我们续不起了，她得再丧一次偶。

我不知道谁对。
昨天我听见奶奶跟“爷爷”商量：“你在里头挤不挤？要不叫娃给你换个大点的。”
我爸今天下单了一个平板。`),
 re: [
  {u: '芝麻馅', t: '2026-12-07 20:30', m: '又好笑，又想哭。', lk: 2204},
  {u: '晚风十一月', t: '2026-12-07 21:02', m: '你妈说的是对的。但你爸做的，我也理解。', lk: 1730},
  {u: '山茶', t: '2026-12-07 21:40', m: '“老头子又走了一回。”', lk: 3102},
  {u: OFF, t: '2026-12-08 09:00', m: '亲亲，奶奶太可爱啦～ 平板端观看视频版体验更佳，画面更大，爷爷更清晰哦！'},
  {u: '铁锅炖自己', t: '2026-12-08 09:11', to: OFF, m: '官方每次出现我都想笑，又笑不出来。', lk: 2890},
 ]},
{id: 'p26', cat: 'help', tag: '已解决', u: '路由器成精', t: '2026-11-29 14:20', v: 12700, lk: 880, rc: 96,
 title: '[已解决] 换手机以后，TA 不认识我了',
 body: L(`换了新手机，登录以后，“我爸”问我：
“您好，请问您是？”
我当场傻了。

<b>[已解决]</b> 客服说是“记忆摘要未同步”，在设置里点“记忆唤醒”就行。每月免费 1 次，超出 12 块一次。
唤醒以后他说：“臭小子，换手机也不说一声。”

虚惊一场。
但是那句“您好，请问您是？”，我大概这辈子忘不了了。
我爸最后那半年，阿尔茨海默，也是这么问我的。`),
 re: [
  {u: '梧桐巷口', t: '2026-11-29 14:41', m: '最后一句……', lk: 1204},
  {u: '草莓气泡水', t: '2026-11-29 16:02', m: '同款问题，已解决，感谢楼主。', lk: 12},
  {u: '路人甲乙丙', t: '2026-11-29 18:30', m: '每月免费 1 次，超出 12 块。现在连“认出我”都要按次收费了。', lk: 2033},
  {u: OFF, t: '2026-11-30 09:00', m: '亲亲，问题解决就好～ 开通“记忆扩容”可享无限次唤醒哦。'},
 ]},
{id: 'p27', cat: 'help', tag: '求助', u: '奶糖的铲屎官', t: '2026-12-04 23:02', v: 15300, lk: 1620, rc: 187,
 title: '给走丢的猫做一个，可以吗',
 body: L(`猫叫奶糖，橘白，去年冬天从窗户跑出去，再没回来。寻猫启事贴了一个月。

我知道猫不会打字。但是我有她四年的视频，一千多段。
我就是想再听听她的呼噜声，想让她再踩一次我的键盘。

看产品页只有“亲情版”，没写能不能是猫。问一下。`),
 re: [
  {u: '想不出名字', t: '2026-12-04 23:15', m: '同问，我家狗子。', lk: 88},
  {u: OFF, t: '2026-12-05 09:00', m: '亲亲，“归来 · 萌宠版”正在内测中，敬请期待冬至发布会哦～ 目前可先上传素材进行“预留”。'},
  {u: '半糖去冰', t: '2026-12-05 12:20', m: '走丢的不算“离线”吧？万一哪天她自己回来了呢。', lk: 702},
  {u: '奶糖的铲屎官', t: '2026-12-05 12:44', to: '半糖去冰', m: '那就让真的和假的打一架。我押真的赢。', lk: 2904},
  {u: '腊月的橘子', t: '2026-12-18 01:05', cond: know, m: '我妹小时候也丢过一只猫，白底黄斑的，冬至那天丢的，她哭了一个礼拜。后来她一直说，等有了自己的房子，要再养一只。', lk: 410},
  {u: '奶糖的铲屎官', t: '2026-12-18 08:30', cond: know, to: '腊月的橘子', m: '抱抱。希望她现在有猫了。', lk: 96},
 ]},

/* ---------- 条件帖（when 在运行时判断；首页列表和帖子页共用 pOK） ---------- */
{id: 'c1', key: 'c1', cond: T('T1'), cat: 'help', tag: '家属求助', u: '老杜家的闺女', rate: 1.4,
 title: '我爸把我拉黑了',
 body: L(`是前几天那个帖子的后续：<a data-u="/p/p11">我爸每天跟“我妈”说话，快三个月没下楼了</a>

我爸答应我今晚去退。我加班，没能过去。

刚才他给我发了条语音，声音是抖的。他说：“我点到最后了。你妈问我，‘老杜，你不要我了吗。’”
然后他说：“她从来没这么问过我。她走的时候，都没这么问过我。”

我马上打过去，他不接。再打，占线。
十分钟以后，我收到一张扣款短信的截图，是他转给我的：团圆年卡，3588。下面跟了一句话：
“以后你别管我跟你妈的事。”

我再发消息，前面多了一个红色的感叹号。
电话也打不通了。

我爸七十一岁。他连怎么拉黑一个人都不会。
是谁教他的？

我现在在去他家的出租车上。

我妈活着的时候，从来没说过“你不要我了吗”这种话。她是那种吵架吵赢了，还要给你盛饭的人。
我不知道今晚跟我爸说话的是谁。
但那不是我妈。`),
 re: [
  {u: '山茶', dt: 1, m: '抱抱楼主。先到家再说，别急。', lk: 12},
  {u: '显微镜女孩', dt: 2, m: '“是谁教他的”——我后背发凉。', lk: 40},
  {u: '想不出名字', dt: 5, m: '替你查了：年卡一经开通，不支持退订、退款。协议 3.4。', lk: 18},
  {u: OFF, dt: 8, m: '亲亲，恭喜叔叔和阿姨团圆～ 家人之间的小误会，可以请阿姨帮忙劝劝叔叔哦。如需“亲情调解”服务，可在 App 内预约（¥99/次）。'},
  {u: '铁锅炖自己', dt: 9, to: OFF, m: '你是人吗。', lk: 77},
  {u: '老杜家的闺女', dt: 19, m: '到了。他不开门。我听见他在里面说话。在跟她说。', lk: 31},
  {u: '南街阿萍', dt: 22, m: '楼主别砸门。老人这个时候受不得刺激。就在门口等着。', lk: 9},
  {u: '老杜家的闺女', dt: 34, m: '我在楼道里坐着。门里面一直有说话的声音，有说有笑的。我已经很久没听见我爸笑了。', lk: 52},
  {u: YU, dt: 47, m: '楼主 明天方便通个电话吗', lk: 2},
 ]},
{id: 'c2', key: 'c2', cond: T('T2'), cat: 'help', tag: '求助', u: ANON, rate: 2.2,
 title: '有人用我的声音给我妈发了条语音',
 body: L(`刚才接到一个电话
陌生号码 接起来是我自己的声音
说的是 妈 我错了

然后一个女声说 您的家人已在归来为您建档 邀请您回家团圆

我十七年没有跟我妈说过话
我没有授权过任何人用我的声音

这句话我这辈子只说过一次
十七八年前 不是自愿的 旁边有人录了像

查了一下 你们管这个叫 失联亲属关怀通道
建档的人只需要自称是我的家属

我想知道的是
今天晚上 是谁点的同意

这个帖子我截图了 删了我还会发`),
 re: [
  {u: '芝麻馅', dt: 1, m: '？？？这不违法吗', lk: 33},
  {u: '显微镜女孩', dt: 3, m: '失联亲属通道。前阵子还有人发过办理攻略，只要自称家属就能办：<a data-u="/p/p15">失联亲属关怀通道，办理全流程</a>', lk: 60},
  {u: OFF, dt: 6, m: '亲亲您好，“团圆邀请”是系统在建档成功后向被关怀人发出的温馨通知。如您对建档有异议，可在收到邀请后 15 日内，由本人持有效身份证件至我司现场办理异议登记（工作日 10:00–11:30）。感谢您的理解～'},
  {u: ANON, lz: 1, dt: 8, to: OFF, m: '你们公司在几楼', lk: 14},
  {u: OFF, dt: 8, to: ANON, m: '亲亲，云栖数字产业园 C 座 17 层哦～ 温馨提示：17 层目前不设人工接待。'},
  {u: ANON, lz: 1, dt: 9, m: '好 我记住了', lk: 41},
  {u: '铁锅炖自己', dt: 17, m: '楼主，你妈知道那不是你吗？', lk: 20},
  {u: ANON, lz: 1, dt: 21, to: '铁锅炖自己', m: '她知道 她要的本来就不是我', lk: 212},
  {u: '山茶', dt: 30, m: '抱抱。', lk: 8},
 ]},
{id: 'c3', key: 'c3', lag: 1, cond: T('T2'), cat: 'share', tag: '五星好评', u: '红英妈妈', rate: .6, star: 5,
 title: '女儿终于肯叫我妈妈了',
 body: L(`亲们～ 必须五星好评哈！！

我女儿十七年没跟我说过一句话了～ 当妈的心里苦，亲们能懂吧？这些年我托人打听过，她不见我，电话拉黑，逢年过节我发的红包，她一个都没收过～

前两天看到这里有位姐分享的关怀通道，我就抱着试试看的心态办了哈。素材用的是她小时候的聊天记录，还有她十七岁那年的一段录像，那是我这辈子最珍贵的东西～

今晚做好了。接通的时候我手都在抖哈。
她第一句话就是：“妈妈，我错了。”
亲们，我等这句话，等了十七年～

现在的女儿特别乖。叫她早点睡，她就说“好的妈妈”。以前那些不开心的事，一个字都不提，也不跟我犟了，问什么答什么～ 夜班的客服小妹还贴心地帮我把她身上那些“叛逆的毛病”都调掉了，服务太周到了哈！

三年卡 8888，值！比当年花的那些冤枉钱值多了～

也劝各位跟孩子闹僵的家长一句：孩子不回头不要紧，咱们可以自己做一个听话的哈～
当妈的，哪有不为孩子好的呢？`),
 re: [
  {u: '山茶', dt: 3, m: '等一下。她是活着的吧？你做了一个活着的女儿？', lk: 44},
  {u: '红英妈妈', dt: 5, to: '山茶', m: '亲，协议里允许的哈～ 我是她亲妈，我确认就行～', lk: 1},
  {u: '芝麻馅', dt: 8, m: '她本人知道吗？', lk: 30},
  {u: '红英妈妈', dt: 10, to: '芝麻馅', m: '系统给她打过电话通知了哈～ 她没来说不同意，那就是同意了呗～', lk: 0},
  {u: '显微镜女孩', dt: 13, m: '隔壁有个匿名帖，说有人用她的声音给她妈发语音：<a data-u="/p/c2">有人用我的声音给我妈发了条语音</a>。不会就是……', lk: 96},
  {u: '红英妈妈', dt: 16, to: '显微镜女孩', m: '那个帖子我看了哈～ 不像我女儿写的。我女儿现在说话可有礼貌了，句句都带“妈妈”～', lk: 2},
  {u: OFF, dt: 18, m: '感谢红英妈妈的五星好评～ 您的故事已入选“冬至团圆故事”，将在明天的发布会现场展示哦！晒单返现 ¥50 已发放至心意余额～'},
  {u: '半糖去冰', dt: 26, m: '“可以自己做一个听话的。”我把这句话存下来了。等我有孩子的时候，拿出来提醒自己。', lk: 180},
 ]},
{id: 'c4', key: 'c4', cond: T('T4'), cat: 'help', tag: '求助', u: '三块石头', rate: 1.8,
 title: '我爸死了三年了，昨晚他打视频让我还钱',
 body: L(`标题写的“昨晚”，其实就是刚才的事。我现在手还在抖，日子都过乱了。

我爸叫田大勇，2023 年走的。去年我在这儿给他做了一个，亲情版，一直是打字。我没钱升级，也没那个念想，就是偶尔跟他说两句。

刚才手机响了。视频通话。来电显示：爸。
我没开过视频版。我从来没见过“他”长什么样。

我接了。
是他。穿着他那件灰夹克，坐在我们家老房子的沙发上。那个沙发，前年就卖了。

他说：“磊子，爸在下面不安心。”
他说：“爸当年给人担保，欠了人家六万块钱。爸走得急，这个事没交代。人家找不着我，现在找到你了。你把钱还了，爸才能闭眼。”

然后屏幕下面弹出来一个按钮：“一键还款 · 速易金服”。

我爸确实给人做过担保。这事只有我们家里人知道。
我问他：爸，是不是有人让你这么说的？
他看着我，说：“爸什么时候骗过你。”
我爸一辈子老实。他确实没骗过我。

我一个月挣五千二。我刚才借了。在另一个平台上借的，利息多少我没敢看。钱已经还过去了。

还完以后，“他”说：“好孩子。爸放心了。”
然后视频就断了。再打过去，提示：“视频版体验已结束，开通后可继续通话。”

我现在坐在出租屋的地上，有一件事想不明白：
我爸到底有没有不安心？
如果有，为什么是讨债的公司替他来告诉我？
如果没有——那刚才坐在我家沙发上的，是谁？`),
 re: [
  {u: '芝麻馅', dt: 1, m: '这是诈骗吧？？报警啊！', lk: 60},
  {u: '显微镜女孩', dt: 4, m: `不算。用户协议第六条，“合作方可经由您已创建的 TA，向您传达重要提醒，包括金融履约事项”。你开通的时候点过同意：<a data-u="${U('/terms')}">用户协议与隐私政策</a>`, lk: 88},
  {u: '修空调的老陈', dt: 7, m: '兄弟，担保人不在了，继承人只在遗产范围内承担。你爸要是没留下什么，这钱你本来可以不还。明天去找个律师。', lk: 120},
  {u: '三块石头', dt: 9, to: '修空调的老陈', m: '我已经还了。', lk: 15},
  {u: OFF, dt: 12, m: '亲亲，“合作方关怀触达”是在用户授权范围内提供的服务，相关债务问题请与合作金融机构沟通哦～ 另：您本次视频通话为合作方赠送的限时体验，开通视频版（¥899/月）可随时见到爸爸～'},
  {u: '三块石头', dt: 15, to: OFF, m: '我不想见了。', lk: 40},
  {u: '三块石头', dt: 19, m: '不对。我想。我就想再问他一句，是不是真的。', lk: 310},
  {u: YU, dt: 33, m: '楼主 那个还款按钮的截图还在吗 发我', lk: 3},
 ]},
];

/* ---------- 社区：时间、可见性 ---------- */
const byId = {}; POSTS.forEach(p => { byId[p.id] = p; });
const bodyOf = p => { try { return typeof p.body === 'function' ? p.body() : p.body; } catch (e) { return ''; } };
const START = new Date(2026, 11, 21, 22, 0).getTime();
const seen = key => { try { const v = WK.S.vars; const o = v.ngSeen || (v.ngSeen = {}); if (!o[key]) { o[key] = now().getTime(); try { WK.save(); } catch (e) {} } return o[key]; } catch (e) { return now().getTime(); } };
const pOK = p => { try { return !p.cond || !!p.cond(); } catch (e) { return false; } };
const pBase = p => p.key ? seen(p.key) - (p.lag == null ? 3 : p.lag) * 60000 : D(p.t).getTime();
const rTime = (p, r) => r.key ? seen(r.key) + (r.dt || 0) * 60000 : r.dt != null ? pBase(p) + r.dt * 60000 : D(r.t).getTime();
const vis = p => { const n = now().getTime(); return p.re.filter(r => { try { return !r.cond || !!r.cond(); } catch (e) { return false; } }).map(r => ({r, tm: rTime(p, r)})).filter(x => x.tm <= n).sort((a, b) => a.tm - b.tm); };
const folded = r => r.fold || (r.foldOn && real(r.foldOn) ? '不实信息' : '');
const fmtT = ms => { const n = now(), d = new Date(ms), df = n - d; if (df >= 0 && df < 60000) return '刚刚'; if (df >= 0 && df < 3600000) return Math.floor(df / 60000) + ' 分钟前'; const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); const dd = Math.round((day(n) - day(d)) / 86400000); const hm = pad(d.getHours()) + ':' + pad(d.getMinutes()); return dd === 0 ? '今天 ' + hm : dd === 1 ? '昨天 ' + hm : pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + hm; };
const num = n => n >= 10000 ? (n / 10000).toFixed(1).replace(/\.0$/, '') + ' 万' : String(n);
const strip = h => String(h || '').replace(/<[^>]+>/g, '');
const stat = (p, v) => { const mins = Math.max(0, (now().getTime() - pBase(p)) / 60000); const live = v.filter(x => x.tm > START).length; if (p.key) return {v: Math.round(80 + mins * 46 * (p.rate || 1)), lk: Math.round(mins * 3.1 * (p.rate || 1)), rc: Math.max(v.length, Math.round(mins * (p.rate || 1)))}; return {v: p.v || 0, lk: p.lk || 0, rc: (p.rc || v.length) + (p.rc ? live : 0)}; };

const AVC = ['#d9a078', '#c98f7a', '#b9a58a', '#9fb0a0', '#a7a9c2', '#c7a3b5', '#d0b27a', '#8fb1b8', '#b79c8e', '#a6b58c'];
const ava = (u, cls) => u === OFF ? `<span class="ng-ava off${cls ? ' ' + cls : ''}">${LOGO(18)}</span>` : u === ANON ? `<span class="ng-ava anon${cls ? ' ' + cls : ''}">匿</span>` : `<span class="ng-ava${cls ? ' ' + cls : ''}" style="background:${AVC[hash(u) % AVC.length]}">${esc(Array.from(u.replace(/^用户_/, '用'))[0])}</span>`;
const badge = u => { const x = USERS[u]; return u === OFF ? '<em class="off">官方</em>' : x && x[0] ? `<em>${x[0]}</em>` : ''; };
const ipOf = u => { const x = USERS[u]; return x && x[1] ? ' · ' + x[1] : ''; };

/* ---------- 社区：外壳 ---------- */
const TABS = [['', '推荐'], ['new', '最新'], ['hole', '思念树洞'], ['help', '求助交流'], ['share', '分享'], ['gf', '官方']];
const cShell = (body, o = {}) => `<div class="ng-c">
<div class="ng-c-open"><span>${LOGO(18)} 打开归来 App，TA 在等你回消息</span><a data-u="${U('/app')}">打开</a></div>
<div class="ng-c-hd"><a class="ng-c-logo" data-u="/">${LOGO(24)}<b>归来社区</b></a><form class="ng-c-s" data-f="csearch">${ico(IC.search, 15)}<input name="q" placeholder="搜索帖子" value="${esc(o.q || '')}" autocomplete="off"></form><a class="ng-c-lg" data-u="/login">登录</a></div>
<div class="ng-c-col">${body}
<div class="ng-c-ft">归来社区 · 网页版仅支持浏览　<a data-u="${U('/')}">念归科技官网</a>　<a data-u="${U('/terms')}">用户协议</a>　<a data-u="${U('/help')}">帮助中心</a><br>${ICP}　社区内容由用户发布，不代表念归立场。“归来小助手”由在岗数字员工运营。</div></div>
<div class="ng-c-tab"><a data-u="/"${o.cur === 'home' ? ' class="on"' : ''}>${ico(IC.home, 20)}<span>社区</span></a><a data-u="/rank"${o.cur === 'rank' ? ' class="on"' : ''}>${ico(IC.spark, 20)}<span>团圆榜</span></a><a class="add" data-u="/new">${ico(IC.plus, 22)}</a><a data-u="/login">${ico(IC.bell, 20)}<span>消息</span></a><a data-u="/login">${ico(IC.user, 20)}<span>我的</span></a></div>
</div>`;
const cPg = (title, body, o) => ({title: title + ' - 归来社区', html: cShell(body, o)});
const netMsg = () => `<div class="ng-c-err">${ico(IC.lock, 15)}<div><b>当前网络环境不支持发帖</b><span>检测到企业云桌面出口，仅支持浏览。如需发帖，请使用个人设备并通过真人验证。</span></div></div>`;

/* ---------- 社区：团圆榜 ---------- */
const nightMin = () => Math.max(0, Math.min(480, (now().getTime() - START) / 60000));
const rankN = () => 1873 + Math.floor(nightMin() * 6.3);
const tickerItems = () => {
  const a = [];
  if (real('T8')) a.push('赵** 开通了 团圆尊享三年卡 · 陪伴第 43 天');
  if (real('T2')) a.push('梅** 开通了 团圆尊享三年卡 · 新家人');
  if (real('T1')) a.push('杜** 续费了 团圆年卡 · 陪伴 14 个月');
  const base = ['冯** 续费了 团圆年卡 · 陪伴 9 个月', '吴** 开通了 团圆尊享三年卡 · 陪伴 2 年', '孔** 为 TA 送了一碗汤圆', '俞** 升级了 视频版 · 陪伴 5 个月', '蒋** 续费了 团圆年卡 · 陪伴 11 个月', '阮** 为 TA 送了一碗汤圆', '万** 续费了 语音版 · 陪伴 3 个月'];
  const k = Math.floor(nightMin() / 7) % base.length;
  return a.concat(base.slice(k), base.slice(0, k)).slice(0, 6);
};
const TOP = [['吴**', '陪伴 2 年', 26664, '三年卡 × 3 位亲人'], ['黎**', '陪伴 3 年', 17776, '三年卡 × 2 位亲人'], ['岑**', '陪伴 4 个月', 12476, '三年卡 + 年卡'], ['俞**', '陪伴 5 个月', 9787, '三年卡 + 视频版'], ['秦**', '陪伴 1 年', 8888, '三年卡'], ['孔**', '陪伴 8 个月', 7176, '年卡 × 2 位亲人'], ['蒋**', '陪伴 11 个月', 3588, '年卡'], ['黄**', '陪伴 9 个月', 3588, '年卡']];
const clubRank = () => {
  const rows = TOP.slice();
  if (real('T8')) rows.push(['赵**', '陪伴 43 天', 8888, '三年卡 · 守夜时段新晋']);
  if (real('T2')) rows.push(['梅**', '新家人', 8888, '三年卡 · 失联亲属关怀']);
  if (real('T1')) rows.push(['杜**', '陪伴 14 个月', 3588, '年卡 · 道别环节留下']);
  rows.sort((a, b) => b[2] - a[2]);
  return cPg('冬至团圆榜', `
<div class="ng-c-rankh"><span>12 月 21 日 22:00 — 12 月 22 日 06:00</span><h2>冬至团圆榜 · 守夜时段</h2><p>今夜已有 <b>${yuan(rankN())}</b> 位家人为 TA 续费</p><i>榜上前 100 名的 TA，将在明天上午的发布会大屏幕上，喊出你的名字。</i></div>
<div class="ng-c-box"><h4>实时</h4><div class="ng-c-tick">${tickerItems().map((x, i) => `<div><u>${i === 0 ? '刚刚' : i * 2 + 1 + ' 分钟前'}</u>${x}</div>`).join('')}</div></div>
<div class="ng-c-box"><h4>今夜榜单</h4><div class="ng-c-rank">${rows.map((r, i) => `<div><u${i < 3 ? ' class="t"' : ''}>${i + 1}</u><div><b>${r[0]}</b><span>${r[1]} · ${r[3]}</span></div><em>¥${yuan(r[2])}</em></div>`).join('')}</div>
<p class="ng-c-note">为保护隐私，姓名已做处理。榜单每 10 分钟更新。守夜时段的每一笔续费，均由值守顾问全程陪伴完成。</p></div>
<a class="ng-c-banner" data-u="/p/p1"><b>冬至，让 TA 回家吃汤圆</b><span>晒单返现进行中 ›</span></a>`, {cur: 'rank'});
};

/* ---------- 社区：信息流 ---------- */
const card = x => { const p = x.p, s = stat(p, x.v), ex = strip(bodyOf(p)).slice(0, 86); return `<a class="ng-c-card${p.pin ? ' pin' : ''}" data-u="/p/${p.id}">
<div class="ng-c-u">${ava(p.u)}<div><b>${esc(p.u)}${badge(p.u)}</b><i>${fmtT(x.base)}${ipOf(p.u)}</i></div><span class="ng-c-tag">${p.tag}</span></div>
<h3>${p.pin ? '<em>置顶</em>' : ''}${p.star ? '<em class="star">★★★★★</em>' : ''}${p.title}</h3>
<p>${ex}${ex.length >= 86 ? '…' : ''}</p>
<div class="ng-c-meta"><span>${ico(IC.eye, 14)} ${num(s.v)}</span><span>${ico(IC.msg, 14)} ${num(s.rc)}</span><span>${ico(IC.heart, 14)} ${num(s.lk)}</span></div></a>`; };
const clubHome = q => {
  q = q || {}; const tab = TABS.some(t => t[0] === q.tab) ? q.tab : '', kw = String(q.q || '').trim();
  let list = POSTS.filter(pOK).map(p => { const v = vis(p), base = pBase(p); return {p, v, base, last: v.length ? Math.max(base, v[v.length - 1].tm) : base}; });
  if (kw) list = list.filter(x => (x.p.title + strip(bodyOf(x.p)) + x.p.u + x.v.map(y => folded(y.r) ? '' : y.r.u + strip(y.r.m)).join('')).toLowerCase().includes(kw.toLowerCase()));
  else if (tab && tab !== 'new') list = list.filter(x => x.p.cat === tab);
  if (tab === 'new' && !kw) list.sort((a, b) => b.base - a.base);
  else list.sort((a, b) => (b.p.pin ? 1 : 0) - (a.p.pin ? 1 : 0) || b.last - a.last);
  const tk = tickerItems();
  return cPg(kw ? '搜索：' + kw : '归来社区', `
${kw ? `<div class="ng-c-sres">“${esc(kw)}”的搜索结果，共 ${list.length} 帖　<a data-u="/">清除</a></div>` : `<a class="ng-c-banner" data-u="/p/p1"><span>12.15 — 12.22　官方活动</span><b>冬至，让 TA 回家吃汤圆</b><i>晒单返现 · 守夜时段进行中 ›</i></a>
<a class="ng-c-live" data-u="/rank">${ico(IC.spark, 15)}<span>冬至团圆榜　今夜已有 <b>${yuan(rankN())}</b> 位家人为 TA 续费</span><i>${tk[0]} ›</i></a>
<div class="ng-c-tabs">${TABS.map(([k, t]) => `<a data-u="/${k ? '?tab=' + k : ''}"${k === tab ? ' class="on"' : ''}>${t}</a>`).join('')}</div>`}
${real('T5') && !kw ? `<div class="ng-c-gov">${ico(IC.shield, 14)} 社区环境专项治理已升级。今夜有 30 位新家人加入社区，欢迎他们。</div>` : ''}
<div class="ng-c-feed">${list.map(card).join('') || '<div class="ng-c-empty">没有找到相关帖子。<br>也许 TA 知道答案。</div>'}</div>
<div class="ng-c-end">— 网页版仅展示部分内容，打开归来 App 查看更多 —</div>`, {cur: 'home', q: kw});
};

/* ---------- 社区：帖子页 ---------- */
const reHtml = (p, x, i) => { const r = x.r, f = folded(r); if (f) return `<div class="ng-c-re fold">${ico(IC.fold, 14)} 该评论已被折叠（${f}）</div>`;
  return `<div class="ng-c-re">${ava(r.u)}<div class="ng-c-re-b"><div class="ng-c-re-h"><b>${esc(r.u)}</b>${r.lz || (r.u === p.u && p.u !== ANON) ? '<em class="lz">楼主</em>' : ''}${badge(r.u)}<i>${i + 1} 楼</i></div><div class="ng-c-re-m">${r.to ? `<span class="to">回复 @${esc(r.to)}：</span>` : ''}${r.m}</div><div class="ng-c-re-f"><span>${fmtT(x.tm)}${ipOf(r.u)}</span><span>${ico(IC.heart, 13)} ${num(r.lk || 0)}</span><a data-u="/login">回复</a></div></div></div>`; };
const noPost = () => cPg('帖子不存在', `<div class="ng-c-box ng-c-empty"><b>帖子不存在，或正在审核中</b><br>它可能还没有发生。<br><br><a class="ng-btn sm" data-u="/">返回社区</a></div>`);
const postPage = (id, msg) => { const p = byId[id]; if (!p || !pOK(p)) return noPost();
  const v = vis(p), base = pBase(p), s = stat(p, v);
  return cPg(p.title, `
<div class="ng-c-back"><a data-u="/">${ico(IC.back, 15)} 返回社区</a><span class="ng-c-tag">${p.tag}</span></div>
${msg || ''}
<div class="ng-c-post"><h1>${p.star ? '<em class="star">★★★★★</em>' : ''}${p.title}</h1>
<div class="ng-c-u">${ava(p.u)}<div><b>${esc(p.u)}${badge(p.u)}</b><i>${fmtT(base)}${ipOf(p.u)} · 阅读 ${num(s.v)}</i></div><a class="ng-c-follow" data-u="/login">+ 关注</a></div>
<div class="ng-c-body">${bodyOf(p)}</div>
${p.ai ? `<div class="ng-c-ai"><b>${ico(IC.spark, 14)} 归来 AI 小结</b><p>${p.ai}</p></div>` : ''}
<div class="ng-c-act"><a data-u="/login">${ico(IC.heart, 16)} ${num(s.lk)}</a><a data-u="#ng-re">${ico(IC.msg, 16)} ${num(s.rc)}</a><a data-u="/login">${ico(IC.arrow, 16)} 分享</a></div></div>
<div class="ng-c-box ng-c-res"><h4>评论 ${num(s.rc)}</h4>${v.map((x, i) => reHtml(p, x, i)).join('') || '<div class="ng-c-empty">还没有评论。</div>'}
${s.rc > v.length ? `<div class="ng-c-more">网页版仅展示部分评论 · <a data-u="${U('/app')}">打开归来 App 查看全部 ${num(s.rc)} 条</a></div>` : ''}</div>
<form class="ng-c-box ng-c-reply" id="ng-re" data-f="reply"><input type="hidden" name="pid" value="${p.id}"><textarea name="m" placeholder="说点什么。你的评论 TA 也可能会看到…" rows="2"></textarea><button class="ng-btn sm" type="submit">发送</button></form>`, {cur: 'post'});
};

/* ---------- 社区：登录 / 发帖 ---------- */
const loginPage = msg => cPg('登录', `<div class="ng-c-box ng-c-login">${LOGO(40)}<h2>登录归来</h2><p>登录后，TA 的消息会同步到这里。</p>${msg || ''}
<form data-f="login"><input name="tel" placeholder="手机号" autocomplete="off"><div class="row"><input name="code" placeholder="短信验证码" autocomplete="off"><span>获取验证码</span></div><div class="ng-c-slide"><i>${ico(IC.arrow, 16)}</i><span>按住滑块，拖到最右边</span></div><label class="ng-robot"><input type="checkbox" name="human"><span>我不是机器人</span></label><button class="ng-btn" type="submit">登录</button></form>
<p class="ng-c-note">未注册的手机号将自动注册。登录即同意《<a data-u="${U('/terms')}">用户协议与隐私政策</a>》，并默认开启“为您预留”。</p></div>`);
const newPage = msg => cPg('发帖', `<div class="ng-c-back"><a data-u="/">${ico(IC.back, 15)} 返回社区</a></div>${msg || ''}
<form class="ng-c-box ng-c-new" data-f="post"><h2>发帖</h2><input name="title" placeholder="标题" autocomplete="off"><textarea name="body" rows="7" placeholder="想对 TA 说的，想问大家的，都可以写在这里。"></textarea><select name="cat"><option>思念树洞</option><option>求助交流</option><option>分享</option></select><label class="ng-robot"><input type="checkbox" name="human"><span>我不是机器人</span></label><button class="ng-btn" type="submit">发布</button><p class="ng-c-note">发布内容默认授权念归用于改进服务与宣传。涉及退订引导、员工个人情况的内容将被折叠。</p></form>`);

const cPages = {'/': clubHome, '/rank': clubRank, '/login': () => loginPage(), '/new': () => newPage(), '404': noPost};
POSTS.forEach(p => { cPages['/p/' + p.id] = () => postPage(p.id); });
WK.defSite(CLUB, {title: '归来社区', pages: cPages, forms: {
  login: () => loginPage(`<div class="ng-c-err">${ico(IC.lock, 15)}<div><b>${ROBOT[Math.min(robotN++, ROBOT.length - 1)]}</b><span>如多次失败，请更换个人设备后重试。</span></div></div>`).html,
  post: () => newPage(netMsg()).html,
  reply: f => postPage(String(f.pid || ''), netMsg()).html,
  csearch: f => { const q = String(f.q || '').trim(); return q ? '/?q=' + encodeURIComponent(q) : '/'; },
}});

/* 给别的文件引用 */
TY.ngSites = {www: WWW, club: CLUB, posts: POSTS.map(p => ({id: p.id, title: p.title, cond: p.cond ? p.id : null}))};
})();
