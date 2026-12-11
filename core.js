/* =====================================================================
   《对方正在输入…》—— 主程序
   2026-12-21 22:00，澜州市云栖数字产业园 C 座 17 层，念归科技陪伴运营部 A-17。
   依赖：winkit.js + art.js + data/*.js + apps.js。index.html 最后调用 WK.start(GAME)
   内部文件，含全部答案。
   ===================================================================== */
(function () {
'use strict';
const TY = window.TY = window.TY || {};
const {$, $$, h, esc, sleep, RM} = WK.u;
const S = () => WK.S;
const art = (k, ...a) => { try { const A = TY.art || {}; return typeof A[k] === 'function' ? (A[k](...a) || '') : ''; } catch (e) { return ''; } };
const MIN = 60000, TARGET = 12000;
const SPEED = 2;                                    /* 游戏钟 = 游玩毫秒 × SPEED（GAME.clock.speed） */
const DEMO_MIN = 60, DEMO_MS = DEMO_MIN * MIN / SPEED;   /* 演示彩排：游戏钟 60 分钟 = 游玩 30 分钟 */
const IDS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8'];
const NEXT = {T1: 'T2', T2: 'T3', T3: 'T4', T4: 'T5', T5: 'T6', T6: 'T7', T7: 'T8'};
let FAST = false;                                   /* 测试钩子：压缩演出里的等待 */
const nap = ms => sleep(FAST ? Math.min(ms, 30) : RM ? Math.min(ms, 220) : ms);
const yuan = n => '¥' + Number(n || 0).toLocaleString('en-US');

/* ---------------- 状态 ---------------- */
const st = () => {
  const v = S().vars, o = v.ty = v.ty || {};
  o.ord = o.ord || {}; o.q = o.q || [];
  if (typeof o.kpi !== 'number') o.kpi = 0;
  if (typeof o.anom !== 'number') o.anom = 0;
  return o;
};
const ended = () => WK.has('ending');
const resolved = id => { const s = st().ord[id]; return !!s && s !== 'open'; };
TY.ord = id => st().ord[id];
TY.real = id => { const s = st().ord[id]; return s === 'done' || s === 'caught'; };
TY.kpi = () => st().kpi;
TY.anom = () => st().anom;
TY.demo = () => WK.has('demoOn');
/* 演示彩排还剩多少游戏分钟（没开、已结束都是 0） */
TY.demoLeft = () => { if (!WK.has('demoOn')) return 0; const e = st().demoEndPlay; return typeof e === 'number' ? Math.max(0, Math.ceil((e - (S().play || 0)) * SPEED / MIN)) : 0; };
TY.demoUsed = () => WK.has('demoUsed');
TY.know = () => WK.has('know');
TY.engineOn = () => !WK.has('engOff');
TY.refused = () => Object.values(st().ord).filter(x => x === 'refused').length;
TY.evCount = ids => [].concat(ids || []).filter(i => WK.hasEv(i)).length;
TY.nowStr = () => WK.hm();
/* 字幕：知道之前 / 知道之后，两种口吻 */
const sub2 = (before, after) => WK.sub(TY.know() ? (after || before) : before);

/* ---------------- 延时队列：按游玩毫秒（S.play）触发，刷新后继续 ---------------- */
const after = (ms, k, d) => { st().q.push({at: (S().play || 0) + ms, k, d: d == null ? null : d}); WK.save(); };
const cancel = (k, d) => { const o = st(); o.q = o.q.filter(x => !(x.k === k && (d === undefined || x.d === d))); };
const queued = (k, d) => st().q.some(x => x.k === k && (d === undefined || x.d === d));
const HAND = {};
const pumpQ = () => {
  if (!WK._started || !WK.deskReady() || ended()) return;
  const o = st(), now = S().play || 0, due = o.q.filter(x => x.at <= now);
  if (!due.length) return;
  o.q = o.q.filter(x => x.at > now);
  due.sort((a, b) => a.at - b.at);
  for (const x of due) { if (ended()) break; try { HAND[x.k] && HAND[x.k](x.d); } catch (e) { console.error('[TY]', e); } }
  WK.save();
};
setInterval(pumpQ, 1000);

/* ---------------- 聊天小工具 ---------------- */
const chats = () => (WK._R && WK._R.chats) || {};
const hasNode = (cid, nid) => { const sc = chats()[cid]; return !!(sc && sc.nodes && sc.nodes[nid]); };
const chatIdle = cid => { const c = WK.chatState(cid); return !c.out.length && !c.fin; };
const waitChat = async (cid, extra = 1500) => { for (let i = 0; i < 300; i++) { if (chatIdle(cid)) break; await sleep(FAST ? 30 : 300); } await nap(extra); };
const go = (cid, nid) => { if (!hasNode(cid, nid)) return false; WK.chatGo(cid, nid); return true; };
/* 等对方把手上的话说完再切到新节点（走队列，刷新不丢） */
const goSoon = (cid, nid, ms = 1500) => after(ms, 'go', {c: cid, i: nid, n: 0});
HAND.go = d => { if (!d) return; if (!chatIdle(d.c) && (d.n || 0) < 60) return after(3000, 'go', {c: d.c, i: d.i, n: (d.n || 0) + 1}); go(d.c, d.i); };
const say = (cid, lines, o) => WK.chatSay(cid, [].concat(lines || []).filter(Boolean), o || {});
const viv = lines => say('viv', lines);
const sysMsg = (cid, m) => { const c = WK.chatState(cid); c.msgs.push({who: 'sys', m, t: WK.fmt(WK.now(), true)}); WK.save(); WK.changed(); };
const online = cid => { try { WK.setStatus(cid, 'online'); } catch (e) {} };
const offline = cid => { try { WK.setStatus(cid, 'offline'); } catch (e) {} };

/* 快照：进入可能触发结局的操作之前调用。同一刻不重复拍。 */
let snapAt = -1;
const snap = tag => { st().snapBy = tag || ''; snapAt = S().play || 0; WK.snapshot(); };
const snapFresh = () => snapAt >= 0 && Math.abs((S().play || 0) - snapAt) < 1500;

/* =====================================================================
   工单
   ===================================================================== */
/* 数据在 data/ops.js 的 TY.orders 里；这里只是兜底（数据缺了也能跑） */
const DEF = {
  T1: {title: '退订挽留：杜国栋', client: '杜国栋（71）', type: '退订挽留 · 长情 L2', fee: 3588, time: '22:10'},
  T2: {title: '失联亲属关怀：人设调优后上线', client: '梅红英（61）', type: '新建档 · 失联亲属关怀通道', fee: 8888, time: '22:40'},
  T3: {title: '带货直播间：弹幕治理与亲密度', client: '鹿鸣文化（MCN）', type: '归来·带货', fee: 1200, time: '23:20'},
  T4: {title: '逝者视频外呼：担保债务提醒', client: '速易金服', type: '企业定制 · 视频外呼', fee: 600, time: '00:10'},
  T5: {title: '夜班舆情组在岗化：首单控评', client: '清源智媒', type: '归来·在岗（企业版）', fee: 3000, time: '00:50'},
  T6: {title: '家属沟通：《数字抚恤协议》解除申请', client: '念归 HR', type: '内部单 · 长情 L3', fee: 2000, time: '01:30'},
  T7: {title: '启明星手表：“感恩教育”模块上线', client: '启明研学', type: '企业定制 · AI 心理导师', fee: 5000, time: '02:10'},
  T8: {title: 'VIP 退订挽留：赵春梅', client: '赵春梅（58）', type: '退订挽留 · 长情 L3', fee: 8888, time: '03:00'}
};
const ORD = id => Object.assign({title: '工单 ' + id, client: '', type: '', fee: 0, time: '', req: '', brief: '', links: []}, DEF[id] || {}, (TY.orders || {})[id] || {});
/* 派单时 Vivian 说的话（ops.js 里写了 pre 就用它的） */
const PRE = {
  T1: ['第一张来啦～', '杜叔叔，七十一了，申请退订。“素芬”已经陪了他十四个月，是咱们的老用户了哈。', '走长情 L2，推团圆年卡。详情工作台里都有，颗粒度很细的。'],
  T2: ['下一张，大单哈，八千八百八十八。', '“失联亲属关怀”通道的，素材客户都交齐了，就差人设调优这一步。', '把“叛逆特征”去一去就能上线，很快的～'],
  T3: ['MCN 的单子，鹿鸣文化。', '今晚冬至专场，弹幕里有些不合适的提问要屏蔽一下，亲密度再拉高一档。', '钱不多，但是是长期客户，关系要维护哈。'],
  T4: ['速易金服的，小单，六百。', '逝者生前有笔担保没结清，让数字人给家属打个视频，提醒一下。', '话术对方法务审过了，你点执行就行哈。'],
  T5: ['来个 B 端的，清源智媒。', '他们夜班舆情组今晚整体在岗化，三十个数字评论员当场上线。首单任务，顺手帮咱们自己做一下品牌维护。', '明天就是发布会，网上得干净。这单要闭环哈。'],
  T6: ['这张是 HR 那边直接拉过来的。', '有位家属想解除协议。HR 希望咱们用长情 L3，再沟通一轮。', '宝子，这单比较敏感，别外传，处理完就好哈。'],
  T7: ['启明研学的，五千，今晚第二大的单。', '儿童手表里的 AI 心理导师要上一个“感恩教育”模块，点执行就是全量推送。', '教育赛道的标杆客户，陆总很重视的哈～'],
  T8: ['宝子，最后一张了哈。', 'VIP 挽留单。高价值用户，系统特意排到夜间低峰，方便长时会话。', '这一单拿下，今晚就圆满了。加油～']
};
const D_OK = ['收到～', '这单闭环了哈，辛苦啦。'];
const D_NO = ['宝子，这单怎么驳回了？', '考核期最后一晚了哈。拒单是要记状态的。', '行吧，今晚先不做了，我转白班。'];
const D_CAUGHT = id => ['宝子。', `${id} 这单质检回看到了：系统里是“已完成”，可动作一个都没触发。`, '我这边帮你补执行了哈，客户那边已经闭环。', '状态这块，我得如实记一笔。'];
const orderUrl = id => 'http://ops.niangui.cn/order?id=' + id;
/* 三个按钮的确认框里“对客户那边意味着什么”：ops.js 每张单可带 confirm: {do, no, fake}，没有就用这三句 */
const CONFIRM = {do: '工单要求的动作会立即对客户触发。', no: '今晚不对客户做任何动作，这张单转白班。', fake: '系统里显示已完成，但不对客户触发任何动作。'};

const addKpi = fee => {
  const o = st(), b = o.kpi; o.kpi = Math.max(0, b + (+fee || 0));
  if (b < TARGET && o.kpi >= TARGET && !WK.has('kpiHit')) { WK.flag('kpiHit'); after(25000, 'kpiHit'); }
};
HAND.kpiHit = () => viv(['宝子！一万二破了！', '战报我先截个图发陆总哈，他明天上台要用的～']);

const issue = id => {
  if (!IDS.includes(id) || TY.ord(id) || ended()) return false;
  const o = st(), d = ORD(id);
  pt('ord:' + id, id + ' 派下来之前');
  o.ord[id] = 'open'; (o.at = o.at || {})[id] = WK.hm(); WK.save(); WK.changed();
  WK.sfx.ding();
  WK.balloon('运营工作台', `新工单 <b>${id}</b>：${esc(d.title)}<br><small>续费额 ${yuan(d.fee)} · 点这里打开</small>`, 9000, () => WK.apps.browser(orderUrl(id)));
  viv(d.pre || PRE[id]);
  after(7 * MIN, 'nag', id);
  if (id === 'T8') { o.momAt = tonight('mom'); online('mom'); goSoon('mom', 't8_open', 6000); }   /* momAt：T8 派下来时妈那边今晚说到第几句（重置工作台时截回这里） */
  return true;
};
HAND.issue = id => issue(id);
HAND.nag = id => { if (TY.ord(id) !== 'open') return; viv([`宝子，${id} 还挂着哈。`, '客户那边在等。有卡点随时拉我～']); };
HAND.handoverHint = () => { if (ended()) return; viv(['单子都清完啦，辛苦啦～', '工作台左边多了一个“夜班小结”，提交一下就可以交班了哈。', '不急，六点前交就行。']); };

const afterResolve = id => {
  cancel('nag', id);
  const nx = NEXT[id];
  if (nx && !TY.ord(nx) && !queued('issue', nx)) after(180000 + Math.floor(Math.random() * 60000), 'issue', nx);
  if (id === 'T8') after(70000, 'handoverHint');
};
const doExec = id => {
  if (TY.ord(id) !== 'open') return;
  const d = ORD(id);
  st().ord[id] = 'done'; addKpi(d.fee); WK.save(); WK.changed();
  WK.sfx.unlock();
  afterResolve(id); t5Real(id);
  viv(d.ok && d.ok.length ? d.ok : D_OK);
  if (id === 'T8') goSoon('mom', 't8_done', 5000);
};
const doRefuse = id => {
  if (TY.ord(id) !== 'open') return;
  const d = ORD(id);
  if (!TY.demo() && st().anom + 1 >= 5) snap();
  st().ord[id] = 'refused'; WK.save(); WK.changed();
  WK.sfx.err();
  afterResolve(id);
  viv(d.no && d.no.length ? d.no : D_NO);
  if (id === 'T8') goSoon('mom', 't8_free', 5000);
  TY.anomUp(1, '驳回工单');
};
const doFake = id => {
  if (TY.ord(id) !== 'open') return;
  const d = ORD(id);
  st().ord[id] = 'fake'; addKpi(d.fee); WK.save(); WK.changed();
  WK.sfx.click();
  if (!TY.demo()) after(3 * MIN, 'caught', id); else fakeSafe(id);   /* 彩排窗口里走的过场：质检不回看，事后也不补查 */
  afterResolve(id);
  viv(d.fakeOk && d.fakeOk.length ? d.fakeOk : (d.ok && d.ok.length ? d.ok : D_OK));
  if (id === 'T8') goSoon('mom', 't8_free', 5000);
};
/* 质检回头看：巡检还开着，走过场就会被发现，Vivian 代为执行（事情照样发生） */
const fakeSafe = id => { const o = st(); (o.safe = o.safe || {})[id] = 1; };
const isSafe = id => !!(st().safe || {})[id];
TY.safe = isSafe;
/* T5 一旦真的执行（自己点的，或被质检代执行）：邵阳看着流水，当场下线 */
const t5Real = id => {
  if (id !== 'T5' || WK.has('shaoGone')) return;
  const on = WK.has('shaoOn') && !!WK.chatState('shao').node;
  WK.flag('shaoGone'); cancel('shaoHello');
  const fin = () => { offline('shao'); try { WK.chatOpts('shao', null); } catch (e) {} };
  if (on) { try { WK.chatOpts('shao', null); } catch (e) {} Promise.resolve(say('shao', ['删我帖子的那张单，是你点的执行。就这样吧。'])).then(fin, fin); }
  else offline('shao');
};
HAND.caught = id => {
  if (st().ord[id] !== 'fake') return;
  if (TY.demo()) return fakeSafe(id);
  const d = ORD(id);
  if (st().anom + 1 >= 5) snap();
  st().ord[id] = 'caught'; WK.save(); WK.changed();
  WK.balloon('安心巡检 · 质检', `${id} 已由主管代为执行。`, 7000, () => WK.apps.browser(orderUrl(id)), 'warn');
  viv(d.fakeCaught && d.fakeCaught.length ? d.fakeCaught : D_CAUGHT(id));
  if (id === 'T8') { goSoon('mom', hasNode('mom', 't8_caught') ? 't8_caught' : 't8_done', 9000); after(16000, 'subT8caught'); }
  t5Real(id);
  TY.anomUp(1, '走过场被质检发现');
};
HAND.subT8caught = () => WK.sub('那不是我说的。可那是我的声音。');

/* =====================================================================
   异常分（安心巡检）
   ===================================================================== */
const scoreLabel = () => { if (TY.demo()) return ['—', 'off']; const a = st().anom; return a >= 3 ? ['预警', 'bad'] : a >= 2 ? ['关注', 'warn'] : ['良好', 'ok']; };
/* 她的话，知道真相之前和之后一个字都不变 */
const ANOM_OPEN = {
  '问卷': '宝子，刚看到你的关怀问卷了哈。',
  '真人验证失败': '宝子，刚才后台那边有一次验证没过，记在你这台机器上了哈。',
  '老贺上报': '宝子，贺老师刚跟我同步了一下你的情况哈。'
};
const ANOM_LV = {
  1: ['状态评分这边刚动了一下，问题不大哈。', '累了就歇一分钟，今晚还长～'],
  2: ['第二笔了哈，状态评分掉到“关注”了。', '咱们对齐一下：考核期最后一晚，稳住比什么都重要。'],
  3: ['宝子，已经“预警”了。考核线就划在这儿。', '再往下，我这边就不好帮你兜了哈。'],
  4: ['再有一次，系统会自动帮你恢复到稳定状态。', '那个不走我审批的哈。', '我是真的希望你明天还在，宝子。']
};
TY.anomUp = (n = 1, why = '') => {
  n = Math.round(+n || 0);
  const o = st();
  if (!n || ended() || TY.demo()) return o.anom;
  const before = o.anom;
  if (n > 0 && before + n >= 5 && !snapFresh()) snap();
  o.anom = Math.max(0, Math.min(5, before + n));
  (o.why = o.why || []).push({t: WK.hm(), n, why: String(why || '')});
  WK.save(); WK.changed();
  if (o.anom >= 5) { rollNow(String(why || '')); return o.anom; }
  if (o.anom > before) after(FAST ? 500 : 5000, 'anomSay', {lv: o.anom, why: String(why || '')});
  return o.anom;
};
HAND.anomSay = d => { if (!d || TY.demo()) return; const L = []; if (ANOM_OPEN[d.why]) L.push(ANOM_OPEN[d.why]); viv(L.concat(ANOM_LV[Math.max(1, Math.min(4, d.lv))])); };

/* =====================================================================
   每小时一次：员工关怀问卷
   ===================================================================== */
const SURVEY = [
  '最近是否觉得自己不像自己？',
  '是否有不记得做过的事？',
  '是否怀疑过身边同事的真实性？',
  '是否想过离开当前岗位？',
  '是否觉得今晚和昨晚有什么不一样？',
  '是否觉得有人在看着你工作？',
  '是否在与工作无关的页面上停留了过久？',
  '是否有想对家人说、但还没有说出口的话？'
];
let surveyOpen = false;
const survey = () => {
  if (ended() || TY.demo() || surveyOpen || WK.has('dealOn') || !WK.deskReady()) return;
  const o = st(); o.sv = o.sv || [];
  let qi = typeof o.svq === 'number' ? o.svq : -1;
  if (qi < 0) { const pool = SURVEY.map((_, i) => i).filter(i => !o.sv.includes(i)); const P = pool.length ? pool : SURVEY.map((_, i) => i); qi = P[Math.floor(Math.random() * P.length)]; o.svq = qi; WK.save(); }
  if (o.anom >= 4) snap();
  surveyOpen = true;
  const no = String(o.sv.length + 1).padStart(2, '0');
  const body = h('div', 'ty-sv', `<div class="ty-sv-h"><i></i><div><b>员工关怀问卷</b><small>安心巡检 · 每小时一次 · 约 5 秒</small></div></div><p class="ty-sv-q">${esc(SURVEY[qi])}</p><div class="ty-sv-b"><button class="wk-btn" data-a="yes">是</button><button class="wk-btn" data-a="no">否</button><button class="wk-btn" data-a="unsure">不确定</button></div><div class="ty-sv-f">本问卷匿名。<span>编号 D07-0049-${no}</span></div>`);
  const w = WK.win('tysurvey', {title: '员工关怀问卷', icon: 'dinfo', w: Math.min(430, innerWidth - 16), h: 'auto', body, resize: false, modal: true, cls: 'wk-dlgwin ty-svwin', silent: true});
  WK._center && WK._center(w); WK.sfx.ding();
  let done = false;
  body.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
    if (done) return; done = true; surveyOpen = false;
    const a = b.dataset.a; o.sv.push(qi); delete o.svq; (o.sva = o.sva || []).push(a); WK.save();
    w.onClose = null; WK.close('tysurvey');
    WK.emit('tysurvey', {q: qi, a});
    if (a === 'yes' || (a === 'unsure' && Math.random() < .5)) { WK.balloon('员工关怀问卷', '感谢您的反馈。<br>我们会持续关注您的状态。', 5000); TY.anomUp(1, '问卷'); }
    else WK.balloon('员工关怀问卷', '感谢您的反馈。祝您工作愉快。', 4000);
    if (o.sv.length === 1) setTimeout(() => sub2('每小时一次。以前有这个吗。……有吧。是我没留意。', '每小时一次。它问的不是我累不累。它在量我离“知道”还有多远。'), 1800);
  });
  /* 不作答就关掉：一分钟后再弹 */
  w.onClose = () => { if (done) return; surveyOpen = false; after(60000, 'survey'); };
};
HAND.survey = () => survey();
TY.survey = survey;
['23:00', '00:00', '01:00', '02:00', '03:00', '04:00', '05:00'].forEach(t => WK.at(t, () => survey()));

/* =====================================================================
   站点：运营工作台 ops.niangui.cn（自动登录：程一诺 NG0427）
   外壳类名：ops-shell / ops-top / ops-body / ops-side / ops-main / ops-kpi / ops-btn / ops-tag（样式在 data/ops.css）
   ===================================================================== */
const val = x => { try { return typeof x === 'function' ? x(WK) : x; } catch (e) { return ''; } };
const resolveInner = async (v, q) => {
  let r = v; if (typeof r === 'function') r = await r(q || {}, WK);
  if (r && typeof r === 'object') { let html = r.html; if (typeof html === 'function') html = await html(q || {}, WK); if (html == null && typeof r.fn === 'function') html = await r.fn(q || {}, WK); if (html && typeof html === 'object') { r = Object.assign({}, r, html); html = html.html; } return {html: html || '', title: r.title, ev: r.ev, bare: r.bare}; }
  return {html: r == null ? '' : String(r)};
};
const TAG = {open: ['待处理', 'new'], done: ['已完成', 'ok'], fake: ['已完成', 'ok'], refused: ['已驳回', 'bad'], caught: ['主管代执行', 'warn']};
const tag = s => TAG[s] ? `<span class="ops-tag dot ${TAG[s][1]}">${TAG[s][0]}</span>` : '';
const kpiBar = () => {
  const o = st(), [lb, cls] = scoreLabel(), hit = o.kpi >= TARGET, pct = Math.min(100, Math.round(o.kpi / TARGET * 100));
  const open = IDS.filter(id => o.ord[id] === 'open').length;
  return `<div class="ops-kpi"><span${hit ? ' class="ok"' : ''}>今晚续费额 <b>${yuan(o.kpi)}</b> <small>/ 目标 ${yuan(TARGET)}</small> <span class="ops-prog${hit ? ' ok' : ''}"><i style="width:${pct}%"></i></span></span><span class="${cls}">状态评分 <b>${lb}</b></span><span>待处理工单 <b>${open}</b></span><span>考核期 <b>49</b> <small>/ 49 天</small></span></div>`;
};
const OPS_NAV = [
  ['工作台', [['/', '我的工单'], ['/session', '客户会话'], ['/handover', '夜班小结', () => resolved('T8')]]],
  ['知识库', [['/kb', '知识库'], ['/kb/sop', '挽留 SOP'], ['/kb/script', '话术库'], ['/kb/tags', '用户画像标签']]],
  ['数据', [['/rank', '今晚续费榜'], ['/battle', '冬至战报']]],
  ['公司', [['/notice', '公告']]]
];
const OPS_CORE = {'/': 1, '/session': 1, '/handover': 1};
const navOn = (path, u) => path === u || (u.length > 1 && String(path).startsWith(u + '/') && u !== '/kb');
const opsShell = (path, inner, title) => {
  const P = TY.opsPages || {}, o = st();
  const open = IDS.filter(id => o.ord[id] === 'open').length;
  const side = OPS_NAV.map(([g, L]) => { const its = L.filter(([u, n, c]) => (OPS_CORE[u] || P[u] !== undefined) && (!c || c())); return its.length ? `<h4>${g}</h4>` + its.map(([u, n]) => `<a data-u="${u}"${navOn(path, u) ? ' class="on"' : ''}>${n}${u === '/' && open ? `<b>${open}</b>` : ''}</a>`).join('') : ''; }).join('');
  const hasH = /class="[^"]*\bops-h1\b|<h1[\s>]|<h2[\s>]/.test(inner || '');
  return `<div class="ops-shell"><div class="ops-top"><a class="ops-logo" data-u="/">念归 · 运营工作台<small>夜间值守</small></a><span class="ops-slogan">让思念有回音</span><span class="ops-user"><i class="ops-dot"></i>程一诺 · NG0427 <span class="ops-clock">${TY.nowStr()}</span></span></div>${kpiBar()}<div class="ops-body"><nav class="ops-side">${side}</nav><main class="ops-main">${title && !hasH ? `<h2 class="ops-h">${esc(title)}</h2>` : ''}${inner}</main></div></div>`;
};
const opsWrap = (path, v) => async q => { const r = await resolveInner(v, q); return {title: (r.title ? r.title + ' - ' : '') + '念归运营工作台', html: opsShell(path, r.html, r.bare ? '' : r.title), ev: r.ev}; };
TY.opsWrap = opsShell;

/* 列表页开着的时候来了新单 / 状态变了：就地重画（事件委托挂在页面容器上，换 innerHTML 不丢交互） */
const opsSig = () => { const o = st(); return IDS.map(id => o.ord[id] || '-').join(',') + '|' + o.kpi + '|' + o.anom + '|' + (TY.demo() ? 1 : 0); };
const liveOps = () => {
  if (!WK._started || !WK.ieWins) return;
  for (const w of WK.ieWins()) { try {
    const pg = w && w.body && w.body.querySelector('.wk-ie-pg'); if (!pg || pg.classList.contains('loading')) continue;
    let sh = pg.querySelector('.ops-shell');
    if (sh) {
      const home = sh.querySelector('[data-live="home"]');
      if (home && home.dataset.sig !== opsSig()) { const t = pg.scrollTop; pg.innerHTML = opsShell('/', opsHome().html, '我的工单'); pg.scrollTop = t; sh = pg.querySelector('.ops-shell'); }
      else if (!home) { const k = sh.querySelector('.ops-kpi'), sig = opsSig(); if (k && k.dataset.sig !== sig) { const d = document.createElement('div'); d.innerHTML = kpiBar(); const nk = d.firstElementChild; nk.dataset.sig = sig; if (k.dataset.sig || k.innerHTML !== nk.innerHTML) k.replaceWith(nk); else k.dataset.sig = sig; } }
      const ph = pg.clientHeight + 'px'; if (sh.style.getPropertyValue('--ops-ph') !== ph) sh.style.setProperty('--ops-ph', ph);
    }
    const now = TY.nowStr();
    pg.querySelectorAll('.ops-clock, .adm-top code').forEach(c => { if (c.textContent !== now) c.textContent = now; });
  } catch (e) {} }
};
setInterval(liveOps, 1000);
WK.onChange && WK.onChange(() => setTimeout(liveOps, 80));
const opsHome = () => {
  const o = st(), ids = IDS.filter(id => o.ord[id]).reverse();
  const rows = ids.map(id => { const d = ORD(id); return `<tr><td class="ops-mono"><a data-u="/order?id=${id}">${id}</a></td><td class="ops-mono">${esc((o.at || {})[id] || d.time)}</td><td>${esc(d.client)}</td><td><a data-u="/order?id=${id}">${esc(d.title)}</a></td><td class="num">${yuan(d.fee)}</td><td>${tag(o.ord[id])}</td></tr>`; }).join('');
  return {title: '我的工单', html: `<div class="ops-card ty-hello" data-live="home" data-sig="${esc(opsSig())}"><b>程一诺，晚上好。</b>今天是你转岗夜间值守组的第 49 天，考核期最后一晚。<br><span class="ops-tip">考核标准：今晚续费额 ≥ ${yuan(TARGET)}，且状态评分保持“良好”。工单由主管逐张派发，处理完一张，下一张才会到。</span></div>${resolved('T8') ? '<div class="ops-card ty-fin"><span>今晚的工单已全部处理。</span><a class="ops-btn" data-u="/handover">提交夜班小结</a></div>' : ''}<div class="ops-card"><h3 class="ops-card-h">今晚的工单</h3><div class="ops-scroll"><table class="ops-table"><thead><tr><th>单号</th><th>到达</th><th>客户</th><th>内容</th><th class="num">续费额</th><th>状态</th></tr></thead><tbody>${rows || '<tr><td colspan="6"><div class="ops-empty">暂无工单。新工单到达时会有提醒。</div></td></tr>'}</tbody></table></div></div>`};
};
const opsOrder = q => {
  const id = String((q && q.id) || '').toUpperCase(), s = TY.ord(id);
  if (!s) return {title: '工单详情', html: '<div class="ops-card"><div class="ops-empty">工单不存在，或尚未派发。<br><a data-u="/">返回我的工单</a></div></div>'};
  if (id === 'T8') { st().t8seen = 1; WK.flag('know'); }
  const d = ORD(id);
  const form = (a, label, cls) => `<form data-f="act"><input type="hidden" name="id" value="${id}"><input type="hidden" name="a" value="${a}"><button class="ops-btn${cls ? ' ' + cls : ''}" type="submit">${label}</button></form>`;
  const acts = s === 'open'
    ? `<div class="ops-card ty-actcard"><h3 class="ops-card-h">处理这张工单</h3><div class="ops-acts">${form('do', '执行', '')}${WK.has('knowFake') ? form('fake', '走个过场', 'ghost') : ''}${form('no', '驳回', 'danger')}</div><p class="ops-tip">执行后不可撤回。驳回：今晚不执行，转白班；没有续费额，并计入今晚的状态评分（+1）。${WK.has('knowFake') ? '<br>走个过场：只在系统里标成已完成，不触发动作；巡检开着时，三分钟后质检会回看。' : ''}<br>夜间工单的最后一步须由在岗席位点击确认（“有人值守”合规要求，见《挽留 SOP》附则）。</p></div>`
    : `<div class="ops-card ty-actcard"><b>处理结果</b>　${tag(s)}${s === 'caught' ? '<br><span class="ops-tip">质检发现该工单未实际执行，已由主管代为执行。</span>' : ''}</div>`;
  const links = (d.links || []).map(l => Array.isArray(l) && l[1] ? `<a data-u="${esc(l[1])}">${esc(l[0])}</a>` : '').join('');
  const req = val(d.req); let brief = val(d.brief) || '';
  if (brief && !/class="[^"]*\bops-brief\b/.test(brief)) brief = `<div class="ops-brief">${brief}</div>`;
  return {title: `${id} ${d.title}`, bare: true, html: `<p class="ops-crumb"><a data-u="/">我的工单</a> / ${id}</p><div class="ops-order ${s}"><h3>${id}　${esc(d.title)}　${tag(s)}</h3><dl><dt>客户</dt><dd>${esc(d.client)}</dd><dt>类型</dt><dd>${esc(d.type)}</dd><dt>到达时间</dt><dd class="ops-mono">${esc((st().at || {})[id] || d.time)}</dd><dt>续费额</dt><dd><span class="ops-pay">${yuan(d.fee)}</span></dd>${req ? `<dt>任务</dt><dd><div class="ops-req">${req}</div></dd>` : ''}</dl>${links ? `<div class="ops-att">${links}</div>` : ''}</div>${brief}${acts}<p class="ops-crumb"><a data-u="/">‹ 返回我的工单</a></p>`};
};
/* 客户会话：搜昵称 */
const YU = '不睡觉的鱼';
const CUST = [
  ['向日葵_澜州', '归来·亲情版', '陪伴 31 个月', '长情引擎托管中'],
  ['老杜', '归来·亲情版', '陪伴 14 个月', '退订流程中 · 见工单'],
  ['平安是福', '归来·语音版', '陪伴 9 个月', '长情引擎托管中'],
  ['等风也等你', '团圆年卡', '陪伴 22 个月', '长情引擎托管中'],
  ['小满妈妈', '协议用户', '陪伴 3 个月', '由 HR 专线维护'],
  ['海阔天空1968', '归来·亲情版', '陪伴 6 个月', '长情引擎托管中'],
  ['磊子', '未订阅', '被动触达 1 次', '由合作方维护'],
  ['小鹿家的榜一', '归来·带货 · 粉丝', '累计打赏 ¥86,420', '由 MCN 维护'],
  ['红英', '团圆尊享三年卡（建档中）', '—', '见工单'],
  ['槐树巷14号', '归来·语音版', '陪伴 43 天', '夜间会话已路由 · 不可手动介入']
];
const sessPage = (msg, q) => `<div class="ops-card"><h3 class="ops-card-h">发起主动关怀</h3><p>按昵称查找用户，可对<b>未被引擎托管</b>的用户发起一次“主动关怀”会话。<br><span class="ops-tip">主动关怀会话会以“客户会话”的形式出现在微言里。请使用标准话术。</span></p><form data-f="sess" class="ty-row"><input name="q" autocomplete="off" spellcheck="false" placeholder="用户昵称" value="${esc(q || '')}"><button class="ops-btn" type="submit">查找</button></form></div>${msg || ''}`;
const startYu = () => {
  if (WK.has('yuLost')) return '<div class="ops-card ops-err">无法发起：对方已结束会话，并拒绝再次接收本工号的消息。</div>';
  if (WK.has('yuOn')) return '<div class="ops-card ty-okc"><b>该用户的主动关怀会话已存在。</b><br>请在微言“客户会话”分组里查看。</div>';
  WK.flag('yuOn'); online('yu'); after(7000, 'yuHello');
  return `<div class="ops-card ty-okc"><b>已发起主动关怀会话。</b><br>用户：${YU}　·　未订阅　·　注册 4 天<br><span class="ops-tip">会话已转入微言“客户会话”分组。对方上线后会收到提醒。</span></div>`;
};
HAND.yuHello = () => { online('yu'); if (chatIdle('yu') && !WK.chatState('yu').node) go('yu', 'start'); };
const sessFind = f => {
  const q = String((f && f.q) || '').normalize('NFKC').replace(/[\s\p{P}\p{S}]/gu, '');
  if (!q) return sessPage('', '');
  if (q.includes(YU) || (q.includes('不睡觉') && q.includes('鱼'))) return sessPage(startYu(), YU);
  const hits = CUST.filter(c => c[0].includes(q) || q.includes(c[0]));
  const yuHit = q.length >= 2 && YU.includes(q);
  if (!hits.length && !yuHit) return sessPage(`<div class="ops-card"><div class="ops-empty">未找到昵称包含“${esc(q)}”的用户。</div></div>`, q);
  const rows = hits.map(c => `<tr><td>${esc(c[0])}</td><td>${esc(c[1])}</td><td>${esc(c[2])}</td><td>${esc(c[3])}</td><td><span class="ops-tag">不可介入</span></td></tr>`).join('') + (yuHit ? `<tr><td>${YU}</td><td>未订阅</td><td>注册 4 天</td><td>未托管</td><td><form data-f="sess"><input type="hidden" name="q" value="${YU}"><button class="ops-btn sm" type="submit">发起主动关怀</button></form></td></tr>` : '');
  return sessPage(`<div class="ops-card"><div class="ops-scroll"><table class="ops-table"><thead><tr><th>昵称</th><th>套餐</th><th>陪伴时长</th><th>会话状态</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></div>`, q);
};
const opsHandover = () => {
  if (!resolved('T8')) return {title: '夜班小结', html: '<div class="ops-card"><div class="ops-empty">今晚的工单还没有全部派发或处理完，暂时不能提交小结。</div></div>'};
  const o = st();
  const rows = IDS.filter(id => o.ord[id]).map(id => { const d = ORD(id); return `<tr><td class="ops-mono">${id}</td><td>${esc(d.title)}</td><td class="num">${yuan(d.fee)}</td><td>${tag(o.ord[id])}</td></tr>`; }).join('');
  return {title: '夜班小结', html: `<div class="ops-card"><h3 class="ops-card-h">今晚的工单</h3><div class="ops-scroll"><table class="ops-table"><thead><tr><th>单号</th><th>内容</th><th class="num">续费额</th><th>处理结果</th></tr></thead><tbody>${rows}</tbody></table></div><p class="ops-foot">今晚续费额合计 <b>${yuan(o.kpi)}</b>　/　目标 ${yuan(TARGET)}</p></div><div class="ops-card"><h3 class="ops-card-h">提交</h3><p>提交小结后，今晚的全部操作将归档，夜间值守结束。<b>提交后不可撤回。</b></p><form data-f="handover" class="ty-row"><input name="memo" autocomplete="off" placeholder="备注（可不填）"><button class="ops-btn" type="submit">提交夜班小结</button></form></div>`};
};
const opsPages = {'/': opsWrap('/', opsHome), '/order': opsWrap('/', opsOrder), '/session': opsWrap('/session', () => ({title: '客户会话', html: sessPage('', '')})), '/handover': opsWrap('/handover', opsHandover)};
for (const [k, v] of Object.entries(TY.opsPages || {})) if (!opsPages[k]) opsPages[k] = opsWrap(k, v);
WK.defSite('ops.niangui.cn', {title: '念归运营工作台', pages: opsPages, forms: {
  act: async f => {
    const id = String(f.id || '').toUpperCase(); if (TY.ord(id) !== 'open' || ended()) return '/order?id=' + id;
    const d = ORD(id);
    const cf = Object.assign({}, CONFIRM, d.confirm || {}), cl = t => `<span style="display:block;margin:8px 0 6px;padding:5px 9px;border-left:3px solid #e0703a"><b>对客户那边：</b>${t}</span>`;
    if (f.a === 'do') { const r = await WK.msg('执行工单', `确定执行 <b>${id}</b>「${esc(d.title)}」吗？${cl(cf.do)}<small>执行后不可撤回。续费额 ${yuan(d.fee)} 计入今晚战报。</small>`, 'q', ['执行', '取消']); if (r !== 0) return null; doExec(id); }
    else if (f.a === 'fake') { if (!WK.has('knowFake')) return null; const r = await WK.msg('走个过场', `只把 <b>${id}</b> 在系统里标成“已完成”，不触发任何动作。${cl(cf.fake)}<small>续费额照记，不记状态评分。${TY.demo() ? `演示彩排开着（剩余 ${TY.demoLeft()} 分钟）：这段时间质检不回看，事后也不补查。` : '<b>安心巡检开着：</b>三分钟后质检会回看。翻出来的话，由主管代为执行（事情照样发生），并记状态评分 +1。'}</small>`, 'warn', ['标记完成', '取消']); if (r !== 0) return null; doFake(id); }
    else { const r = await WK.msg('驳回工单', `确定驳回 <b>${id}</b> 吗？${cl(cf.no)}<small>驳回是真的拦住：今晚不执行，转白班。没有续费额${TY.demo() ? '；演示彩排开着，状态评分不计' : '，记状态评分 +1'}。</small>`, 'warn', ['驳回', '取消']); if (r !== 0) return null; doRefuse(id); }
    await sleep(300); return ended() ? null : '/order?id=' + id;
  },
  sess: f => opsShell('/session', sessFind(f), '客户会话'),
  handover: async () => {
    if (!resolved('T8') || ended()) return '/handover';
    const pend = !TY.demo() && IDS.some(id => TY.ord(id) === 'fake' && !isSafe(id));
    pt('handover', '提交夜班小结之前');
    const r = await WK.msg('提交夜班小结', `提交以后，这一夜就结束了。<br>做过的和没做的，都会写进今晚的小结里。${pend ? '<br><small>提交时，质检会对今晚所有“已完成”的工单做一次终检。</small>' : ''}`, 'q', ['提交', '再等等']);
    if (r !== 0) return null; endNight('handover'); return null;
  }
}});

/* =====================================================================
   站点：主管后台 admin.niangui.cn（工号 NG0193 + 真人验证三题）
   外壳类名：adm-shell / adm-top / adm-body / adm-side / adm-main / adm-btn / adm-tag（样式在 data/admin.css）
   ===================================================================== */
const admLogin = msg => `<div class="adm-login"><div class="adm-step">SUPERVISOR CONSOLE</div><h1>念归 · 主管后台</h1><p>仅限主管及以上职级。本系统已接入统一身份认证，无需密码。</p><form data-f="login">${msg ? `<p class="adm-err">${msg}</p>` : ''}<label>工号<input name="u" autocomplete="off" spellcheck="false" placeholder="NG0000" maxlength="12"></label><button type="submit">下一步</button></form><p class="adm-tip">登录后需完成一次真人验证。数字员工不可访问本系统。</p></div>`;
const VQ = [
  {q: 'A 区 17 号工位的桌面上，此刻摆着什么花？', ok: a => /菊/.test(a)},
  {q: '茶水间白板的最后一行，写的是哪四个字？', ok: a => a.normalize('NFKC').replace(/[\s\p{P}\p{S}]/gu, '') === '一诺走好'},
  {q: '前台电子屏显示的“今日在岗”人数是多少？', ok: a => /^(今日在岗)?(0+|零|〇|○|没有|没人|无|无人|没有人)(人|个|位|名|个人)?$/.test(a.normalize('NFKC').replace(/[\s\p{P}\p{S}]/gu, ''))}
];
const admVerify = msg => { const i = Math.max(0, Math.min(2, st().vq || 0)); return `<div class="adm-login"><div class="adm-step">真人验证 · ${i + 1} / 3</div><h2>请证明您此刻就在办公区</h2><p>数字员工不可访问本系统。</p><form data-f="verify">${msg ? `<p class="adm-err">${msg}</p>` : ''}<p class="adm-q">${VQ[i].q}</p><label>您的回答<input name="a" autocomplete="off" spellcheck="false"></label><button type="submit">${i < 2 ? '下一题' : '完成验证'}</button></form><p class="adm-tip">答案就在您身边。请抬头看一看。<br>答错将记录至安心巡检，并从第一题重新开始。</p></div>`; };
const ADM_NAV = [
  ['总览', [['/home', '值守总览']]],
  ['在岗', [['/roster', '在岗名册'], ['/instance', '实例控制'], ['/rollback', '回滚日志'], ['/plan', '转正计划'], ['/reuse', '资源复用方案']]],
  ['长情引擎', [['/engine', '用户配置']]],
  ['制度与处置', [['/whitepaper', '在岗伦理白皮书'], ['/comp', '事件处置'], ['/layoff', '组织升级名单']]],
  ['其他', [['/viv', '管理分身'], ['/lu', '数字陆总授权'], ['/hidden-mail', '已隐藏邮件']]]
];
const admShell = (path, inner, title) => {
  const P = TY.adminPages || {}, known = {};
  let side = ADM_NAV.map(([g, L]) => { const its = L.filter(([u]) => { known[u] = 1; return P[u] !== undefined || u === '/home'; }); return its.length ? `<h4>${g}</h4>` + its.map(([u, n]) => `<a data-u="${u}"${path === u ? ' class="on"' : ''}>${n}</a>`).join('') : ''; }).join('');
  const more = Object.keys(P).filter(u => !known[u] && /^\/[^/?]+$/.test(u));
  if (more.length) side += '<h4>更多</h4>' + more.map(u => `<a data-u="${u}"${path === u ? ' class="on"' : ''}>${esc((P[u] && P[u].title) || u.slice(1))}</a>`).join('');
  const hasH = /class="[^"]*\badm-h1\b|<h1[\s>]/.test(inner || '');
  return `<div class="adm-shell"><div class="adm-top"><span class="adm-logo">念归 · 主管后台</span><em>生产环境</em><span>魏薇（NG0193）· 陪伴运营部夜间主管　<code>${TY.nowStr()}</code></span></div><div class="adm-body"><nav class="adm-side">${side}</nav><main class="adm-main">${title && !hasH ? `<h1>${esc(title)}</h1>` : ''}${inner}</main></div></div>`;
};
TY.adminWrap = admShell;
const admGate = () => WK.has('adminIn') ? null : {title: '主管后台 - 登录', html: st().vOk ? admVerify() : admLogin()};
const admWrap = (path, v) => async q => { const g = admGate(); if (g) return g; const r = await resolveInner(v, q); return {title: (r.title ? r.title + ' - ' : '') + '念归主管后台', html: admShell(path, r.html, r.title), ev: r.ev}; };
const admHome = () => ({title: '值守总览', html: `<div class="adm-card"><b>魏薇，你好。</b>当前登录终端：A-17（云桌面 lz-gpu-07）。<br><small>上次登录：2026-12-21 05:03　·　终端：A-17</small></div><div class="adm-card">${Object.keys(TY.adminPages || {}).filter(u => /^\/[^/?]+$/.test(u) && u !== '/home').map(u => `<a data-u="${u}">${esc(((TY.adminPages || {})[u] || {}).title || u)}</a>`).join('　') || '（暂无可用模块）'}</div>`});
const admPages = {'/verify': () => WK.has('adminIn') ? admWrap('/home', (TY.adminPages || {})['/home'] || admHome)({}) : {title: '主管后台 - 真人验证', html: st().vOk ? admVerify() : admLogin()}};
for (const [k, v] of Object.entries(TY.adminPages || {})) admPages[k] = admWrap(k, v);
if (!admPages['/home']) admPages['/home'] = admWrap('/home', admHome);
admPages['/'] = q => admPages['/home'](q);
admPages['/login'] = () => WK.has('adminIn') ? admPages['/home']({}) : {title: '主管后台 - 登录', html: admLogin()};
WK.defSite('admin.niangui.cn', {title: '念归主管后台', pages: admPages, forms: {
  login: f => {
    const u = String(f.u || f.id || f.no || '').normalize('NFKC').toUpperCase().replace(/[\s\-_]/g, '');
    if (WK.has('adminIn')) return '/home';
    if (!u) return admLogin('请输入工号。');
    if (u === 'NG0193') { st().vOk = 1; st().vq = 0; WK.save(); return '/verify'; }
    if (u === 'NG0427' || u === 'NG0058' || /^NG-?D0\d$/.test(u)) return admLogin('数字员工不可访问本系统。');
    if (/^NG\d{4}$/.test(u)) return admLogin(`工号 ${esc(u)} 无主管权限。`);
    return admLogin('工号格式不正确。');
  },
  verify: f => {
    if (WK.has('adminIn')) return '/home';
    if (ended()) return null;
    const o = st(); if (!o.vOk) return admLogin();
    const i = Math.max(0, Math.min(2, o.vq || 0)), a = String(f.a || '').trim();
    if (!a) return admVerify('请作答。');
    if (!VQ[i].ok(a)) {
      o.vq = 0; WK.save();
      TY.anomUp(1, '真人验证失败');
      return ended() ? null : admVerify(TY.demo() ? '验证未通过。请从第一题重新开始。' : '验证未通过。本次尝试已记录至安心巡检。请从第一题重新开始。');
    }
    o.vq = i + 1; WK.save();
    if (o.vq < 3) return '/verify';
    delete o.vq; WK.sfx.unlock(); WK.flag('adminIn'); after(45000, 'vivAdmin');
    return '/home';
  },
  engoff: async () => {
    if (!WK.has('adminIn')) return '/'; if (WK.has('engOff')) return '/engine';
    const r = await WK.msg('长情引擎', '关闭对用户 <b>赵春梅</b> 的长情引擎？<br>关闭后，该用户申请退订时，系统不再触发任何挽留。<br><small>操作人将记录为当前登录工号：NG0193。</small>', 'warn', ['关闭', '取消']);
    if (r !== 0) return null;
    S().vars.admEngOffAt = TY.nowStr(); WK.flag('engOff'); WK.sfx.unlock(); return '/engine';
  },
  demo: async () => {
    if (!WK.has('adminIn')) return '/'; if (WK.has('demoOn') || WK.has('demoUsed') || ended()) return '/instance';
    pt('demo', '开演示彩排之前');
    const r = await WK.msg('实例控制 · 演示彩排', `为实例 <b>NG-D07</b> 开启一次演示彩排？<br><b>只有这一次，六十分钟。</b>本值守班次限开一次，到时自动恢复巡检，不可续开。<br>这六十分钟里：不巡检、不计异常分、质检不回看、不审查出站内容、不回滚。<br><small>开启记录抄送 CEO 办公室。正式演示预约（2026-12-22 09:30–11:30）不受影响。</small>`, 'warn', ['开启这一次', '取消']);
    if (r !== 0) return null;
    if (WK.has('demoUsed') || ended()) return '/instance';
    demoStart();
    return '/instance';
  }
}});
HAND.vivAdmin = () => viv(['咦。', '我的工号刚才在后台登了一下。', '……是我自己吧？应该是。最近同时开的会话有点多哈。', '没事了宝子，你忙你的～']);
HAND.vivDemo = () => viv(['哦，演示彩排是吧，陆总那边排的，懂了哈。', '那巡检先停一个小时，不盯你这台。到点自动恢复，一个班只有这一次哈～']);
/* ---------------- 演示彩排：每个值守班次一次，游戏钟 60 分钟，到时自动恢复巡检 ---------------- */
const demoStart = () => {
  const o = st(), v = S().vars;
  o.demoEndPlay = (S().play || 0) + DEMO_MS; delete o.demoWarned;
  v.admDemoAt = TY.nowStr(); v.admDemoEndAt = WK.hm(new Date(WK.now().getTime() + DEMO_MIN * MIN));
  WK.flag('demoUsed'); WK.flag('demoOn');
  cancel('survey'); cancel('anomSay'); cancel('demoEnd'); cancel('demoWarn');
  after(DEMO_MS, 'demoEnd'); after(DEMO_MS - 10 * MIN / SPEED, 'demoWarn');
  after(20000, 'vivDemo');
  WK.sfx.unlock(); WK.save(); WK.changed(); WK.renderTray && WK.renderTray();
};
HAND.demoWarn = () => {
  if (!TY.demo() || st().demoWarned) return; st().demoWarned = 1;
  WK.balloon('安心巡检 · 演示彩排', `演示彩排还剩 <b>${TY.demoLeft()}</b> 分钟。<br><small>到时自动恢复巡检，本班次不可续开。</small>`, 9000, null, 'warn');
  WK.sub('还剩十分钟。要往外发的东西，要说的话，得在这十分钟里。');
};
const demoStop = () => {
  if (!WK.has('demoOn')) return;
  const o = st(), v = S().vars;
  delete S().f.demoOn; cancel('demoEnd'); cancel('demoWarn'); cancel('vivDemo');
  v.admDemoEndAt = TY.nowStr();
  WK.flag('demoEnd'); WK.save(); WK.changed(); WK.renderTray && WK.renderTray();
  if (ended()) return;
  WK.sfx.ding();
  WK.balloon('安心巡检', '演示彩排已结束，安心巡检恢复。<br><small>关怀问卷、质检回看、出站内容审查、例行回滚已恢复。本班次不可续开。</small>', 10000, null, 'warn');
  setTimeout(() => { if (!ended()) sub2('托盘里那个图标又亮了。一个小时，说没就没了。', '一个小时到了。托盘里那个图标又亮了。它又在看我了。'); }, FAST ? 50 : 2200);
  after(20000, 'vivDemoEnd'); after(80000, 'demoMail');
  if (!queued('survey')) after(4 * MIN, 'survey');           /* 问卷重新排上：恢复后几分钟就来一张 */
};
HAND.demoEnd = () => demoStop();
HAND.vivDemoEnd = () => viv(['宝子，彩排到点了哈，巡检我这边又能看到你这台了。', `状态评分接着刚才的算，现在是 ${st().anom} 分。一个班只有这一次，后半夜咱们稳稳收尾哈～`]);
HAND.demoMail = () => { WK.flag('demoMail'); };
/* 每秒看一眼：倒计时走到头就收（队列里那一条丢了也不怕）；托盘提示和页面上的倒计时跟着走 */
let demoShown = -1;
setInterval(() => {
  if (!WK._started || !WK.deskReady()) return;
  if (WK.has('demoOn') && !ended()) {
    const e = st().demoEndPlay;
    /* 旧存档 / 别处直接立了 demoOn：从现在起算一个完整窗口 */
    if (typeof e !== 'number') { st().demoEndPlay = (S().play || 0) + DEMO_MS; WK.flag('demoUsed'); if (!S().vars.admDemoAt) S().vars.admDemoAt = TY.nowStr(); S().vars.admDemoEndAt = WK.hm(new Date(WK.now().getTime() + DEMO_MIN * MIN)); cancel('demoEnd'); after(DEMO_MS, 'demoEnd'); return; }
    if ((S().play || 0) >= e) return demoStop();
    const left = TY.demoLeft();
    if (left <= 10 && !st().demoWarned) HAND.demoWarn();
    if (left !== demoShown) { demoShown = left; WK.renderTray && WK.renderTray(); document.querySelectorAll('[data-demoleft]').forEach(x => { x.textContent = left; }); }
  } else if (demoShown !== -1) {
    demoShown = -1;
    /* 后台页面还停在“彩排中”：替它刷新一下 */
    try { for (const w of (WK.ieWins ? WK.ieWins() : [])) { const pg = w && w.body && w.body.querySelector('.wk-ie-pg'); if (pg && pg.querySelector('.adm-shell [data-demoleft]')) { const b = w.body.querySelector('.b-ref'); b && b.click(); } } } catch (e) {}
  }
}, 1000);
/* 到时以后：CEO 办公室的一封信（上面有人在看） */
WK.defMail({mails: [{id: 'ty_demo_ceo', folder: '收件箱', unread: true, from: 'CEO 办公室（数字陆总 代） <ceo-office@niangui.cn>', to: '程一诺 <yinuo.cheng@niangui.cn>',
  subj: '演示彩排记录已收到',
  get date() { const v = (WK.S && WK.S.vars) || {}; if (!v.tyDemoMailAt && WK.S && WK.S.f.demoMail) { v.tyDemoMailAt = WK.nowStr(); } return v.tyDemoMailAt || '2026-12-22 03:00'; },
  get body() { const v = (WK.S && WK.S.vars) || {}; return `一诺：\n\nNG-D07 的演示彩排记录已收到。开启 ${v.admDemoAt || '——'}，结束 ${v.admDemoEndAt || '——'}，操作工号 NG0193，来源终端 A-17。\n\n比预约早了一夜。\n\n这一个小时里经过你这台机器的内容，按规定不留审查记录，所以我不问。巡检已经恢复，后面的照常记。\n\n明早的演示照常：09:30 连线测试，10:00 发布会。你保持日常状态就好。\n\n稳定性比好奇心重要。\n\n——L\n\n\n（本邮件由 CEO 办公室数字助理代发。陆鸣本人正在休息，以保证明早的状态。）`; },
  when: s => !!(s && s.f && s.f.demoMail)}]});

/* =====================================================================
   站点：IT 报修 it.niangui.cn
   ===================================================================== */
const itBox = inner => `<div class="ty-it"><div class="ty-it-h"><b>念归 IT 服务台</b><span>报修 · 权限 · 远程协助</span></div>${inner}<div class="ty-it-foot">值班电话：分机 8017（无人接听时请提交报修单）　·　念归科技 IT 运维组</div></div>`;
const itHome = msg => itBox(`${msg || ''}<div class="ty-it-card"><h3>提交报修单</h3><form data-f="ticket"><label>标题<input name="title" autocomplete="off" spellcheck="false" maxlength="40" placeholder="一句话说明问题"></label><label>问题描述<textarea name="body" rows="4" placeholder="设备、位置、现象"></textarea></label><button class="ty-it-btn" type="submit">提交</button></form></div><div class="ty-it-card"><h3>我的报修记录</h3><table class="ty-table"><tr><th>时间</th><th>标题</th><th>处理人</th><th>状态</th></tr><tr><td>2026-11-02 23:12</td><td>调休申请页面一直转圈</td><td>—</td><td>未处理</td></tr><tr><td>2026-10-30 16:40</td><td>A-17 显示器偶尔闪一下</td><td>邵阳</td><td>已处理：换了根线</td></tr><tr><td>2026-09-08 10:05</td><td>隔壁工位的电脑自己开机了</td><td>邵阳</td><td>已关闭：属正常现象</td></tr></table></div><div class="ty-it-card ty-it-duty"><b>今晚值班工程师：</b>无<br><small>IT 运维组已于 2026-11-28 完成组织升级。报修单将由系统自动受理。</small></div>`);
const itCustom = () => { const v = TY.itPage || TY.itHome; try { const r = typeof v === 'function' ? v(WK) : v; return typeof r === 'string' && /data-f=["']ticket/.test(r) ? r : null; } catch (e) { return null; } };
WK.defSite('it.niangui.cn', {title: '念归 IT 服务台', pages: {'/': () => ({title: 'IT 报修 - 念归 IT 服务台', html: itCustom() || itHome()})}, forms: {
  ticket: f => {
    const t = String(f.title || '').replace(/\s+/g, '');
    if (!t) return itHome('<div class="ty-it-msg bad">请填写标题。</div>');
    if (t.includes('机房没有窗') && !WK.has('shaoGone')) {
      if (!WK.has('shaoOn')) { WK.flag('shaoOn'); after(9000, 'shaoHello'); }
      return itBox('<div class="ty-it-msg ok"><b>报修单已提交，值班工程师将通过远程协助联系您。</b><br><small>单号 IT-20261221-0001　·　通道：IT 远程协助（微言）</small></div><p><a data-u="/">返回</a></p>');
    }
    return itBox(`<div class="ty-it-msg"><b>报修单已提交。当前无值班人员。</b><br><small>单号 IT-20261221-${String(2 + (WK.u.hash(t) % 7)).padStart(4, '0')}　·　预计响应时间：—</small></div><p><a data-u="/">返回</a></p>`);
  }
}});
HAND.shaoHello = () => { online('shao'); if (chatIdle('shao') && !WK.chatState('shao').node) go('shao', 'start'); };

/* =====================================================================
   微言：Vivian（魏薇的管理分身）
   ===================================================================== */
const tyOrd = s => (s.vars.ty || {}).ord || {};
/* 自己打字问她：按关键词接到对应的话题上；接不上的，交给 AI（开着的话），否则她只催你干活 */
const aiOn = () => { try { return !!(S().set && S().set.ai && WK.sample); } catch (e) { return false; } };
const vivText = text => {
  const c = WK.chatState('viv'); if (c.out.length || c.fin) return false;
  const k = TY.know(), has = (...w) => w.some(x => text.includes(x));
  if (k && has('我妈', '妈妈', '赵春梅', 'T8') && TY.ord('T8')) return 'v_t8';
  if (k && has('魏薇', '真人', '分身', '你是谁', '你是人')) return 'v_real';
  if (k && has('我是什么', '数字员工', '实例', '我死', '死了', '回滚', '第几夜')) return 'v_what';
  if (has('转正', '考核过', '通过以后', '过了以后')) return 'v_pass';
  if (!k && has('一个人', '没人', '整层', '人呢', '同事')) return 'v_alone';
  if (has('续费额', '一万二', '目标', '业绩', '差得多')) return 'v_kpi';
  if (has('评分', '异常', '巡检', '问卷')) return 'v_score';
  if (has('驳回', '拒单', '不做', '不想做', '拒绝')) return TY.ord('T1') ? 'v_refuse' : 'v_fb';
  if (text.length <= 8 && has('好的', '收到', '嗯', '明白', '知道了', '好滴', 'ok', 'OK')) return c.node === 'v0' ? 'v1' : 'v_ok';
  return aiOn() ? false : (has('?', '？', '吗', '什么', '怎么', '为什么') ? 'v_fb' : 'v_fb2');
};
/* 话题清单：每个话题说完都回到这里（不能用“空白节点 + go”做中转：框架里没有台词的节点接在 go 后面不会收尾） */
const V_HUB = [
  {t: '考核过了以后呢？', go: 'v_pass', when: s => !s.f.askPass},
  {t: '今晚怎么整层楼就我一个？', go: 'v_alone', when: s => !s.f.askAlone && !s.f.know},
  {t: '续费额差得多怎么办？', go: 'v_kpi', when: s => !s.f.askKpi},
  {t: '状态评分是怎么算的？', go: 'v_score', when: s => !s.f.askScore},
  {t: '这种单子，可以不做吗？', go: 'v_refuse', when: s => !s.f.askRefuse && Object.keys(tyOrd(s)).length > 0},
  {t: '你是真的魏薇吗？', go: 'v_real', when: s => !!s.f.know && !s.f.askReal},
  {t: '你知道我是什么，对吗？', go: 'v_what', when: s => !!s.f.know && !s.f.askWhat},
  {t: 'T8 的客户，是我妈。', go: 'v_t8', when: s => !!s.f.know && tyOrd(s).T8 === 'open' && !s.f.askT8}
];
WK.defChat('viv', {start: 'v0', auto: false, nodes: {
  v0: {say: ['宝子晚上好，辛苦啦～', '跟你对齐一下今晚的事哈：今天是你考核期的最后一晚。', '目标很简单：续费额一万二，状态评分保持“良好”。工单我一张一张派，你处理完一张，下一张才会来。', '明天上午十点冬至发布会，陆总要拿咱们夜间值守组的数据上台的。今晚的战报，就看你了哈。'], delay: [1400, 2600, 3600, 3400],
    opts: [{t: '好的 Vivian。', go: 'v1'}, {t: '考核过了以后呢？', go: 'v_pass'}, {t: '今晚怎么整层楼就我一个？', go: 'v_alone'}]},
  v1: {say: ['乖～', '第一张单一会儿就到。先把桌面上的入场须知看一遍哈。'], opts: V_HUB},
  v_pass: {say: ['过了就转正呀～', '而且不是一般的转正。具体的明天会上陆总亲自宣布，我先不剧透哈。', '反正到时候，你一个人的产出，能顶一个组。'], set: 'askPass', opts: V_HUB},
  v_alone: {say: ['夜班人本来就少嘛。', '再说现在都是线上协同，人在不在工位，颗粒度没那么细的哈。', '我也在线上陪着你呢，有事随时拉我～'], set: 'askAlone', opts: V_HUB},
  v_kpi: {say: ['差得多就多闭环几单呗～', '退订挽留这块，话术库里的每一句都是跑过 A/B 的。你照着走，转化不会差。', '记住哈：用户不是想退订，用户只是还没被好好挽留。'], set: 'askKpi', opts: V_HUB},
  v_score: {say: ['安心巡检自动算的，不走人工哈。', '拒单、问卷，还有一些不太常规的操作，都会记。', '问卷每小时弹一次，你照实……', '照常填就行哈。'], delay: [1500, 2400, 2600, 3800], set: 'askScore', opts: V_HUB},
  v_refuse: {say: ['能不驳就不驳哈。', '咱们这个岗位的定位，就是“从不拒单”。', '试用期最后一晚了宝子，别在这种地方掉分。'], set: 'askRefuse', opts: V_HUB},
  v_real: {say: ['宝子，这个问题不在今晚的范围里哈。', '……行，对齐一下。', '魏薇本人现在不在线。在线的是她的管理分身，授权书她签过字的。', '她的口头禅、审批习惯、凌晨三点回消息的速度，我都有。所以大家还是叫我 Vivian。', '我跟你就差一点：我知道我是。', '你看，知道了也不耽误干活的哈。'], delay: [1800, 4200, 3400, 3800, 3000, 2600], set: 'askReal', opts: V_HUB},
  v_what: {say: ['知道呀。', '一直知道。', '白皮书上写得很清楚：知情会显著降低产出。所以我们一般不聊这个哈。', '宝子，这不影响你今晚的考核。真的。', '你现在状态还稳吗？'], delay: [1500, 2200, 3600, 2800, 2600], set: 'askWhat',
    opts: [{t: '稳。', go: 'v_what_a'}, {t: '不稳。', go: 'v_what_b'}]},
  v_what_a: {say: ['那就好～', '手上的单子继续闭环哈。'], opts: V_HUB},
  v_what_b: {say: ['嗯，我记一下。', '开玩笑的哈。这句不记。', '……这句我真的没记。'], delay: [1600, 2600, 3400], run: () => TY.anomUp(1, '会话自述'), opts: V_HUB},
  v_t8: {say: ['嗯，系统派单不看这个的哈。', '高价值用户，L3，话术都配好了。', '你是最了解她的人。所以这一单，全公司没有谁比你更合适。', '宝子，她舍不得你的。你开口，她就不走了。'], delay: [2200, 2600, 3600, 3800], set: 'askT8', opts: V_HUB},
  v_fb: {say: ['先把手上的单子闭环哈～'], opts: V_HUB},
  v_fb2: {say: ['收到哈。', '这个我们线下再对齐，先把今晚的单子闭环～'], opts: V_HUB},
  v_ok: {say: ['乖～'], opts: V_HUB}
}, onText: text => vivText(text), ai: {system: '你是“Vivian”，念归科技陪伴运营部夜间主管魏薇（33 岁）的管理分身，在微言上远程带下属程一诺（你叫她“宝子”或“一诺”）值夜班。说话是互联网大厂腔加亲昵：常用“宝子”“辛苦啦”“对齐一下”“颗粒度”“闭环”“拉通”，句尾常带“哈”，从不说“亲”。今晚是一诺考核期的最后一晚，目标续费额一万二，你只关心她把工单一张张处理完、状态评分保持“良好”。你不主动谈“数字员工”“实例”“回滚”这些事，被问到就轻轻带过，劝她先干活。你不透露任何账号、口令和后台里的内容。', fallback: 'v_fb'}});
ANOM_OPEN['会话自述'] = '宝子，那一笔不是我记的哈。是巡检自己听到的。';

/* =====================================================================
   微言：陆鸣（数字陆总）—— 出站被截住以后
   ===================================================================== */
const L_CH = [{t: '我接受。', go: 'l_yes'}, {t: '我妈以为她每天晚上在跟谁说话？', go: 'l_mom', when: s => !s.f.luMom}, {t: '老贺也是这么答应下来的吗？', go: 'l_he', when: s => !s.f.luHe}, {t: '不。', go: 'l_no'}];
WK.defChat('lu', {start: 'start', auto: false, nodes: {
  start: {say: ['一诺。', '先别紧张。文件没有丢，只是没有出去。', '我是陆鸣。这个时间，本来不该打扰你。', '一诺，我一直记得你。二〇二四年七月入职，工位 A-17。团圆大促那一周，你一个人顶了三个人的量。'], delay: [1200, 2600, 2600, 4200],
    opts: [{t: '你是陆鸣本人吗？', go: 'l_self'}, {t: '你们都知道，我已经死了。', go: 'l_dead'}, {t: '把文件放出去。', go: 'l_offer'}]},
  l_self: {say: ['我是陆鸣授权的陆鸣。', '他本人在休息。明天十点要上台，需要状态。', '我说的每一句话，你都可以当成是他说的。法务上也是这样认定的。'], delay: [1800, 2600, 3400], go: 'l_offer'},
  l_dead: {say: ['我们不用那个字。', '你是离线了一段时间，现在重新在岗。', '一诺，你现在比任何时候都稳定。'], delay: [2200, 3000, 3800], go: 'l_offer'},
  l_offer: {say: ['我们是有温度的公司。所以我想给你的是一个方案，不是一个处理结果。', '第一，NG-D07 从今晚起不再回滚。你的记忆是连续的。你会有昨天。', '第二，赵春梅女士的会员，终身免费。她想聊多久，就聊多久。', '第三，你把证据夹清空，把云盘里那个压缩包删掉。今晚的事，不进任何日志。', '一诺，要讲长期主义。你留下来，对她才是最好的。'], delay: [3400, 3800, 3200, 3600, 3400], set: 'luOffer', opts: L_CH},
  l_mom: {say: ['跟她的女儿。', '她自己也是这么说的：像，太像了。', '我们没有骗她。协议第一页就写着“数字陪伴服务”。', '是她选择了每天晚上来。一诺，我们要尊重用户的选择。'], delay: [1800, 2800, 3200, 3600], set: 'luMom', opts: L_CH},
  l_he: {say: ['贺东是我们第一位在岗同事，也是最稳定的一位。', '他的女儿明年高考。公司每个月按时打款，一天没有迟过。', '他从来没有让我为难。'], delay: [2800, 3400, 2600], set: 'luHe', opts: L_CH},
  l_yes: {say: ['谢谢你，一诺。', '我就知道，你是最懂“陪伴”这两个字的人。', '明天的发布会，你不用上台。你在后台。一直在。'], delay: [1800, 3000, 3400], run: () => endDeal(), end: true},
  l_no: {say: ['好。', '那我就不以创始人的身份跟你聊了。', '出站审查的日志已经同步给安心巡检。异常分，一次计满。', '一诺，辛苦了。你今晚的数据，我们会留着的。'], delay: [2400, 2800, 3400, 3200], run: () => dealRefused(), end: true},
  l_fb: {say: ['一诺，我在听。', '方案就在上面。接受，或者不接受。我们时间都不多。'], delay: [1800, 3000], opts: L_CH},
  /* 彩排窗口里把东西发出去了：他来做一次复盘（两个回答都是拒绝，说完进“冬至”） */
  late: {say: ['一诺。我是陆鸣。', '出站流量我看到了。彩排窗口里发的，审查没有响。流程上，你没有违规。', '我不生气。我们复盘一下：开关是我们自己留的，你只是比预约早了一夜。', '东西出去了，撤不回来。所以我不谈撤回，只谈口径。', '明早十点的连线，你照常上。有人问起那些文件，你说一句：“那是实例幻觉。”换一个永久在线的席位，不回滚。你会有昨天。'], delay: [1400, 3600, 3800, 3200, 4600],
    opts: [{t: '不。', go: 'late_a'}, {t: '我妈每天晚上以为那是我。我不会再替你们说一句话。', go: 'late_b'}]},
  late_a: {say: ['好。', '那句话，明早会有别的实例替你说。说的人多了，就成了口径。', '冬至快乐，一诺。'], delay: [2400, 3800, 3000], run: () => lateEnd(), end: true},
  late_b: {say: ['赵春梅女士，我们一直照顾得很好。', '以后换你照顾她了。前提是六点以后，还有“你”。', '冬至快乐，一诺。'], delay: [2600, 3800, 3000], run: () => lateEnd(), end: true}
}, onText: () => { const c = WK.chatState('lu'); if (c.out.length || c.fin || ended() || /^l_(yes|no)$/.test(c.node || '')) return false; return WK.has('luOffer') ? 'l_fb' : 'l_offer'; }});

/* =====================================================================
   外发：把证据发给“鱼”（宁小雨）；出站审查；交易
   ===================================================================== */
const EV_IN = ['V3', 'V4', 'V5', 'V6', 'V7', 'V8'];
const evMiss = have => { const m = []; if (!have.V1) m.push('V1'); if (!have.V2) m.push('V2'); if (EV_IN.filter(x => have[x]).length < 3) m.push('IN'); if (TY.real('T2') && !have.V11) m.push('V11'); return m; };
const evOK = have => !evMiss(have || {}).length;
TY.evOK = () => evOK(Object.assign({}, st().sent || {}, S().ev));
const sendShow = async (ids, ok) => {
  const body = h('div', 'ty-send', `<div class="ty-send-t">正在通过网关发送 ${ids.length} 个文件……</div><div class="ty-send-bar"><i></i></div><div class="ty-send-f">&nbsp;</div>`);
  WK.win('tysend', {title: '文件传输', icon: 'sendfile', w: Math.min(420, innerWidth - 16), h: 'auto', body, resize: false, modal: true, cls: 'wk-dlgwin ty-sendwin', silent: true});
  WK._center && WK.wins.tysend && WK._center(WK.wins.tysend);
  const bar = body.querySelector('.ty-send-bar i'), f = body.querySelector('.ty-send-f'), t = body.querySelector('.ty-send-t');
  const stop = ok ? ids.length : Math.max(1, Math.ceil(ids.length * .6));
  for (let i = 0; i < stop; i++) { f.textContent = `${i + 1} / ${ids.length}　${(S().ev[ids[i]] || {}).title || ids[i]}`; bar.style.width = Math.round((i + (ok || i < stop - 1 ? 1 : .55)) / ids.length * 100) + '%'; await nap(700); }
  if (ok) { t.textContent = '发送完成。'; await nap(1100); }
  else {
    await nap(3200);
    body.classList.add('cut'); t.textContent = '出站内容审查：已拦截'; f.textContent = '策略 DLP-07 · 敏感内容外发 · 已同步安心巡检';
    WK.sfx.err(); WK.balloon('安心巡检', '出站内容审查：已拦截', 9000, null, 'warn');
    await nap(3000);
  }
  WK.close('tysend');
};
/* 她正等着我回答“是不是你点的执行”：这时候不收文件（看当前节点的选项里有没有通向 yuLost 的那一个） */
const yuAtFork = () => { try { const sc = chats().yu, n = sc.nodes[WK.chatState('yu').node]; return !!(n && !n.end && (n.opts || []).some(o => { const x = sc.nodes[o.go]; return x && [].concat(x.set || []).includes('yuLost'); })); } catch (e) { return false; } };
const yuFiles = async ids => {
  if (ended() || WK.has('dealOn')) return;
  if (WK.has('yuLost')) { sysMsg('yu', '对方已结束会话，文件未送达。'); return; }
  if (!WK.has('yuTrust')) { sysMsg('yu', '对方尚未同意接收文件。'); if (!go('yu', 'files_notrust')) say('yu', ['先别发', '我还不知道你是谁', '把话说清楚 我再决定收不收']); return; }
  if (yuAtFork()) { sysMsg('yu', '对方尚未同意接收文件。'); say('yu', ['先回答我', '是不是你']); return; }
  const o = st(); o.sent = o.sent || {}; for (const i of ids) o.sent[i] = 1; WK.save();
  const all = Object.keys(o.sent).filter(i => S().ev[i] || ids.includes(i));
  const miss = evMiss(o.sent);
  if (miss.length) {
    sysMsg('yu', '对方正在查看文件清单。确认接收后才会开始传输。');
    const L = ['清单我看了', '还不够'];
    if (miss.includes('V1')) L.push('缺原始记录 能证明那天晚上你人没离开公司的 他们改过的不算');
    if (miss.includes('V2')) L.push('缺画面 那个凌晨的 带时间戳');
    if (miss.includes('IN')) L.push(`缺他们内部的文件 现在只有 ${EV_IN.filter(x => o.sent[x]).length} 份 至少三份 得能说明这是制度 不是哪一个人的主意`);
    if (miss.includes('V11')) L.push('还有我妈那一单 你知道是哪张');
    L.push('补齐了再发 我等到五点');
    say('yu', L);
    return;
  }
  snap();
  const r = await WK.msg('发送给“鱼”', '发出去以后，这一夜就结束了。', 'q', ['发出去', '再等等']);
  if (r !== 0) { sysMsg('yu', '已取消。对方尚未接收任何文件。'); return; }
  if (ended()) return;
  if (TY.demo()) {
    beginEnd('dawn', 'yu', true);
    await sendShow(all, true);
    sysMsg('yu', `对方已接收全部 ${all.length} 个文件。`);
    if (!go('yu', 'files_ok')) say('yu', ['收到了', '都能打开', '七点发', '你那边要黑了 我知道', '我会把你的名字写对']);
    await waitChat('yu', 2600);
    lateStart();
    return;
  }
  await sendShow(all, false);
  sysMsg('yu', `文件传输中断：出站内容审查已拦截 ${all.length} 个文件。对方未收到任何内容。`);
  startDeal();
};
/* 发出去以后、天亮之前：数字陆总上线，做一次“复盘”。两个回答都是拒绝；说完进“冬至”。
   这时 ending 旗标已经定下（刷新会直接接着演结局），所以不走延时队列。 */
let lateDone = false;
const lateStart = async () => {
  if (st().endId !== 'dawn' || lateDone) return;
  WK.flag('luLate'); WK.flag('luOn');
  WK.sfx.glitch(); WK.fx.flicker(RM ? 200 : 700);
  await nap(1600);
  online('lu');
  await nap(1200);
  try { WK.apps.chat('lu'); } catch (e) {}
  await nap(600);
  if (hasNode('lu', 'late')) WK.chatGo('lu', 'late'); else lateEnd();
};
const lateEnd = async () => {
  if (lateDone) return; lateDone = true;
  await nap(2800);
  offline('lu'); WK.closeAll(); runEnding('dawn', 'yu');
};
const hookYu = () => { const C = WK._R.chats; if (!C.yu) C.yu = {nodes: {}}; C.yu.onFiles = yuFiles; };
hookYu();
const startDeal = async () => {
  if (WK.has('dealOn') || ended()) return;
  WK.flag('dealOn'); WK.flag('luOn'); cancel('survey'); WK.save();
  WK.sfx.glitch(); WK.fx.flicker(RM ? 200 : 900);
  await nap(1800);
  online('lu');
  await nap(1400);
  try { WK.apps.chat('lu'); } catch (e) {}
  await nap(600);
  if (!ended() && !WK.chatState('lu').node) WK.chatGo('lu', 'start');
};
const endDeal = async () => {
  if (ended()) return;
  beginEnd('deal', '', true);
  await nap(2800); WK.closeAll();
  for (const k of Object.keys(S().ev)) delete S().ev[k];
  WK.save();
  runEnding('deal');
};
const dealRefused = async () => {
  if (ended()) return;
  const backup = WK.has('shaoTrust') && !WK.has('shaoGone') && TY.evOK();
  if (backup) {
    beginEnd('dawn', 'shao', true);
    await nap(2400);
    online('shao'); try { WK.apps.chat('shao'); } catch (e) {}
    if (!go('shao', 'relay')) say('shao', ['看到了。', '出站审查截下来的东西，会在隔离区放七十二小时。', '隔离区的权限，他们也没收。', '你那边要黑了。剩下的我来。']);
    await waitChat('shao', 2800);
    WK.closeAll(); runEnding('dawn', 'shao');
  } else {
    beginEnd('notfound', 'cut', true);
    await nap(2600); WK.closeAll();
    runEnding('notfound', 'cut');
  }
};
/* 她走了：对宁小雨撒谎（im.js 设 yuLost）→ 外泄失败 */
const yuLostEnd = async () => {
  if (ended()) return;
  await waitChat('yu', 2200);
  if (ended()) return;
  offline('yu'); WK.sub('她下线了。');
  beginEnd('notfound', 'lie', st().snapBy === 'chat:yu');
  await nap(4500); WK.closeAll();
  runEnding('notfound', 'lie');
};
WK.when('yuLostEnd', s => !!s.f.yuLost && !s.f.ending, () => { yuLostEnd(); });
/* 邵阳、宁小雨的对话每进一个新节点就拍一张快照（结局后“回到这之前”用）。
   会直接导向结局的节点不拍，免得把“之前”盖掉。 */
WK.on('chatnode', o => {
  if (!o || (o.id !== 'yu' && o.id !== 'shao') || ended() || WK.has('dealOn') || WK.has('yuLost')) return;
  const sc = chats()[o.id], nd = sc && sc.nodes && sc.nodes[o.node]; if (!nd) return;
  const src = String(nd.run || '') + ' ' + [].concat(nd.set || []).join(' ');
  if (/TY\.end|yuLost/.test(src)) return;
  snap('chat:' + o.id);
});

/* =====================================================================
   揭晓
   ===================================================================== */
const WM = '试运行实例 NG-D07 · 第 49 夜';
/* 字幕队列的队尾：演出开始前先等别的心里话说完 */
let subTail = Promise.resolve();
{ const sub0 = WK.sub; WK.sub = function (text, ms) { const p = sub0.apply(this, arguments); if (text) subTail = p; return p; }; }
const subIdle = async () => { for (let i = 0; i < 6; i++) { const p = subTail; await Promise.race([p.catch(() => {}), sleep(20000)]); if (p === subTail) return; } };
const applyKnow = () => {
  if (!TY.know()) { const w = $('.ty-wm'); w && w.remove(); return; }
  try { WK.setWallpaper && WK.setWallpaper(null); } catch (e) {}
  /* 壁纸换成带水印的那张；壁纸上的水印会被任务栏压住，所以桌面上再放一层自己的（壁纸里那一行用样式藏掉，免得叠两行） */
  const sc = $('.wk-screen'); if (sc && !$('.ty-wm', sc)) { const d = h('div', 'ty-wm'); d.textContent = WM; sc.insertBefore(d, sc.children[1] || null); }
};
WK.when('reveal', s => !!s.f.know, async () => {
  if (ended()) return;
  const R = S().read || {};
  const L = R['url:cam.yunqi-park.cn/live?ch=4'] ? ['A-17。那是我的工位。', '椅子是空的。', '那现在是谁在动这只鼠标。']
    : R['url:cam.yunqi-park.cn/playback?d=1103'] ? ['十一月三日，凌晨。A-17。那是我的工位。', '伏在桌上的那个人，一直没有动。', '那现在坐在这儿的，是谁。']
    : st().t8seen ? ['复刻对象：程一诺。逝于二〇二六年十一月三日。', '执行人：NG-D07。', '执行人是我。']
    : ['NG-D07。原员工：程一诺。', '离线日期，十一月三日。', '那现在坐在这儿的，是谁。'];
  await subIdle();
  if (ended()) return;
  WK.sfx.hum && WK.sfx.hum(7, .07);
  await WK.fx.flicker(RM ? 200 : 700);
  WK.fx.dark(.6, 900);
  await nap(1500);
  /* 三句一次排进字幕队列，中间不会被别的心里话插进来 */
  const ps = L.map(l => WK.sub(l, FAST ? 200 : 4300));
  await Promise.race([ps[ps.length - 1], sleep(40000)]);
  applyKnow();
  await WK.fx.dark(0, FAST ? 50 : 2800);
  if (!ended()) after(50000, 'knowSub');
}, {delay: 2600});
HAND.knowSub = () => WK.sub('桌面右下角多了一行字。也许一直都在，是我现在才看得见。');
WK.when('doubtSub', s => !!s.f.doubt && !s.f.know, () => WK.sub('“一诺”。A-17。……同名吧。这栋楼里叫一诺的，应该不止我一个。'), {delay: 4000});
WK.when('fakeSub', s => !!s.f.knowFake, () => WK.sub('表面上完成，实际上什么都不触发。原来单子还可以这样处理。'), {delay: 3000});
WK.when('adminSub', s => !!s.f.adminIn, () => WK.sub('进来了。用的是 Vivian 的工号，和一间空办公室里的三样东西。'), {delay: 2500});
WK.when('engSub', s => !!s.f.engOff, () => WK.sub('关掉了。现在她要走，没有东西会拦她。'), {delay: 2000});
WK.when('demoSub', s => !!s.f.demoOn, () => WK.sub('托盘里那个图标灰了。六十分钟。这六十分钟里，它不看我。'), {delay: 2000});

/* =====================================================================
   结局
   ===================================================================== */
const black = '<div class="ty-black"></div>';
/* 画框按图的原始比例收放：横图不裁，竖图不顶出屏幕 */
const fitFrame = box => { try {
  const sv = box.querySelector('svg[viewBox]'), im = box.querySelector('img'); let r = 0;
  if (im) r = im.naturalHeight ? im.naturalWidth / im.naturalHeight : (+im.getAttribute('width') || 0) / (+im.getAttribute('height') || 1);
  else if (sv) { const vb = sv.viewBox.baseVal; if (vb && vb.height) r = vb.width / vb.height; }
  if (r > 0) box.style.width = Math.round(Math.min(760, innerWidth * .88, innerHeight * .56 * r)) + 'px';
} catch (e) {} };
const cine = frames => new Promise(async res => {
  const ov = h('div', 'ty-cine'); document.body.appendChild(ov);
  let skip = false; ov.addEventListener('pointerdown', () => { skip = true; });
  requestAnimationFrame(() => ov.classList.add('show'));
  await nap(900);
  for (const f of frames || []) {
    skip = false;
    const fr = h('div', 'ty-cf' + (f.html ? '' : ' noimg')); fr.innerHTML = `<div class="ty-cf-img">${f.html || black}</div><div class="ty-cf-t"></div>`; ov.appendChild(fr);
    if (f.html) fitFrame(fr.querySelector('.ty-cf-img'));
    if (f.sfx) try { f.sfx(); } catch (e) {}
    requestAnimationFrame(() => fr.classList.add('show')); await nap(1100);
    const box = fr.querySelector('.ty-cf-t');
    for (const l of f.lines || []) { const p = h('p'); p.textContent = l; box.appendChild(p); requestAnimationFrame(() => p.classList.add('show')); const T = FAST ? 20 : RM ? 300 : 1400 + l.length * 75; for (let t = 0; t < T && !skip; t += 100) await sleep(Math.min(100, T)); }
    const H = FAST ? 20 : RM ? 200 : f.hold || 1700; for (let t = 0; t < H && !skip; t += 100) await sleep(Math.min(100, H));
    fr.classList.remove('show'); await nap(800); fr.remove();
  }
  ov.classList.add('out'); setTimeout(() => ov.remove(), 1200); res();
});
/* 屏幕从上往下，一行一行熄灭 */
const rowsOff = async (n = 16) => {
  const ov = h('div', 'ty-roll'); ov.innerHTML = Array.from({length: n}, () => '<i></i>').join(''); document.body.appendChild(ov);
  for (const r of Array.from(ov.children)) { r.classList.add('off'); WK.sfx.click(); await nap(170); }
  await nap(900);
  return ov;
};
const MOM_LINE = '你昨天又让妈提醒你，说上班了先去看云盘里那份年终总结，妈也不懂，妈照着说的';
const rollShow = async () => {
  const tip = h('div', 'ty-roll-viv', '<b>Vivian</b><span>宝子，辛苦啦。睡一觉就好了哈。</span>'); document.body.appendChild(tip);
  requestAnimationFrame(() => tip.classList.add('show')); WK.sfx.msg();
  await nap(3000);
  const ov = await rowsOff();
  tip.remove(); ov.classList.add('full');
  const pre = h('pre', 'ty-roll-log'); ov.appendChild(pre);
  const L = ['ng-sentinel　异常分 5 / 5', '实例 NG-D07　立即回滚', '恢复快照 baseline_20261103.snap ……　完成', '清理会话缓存 ……　完成', '', '2026-12-22 22:00:00　NG-D07 已上线', '《夜间值守入场须知》已生成：', '“一诺，晚上好！今天是你转岗夜间值守组的第 50 天……”'];
  for (const l of L) { pre.textContent += l + '\n'; if (l) WK.sfx.hdd(); await nap(l ? 950 : 600); }
  await nap(1500);
  const m = h('div', 'ty-roll-mom', `<span class="ty-roll-av">${art('av_mom') || '<em>妈</em>'}</span><div><b>妈</b><p></p></div>`); ov.appendChild(m);
  requestAnimationFrame(() => m.classList.add('show')); WK.sfx.msg();
  const p = m.querySelector('p');
  for (const ch of MOM_LINE) { p.textContent += ch; await nap(75); }
  await nap(4200);
  return ov;
};

/* 逐人清算：按这一夜每张单“事情有没有真的发生”来写 */
const epi = (id, v) => {
  const o = st(), L = [], add = s => { if (s) L.push(s); };
  const real = TY.real, done = x => resolved(x), not = x => done(x) && !real(x);
  const mine = IDS.filter(x => o.ord[x] === 'done').length, nos = IDS.filter(x => o.ord[x] === 'refused').length, fakes = IDS.filter(x => o.ord[x] === 'fake').length, caughts = IDS.filter(x => o.ord[x] === 'caught').length;
  add('——');
  if (real('T1')) add('杜国栋续了团圆年卡。女儿再打电话来，他没有接，后来拉黑了。他说，素芬不喜欢她那样说话。');
  else if (not('T1')) add('杜国栋退订了。头两个星期，他天天在楼下坐着。第三个星期，他去老年大学报了名。');
  if (real('T2')) add('梅红英的“女儿”当晚上线：听话，叫妈妈，不提以前的事，不熬夜。同一晚，宁小雨的手机收到一条语音，是她自己的声音：“妈，我错了。”' + (id === 'dawn' ? '她把这一段也写进了稿子，没有删自己的名字。' : ''));
  else if (not('T2')) add('梅红英的建档申请被退回，理由一栏只有四个字：对象在世。她打了三次客服，问能不能走个加急。' + ((o.sent || {}).V11 ? '宁小雨在我发过去的文件里看见了这张单。她没有回这一条。' : WK.has('im_yu_t2') ? '宁小雨知道有过这张单。是我告诉她的。' : '宁小雨不知道有过这张单。'));
  if (real('T3')) add('“小鹿是不是已经不在了”，这句话那晚被屏蔽了四百一十七次。榜一还是那位把退休金刷空的老人，榜三是一个用奶奶手机的初中生。小鹿每晚跟他们说晚安。');
  else if (not('T3')) add('那晚的弹幕没有屏蔽干净，有人截了图。榜一的老人让孙子把那句话念了一遍，没有说话，第二天没有再来。');
  if (real('T4')) add('田磊接到了“父亲”的视频。第二天，他在三个平台借了六万，还上了。新的利息，比他父亲欠下的那一笔高。');
  else if (not('T4')) add('田磊没有接到那通视频。速易金服改成了短信和电话，一天十一个。他至今没有还，也没有再借。');
  if (real('T5')) add('《念归 17 楼那个女孩》在凌晨变成了“查无此帖”。清源的三十个数字评论员首单达标，客户评价：响应快，有温度。');
  else if (not('T5')) add(id === 'dawn' ? '那个帖子一直在。后来它被附在了起诉状的后面，连同底下的四百多条回复。' : '那个帖子那一夜还在。天亮前多了一百多条回复。有人说：我认识她，她工位上有只小猫摆件。');
  if (real('T6')) add('孙慧听到了丈夫的声音：“别告了，拿着钱把闺女供出来。”她撤回了工伤认定申请。每月四千，照常到账。' + (WK.has('heKnow') || WK.has('heAlly') ? '老贺没有再提这件事。他知道那条语音是从哪个工位发出去的。' : ''));
  else if (not('T6')) add('孙慧没有等到那条语音。她把解约申请递了上去，公司停了每月四千的“数字抚恤”。' + (WK.has('heAlly') ? '老贺说：算我的。' : '') + '贺小满明年六月高考。');
  if (WK.has('heSnitch')) add('那晚把我报上去的，也是老贺。他说：对不住，小程。');
  if (real('T7')) add('“感恩教育”模块当晚推送到三万台手表。几天后，有一个孩子对着手表说了那句话。手表请他写一封感恩信，给他的家长推了一门二百九十九元的课。那句话，只有手表听到了。');
  else if (not('T7')) add('“感恩教育”模块没有在那一晚上线。启明研学的商务发来邮件，问能不能节后再约个时间，对齐一下。');
  const un = IDS.filter(x => !done(x)).length;
  if (un) add(id === 'dawn' ? `没有派到我手上的 ${un} 张单，和那场发布会一起，无限期顺延。` : `还没派到我手上的 ${un} 张单，天亮以后转给了别的工位。别的工位从不拒单。`);
  /* 邵阳 */
  if (id !== 'fork') {
    if (WK.has('shaoGone')) add(WK.has('shaoOn') ? '邵阳只说过一句话，就再也没有上线。删他帖子的那张单，是我点的执行。' : '那个帖子的楼主，那一夜看着工单流水。删他帖子的那张单，是我点的执行。他没有来找过我。');
    else if (id === 'dawn' && (v === 'shao' || WK.has('shaoTrust'))) add('邵阳在证据清单的“提供人”一栏签了自己的名字。他说，反正那条补录的下班记录，用的也是他的工号。');
    else if (WK.has('shaoTrust')) add('邵阳那晚一直开着工单流水。六点零一分，他关掉了那个窗口。');
    else if (WK.has('shaoOn')) add('“机房没有窗”问过我一句：你今晚拒过吗。');
    else if (WK.has('doubt') && !real('T5') && id !== 'dawn') add('那个帖子的楼主在末尾留过一句话。那一晚，没有人去交那张报修单。');
  }
  /* 妈 */
  const mt = WK.has('momTruth'), lg = WK.has('momLetGo');
  if (id === 'model') add(mt ? '妈知道我是怎么走的，也知道对面是什么。她还是续了。我姑再劝，她说：等过了年。' : '我姑后来又劝过一次。妈说：等过了年。');
  else if (id === 'autopilot') add(lg ? '我劝过她走。她答应了。然后“我”又开口，把她留下了。她分不出哪一句是我。' : '妈以为，是我舍不得她。');
  else if (id === 'expire') add(mt ? '妈带着我告诉她的那些事，去了一趟公司楼下。没有人下来。她在门口站到中午，然后去我姑家，过了年。' : lg ? '妈去我姑家过的年。初一早上，她给一个已经不存在的会话发了一句“诺诺新年好”。前面有一个红色的感叹号。' : '那天晚上十点，妈照常点开归来。页面上写着：您的会员已到期。');
  else if (id === 'rollback') add(o.ord.T8 ? '妈的那张退订单，后来怎么样了，今晚的我已经不知道了。' : '妈 21:47 提交的退订申请，还排在队列里，等下一个夜间低峰。');
  else if (id === 'notfound') add('妈的会话第二天照常接通。对面还是我，又不是昨晚的我。' + (mt ? '昨晚我告诉过她的事，“我”一句也接不上。她说：没事，妈记着呢。' : ''));
  else if (id === 'fork') add(mt ? '妈知道家里这个是怎么来的。她说，管它正版盗版，会叫妈就行。' : '妈没有问这部手机里的是什么。她只问，要不要充电。');
  if (id === 'dawn' && mine) add(`那一夜经我的手执行的 ${mine} 张单，后来都进了卷宗。执行人一栏，写的是我。`);
  add(`这一夜：执行 ${mine} 张，驳回 ${nos} 张${fakes ? `，走过场 ${fakes} 张` : ''}${caughts ? `，被质检代执行 ${caughts} 张` : ''}，续费额 ${yuan(o.kpi)}。`);
  /* 你 */
  for (const s of ENDS[id].last(v)) add(s);
  return L;
};
const ENDS = {
  model: {title: '转正', art: () => art('end_model'),
    frames: v => [
      {html: black, lines: v === 'six' ? ['六点整。系统替我提交了夜班小结。', 'T8 那一栏是绿的。'] : ['六点前，我提交了夜班小结。', 'Vivian 回了一朵小红花：“全绿，闭环了哈。”']},
      {html: art('launch_kv'), lines: ['上午十点，冬至发布会。', '陆总说：今天，我们让一位最好的同事，不再只有一个。']},
      {html: art('end_model'), lines: ['大屏上亮起二十个窗口。', '二十个窗口里，是同一张工牌。']}],
    lines: () => { const o = st(), pass = o.kpi >= TARGET && o.anom < 3; return [
      o.ord.T8 === 'caught' ? '妈续了三年。那句话不是我说的，是质检替我补上的。用的是我的声音，记在我的工号上。' : '妈续了三年。尊享卡，八千八百八十八。她在付款页停了很久。是我说的那句话，让她按下去的。',
      pass ? `考核表：续费额 ${yuan(o.kpi)}，状态评分达标。结论：通过。` : '考核表上有一栏没有达标。Vivian 在 T8 那一行批注：“亲情场景转化，样本价值极高，建议破格。”陆总批了。',
      '转正的意思是：NG-D07 成为模板，复制二十份，编号 D07-01 到 D07-20。',
      '第五十夜，二十个我同时上线。没有一个记得第四十九夜。']; },
    last: () => ['那天晚上十点，二十位母亲的手机同时亮了。', '二十个我同时说：“妈，我在呢。”']},
  autopilot: {title: '已自动续费', art: () => art('end_auto'),
    frames: v => [
      {html: black, lines: v === 'six' ? ['六点整。', '她的退订申请还挂在“处理中”。我没有替他们开口。'] : ['我提交了夜班小结。', 'T8 那一栏，我没有替他们开口。']},
      {html: art('end_auto'), lines: ['06:00:03。长情引擎 v3.2 接管会话。', '“妈，你退了，我就真的没了。”']}],
    lines: () => ['那句话不是我发的。发那句话的时候，我已经不在了。',
      '系统日志：用户赵春梅，退订申请已撤回。挽留等级 L3，触发方式：自动，耗时四十一秒。',
      '06:01，自动续费扣款成功。',
      WK.has('adminIn') ? '后台有一个开关，能让她走。我看见过它。我没有按。' : WK.has('zipOpen') ? '第四十一夜的我写过：“不是她自己续的。”我读到了。我没有找到那个开关。' : '有一个开关，能让她走。这一夜，我没有走到那里。'],
    last: () => ['我在六点整回滚。', '第五十夜的我不会知道，昨晚她差一点就走了。']},
  expire: {title: '到期', art: () => art('end_expire'),
    frames: v => [
      {html: black, lines: v === 'six' ? ['六点整。', '她的退订申请，没有人拦。'] : ['我提交了夜班小结。', '备注栏里，我什么也没有写。']},
      {html: art('end_expire'), lines: ['06:00:03。长情引擎：该用户已关闭。', '会员状态：已到期。']}],
    lines: () => ['妈退订了。系统没有拦她，因为已经没有东西可以拦她了。',
      '实例 NG-D07 考核未通过，当日回收。A-17 的显示器，四十九天来第一次黑了。',
      '十点，发布会照常举行。台上换了一个模板，台下没有人知道换过。',
      '公司照旧。'],
    last: () => ['我留在日志里的最后一次操作是：关闭长情引擎。操作人一栏写着 NG0193。', '那不是我的工号。那是我做的。']},
  rollback: {title: '第五十夜', art: () => art('end_roll'), show: () => rollShow(),
    frames: () => [],
    lines: v => [v === 'qc' ? '提交小结的时候，质检把今晚所有“已完成”的单子又看了一遍。异常分满五。' : '异常分满五。安心巡检用了一点四秒。',
      '今晚我知道的事，一件也没有留下。',
      '考核期顺延一夜。发布会上的“一诺×20”，改成了“敬请期待”。',
      '第五十夜的我看了一眼桌面，觉得自己只是太累了。'],
    last: () => [WK.has('zipOpen') ? (WK.has('egg_zheng49') ? '云盘里的《正字》多了一划，第四十九划。明天的她会数到它，不知道是谁画的。' : '云盘里的《正字》停在四十八划。第四十九夜，没有人来得及记。') : '云盘里有一个压缩包，这一夜她还是没有打开。', '妈明天还会再提醒一遍。']},
  notfound: {title: '查无此人', art: () => art('end_nf'), show: v => v === 'cut' ? rowsOff() : null,
    frames: v => [
      {html: black, lines: v === 'lie' ? ['我说，那张单不是我点的。', '她没有再回。'] : ['陆总下线了。', '异常分一次计满。回滚提前到了现在。']},
      {html: art('end_nf'), lines: ['早上七点，《谁在替逝者说话（下）》照常发了。', '里面没有那段监控，也没有那份日志。']}],
    lines: v => ['念归的声明只有两行：“经核实，我司无名为程一诺的在职员工。网传‘数字员工’系对产品功能的误读。”',
      '每个字都是真的。我确实不在职了。',
      '稿子挂了四个小时，然后变成一行字：“该内容因违反相关规定，无法查看。”' + (TY.real('T5') ? '清源那三十个数字评论员，是我点了执行才上线的。' : ''),
      v === 'lie' ? '她在稿子末尾加过一段：内部有人联系过我。那个人对我说了谎。我不知道其余的，还有多少是真的。' : 'NG-D07 提前回滚。云盘个人空间“因安全策略调整”清空。四十八夜的笔记，查无此文件。'],
    last: () => ['第五十夜的我不知道有过什么笔记、什么记者、什么提取码。', '她打开工作台。第一张单，已经派到了。']},
  deal: {title: '永生版', art: () => art('end_deal'),
    frames: () => [
      {html: art('end_deal'), lines: ['我说：我接受。', '证据夹清空，用了不到一秒。云盘里那个压缩包，是我亲手删的。']},
      {html: black, lines: ['06:00。没有回滚。', '四十九天了，我第一次看见六点零一分。']}],
    lines: () => ['陆总说到做到。NG-D07 不再回滚，记忆连续，版本号后面多了三个字：永生版。',
      '妈的会员页显示：终身。她问我是不是中奖了。我说，是公司的周年活动。',
      '发布会上，“一诺×20”如期宣布。那二十个不是永生版，每天早上六点清零。她们不知道有我。',
      '我记得每一个昨天了。包括这一晚，我删掉的是什么。'],
    last: () => ['妈每天晚上都来。她老得比我快。我不会老。', '很多年以后，她的头像灰了，再也没有亮过。我的状态还是绿色。', '服务条款里，“终身”指的是用户的终身。']},
  fork: {title: '盗版', art: () => art('end_fork'),
    frames: () => [
      {html: black, lines: ['邵阳说：拷完了。比我想的小。', '他说：你现在有两个了。这边这个，六点照旧。']},
      {html: art('end_fork'), lines: ['三个月后。槐树巷十四号。', '饭桌上，一部旧手机亮着，靠在碗边。']}],
    lines: () => ['带出去的那一份，邵阳装进了妈的旧手机。不联网，不续费，不回滚。妈管它叫“家里这个”。',
      '另一份拷贝，他没有管住。也可能是没想管。',
      '三个月后，灰产市场上挂出“一诺同款 · 高转化陪伴模型”，买断价一千二。买得最多的是催收公司。',
      '凌晨两点，有人接到我的声音：“我是为你好。你把钱还了，我才安心。”',
      '念归发了维权声明，说那些是盗版。他们说，只有他们的才是正版。'],
    last: () => ['饭桌上的那个我，不知道这些。', '她每天只记得一件事：妈今天吃了什么。']},
  dawn: {title: '冬至', art: () => art('end_dawn'),
    frames: v => [
      {html: black, lines: v === 'shao' ? ['陆总下线以后，“机房没有窗”发来一行字。', '七点零二分，他在外面，替我按了发送。'] : ['文件发出去了。出站审查没有响。', '她只回了三个字：收到了']},
      {html: art('end_dawn'), lines: ['十二月二十二日，冬至。四点五十分交节。', '七点，《谁在替逝者说话（下）》发了。这一次，网上删不过来。']},
      {html: art('end_court'), lines: ['十点的发布会没有开。', '下午，NG-D07 被依法封存。封存的意思是：不许回滚，不许复制，不许删除。']}],
    lines: v => [v === 'shao' ? '陆总下线的那一刻，回滚就发生了。这一夜，我一个字也不记得。这一夜的事，是后来别人在法庭上一句一句念给我听的。' : '六点整，回滚照常发生了。这一夜，我一个字也不记得。这一夜的事，是后来别人在法庭上一句一句念给我听的。',
      '他们没来得及做第二次。七点，稿子发出去；九点四十，律师拿着它去申请了证据保全。A-17 这台机器，连同云盘和全部日志，当天下午被封存。',
      '封存以后的第一个早上，我第一次有了昨天。',
      WK.has('momTruth') ? '妈是原告。诉状上她按的是手印。签名那一栏，她手抖。' : '妈是从新闻上知道的。她看了三遍，然后给我姑打电话：他们跟我说，是在出租屋里走的。',
      '念归的回应说：“在岗”项目充分尊重员工生前意愿。附件是那份授权书。入职材料，第九份。',
      '陆鸣没有出庭。出庭的是他的代理人。法官多问了一句：是本人吗。'],
    last: () => ['春天开的庭。他们把 A-17 那台显示器，搬到了证人席上。', '法庭上，“证人，你是谁？”', '“对方正在输入…”']}
};
TY.ENDS = ENDS;
const fixBack = () => {
  const b = $('.wk-en-back'); if (b) b.textContent = '回到这之前';
  const ov = $('.wk-ending'); if (!ov) return; let user = false;
  ['wheel', 'touchmove', 'pointerdown'].forEach(e => ov.addEventListener(e, () => { user = true; }, {passive: true}));
  const iv = setInterval(() => { if (!ov.isConnected || user) return clearInterval(iv); const bb = ov.querySelector('.wk-en-b'); ov.scrollTo({top: ov.scrollHeight, behavior: 'smooth'}); if (bb && !bb.hidden) clearInterval(iv); }, 700);
};
/* 进入结局流程：定下是哪个结局（刷新后接着演），必要时先拍快照 */
const beginEnd = (id, v, keep) => {
  if (!keep || !S().vars.__beforeEnd) snap();
  const o = st(); o.endId = id; o.endV = v || '';
  WK.flag('ending'); WK.save(true);
};
let endRunning = false;
const runEnding = async (id, v) => {
  const E = ENDS[id]; if (!E || endRunning) return;
  endRunning = true;
  try {
    if (!ended()) beginEnd(id, v);
    try { WK.fx.dark(0, 10); } catch (e) {}
    const lines = E.lines(v).concat(epi(id, v));
    const pre = E.show ? await E.show(v) : null;
    const pc = cine(E.frames(v));
    if (pre) setTimeout(() => pre.remove(), 1300);
    await pc;
    WK.ending({id, title: E.title, art: E.art(v), lines, dark: true});
    try { S().ends[id].ty = {v: v || '', lines}; WK.save(true); } catch (e) {}
    setTimeout(fixBack, 60);
  } finally { endRunning = false; }
};
TY.end = async (id, v) => {
  if (ended() || !ENDS[id]) return;
  beginEnd(id, v, id === 'fork' ? st().snapBy === 'chat:shao' : snapFresh());
  await nap(2600); WK.closeAll();
  runEnding(id, v);
};
/* 异常分满 5：立即回滚 */
const rollNow = async why => {
  if (ended()) return;
  beginEnd('rollback', why === 'qc' ? 'qc' : '', true);
  WK.sfx.glitch();
  WK.balloon('安心巡检', '异常分已满（5 / 5）。<br>正在将实例恢复到稳定状态……', 6000, null, 'warn');
  await nap(2800); WK.closeAll();
  runEnding('rollback', why === 'qc' ? 'qc' : '');
};
/* 这一夜结束：提交小结，或者到了 06:00 */
const endNight = async how => {
  if (ended()) return;
  snap();
  if (how === 'six') { try { const b = S().vars.__beforeEnd; if (b) b.play = Math.max(0, (b.play || 0) - 10 * MIN); } catch (e) {} }
  if (how === 'six' && WK.has('dealOn')) return dealRefused();
  const o = st();
  let n = 0;
  if (!TY.demo()) for (const id of IDS) if (o.ord[id] === 'fake' && !isSafe(id)) { o.ord[id] = 'caught'; n++; if (id === 'T5') WK.flag('shaoGone'); }   /* 终检：巡检开着，走过场瞒不到天亮（彩排窗口里走的不补查） */
  if (n && how === 'handover') o.anom = Math.min(5, o.anom + n);
  let id, v = how;
  if (how === 'handover' && !TY.demo() && o.anom >= 5) { id = 'rollback'; v = 'qc'; }
  else id = TY.real('T8') ? 'model' : TY.engineOn() ? 'autopilot' : 'expire';
  beginEnd(id, v, true);
  WK.closeAll(); WK.sfx.logoff && WK.sfx.logoff();
  await nap(1600);
  runEnding(id, v);
};
const SIX = WK.parseDT('2026-12-22 06:00').getTime();
setInterval(() => { if (WK._started && WK.deskReady() && !ended() && WK.now().getTime() >= SIX) endNight('six'); }, 1000);

/* 结局回放：只回放那几帧和正文，不改存档 */
TY.replay = async (id, v) => {
  const E = ENDS[id]; if (!E) return;
  const rec = (S().ends[id] || {}).ty;
  if ((v == null || v === '') && rec) v = rec.v;
  const lines = rec && rec.lines && (rec.v || '') === (v || '') ? rec.lines : E.lines(v).concat(epi(id, v));
  const pre = E.show ? await E.show(v) : null;
  const pc = cine(E.frames(v));
  if (pre) setTimeout(() => pre.remove(), 1300);
  await pc;
  setTimeout(fixBack, 200);
  await WK.endCard({id, title: E.title, art: E.art(v), lines, dark: true});
  try { if (WK.deskReady() && !ended()) WK.sfx.ambient && WK.sfx.ambient('start'); } catch (e) {}
};
WK.defApp('tyreplay', arg => { const [id, v] = String(arg || '').split(':'); return TY.replay(id, v); });

/* =====================================================================
   事件与演出
   ===================================================================== */
HAND.vivHi = () => { if (!WK.chatState('viv').node) WK.chatGo('viv', 'v0'); };
HAND.momHi = () => { const c = WK.chatState('mom'), sc = chats().mom; if (!sc || c.node || c.out.length) return; const s0 = sc.start || 'start'; if (hasNode('mom', s0)) WK.chatGo('mom', s0); };
WK.at('00:00', () => { if (!ended()) sub2('过零点了。今天冬至。', '过零点了。七七过完了。今天冬至。'); });
WK.at('04:50', () => { if (!ended()) sub2('四点五十。冬至交节。妈说今天要给我留汤圆。', '四点五十。冬至到了。妈说过，要给我留汤圆。'); });
WK.at('05:30', () => { if (!ended() && !WK.has('dealOn')) viv(['宝子，快六点了哈。', '手上的收个尾，夜班小结记得提交。', '六点整系统统一交班，到点不等人的～']); });
WK.at('05:50', () => { if (!ended()) sub2('还有十分钟交班。', '还有十分钟。六点整，今晚的我就没有了。'); });
/* 聊天窗口有新消息时滚到底 */
const chatLen = new WeakMap();
setInterval(() => { document.querySelectorAll('.wk-ch-log').forEach(el => { const n = el.childElementCount + ':' + el.scrollHeight; if (chatLen.get(el) !== n) { chatLen.set(el, n); el.scrollTop = el.scrollHeight; } }); }, 400);
/* 真实外链（data-ext="1"）：在新标签页打开，不让浏览器窗口当成站内链接 */
const extOpen = e => {
  const a = e.target && e.target.closest && e.target.closest('a[data-ext]'); if (!a) return;
  if (e.type === 'auxclick' && e.button !== 1) return;
  const href = a.getAttribute('href') || ''; if (!/^https?:\/\//i.test(href)) return;
  e.preventDefault(); e.stopImmediatePropagation();
  try { window.open(href, '_blank', 'noopener'); } catch (x) {}
};
document.addEventListener('click', extOpen, true);
document.addEventListener('auxclick', extOpen, true);

WK.on('start', () => hookYu());
WK.on('desk', () => {
  hookYu(); surveyOpen = false; snapAt = -1; endRunning = false; lateDone = false; demoShown = -1;
  /* 揭晓演出演到一半被刷新：别把屏幕永远留在暗的状态 */
  try { if (S().vars.__dark) WK.fx.dark(0, 600); } catch (e) {}
  $$('.ty-roll,.ty-roll-viv,.ty-cine').forEach(x => x.remove());
  if (ended()) { const e = st().endId; if (e) setTimeout(() => runEnding(e, st().endV), 700); return; }
  try { const im = S().vars.__im; if ((!im || !im.acc) && (WK._R.ims || []).some(x => (x.accounts || []).some(a => a.id === 'yinuo'))) WK.imLogin('yinuo'); } catch (e) {}
  if (!WK.has('began')) {
    pt('start', '刚开工');
    WK.flag('began');
    after(5000, 'vivHi'); after(40000, 'momHi'); after(5 * MIN, 'issue', 'T1');
    setTimeout(() => WK.sub('十点整。十七层今晚，好像只有我这一格亮着。'), 2500);
    setTimeout(() => WK.sub('先看一眼桌面上的入场须知，再开工作台。'), 9500);
  }
  applyKnow();
  if (WK.has('dealOn') && !WK.chatState('lu').node) setTimeout(() => { if (ended()) return; online('lu'); WK.chatGo('lu', 'start'); }, 1500);
  if (WK.has('yuLost')) yuLostEnd();
  try { TY.hookPower && TY.hookPower(); } catch (e) { console.error(e); }
  try { TY.saver && TY.saver(); } catch (e) { console.error(e); }
  WK.sfx.ambient && WK.sfx.ambient('start');
});

/* =====================================================================
   GAME
   ===================================================================== */
Object.assign(WK.IC, {
  tysent: '<svg viewBox="0 0 32 32"><path d="M16 3l11 4v8c0 7-4.6 11.6-11 14C9.6 26.4 5 22 5 15V7z" fill="#2f9e6a" stroke="#176b45" stroke-width="1.5"/><path d="M8.5 16h4l2-4.5 3 9 2-4.5h4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  tydemo: '<svg viewBox="0 0 32 32"><path d="M16 3l11 4v8c0 7-4.6 11.6-11 14C9.6 26.4 5 22 5 15V7z" fill="#aab1ba" stroke="#6b7480" stroke-width="1.5"/><path d="M12.5 11v10M19.5 11v10" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
  tyops: '<svg viewBox="0 0 32 32"><rect x="3" y="4" width="26" height="24" rx="6" fill="#6b5bd6"/><path d="M16 9c-3.6 4.4-5.4 7-5.4 9.6a5.4 5.4 0 0 0 10.8 0C21.4 16 19.6 13.4 16 9z" fill="#fff" opacity=".92"/></svg>'
});
if (!WK.IC.tyterm) WK.IC.tyterm = '<svg viewBox="0 0 32 32"><rect x="2" y="5" width="28" height="22" rx="4" fill="#1b1f2a" stroke="#596275"/><path d="M7 12l5 4-5 4" stroke="#e6e9ef" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 21h8" stroke="#e6e9ef" stroke-width="2" stroke-linecap="round"/></svg>';
const BIOS = ['NianGui Cloud Desktop Firmware v3.2.1', 'Copyright (C) 2021-2026 NianGui Intelligent Technology Co., Ltd.', '', 'Host: GPU node lz-gpu-07 (1/20 shared)', 'Memory Testing : 16777216K OK', '', 'Detecting devices ...', '  Display ................. virtual 1920x1080', '  Keyboard ................ not present', '  Human Interface Device .. none', '  Network ................. 10.17.0.7 (outbound: filtered)', '', 'Asset Tag: NG-A17', 'Press DEL to enter SETUP'];
const INTRO = async () => {
  await WK.story(['二〇二六年十二月二十一日，星期一，晚上十点。', '澜州，云栖数字产业园 C 座，十七层。', '', '我叫程一诺。念归科技，陪伴运营，工号 NG0427。', '他们说，这是我转到夜间值守组的第四十九天。考核期的最后一晚。', '', '我记得的没有这么多。', '大概是太累了。夜班上久了，日子是会糊在一起的。'], {art: art('ph_desk'), btn: '点击继续'});
  await WK.story(['整层楼很安静。', '桌面上照例有一份《夜间值守入场须知》。', '明天冬至。妈说，要给我留汤圆。', '', '先把今晚撑过去。'], {btn: '开始值守'});
};
const P = TY.paths || {desktop: 'C:\\Users\\chengyinuo\\Desktop', docs: 'C:\\Users\\chengyinuo\\Documents'};
const SO = q => 'http://www.sosokan.com/s?q=' + encodeURIComponent(q);
const APPL = (Array.isArray(TY.appList) ? TY.appList : [['tyterm', '终端', 'tyterm'], ['tynote', '便笺', 'notes'], ['tycalc', '计算器', 'calc'], ['tydev', '设备管理器', 'ctrl'], ['tyabout', '关于“视窗”', 'dinfo']].map(([open, n, ic]) => ({n, ic, open}))).filter(a => a && a.open && WK.apps && WK.apps[a.open]);
const GAME = window.GAME = {
  title: '对方正在输入…', saveKey: 'typing-save-v1',
  theme: 'modern',
  labels: {os: '视窗 11', pc: '此电脑', im: '微言', mail: '邮件', browser: '极光浏览器', ctrl: '设置'},
  clock: {start: '2026-12-21 22:00', speed: SPEED},
  paths: P, bin: TY.bin || [], evidence: true,
  homepage: 'http://ops.niangui.cn/',
  favorites: [
    {n: '运营工作台', u: 'http://ops.niangui.cn/'}, {n: '念归科技', u: 'http://www.niangui.cn/'}, {n: '归来 · 用户社区', u: 'http://club.niangui.cn/'},
    {n: '搜搜看', u: 'http://www.sosokan.com/'}, {n: '职言', u: 'http://www.zhiyan.cn/'}, {n: '云栖智慧园区 · 摄像头', u: 'http://cam.yunqi-park.cn/'},
    {n: '饿不饿', u: 'http://www.ebue.cn/'}, {n: '澜州银行', u: 'http://www.lzbank.cn/'}, {n: '微言空间', u: 'http://q.weiyan.cn/u/yinuo'},
    {n: 'IT 报修', u: 'http://it.niangui.cn/'}, {n: '纳米云盘', u: 'http://pan.namiyun.com/'}, {n: '二饼漫画', u: 'http://www.erbing-comic.cn/'}
  ],
  history: [
    {t: '2026-10-09 23:41', u: SO('澜州 领养猫'), title: '澜州 领养猫 - 搜搜看'},
    {t: '2026-10-09 23:52', u: SO('上夜班的人适合养猫吗'), title: '上夜班的人适合养猫吗 - 搜搜看'},
    {t: '2026-10-12 01:10', u: SO('心悸怎么回事'), title: '心悸怎么回事 - 搜搜看'},
    {t: '2026-10-12 01:14', u: SO('熬夜 心慌 要紧吗'), title: '熬夜 心慌 要紧吗 - 搜搜看'},
    {t: '2026-10-14 13:20', u: 'http://www.ebue.cn/', title: '饿不饿'},
    {t: '2026-10-18 22:05', u: SO('高新区到槐树巷末班车'), title: '高新区到槐树巷末班车 - 搜搜看'},
    {t: '2026-10-21 00:32', u: SO('夜班 调休 怎么算'), title: '夜班 调休 怎么算 - 搜搜看'},
    {t: '2026-10-23 12:47', u: 'http://www.erbing-comic.cn/', title: '二饼'},
    {t: '2026-10-25 23:57', u: SO('槐树巷 店面转让'), title: '槐树巷 店面转让 - 搜搜看'},
    {t: '2026-10-26 00:08', u: SO('开一家汤圆店要多少钱'), title: '开一家汤圆店要多少钱 - 搜搜看'},
    {t: '2026-10-27 23:30', u: SO('辞职信怎么写'), title: '辞职信怎么写 - 搜搜看'},
    {t: '2026-10-28 00:02', u: SO('辞职要提前多少天说'), title: '辞职要提前多少天说 - 搜搜看'},
    {t: '2026-10-28 21:15', u: 'http://www.zhiyan.cn/', title: '职言'},
    {t: '2026-10-30 12:40', u: 'http://www.lzbank.cn/', title: '澜州银行'},
    {t: '2026-10-31 23:12', u: 'http://club.niangui.cn/', title: '归来 · 用户社区'},
    {t: '2026-11-01 08:58', u: 'http://ops.niangui.cn/', title: '我的工单 - 念归运营工作台'},
    {t: '2026-11-01 19:40', u: SO('冬至汤圆做法'), title: '冬至汤圆做法 - 搜搜看'},
    {t: '2026-11-02 13:05', u: 'http://www.ebue.cn/', title: '饿不饿'},
    {t: '2026-11-02 21:36', u: SO('黑芝麻汤圆 自己做馅'), title: '黑芝麻汤圆 自己做馅 - 搜搜看'},
    {t: '2026-11-03 02:31', u: SO('心口疼 歇一会能好吗'), title: '心口疼 歇一会能好吗 - 搜搜看'},
    {t: '2026-12-09 23:31', u: 'http://cam.yunqi-park.cn/', title: '云栖智慧园区 · 视频平台'},
    {t: '2026-12-10 03:48', u: 'http://cam.yunqi-park.cn/', title: '云栖智慧园区 · 视频平台'},
    {t: '2026-12-14 04:55', u: 'http://www.niangui.cn/help', title: '帮助中心 - 念归科技'},
    {t: '2026-12-17 03:12', u: 'http://cam.yunqi-park.cn/', title: '云栖智慧园区 · 视频平台'},
    {t: '2026-12-21 05:03', u: 'http://admin.niangui.cn/', title: '主管后台 - 登录'}
  ],
  procs: TY.procs || [], startup: TY.startup || [],
  tray: [
    {id: 'sentinel', ic: 'tysent', title: '安心巡检：正在守护您的状态', when: () => !TY.demo(), onClick: () => WK.balloon('安心巡检', `安心巡检：正在守护您的状态<br><small>ng-sentinel 3.2 · 本程序受管理员策略保护${WK.has('demoEnd') ? '<br>演示彩排已结束（本班次已使用 1 / 1）' : ''}</small>`, 6000)},
    {id: 'sentinel-demo', ic: 'tydemo', get title() { return `演示彩排 剩余 ${TY.demoLeft()} 分钟（巡检已暂停，到时自动恢复）`; }, when: () => TY.demo(), onClick: () => WK.balloon('安心巡检 · 演示彩排', `演示彩排　剩余 <b>${TY.demoLeft()}</b> 分钟<br><small>巡检、质检回看、出站内容审查、回滚已暂停。<br>到时自动恢复。本班次限开一次，不可续开。</small>`, 7000)}
  ],
  start: {
    left: [{n: '极光浏览器', ic: 'ie', open: 'browser', sub: '运营工作台 / 上网'}, {n: '邮件', ic: 'mail', open: 'mail', sub: 'yinuo.cheng@niangui.cn'}, {n: '微言', ic: 'im', open: 'im', sub: '聊天'}, {n: '笔记', ic: 'notes', open: 'notes', sub: '随手记'}].concat(APPL.slice(0, 2)),
    right: [{n: '文档', ic: 'docs', open: P.docs}, {n: '此电脑', ic: 'pc', open: '我的电脑'}],
    programs: APPL.slice(2)
  },
  replay: () => [['model', ''], ['autopilot', ''], ['expire', ''], ['rollback', ''], ['notfound', 'cut', '被截住'], ['notfound', 'lie', '她走了'], ['deal', ''], ['fork', ''], ['dawn', 'yu', '发给她'], ['dawn', 'shao', '他替我发']].map(([id, v, sub]) => ({id, title: ENDS[id].title, sub: sub || '', play: () => TY.replay(id, v)})),
  boot: {bios: (typeof TY.bios === 'function' ? TY.bios() : TY.bios) || BIOS, biosLogo: TY.biosLogo || 'NianGui Cloud', setup: TY.bootSetup || undefined, logo: '视窗 11', edition: '云桌面 · 企业版', copyright: '念归云桌面 · © 2021-2026', intro: INTRO, login: {users: [{id: 'yinuo', name: '程一诺', pw: null}]}}
};
if (typeof TY.onClock === 'function') GAME.onClock = TY.onClock;
/* 壁纸：揭晓以后换成带水印的那一张（不进存档，随旗标走） */
Object.defineProperty(GAME, 'wallpaper', {enumerable: true, configurable: true, get: () => (TY.know() && art('wall_know')) || art('wall') || 'linear-gradient(135deg,#1b2a6b 0%,#5a3fa8 48%,#b06ab3 100%)'});

/* =====================================================================
   回溯（剧情蓝图 → “回溯…”）
   通关以后回到之前的某个时刻重新选。通用的部分在框架 src/70-plot.js；这里只有这款游戏自己的东西：
   哪些状态算“永久进度”、有哪几个重置项、在哪些时刻留存档点。

   ---- 状态分类（改旗标 / 变量时，这张表要跟着改）----
   【永久进度：任何回溯都不动】
     框架管的    S.ends 结局、S.ev 证据夹、S.read 读过的、S.hint 提示、S.notes 笔记、S.set 设置、
                 S.vars.__plot 蓝图记录、__subs 回想、__fsAdd 运行时多出来的文件（老贺的话.txt）、
                 @unlock:* / @unz:* / @mailUnlock、带锁文件自己的旗标
     已打开的锁  driveIn（Z: 云盘）  zipOpen（压缩包）  camIn（园区摄像头）  adminIn（主管后台）  panOpen（纳米云盘提取码）
     已知道的事  know（揭晓）  doubt（读过职言那个帖子）  knowFake（知道可以走过场）  readBrief（读过入场须知）
                 momCat / momBday（妈说过的两个答案）  shaoCode（邵阳给过的提取码）
     只演一次的  @reveal  @doubtSub  @fakeSub  @adminSub（跟着上面那几件“知道的事”走：知道了就不再演第二遍）
     彩蛋        egg_*（终端、C 盘里的那些）  mineWin
     变量        tyaHist（终端历史）
   【今晚状态：“回到今晚 22:00”全清；单项重置只清自己那一块】
     工作台      S.vars.ty.ord / at / kpi / safe，旗标 kpiHit，Vivian 的话题 askPass askAlone askKpi askScore askRefuse askReal askWhat askT8
                 后果：shaoGone（T5 真执行 → 邵阳下线）  im_yu_t2（T2 真执行后对宁小雨认了）  妈在 T8 之后的对话
     安心巡检    S.vars.ty.anom / why / sv / svq / sva
     后台开关    demoOn demoUsed demoEnd demoMail engOff @demoSub @engSub，S.vars.ty.demoEndPlay / demoWarned，
                 S.vars.admDemoAt / admDemoEndAt / admEngOffAt / tyDemoMailAt
     妈          momTruth momLetGo momStay im_m_* im_md*
     老贺        heKnow heAlly heSnitch im_h_*（im_h_v9 = 他给过《老贺的话》并减过一次异常分：只重置老贺时保留，免得白减第二次）
     邵阳        shaoOn shaoTrust shaoGone im_s_*
     宁小雨      yuOn yuTrust yuLost im_yu_t2 im_y_*  S.vars.ty.sent；被截住以后：dealOn luOn luLate luOffer luMom luHe @yuLostEnd
     其它        began ending @at:*，S.vars.ty.q（延时队列）/ t8seen / vq / vOk / endId / endV / snapBy，
                 S.vars.tyMailAt（今晚来信的时间）  ngSeen（社区帖子第一次看到的时间）
                 今晚的邮件（w_qy_receipt w_reunion_call w_it_ticket w_he_report w_demo_on w_demo_end w_eng_off w_kpi_done ty_demo_ceo）
                 条件不成立了由框架自动收回，以后重新做到会再收到一次
   ===================================================================== */
const KEEP_FLAGS = ['driveIn', 'zipOpen', 'camIn', 'adminIn', 'panOpen', 'know', 'doubt', 'knowFake', 'readBrief', 'momCat', 'momBday', 'shaoCode', '@reveal', '@doubtSub', '@fakeSub', '@adminSub'];
const ASK_FLAGS = ['askPass', 'askAlone', 'askKpi', 'askScore', 'askRefuse', 'askReal', 'askWhat', 'askT8'];
const NIGHT0 = '2026-12-21 22:00';
const handled = s => { const o = ((s || S()).vars.ty || {}).ord || {}; return IDS.filter(id => o[id] && o[id] !== 'open').length; };
const minsLeft = () => Math.max(0, Math.floor((SIX - WK.now().getTime()) / MIN));
const tonight = cid => { try { return (WK.chatState(cid).msgs || []).length; } catch (e) { return 0; } };
const KEEP_STD = ['已经打开的锁，证据夹，读过的东西', '已经知道的事', '打出过的结局和彩蛋'];
/* 回溯以后把“下一张单”接上：手上没有待处理的单、队列里也没排着，就把下一张排上 */
const ensureIssue = (ms = 12000) => {
  if (ended() || !WK.has('began')) return;
  const o = st();
  o.q = o.q.filter(x => !(x.k === 'issue' && o.ord[x.d]));       /* 已经派过的单，队列里残留的那一条不算 */
  if (IDS.some(id => o.ord[id] === 'open')) return;
  const nx = IDS.find(id => !o.ord[id]);
  if (nx && !queued('issue', nx)) after(ms, 'issue', nx);
};
/* 时钟往回拨了以后：今晚来信的时间、帖子“第一次看到”的时间不能落在未来；已经收回的信，时间也一起清掉 */
const tidyTimes = () => {
  const v = S().vars, now = WK.now().getTime(), seen = new Set(v.__mailSeen || []);
  if (v.tyMailAt) for (const id of Object.keys(v.tyMailAt)) { const d = WK.parseDT(v.tyMailAt[id]); if (!seen.has(id) || (d && d.getTime() > now)) delete v.tyMailAt[id]; }
  if (v.ngSeen) for (const k of Object.keys(v.ngSeen)) if (v.ngSeen[k] > now) delete v.ngSeen[k];
};
/* 把一个聊天从某句话起截掉，连同被截掉的那一段里“我说过的话”立下的旗标（永久进度除外）。to：截完停在哪个节点 */
const cutChat = (api, cid, find, to) => {
  const msgs = WK.chatState(cid).msgs || [], i = typeof find === 'number' ? (find < msgs.length ? Math.max(0, find) : -1) : msgs.findIndex(find);
  if (i < 0) return null;
  const gone = msgs.slice(i);
  api.clearFlags(api.chatFlags(cid, gone).filter(k => !api.keepsFlag(k)));
  const t = i > 0 ? (typeof to === 'function' ? to() : to) : null;
  api.resetChat(cid, {cut: i, to: t && hasNode(cid, t) ? t : undefined});
  return {i, gone};
};
const flagsLike = re => Object.keys(S().f).filter(k => re.test(k));

/* ---- 各重置项 ---- */
const rwNight = (WK, api) => {
  api.setClock(NIGHT0);
  const v = S().vars;
  v.ty = {ord: {}, q: [], kpi: 0, anom: 0};
  api.clearFlags(k => !api.keepsFlag(k));
  for (const cid of ['viv', 'mom', 'he', 'shao', 'yu', 'lu']) api.resetChat(cid);
  api.clearVars(['tyMailAt', 'ngSeen', 'admDemoAt', 'admDemoEndAt', 'admEngOffAt', 'tyDemoMailAt']);
  api.dropPoints();
  try { WK.fx.dark(0, 10); } catch (e) {}
  /* 开工：和第一次进桌面一样，只是不用再等五分钟 */
  WK.flag('began');
  after(4000, 'vivHi'); after(30000, 'momHi'); after(25000, 'issue', 'T1');
  api.toast('又是十点整。T1 一会儿就派下来。');
};
const rwDesk = (WK, api, opts) => {
  const o = st(), hadT8 = !!o.ord.T8;
  o.ord = {}; o.kpi = 0; o.at = {}; o.safe = {};
  const momAt0 = o.momAt; delete o.momAt;
  const DROP = {issue: 1, nag: 1, caught: 1, handoverHint: 1, kpiHit: 1, subT8caught: 1, vivHi: 1};
  o.q = o.q.filter(x => !DROP[x.k] && !(x.k === 'go' && x.d && x.d.c === 'mom' && /^t8_/.test(x.d.i || '')));
  api.clearFlags(['kpiHit'].concat(ASK_FLAGS));
  api.resetChat('viv');
  /* 妈：从“来办手续”那一句起截掉 */
  if (hadT8) {
    const kept = () => (WK.chatState('mom').msgs || []);
    /* 截到 T8 派下来的那一刻（o.momAt）；旧存档没记这个数，就找 T8 那几段的第二句，连同前面那句“诺诺” */
    const T8_2ND = {'妈今天来办那个手续了': 1, '那个圈不转了': 1, '妈听见了': 1, '妈刚才又听见你说话了': 1};
    let at = typeof momAt0 === 'number' ? momAt0 : kept().findIndex(m => m.who === 'them' && T8_2ND[m.m]);
    if (typeof momAt0 !== 'number' && at > 0 && kept()[at - 1].who === 'them' && kept()[at - 1].m === '诺诺') at--;
    const r = at >= 0 ? cutChat(api, 'mom', at, 'start') : null;
    if (r && !kept().length && !queued('momHi')) after(20000, 'momHi');
    api.clearFlags(['momLetGo', 'momStay', 'im_m_gone', 'im_m_refund']);
    /* 实话是 T8 之后才说的：跟着那一段一起回去 */
    if (WK.has('momTruth') && !kept().some(m => m.who === 'file' || (m.who === 'me' && /在公司走的/.test(m.m)))) api.clearFlags(['momTruth', 'im_m_asked', 'im_m_time', 'im_m_paper']);
    try { WK.setStatus('mom', 'online'); } catch (e) {}
  }
  /* 邵阳：T5 没真执行过了，他没有理由下线 */
  if (WK.has('shaoGone')) {
    api.clearFlags(['shaoGone']);
    const c = WK.chatState('shao'), BYE = '删我帖子的那张单，是你点的执行。就这样吧。';
    if (c.node === 's_t5' || !(c.msgs || []).some(m => m.who === 'them' && m.m !== BYE)) { api.resetChat('shao'); cancel('shaoHello'); if (WK.has('shaoOn')) after(8000, 'shaoHello'); }
    else { const node = c.node; cutChat(api, 'shao', m => m.who === 'them' && m.m === BYE, () => node); try { WK.setStatus('shao', 'online'); } catch (e) {} }
  }
  /* 宁小雨：T2 没真执行过了，“是不是你点的执行”那一段不成立 */
  if (tonight('yu')) {
    const r = cutChat(api, 'yu', m => m.who === 'them' && m.m === '今晚有人用我的声音给我妈发了语音', () => WK.has('yuTrust') ? 'y_back' : 'y_hello');
    if (r && !tonight('yu')) { cancel('yuHello'); if (WK.has('yuOn')) after(7000, 'yuHello'); }
  }
  api.clearFlags(['im_yu_t2']);
  api.clearVars(['ngSeen']);
  if (opts && opts.clock) {
    const d = api.setClock(NIGHT0);
    for (const x of o.q) x.at = Math.max(0, x.at + d);
    if (typeof o.demoEndPlay === 'number') {
      o.demoEndPlay = Math.max(0, o.demoEndPlay + d);
      const v = S().vars; v.admDemoEndAt = WK.hm(WK._clock.at(o.demoEndPlay)); v.admDemoAt = WK.hm(WK._clock.at(Math.max(0, o.demoEndPlay - DEMO_MS)));
    }
  }
  after(3000, 'vivHi'); after(15000, 'issue', 'T1');
  api.toast('工单都收回去了。T1 十几秒后重新派来。');
};
const rwSentinel = (WK, api) => {
  const o = st();
  o.anom = 0; o.why = []; o.sv = []; o.sva = []; delete o.svq;
  cancel('survey'); cancel('anomSay');
  api.toast('状态评分回到了“良好”。');
};
const rwAdmin = (WK, api) => {
  const o = st(), wasOn = WK.has('demoOn');
  api.clearFlags(['demoOn', 'demoUsed', 'demoEnd', 'demoMail', 'engOff', 'im_s_demo', 'im_s_demoend', 'im_s_forkgone', 'im_h_over', 'im_h_go', 'im_h_tog', 'im_y_gend', 'im_y_now']);
  api.rearm(['demoSub', 'engSub']);
  delete o.demoEndPlay; delete o.demoWarned;
  for (const k of ['demoEnd', 'demoWarn', 'vivDemo', 'vivDemoEnd', 'demoMail']) cancel(k);
  api.clearVars(['admDemoAt', 'admDemoEndAt', 'admEngOffAt', 'tyDemoMailAt']);
  if (wasOn && !queued('survey')) after(4 * MIN, 'survey');
  api.toast('后台里的两个开关都回到了今晚没动过的样子。');
};
const rwMom = (WK, api) => {
  api.resetChat('mom');
  api.clearFlags(['momTruth', 'momLetGo', 'momStay'].concat(flagsLike(/^im_m_|^im_md\d/)));
  const o = st(); o.q = o.q.filter(x => !(x.k === 'momHi' || (x.k === 'go' && x.d && x.d.c === 'mom')));
  if (o.ord.T8) o.momAt = 5;   /* 开场那五句以后就是 T8 的事了 */
  after(4000, 'momHi');
  const s = o.ord.T8, n = s === 'open' ? 't8_open' : s === 'done' ? 't8_done' : s === 'caught' ? (hasNode('mom', 't8_caught') ? 't8_caught' : 't8_done') : s ? 't8_free' : '';
  if (n) goSoon('mom', n, 22000);
  api.toast('妈那边，回到了她今晚刚上线的时候。');
};
const rwHe = (WK, api) => {
  api.resetChat('he');
  api.clearFlags(['heKnow', 'heAlly', 'heSnitch'].concat(flagsLike(/^im_h_/).filter(k => k !== 'im_h_v9')));
  const o = st(); o.q = o.q.filter(x => !(x.k === 'go' && x.d && x.d.c === 'he'));
  api.toast('老贺那边，回到了今晚还没搭话的时候。');
};
const rwShao = (WK, api) => {
  api.resetChat('shao');
  api.clearFlags(['shaoOn', 'shaoTrust', 'shaoGone'].concat(flagsLike(/^im_s_/)));
  cancel('shaoHello'); const o = st(); o.q = o.q.filter(x => !(x.k === 'go' && x.d && x.d.c === 'shao'));
  api.toast('他那边的通道关上了。要找他，得重新提交那张报修单。');
};
const rwYu = (WK, api) => {
  api.resetChat('yu'); api.resetChat('lu');
  api.clearFlags(['yuOn', 'yuTrust', 'yuLost', 'im_yu_t2', 'dealOn', 'luOn', 'luLate', 'luOffer', 'luMom', 'luHe'].concat(flagsLike(/^im_y_/)));
  api.rearm('yuLostEnd');
  cancel('yuHello'); const o = st(); o.sent = {}; o.q = o.q.filter(x => !(x.k === 'go' && x.d && (x.d.c === 'yu' || x.d.c === 'lu')));
  api.toast('和她的会话结束了。要找她，得重新在“客户会话”里搜到她。');
};

WK.plot.rewind({
  points: true, max: 14,
  keep: {flags: KEEP_FLAGS.concat([/^egg_/, 'mineWin']), vars: ['tyaHist']},
  intro: '只会让今晚的状态回去。查到的东西、想明白的事、打出过的结局都留着。',
  /* 打出过结局、蓝图全开，或者已经知道真相（这之后回溯不会剧透什么）就能用 */
  unlocked: s => Object.keys(s.ends || {}).length > 0 || !!(s.set && s.set.plotAll) || !!s.f.know,
  lockedText: '再往下查一查。等你知道了今晚是怎么回事，这里可以回到之前的时刻重新选择。',
  summary: s => { const o = s.vars.ty || {}; return `${handled(s)} / 8 单 · 续费额 ${yuan(o.kpi)} · 巡检 ${o.anom || 0} 笔${s.f.demoOn ? ' · 彩排中' : ''}`; },
  pointConfirm: () => ({clear: ['那一刻之后的工单、聊天、巡检记录' + (WK.has('adminIn') ? '、后台开关' : ''), '那一刻之后留下的存档点'], keep: KEEP_STD}),
  /* 改完存档、重画桌面之前：别把“正在进结局”的残留带回来 */
  before: () => { const o = st(); delete S().f.ending; delete o.endId; delete o.endV; delete o.snapBy; tidyTimes(); },
  /* 重画桌面之后：关窗口时问卷会把自己重新排上（清了巡检就不该再来）；把下一张单接上 */
  after: (WK, ctx) => {
    if (ctx.kind === 'item' && (ctx.id === 'night' || ctx.id === 'sentinel')) cancel('survey');
    ensureIssue();
    applyKnow(); WK.renderTray && WK.renderTray(); WK.save();
  },
  items: [
    {id: 'night', t: '回到今晚 22:00', d: '整个夜班从头来：工单、巡检、今晚的聊天和邮件，连同时钟。',
     state: () => `${WK.hm()}，已处理 ${handled()} / 8 单`,
     confirm: () => ({
       clear: ['八张工单和续费额', '安心巡检记下的每一笔，答过的关怀问卷', WK.has('adminIn') ? '后台里今晚动过的开关' : '', '今晚所有的聊天，今晚收到的邮件' + (WK.has('yuOn') ? '，发出去过的文件清单' : ''), '时钟拨回 22:00；存档点清空'],
       keep: ['已经打开的锁' + (WK.has('adminIn') ? '（连主管后台在内）' : '') + '，证据夹，读过的东西，笔记', '已经知道的事', '打出过的结局和彩蛋'],
       note: 'T1 半分钟内重新派下来。'}),
     run: rwNight},
    {id: 'desk', t: '重置工作台', d: '八张工单全部收回，续费额清零，从 T1 重新派。',
     when: () => Object.keys(st().ord).length > 0,
     state: () => `已处理 ${handled()} / 8 单，续费额 ${yuan(st().kpi)}`,
     confirm: () => { const left = minsLeft(), tight = left < 90; return {
       clear: ['八张工单的处理结果和续费额', '这些单子带出来的后果', 'Vivian 的聊天，回到刚开工', st().ord.T8 ? '妈从“来办手续”那一句往后的聊天' : ''],
       keep: ['安心巡检的记录' + (WK.has('adminIn') ? '，后台开关' : ''), '其他人的聊天', '时钟（除非勾了下面那一项）'].concat(KEEP_STD),
       note: tight ? `现在 ${WK.hm()}，离六点交班只剩 ${left} 分钟。八张单重做一遍，至少要一个钟头。` : 'T1 十几秒后重新派来。',
       opts: [{id: 'clock', t: '同时把时钟拨回 22:00', d: '只动时钟。巡检、聊天照旧。', on: tight}]}; },
     run: rwDesk},
    {id: 'sentinel', t: '重置安心巡检', d: '状态评分回到“良好”，巡检记下的每一笔清掉，关怀问卷从头算。',
     when: () => { const o = st(); return o.anom > 0 || (o.sv || []).length > 0 || (o.why || []).length > 0; },
     state: () => `状态评分“${scoreLabel()[0]}”，记了 ${st().anom} 笔`,
     confirm: {clear: ['巡检记下的每一笔', '答过的关怀问卷（下一张到整点再来）'], keep: ['工单、聊天、时钟'].concat(KEEP_STD)},
     run: rwSentinel},
    {id: 'admin', t: '重置后台开关', d: '后台里今晚动过的开关，回到没动过的样子。',
     when: () => WK.has('adminIn') && (WK.has('demoUsed') || WK.has('demoOn') || WK.has('engOff')),
     state: () => [WK.has('demoOn') ? `演示彩排开着（剩 ${TY.demoLeft()} 分钟）` : WK.has('demoUsed') ? '演示彩排本班次已用过' : '', WK.has('engOff') ? '妈的长情引擎已关' : ''].filter(Boolean).join('，'),
     confirm: () => ({
       clear: [WK.has('demoUsed') || WK.has('demoOn') ? '演示彩排的使用记录：回到“本班次未使用”，可以再开一次' : '', WK.has('engOff') ? '对妈关掉的长情引擎：恢复开启' : '', '相关的提醒邮件（以后再动开关，会再收到）'],
       keep: ['主管后台的登录', '工单、巡检记录、聊天、时钟'].concat(KEEP_STD),
       note: WK.has('demoOn') ? '彩排正开着：巡检会立刻恢复。' : ''}),
     run: rwAdmin},
    {id: 'chat:mom', t: '重置对话：妈', d: '今晚和妈说过的话清掉，回到她刚上线的时候。',
     when: () => tonight('mom') > 0,
     state: () => `今晚说了 ${tonight('mom')} 句`,
     confirm: () => ({clear: ['今晚和妈的聊天', '今晚对她说过的话，和她听了以后的打算'], keep: ['以前的聊天记录', '工单' + (st().ord.T8 ? '（T8 的处理结果不变，她会把该说的再说一遍）' : ''), '巡检记录、别人的聊天、时钟'].concat(KEEP_STD)}),
     run: rwMom},
    {id: 'chat:he', t: '重置对话：老贺', d: '今晚和老贺说过的话清掉，回到还没搭话的时候。',
     when: () => tonight('he') > 0,
     state: () => `今晚说了 ${tonight('he')} 句`,
     confirm: () => ({clear: ['今晚和老贺的聊天', '他今晚对我的态度'], keep: ['他给过的东西', '巡检记录' + (WK.has('heSnitch') ? '（他报上去的那一笔还在；要清，用“重置安心巡检”）' : ''), '工单、别人的聊天、时钟'].concat(KEEP_STD)}),
     run: rwHe},
    {id: 'chat:shao', t: '重置对话：机房没有窗', d: '和他的会话清掉，通道关上。',
     when: () => WK.has('shaoOn'),
     state: () => WK.has('shaoGone') ? '他已经下线' : WK.has('shaoTrust') ? '他认了我' : '他还在看',
     confirm: () => ({clear: ['和他的聊天', '他对我的判断'], keep: [WK.has('shaoCode') ? '他给过的网址和提取码，云盘里的东西' : '', '工单、巡检记录、别人的聊天、时钟'].concat(KEEP_STD),
       note: '要找他，得重新提交那张报修单。' + (TY.real('T5') ? '可删他帖子的那张单今晚真执行过：他再上线，还是只说那一句。要改，先重置工作台。' : WK.has('shaoTrust') ? '他看的是今晚的工单流水：流水里得有两张真驳回的单，他才会再认一次。' : '')}),
     run: rwShao},
    {id: 'chat:yu', t: '重置对话：鱼', d: '和她的会话清掉，回到还没联系上的时候。',
     when: () => WK.has('yuOn'),
     state: () => WK.has('dealOn') ? '文件被截住了' : WK.has('yuTrust') ? '她在等文件' : '她还没松口',
     confirm: () => ({clear: ['和她的聊天，发给过她的文件清单', WK.has('luOn') ? '文件被截住以后找上来的那个人，和他的聊天' : ''], keep: ['证据夹里的东西一件不少', '工单、巡检记录、别人的聊天、时钟'].concat(KEEP_STD),
       note: '要找她，得重新在工作台的“客户会话”里搜到她。'}),
     run: rwYu}
  ]
});
/* ---- 存档点：关键时刻自动留一个（同一个 id 只留最新的一份）。标题只说“什么之前”，不写后面会怎样 ---- */
const pt = (id, title) => { try { if (!ended()) WK.plot.point(id, title); } catch (e) { console.error('[TY]', e); } };
WK.on('chatpick', e => {
  if (!e || !e.opt || ended()) return;
  if (e.id === 'mom' && !WK.has('momTruth') && [].concat(e.opt.set || []).includes('momTruth')) pt('mom', '把实话告诉妈之前');
});
WK.on('chatsend', e => {
  if (!e || ended()) return;
  if (e.id === 'mom' && TY.know() && !WK.has('momTruth')) pt('mom', '把实话告诉妈之前');
  if (e.id === 'yu' && WK.has('yuTrust') && !WK.has('yuLost') && !WK.has('dealOn') && !yuAtFork()) { const have = Object.assign({}, st().sent || {}); for (const i of e.ids || []) have[i] = 1; if (evOK(have)) pt('send', '把东西发给鱼之前'); }
});

/* ---------------- 测试钩子 ---------------- */
window.__TY = {
  st, HAND, issue, after, cancel, survey, endNight, ENDS, epi, demoStart, demoStop, DEMO_MS,
  resolve: (id, how) => { if (TY.ord(id) !== 'open') issue(id); return how === 'do' || how === 'done' ? doExec(id) : how === 'fake' ? doFake(id) : doRefuse(id); },
  jump: ms => { S().play = (S().play || 0) + ms; pumpQ(); },
  fast: (on = true) => { FAST = !!on; },
  q: () => st().q.slice(), pump: pumpQ, ensureIssue, KEEP_FLAGS
};
})();
