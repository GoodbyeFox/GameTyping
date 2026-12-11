/* =====================================================================
   《对方正在输入…》 apps.js —— 系统小程序与彩蛋（接口文档 J 节）
   类前缀 tya-，样式在 apps.css。只依赖 WinKit（WK）；TY.know / TY.anomUp
   都按“可能还不存在”处理（在运行时回调里才调用）。

   一、程序（WK.defApp）
     tyterm   终端（arg 可选：打开后自动执行的一条命令）
     tydev    设备管理器
     tynote   便笺
     tycalc   计算器
     tyabout  关于（winver）
     别名：calc / calc.exe / winver / winver.exe / devmgmt / devmgmt.msc / stikynot / wt
           （“运行”、地址栏、WK.launch 直接可用；“运行”里的 cmd 也接到了终端）
     图标：WK.IC.tyterm / tydev / tynote / tycalc / tyabout（文件节点 {t:'app', app:'tyterm'} 自动带图标）

   二、导出（主程序接线）
     TY.onClock(WK, anchorEl)  → GAME.onClock          点任务栏时钟：日历 + 天气 + 倒计时浮层
     TY.hookPower()            → desk 事件里调用一次     接管 WK.shutdown / WK.logoff（可重复调用）
     TY.power                  → {shutdown, logoff}     被接管前的原函数（hookPower 之后才有）
     TY.saver()                → 安装屏保的闲置检测      可重复调用；本文件在第一次 desk 事件时也会自己装
                                 TY.saver.show() / TY.saver.hide() / TY.saver.idle（毫秒，默认 180000）
                                 TY.saver.block = () => bool   可选：演出、问卷期间返回 true 就不出屏保
     TY.procs                  → GAME.procs
     TY.startup                → GAME.startup
     TY.bios                   → GAME.boot.bios         （TY.biosLogo → GAME.boot.biosLogo）
     TY.bootSetup              → GAME.boot.setup
     TY.appList                → 可并进 GAME.start.programs
     TY.eggs                   → [{flag, title, how}]   与下表逐项一致

   三、彩蛋旗标（每个都是第一次触发时 WK.flag(旗标)；蓝图里写 done:'flag:旗标'）
     —— 终端 ——
     egg_term            在终端里执行任意一条命令
     egg_term_help       help
     egg_term_whoami     whoami（揭晓前输出 niangui\chengyinuo）
     egg_term_whoami2    旗标 know 之后再 whoami（输出 niangui\svc_onduty_d07）
     egg_term_whoall     whoami /all
     egg_term_who        who am i / who / 我是谁
     egg_term_hostname   hostname
     egg_term_uptime     uptime
     egg_term_date       date 或 time
     egg_term_ipconfig   ipconfig（/all 时物理地址是 "NG-D07" 的十六进制）
     egg_term_pingmom    ping mom（妈 / 妈妈）
     egg_term_ping       ping 任意外网地址（如 8.8.8.8），出站被拦
     egg_term_pingpeer   ping 老贺 / vivian（同一台主机，<1ms）
     egg_term_pingself   ping 一诺 / yinuo / me（揭晓后四次超时）
     egg_term_tracert    tracert home
     egg_term_sysinfo    systeminfo
     egg_term_netuser    net user（或 net user chengyinuo / svc_onduty_d07）
     egg_term_netview    net view
     egg_term_tasklist   tasklist
     egg_term_ls         dir / ls 列出任意目录
     egg_term_cat        type / cat 读出一个文本文件
     egg_term_sudo       sudo
     egg_term_exit       exit
     egg_term_shutdown   shutdown /s（/r /l /a）或 logoff
     egg_term_sfc        sfc /scannow
     egg_term_chkdsk     chkdsk
     egg_term_fortune    fortune
     egg_term_yinuo      yinuo（任意参数）
     egg_term_count49    旗标 know 之后 yinuo --count（输出 49）
     egg_term_49         输入 49（或 七七）
     egg_term_rm         rm -rf（或 format、del /s）
     egg_term_history    history（里面有前几夜敲的命令）
     egg_term_pnf        postnotfound（或 查无此帖）
     egg_term_set        set（环境变量里有 NG_NIGHT、NG_EXCUSE）
     egg_term_git        git log（揭晓后是 48 次 revert）
     egg_term_cal        cal
     egg_term_dmesg      dmesg（重看开机自检）
     —— 任务管理器 / 启动项 ——
     egg_kill_sentinel   在任务管理器里结束 ng-sentinel.exe，或终端 taskkill /im ng-sentinel.exe（异常分 +1，只罚一次）
     egg_kill_runtime    在任务管理器里结束 onduty-runtime.exe
     egg_startup         msconfig“启动”页取消任意一个念归启动项并确定（被组织策略恢复）
     —— 设备管理器 ——
     egg_dev             打开设备管理器
     egg_dev_scan        点“扫描检测硬件改动”
     egg_dev_ghost       “查看 → 显示隐藏的设备”（键盘鼠标上次连接：2026-11-03 02:46）
     egg_dev_prop        双击任意设备看属性
     —— 便笺 ——
     egg_note            打开便笺
     egg_note_odd        点那张口吻不一样的便笺（“别信须知。看云盘。”）
     —— 计算器 ——
     egg_calc49          显示屏的数等于 49
     egg_calc1103        显示屏的数等于 1103
     egg_calc1222        显示屏的数等于 1222
     egg_calc_price      显示屏的数等于某个价目（299 / 499 / 899 / 3588 / 8888 / 12000）
     —— winver ——
     egg_winver          打开“关于”（winver）
     egg_winver2         旗标 know 之后打开“关于”（“用户”变成“实例”）
     —— 时钟浮层 ——
     egg_clock           点任务栏时钟打开浮层
     egg_cal77           悬停或点击 12 月 21 日（“七七”）
     egg_cal1222         悬停或点击 12 月 22 日（“冬至 04:50”）
     egg_cal1103         翻到 11 月，悬停或点击 3 日（没有说明的点）
     egg_weather         点天气卡片的“重试”
     —— 关机 / 注销 ——
     egg_shutdown        桌面上点“关机”被拦下
     egg_logoff          桌面上点“注销”被拦下
     —— 其它 ——
     egg_ime             在聊天输入框里打出“妈，我没”，浮出联想词
     egg_saver           屏保出现（闲置 3 分钟）
     egg_bios            开机自检时按 Del 进设置 → Advanced BIOS Features（看到只读的实例项）
   ===================================================================== */
(function () {
'use strict';
const TY = window.TY = window.TY || {};
const WK = window.WK;
if (!WK || !WK.u) return;
const {h, esc, hash, p2} = WK.u;
const RM = !!WK.RM;

/* ---------------- 彩蛋登记（与文件头的表一致） ---------------- */
const EGGS = [
  ['term', '终端：敲下第一条命令', '打开终端（System32\\cmd.exe、开始菜单，或“运行”里输入 cmd / tyterm），执行任意一条命令'],
  ['term_help', '终端：help', '输入 help（揭晓后列表末尾多出一行 YINUO）'],
  ['term_whoami', '终端：whoami', '输入 whoami（揭晓前输出 niangui\\chengyinuo）'],
  ['term_whoami2', '终端：揭晓后的 whoami', '旗标 know 之后再输入 whoami（输出 niangui\\svc_onduty_d07）'],
  ['term_whoall', '终端：whoami /all', '输入 whoami /all（组里有 OnDuty-Trial、NT AUTHORITY\\SERVICE；揭晓后多一行“正在模拟”）'],
  ['term_who', '终端：who am i', '输入 who am i / who / 我是谁（揭晓后多出一行 2026-11-01 08:52 未注销）'],
  ['term_hostname', '终端：hostname', '输入 hostname（lz-gpu-07）'],
  ['term_uptime', '终端：uptime', '输入 uptime（已运行 48 天；上次重启：从未；快照还原 48 次）'],
  ['term_date', '终端：date / time', '输入 date 或 time'],
  ['term_ipconfig', '终端：ipconfig', '输入 ipconfig（/all 时物理地址 4E-47-2D-44-30-37 是 "NG-D07"）'],
  ['term_pingmom', '终端：ping mom', '输入 ping mom（或 ping 妈）：三次超时，一次“妈在。”'],
  ['term_ping', '终端：ping 外网', '输入 ping 8.8.8.8 之类的外网地址：出站被巡检网关拦下'],
  ['term_pingpeer', '终端：ping 同事', '输入 ping 老贺 / ping vivian：延迟 <1ms，在同一台主机上'],
  ['term_pingself', '终端：ping 自己', '输入 ping 一诺 / ping yinuo / ping me（揭晓后四次请求超时）'],
  ['term_tracert', '终端：tracert home', '输入 tracert home：出了园区就没有路由'],
  ['term_sysinfo', '终端：systeminfo', '输入 systeminfo（原始安装日期 2026/11/3 22:00:00；内存按需分配；48 个修补程序）'],
  ['term_netuser', '终端：net user', '输入 net user（或 net user chengyinuo：帐户启用 No，上次登录 2026/11/1 8:52）'],
  ['term_netview', '终端：net view', '输入 net view（NG-D01 … NG-D07）'],
  ['term_tasklist', '终端：tasklist', '输入 tasklist'],
  ['term_ls', '终端：dir / ls', '用 dir 或 ls 列出任意目录（Z: 未登录时“拒绝访问”）'],
  ['term_cat', '终端：type / cat', '用 type 或 cat 读出一个文本文件'],
  ['term_sudo', '终端：sudo', '输入 sudo 加任意内容：“此事将被报告。”'],
  ['term_exit', '终端：exit', '输入 exit：“没有可以退出到的地方。”'],
  ['term_shutdown', '终端：shutdown', '输入 shutdown /s（或 /r /l /a、logoff）'],
  ['term_sfc', '终端：sfc /scannow', '输入 sfc /scannow'],
  ['term_chkdsk', '终端：chkdsk', '输入 chkdsk（孤立文件指向 C:\\Windows\\Fonts\\~1.txt）'],
  ['term_fortune', '终端：fortune', '输入 fortune'],
  ['term_yinuo', '终端：yinuo', '输入 yinuo（--count / --baseline / --plan）'],
  ['term_count49', '终端：yinuo --count = 49', '旗标 know 之后输入 yinuo --count，输出 49'],
  ['term_49', '终端：49', '直接输入 49（或 七七）'],
  ['term_rm', '终端：rm -rf', '输入 rm -rf（或 format c:、del /s）'],
  ['term_history', '终端：history', '输入 history：列表里有 11 月、12 月敲过的命令'],
  ['term_pnf', '终端：postnotfound', '输入 postnotfound（或 查无此帖）：输出 GitHub 链接'],
  ['term_set', '终端：set', '输入 set：环境变量里有 NG_NIGHT=49、NG_EXCUSE=最近加班太累'],
  ['term_git', '终端：git log', '输入 git log（揭晓后是 48 次 revert）'],
  ['term_cal', '终端：cal', '输入 cal：12 月 21 日和 22 日有记号'],
  ['term_dmesg', '终端：dmesg', '输入 dmesg：重看开机自检'],
  ['kill_sentinel', '结束巡检进程', '任务管理器里结束 ng-sentinel.exe，或终端 taskkill /im ng-sentinel.exe：拒绝访问，异常分 +1（只罚一次）'],
  ['kill_runtime', '结束在岗运行时', '任务管理器里结束 onduty-runtime.exe：它就是当前会话'],
  ['startup', '改启动项', 'msconfig“启动”页取消任意一个念归的启动项并确定：被组织策略恢复'],
  ['dev', '设备管理器', '打开设备管理器（System32\\devmgmt.msc / 运行 devmgmt.msc）'],
  ['dev_scan', '设备管理器：扫描硬件改动', '点工具栏“扫描检测硬件改动”：未发现人机接口设备'],
  ['dev_ghost', '设备管理器：隐藏的设备', '“查看 → 显示隐藏的设备”：键盘和鼠标上次连接是 2026-11-03 02:46'],
  ['dev_prop', '设备管理器：设备属性', '双击任意设备看属性（vGPU 1/20、只读终端 17F-A17、采集驱动代码 10）'],
  ['note', '便笺', '打开便笺'],
  ['note_odd', '便笺：不是我写的那张', '点那张深色、口吻不一样的便笺：“别信须知。看云盘。”'],
  ['calc49', '计算器：49', '让计算器显示屏上的数等于 49'],
  ['calc1103', '计算器：1103', '让计算器显示屏上的数等于 1103'],
  ['calc1222', '计算器：1222', '让计算器显示屏上的数等于 1222'],
  ['calc_price', '计算器：价目', '让计算器显示屏上的数等于 299 / 499 / 899 / 3588 / 8888 / 12000 之一'],
  ['winver', 'winver', '打开“关于”（System32\\winver.exe / 运行 winver / 各窗口“帮助 → 关于”）'],
  ['winver2', 'winver：实例', '旗标 know 之后打开“关于”：“用户”那行变成“实例：NG-D07（试运行 49/49）”'],
  ['clock', '时钟浮层', '点任务栏右下角的时钟'],
  ['cal77', '日历：七七', '时钟浮层里悬停或点击 12 月 21 日'],
  ['cal1222', '日历：冬至', '时钟浮层里悬停或点击 12 月 22 日'],
  ['cal1103', '日历：11 月 3 日', '时钟浮层里翻到 11 月，悬停或点击 3 日：有个点，没有说明'],
  ['weather', '天气：无法获取您的位置', '时钟浮层里点天气卡片的“重试”'],
  ['shutdown', '关机', '在桌面上点“关机 / 关闭计算机”（开始菜单或任务管理器菜单）'],
  ['logoff', '注销', '在桌面上点“注销”'],
  ['ime', '输入法联想', '在微言聊天输入框里打出“妈，我没”'],
  ['saver', '屏保', '桌面上闲置 3 分钟：“让经验不下班”'],
  ['bios', 'BIOS 设置里的实例项', '开机自检时按 Del（或点那行 Press DEL）→ Advanced BIOS Features']
];
TY.eggs = EGGS.map(e => ({flag: 'egg_' + e[0], title: e[1], how: e[2]}));
const EGGSET = new Set(EGGS.map(e => e[0]));
const egg = name => { if (!EGGSET.has(name)) console.warn('[apps.js] 未登记的旗标：egg_' + name); try { return WK.flag('egg_' + name); } catch (e) { return false; } };

/* ---------------- 公共 ---------------- */
const know = () => { try { return !!(typeof TY.know === 'function' ? TY.know() : WK.has('know')); } catch (e) { return false; } };
const kv = (pre, post) => know() ? post : pre;
const USER = 'chengyinuo', SVC = 'svc_onduty_d07', HOST = 'lz-gpu-07', HOME = 'C:\\Users\\' + USER;
const BASE = () => new Date(2026, 10, 3, 22, 0, 0);          /* 系统“原始安装” */
const now = () => { try { return WK.now(); } catch (e) { return new Date(2026, 11, 21, 22, 0, 0); } };
const WDAY = ['日', '一', '二', '三', '四', '五', '六'];
const fmtT = d => `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
const dkey = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
/* 距离 06:00 还有多久（游戏内时间） */
const until6 = () => {
  const n = now(), t = new Date(n); t.setHours(6, 0, 0, 0); if (n >= t) t.setDate(t.getDate() + 1);
  if (n >= new Date(2026, 11, 22, 6, 0, 0)) return {h: 0, m: 0};
  const m = Math.max(0, Math.ceil((t - n) / 60000)); return {h: Math.floor(m / 60), m: m % 60};
};
const POWER_MSG = {
  sd: ['云桌面策略禁止在值守时段关机。', '实例无权关机。'],
  lo: ['值守时段无法注销。', '没有可以注销到的地方。']
};

/* ---------------- 图标（注册进 WK.IC，文件节点和任务栏都能用） ---------------- */
const svg32 = b => `<svg viewBox="0 0 32 32" aria-hidden="true">${b}</svg>`;
const ICON = {
  tyterm: svg32('<rect x="2" y="5" width="28" height="22" rx="4" fill="#1b1c22"/><rect x="2.5" y="5.5" width="27" height="21" rx="3.5" fill="none" stroke="#6b6f7d"/><path d="M8 12.5l5 3.5-5 3.5" stroke="#f2f2f2" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.5 20.5h8" stroke="#f2f2f2" stroke-width="2.2" stroke-linecap="round"/>'),
  tydev: svg32('<rect x="3" y="4" width="20" height="14" rx="2" fill="#e9f2fb" stroke="#3b6fb0"/><rect x="5.5" y="6.5" width="15" height="9" rx="1" fill="#4a8fe0"/><path d="M9 22h8M13 18v4" stroke="#3b6fb0" stroke-width="1.8" stroke-linecap="round"/><rect x="18" y="15" width="11" height="13" rx="1.5" fill="#f6f7f9" stroke="#59606c"/><path d="M20.5 18.5h6M20.5 21.5h6M20.5 24.5h3.5" stroke="#59606c" stroke-width="1.4" stroke-linecap="round"/>'),
  tynote: svg32('<path d="M5 4h22v16l-8 8H5z" fill="#ffe680" stroke="#c9a416" stroke-linejoin="round"/><path d="M27 20h-8v8z" fill="#e8c63a" stroke="#c9a416" stroke-linejoin="round"/><path d="M9 10h14M9 14.5h14M9 19h7" stroke="#8a6f0a" stroke-width="1.5" stroke-linecap="round"/>'),
  tycalc: svg32('<rect x="6" y="3" width="20" height="26" rx="3.5" fill="#2d3340"/><rect x="9" y="6" width="14" height="6" rx="1.2" fill="#9fd3ff"/><g fill="#eef1f6"><rect x="9" y="15" width="3.6" height="3.4" rx=".8"/><rect x="14.2" y="15" width="3.6" height="3.4" rx=".8"/><rect x="9" y="20.2" width="3.6" height="3.4" rx=".8"/><rect x="14.2" y="20.2" width="3.6" height="3.4" rx=".8"/></g><rect x="19.4" y="15" width="3.6" height="8.6" rx=".8" fill="#4cc2ff"/>'),
  tyabout: svg32('<g fill="#2b7de0"><rect x="5" y="5" width="10" height="10" rx="1"/><rect x="17" y="5" width="10" height="10" rx="1"/><rect x="5" y="17" width="10" height="10" rx="1"/><rect x="17" y="17" width="10" height="10" rx="1"/></g>')
};
try { for (const k in ICON) { if (WK.IC && !WK.IC[k]) WK.IC[k] = ICON[k]; if (WK._APPIC && !WK._APPIC[k]) WK._APPIC[k] = k; } } catch (e) {}
/* 顺序有讲究：core.js 把前两项钉在开始菜单左栏，其余进“所有程序” */
TY.appList = [
  {n: '终端', ic: 'tyterm', open: 'tyterm', sub: '命令提示符'},
  {n: '便笺', ic: 'tynote', open: 'tynote', sub: '已同步'},
  {n: '计算器', ic: 'tycalc', open: 'tycalc'},
  {n: '设备管理器', ic: 'tydev', open: 'tydev'},
  {n: '关于“视窗”', ic: 'tyabout', open: 'tyabout'}
];

/* =====================================================================
   任务管理器进程表 / 启动项 / 开机自检 / BIOS 设置
   ===================================================================== */
const sentinelKill = () => {
  if (!egg('kill_sentinel')) return;
  try { TY.anomUp && TY.anomUp(1, '结束巡检进程'); } catch (e) { console.error(e); }
  setTimeout(() => { try { WK.balloon('安心巡检', '检测到针对巡检组件的终止操作，已记录。<br><small>为了你的专注，请不要关闭安心巡检。</small>', 6500, null, 'warn'); } catch (e) {} }, 1200);
};
const proc = (name, user, cpu, mem, pre, post, onKill) => ({name, user, cpu, mem, get desc() { return know() && post ? post : pre; }, onKill});
TY.procs = [
  proc('ng-sentinel.exe', 'SYSTEM', 2, 48112, '安心巡检 · 稳定性守护与员工关怀（为了你的专注，请勿关闭）', '安心巡检 · 实例稳定性巡检：异常分、每小时问卷、出站审查',
    () => { sentinelKill(); return false; }),
  proc('dlp-agent.exe', 'SYSTEM', 1, 22540, '数据防泄漏代理 · 出站内容审查（邮件、网页表单、聊天附件）', '', () => false),
  proc('onduty-runtime.exe', SVC, 23, 412880, '归来·在岗 运行时（会话宿主）', '归来·在岗 运行时 · NG-D07 · 基线 20261103 · 本进程即当前会话',
    async wk => { egg('kill_runtime'); await wk.msg('onduty-runtime.exe', kv('无法结束此进程：它承载着当前会话。', '无法结束此进程：它就是当前会话。<br><small>能结束它的只有 06:00。</small>'), 'warn'); return false; }),
  proc('changqing-client.exe', undefined, 4, 86204, '长情引擎客户端 v3.2 · 挽留话术实时推荐（L1 念旧 / L2 不舍 / L3 恳求）', '', () => 'respawn'),
  proc('weiyan.exe', undefined, 1, 64300, '微言 PC 版', '微言（只读镜像）· 外发由网关丢弃，仅“妈”的会话双向', () => 'respawn'),
  proc('aurora.exe', 'SYSTEM', 6, 31008, 'Aurora 云桌面显示协议 · 画面镜像至终端 17F-A17（只读）', '', () => 'respawn'),
  proc('brief-gen.exe', 'SYSTEM', 0, 3120, '入场简报生成器（每晚 22:00 运行一次）', '入场须知生成器 · 每晚 22:00 填好 {night} 和 {excuse}，写到桌面', () => false),
  proc('kms-vgpu.exe', 'SYSTEM', 0, 5872, 'vGPU 许可服务 · 切片 1/20', 'vGPU 许可服务 · 切片 1/20 · 其余 19 个已预留至 12-22 10:00', () => false),
  proc('snapshotd.exe', 'SYSTEM', 0, 9416, '快照卷影服务 · 下次计划还原 06:00', '快照服务 · 06:00 回滚至 baseline_20261103（已执行 48 次）', () => false),
  proc('ks-recorder.exe', 'SYSTEM', 3, 58220, '知识沉淀计划 · 全量采集（屏幕 / 输入 / 语音）——让经验不下班', '', () => false),
  proc('memsum-sync.exe', 'SYSTEM', 0, 7204, '记忆摘要同步（上行）', '记忆摘要同步 · 客户那边的“诺诺”记得每一天，这边不记得', () => false),
  proc('care-survey.exe', 'SYSTEM', 0, 4660, '员工关怀问卷（每小时一次）', '身份怀疑检测（每小时一次，问卷形式）', () => 'respawn'),
  proc('ime-cloud.exe', undefined, 0, 12300, '云输入法 · 联想词来自你的输入习惯', '', () => 'respawn')
];

const managed = (on, wk, item) => {
  if (on) return;
  try { const st = WK.S.vars.__startup = WK.S.vars.__startup || {}; st[item.name] = 1; WK.save(); } catch (e) {}
  egg('startup');
  setTimeout(() => { try { WK.balloon('系统配置', `启动项“${esc(item.name)}”由组织统一管理，已重新启用。`, 6000, null, 'warn'); } catch (e) {} }, 500);
};
TY.startup = [
  {name: 'ng-sentinel', cmd: 'C:\\Windows\\ng-sentinel\\ng-sentinel.exe /guard /survey:60', on: true, onToggle: managed},
  {name: 'onduty-runtime', cmd: '"C:\\Program Files\\NianGui\\OnDuty\\onduty-runtime.exe" --persona yinuo --baseline 20261103', on: true, onToggle: managed},
  {name: 'brief-gen', cmd: '"C:\\Program Files\\NianGui\\OnDuty\\brief-gen.exe" --template brief_template.txt --at 22:00', on: true, onToggle: managed},
  {name: 'changqing-client', cmd: '"C:\\Program Files\\NianGui\\ChangQing\\changqing-client.exe" /tray', on: true, onToggle: managed},
  {name: 'ks-recorder', cmd: '"C:\\Program Files\\NianGui\\KnowledgeSink\\ks-recorder.exe" /screen /input /voice', on: true, onToggle: managed},
  {name: 'weiyan', cmd: '"C:\\Program Files\\WeiYan\\weiyan.exe" --mirror', on: true, onToggle: managed}
];

TY.biosLogo = 'NianGui Cloud';
TY.bios = [
  'NianGui Cloud Desktop Firmware (UEFI) v2.6.11',
  'Copyright (C) 2021-2026 Lanzhou NianGui Intelligent Technology Co., Ltd.',
  '',
  'Asset Tag : NG-VDI-0427',
  'Host      : GPU node lz-gpu-07 (1/20 shared)',
  'CPU       : Virtual Processor x4 (shared)',
  'Memory    : on demand ................. OK',
  'Display   : Virtual Display Adapter ... no monitor attached',
  '',
  'Detecting input devices ...',
  '  Keyboard .................. not present',
  '  Pointing Device ........... not present',
  '  Human Interface Device .... none',
  '  Camera / Microphone ....... not present',
  '',
  'Boot Device    : snapshot://baseline_20261103 (read-only)',
  'Last cold boot : 2026-11-03 22:00:00',
  'Resume count   : 49',
  '',
  'Press DEL to enter SETUP'
];
const ro = (k, v, tip, first) => ({k, get v() { return [typeof v === 'function' ? v() : v]; }, get: () => { if (first) egg('bios'); return 0; }, set: () => {}, tip: tip || 'Read only : managed by organization'});
TY.bootSetup = [
  ro('Asset Tag', 'NG-VDI-0427', 'Read only : managed by organization', true),
  ro('Instance', () => kv('OnDuty #07', 'NG-D07 (49/49)'), 'Read only'),
  ro('Input Devices', 'None', 'No keyboard / mouse / camera attached. Not required.'),
  ro('Snapshot Rollback', 'Daily 06:00', 'Read only : cannot be disabled from guest'),
  ro('Power Button', 'Disabled', 'Read only')
];

/* =====================================================================
   终端 tyterm
   ===================================================================== */
/* 前几夜敲过的命令：漫游配置存在云端，不随本机快照还原 */
const PRIOR = [
  ['2026-11-05 23:48', 'date'],
  ['2026-11-05 23:48', 'date'],
  ['2026-11-06 00:02', 'whoami'],
  ['2026-11-09 23:15', 'ping mom'],
  ['2026-11-15 01:20', 'shutdown /s'],
  ['2026-11-22 00:47', 'exit'],
  ['2026-12-08 02:11', 'tasklist'],
  ['2026-12-08 02:12', 'taskkill /f /im ng-sentinel.exe'],
  ['2026-12-10 04:26', 'dir Z:\\归档'],
  ['2026-12-14 05:07', 'yinuo --count'],
  ['2026-12-17 03:33', 'tracert home'],
  ['2026-12-21 05:52', 'echo 先看云盘。别问老贺。']
];
const histTonight = () => { const v = WK.S.vars; if (!Array.isArray(v.tyaHist)) v.tyaHist = []; return v.tyaHist; };
const histPush = c => { const L = histTonight(); L.push([WK.hm(), c]); if (L.length > 120) L.splice(0, L.length - 120); WK.save(); };

/* ---- 虚拟文件系统的命令行访问 ---- */
const eqi = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
const isBox = n => !!n && (n.t === 'dir' || n.t === 'zip' || n.t === 'root');
const whenOK = n => { try { return !n.when || !!n.when(WK.S, WK); } catch (e) { return false; } };
const showHid = () => { try { return !!WK.S.vars.__showHidden; } catch (e) { return false; } };
const locked = n => !!(n && n.lock && !WK.isUnlocked(n));
const segsOf = p => String(p || '').replace(/\//g, '\\').split('\\').map(s => s.trim()).filter(Boolean);
const listKids = (n, all) => (n.kids || []).filter(k => whenOK(k) && (all || !k.hidden || showHid()));
const dispPath = p => /^[A-Za-z]:$/.test(p) ? p + '\\' : p;
/* 解析路径：{node, path, locked} 或 {err:'nf'} / {err:'denied', at} */
const fsResolve = (cwd, arg) => {
  let p = String(arg == null ? '' : arg).trim().replace(/^"+|"+$/g, '').replace(/\//g, '\\');
  if (p === '~' || p.indexOf('~\\') === 0) p = HOME + p.slice(1);
  let segs;
  const m = p.match(/^([A-Za-z]):(.*)$/);
  if (m) segs = [m[1].toUpperCase() + ':'].concat(segsOf(m[2]));
  else if (p.charAt(0) === '\\') segs = [cwd.slice(0, 2)].concat(segsOf(p));
  else segs = segsOf(cwd).concat(segsOf(p));
  const out = [];
  for (const s of segs) { if (s === '.') continue; if (s === '..') { if (out.length > 1) out.pop(); continue; } out.push(s); }
  let cur = WK.fsRoot(); const names = [];
  for (const s of out) {
    if (locked(cur)) return {err: 'denied', at: cur};
    const k = (cur.kids || []).find(x => eqi(x.n, s));
    if (!k || !whenOK(k)) return {err: 'nf'};
    cur = k; names.push(k.n);
  }
  return {node: cur, path: names.join('\\'), locked: locked(cur)};
};
const stripTags = s => String(s || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/* ---- 命令表：C[name] = async (T, a) => {}；T 是终端实例，a 是解析后的参数 ---- */
const C = {};
const ALIAS = {ls: 'dir', ll: 'dir', cat: 'type', more: 'type', less: 'type', chdir: 'cd', clear: 'cls', '?': 'help', man: 'help', ps: 'tasklist', kill: 'taskkill', traceroute: 'tracert', ifconfig: 'ipconfig', logout: 'logoff', poweroff: 'shutdown', halt: 'shutdown', reboot: 'shutdown', uname: 'ver', env: 'set', printenv: 'set', open: 'start', doskey: 'history', '七七': '49', '查无此帖': 'postnotfound', 'post-not-found': 'postnotfound', pnf: 'postnotfound', '妈妈': '妈', mom: '妈', top: 'taskmgr', htop: 'taskmgr', erase: 'del', rd: 'del', rmdir: 'del', md: 'mkdir', ren: 'mkdir', rename: 'mkdir', copy: 'mkdir', move: 'mkdir', mv: 'mkdir', cp: 'mkdir', touch: 'mkdir', attrib: 'mkdir', wget: 'curl', ssh: 'curl', telnet: 'curl', ftp: 'curl', nslookup: 'curl', python: 'powershell', python3: 'powershell', node: 'powershell', bash: 'powershell', sh: 'powershell', wsl: 'powershell', pwsh: 'powershell', devmgmt: 'devmgmt.msc', calculator: 'calc', notes: 'stikynot', '便笺': 'stikynot', '计算器': 'calc', winmine: 'mine', '扫雷': 'mine'};

const denied = (T, n) => {
  T.p('拒绝访问。');
  if (n && /^[A-Za-z]:$/.test(n.n || '')) T.p(`${n.n}\\ 登录已过期。请在资源管理器里打开 ${n.n} 重新登录。`, 'dim');
  else if (n && n.t === 'zip') T.p('（压缩包已加密。）', 'dim');
};

C.help = async T => {
  egg('term_help');
  T.p('有关某个命令的详细信息，请联系 IT 报修。');
  const L = [['CAL', '显示本月日历。'], ['CD', '显示当前目录的名称或将其更改。'], ['CHKDSK', '检查磁盘并显示状态报告。'], ['CLS', '清除屏幕。'], ['DATE', '显示日期。'], ['DIR', '显示一个目录中的文件和子目录。'], ['ECHO', '显示消息。'], ['EXIT', '退出命令解释程序。'], ['HISTORY', '显示命令历史记录。'], ['HOSTNAME', '显示主机名。'], ['IPCONFIG', '显示网络配置。'], ['NET', 'NET USER / NET VIEW。'], ['PING', '测试网络连接。'], ['SET', '显示环境变量。'], ['SFC', '扫描系统文件的完整性。'], ['SHUTDOWN', '关闭计算机。'], ['START', '用关联的程序打开文件或文件夹。'], ['SYSTEMINFO', '显示计算机的属性和配置。'], ['TASKKILL', '终止正在运行的进程。'], ['TASKLIST', '显示所有当前运行的进程。'], ['TIME', '显示时间。'], ['TRACERT', '跟踪到目标的路由。'], ['TREE', '以图形方式显示目录结构。'], ['TYPE', '显示文本文件的内容。'], ['UPTIME', '显示本机已运行的时间。'], ['VER', '显示系统版本。'], ['WHOAMI', '显示当前用户。']];
  if (know()) L.push(['YINUO', '显示实例信息。']);
  for (const [a, b] of L) T.row([a, b], [15, 0]);
};

C.cls = async T => { T.clear(); };

C.whoami = async (T, a) => {
  egg('term_whoami'); if (know()) egg('term_whoami2');
  const me = 'niangui\\' + kv(USER, SVC);
  if (!a.sw.size) return T.p(me);
  egg('term_whoall');
  T.p('\n用户信息\n----------------\n');
  T.row(['用户名', 'SID'], [26, 0]); T.row(['='.repeat(25), '='.repeat(40)], [26, 0]);
  T.row([me, 'S-1-5-21-20261103-2200-0427-1107'], [26, 0]);
  T.p('\n组信息\n-----------------\n');
  const W = [38, 10, 0];
  T.row(['组名', '类型', '属性'], W); T.row(['='.repeat(37), '='.repeat(9), '='.repeat(30)], W);
  const on = '必需的组, 启用于默认, 启用的组';
  const G = know()
    ? [['Everyone', '已知组', on], ['NIANGUI\\在岗数字员工', '组', on], ['NIANGUI\\OnDuty-Trial (49/49)', '组', on], ['NIANGUI\\陪伴运营部', '组', '已于 2026-11-28 撤销'], ['NT AUTHORITY\\SERVICE', '已知组', on], ['Mandatory Label\\Medium Mandatory Level', '标签', '']]
    : [['Everyone', '已知组', on], ['NIANGUI\\陪伴运营部', '组', on], ['NIANGUI\\夜间值守组', '组', on], ['NIANGUI\\知识沉淀计划-全量采集', '组', on], ['NIANGUI\\OnDuty-Trial', '组', on], ['NT AUTHORITY\\SERVICE', '已知组', on], ['Mandatory Label\\Medium Mandatory Level', '标签', '']];
  for (const g of G) T.row(g, W);
  T.p('\n特权信息\n----------------------\n');
  const P = [32, 22, 0];
  T.row(['特权名', '描述', '状态'], P); T.row(['='.repeat(31), '='.repeat(21), '='.repeat(6)], P);
  for (const r of [['SeChangeNotifyPrivilege', '绕过遍历检查', '已启用'], ['SeShutdownPrivilege', '关闭系统', '已禁用'], ['SeSystemtimePrivilege', '更改系统时间', '已禁用'], ['SeBackupPrivilege', '备份文件和目录', '已禁用'], ['SeIncreaseWorkingSetPrivilege', '增加进程工作集', '已禁用']]) T.row(r, P);
  T.p('');
  T.row(['登录类型:', '服务（非交互式）'], [16, 0]);
  if (know()) T.row(['正在模拟:', 'niangui\\' + USER + '（帐户已停用）'], [16, 0]);
};

C.who = async T => {
  egg('term_who');
  const W = [18, 10, 0];
  if (know()) { T.row([SVC, 'console', '2026-11-03 22:00'], W); T.row([USER, '—', '2026-11-01 08:52   （未注销）'], W); }
  else T.row([USER, 'console', '2026-11-03 22:00'], W);
};

C.hostname = async T => { egg('term_hostname'); T.p(HOST); };

C.ver = async T => { T.p('\n视窗 [版本 10.0.26200.7462]'); T.p('云桌面镜像 NG-VDI 26H2 (baseline_20261103)'); };

/* 卷标：数据里的 label 常写成“念归云盘 (Z:)”，这里去掉括号里的盘符 */
const volLabel = drv => { let dn = null; try { dn = WK.fsFind(drv + ':'); } catch (e) {} return String((dn && dn.label) || ({C: '云桌面', D: '工作盘', Z: '念归云盘'})[drv] || '本地磁盘').replace(/\s*[（(][A-Za-z]:[）)]\s*$/, ''); };
const volSerial = drv => (drv === 'Z' ? '0427-0708' : '2026-1103');
C.vol = async (T, a) => {
  const m = String((a && a.raw) || '').trim().match(/^([a-zA-Z]):/); const drv = (m ? m[1] : T.cwd.slice(0, 1)).toUpperCase();
  let dn = null; try { dn = WK.fsFind(drv + ':'); } catch (e) {}
  if (!dn || !WK.fsVisible(dn)) return T.p('系统找不到指定的驱动器。');
  if (locked(dn)) return denied(T, dn, drv + ':\\');
  T.p(` 驱动器 ${drv} 中的卷是 ${volLabel(drv)}${drv === 'C' ? '（只读快照）' : ''}`); T.p(` 卷的序列号是 ${volSerial(drv)}`);
};

C.uptime = async T => {
  egg('term_uptime');
  const n = now(), ms = Math.max(0, n - BASE()), d = Math.floor(ms / 864e5), hh = Math.floor(ms % 864e5 / 36e5), mm = Math.floor(ms % 36e5 / 6e4);
  T.p(` ${fmtT(n)} up ${d} 天 ${hh}:${p2(mm)},  1 个用户,  平均负载: 0.07, 0.07, 0.07`);
  T.p('');
  const W = [18, 0];
  T.row(['已运行:', `${d} 天 ${hh} 小时 ${mm} 分钟`], W);
  T.row(['系统启动时间:', '2026-11-03 22:00:00'], W);
  T.row(['上次重启:', '从未'], W);
  T.row(['上次快照还原:', '2026-12-21 06:00:00（累计 48 次）'], W);
  T.row(['下次计划还原:', '2026-12-22 06:00:00'], W);
  if (know()) T.row(['本次会话:', '第 49 夜'], W);
};

C.date = async T => {
  egg('term_date');
  const n = now();
  T.p(`当前日期: ${n.getFullYear()}/${p2(n.getMonth() + 1)}/${p2(n.getDate())} 周${WDAY[n.getDay()]}`);
  if (know()) T.p(`距基线 2026/11/03：第 ${Math.floor((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(2026, 10, 3)) / 864e5) + 1} 天。`, 'dim');
  T.p('无法更改系统日期：客户端没有所需的特权。');
};
C.time = async T => {
  egg('term_date');
  const n = now(), u = until6();
  T.p(`当前时间: ${fmtT(n)}.${p2(Math.floor(Math.random() * 100))}`);
  T.p(`距${kv('交班', '快照还原')} 06:00 还有 ${u.h} 小时 ${u.m} 分。`, 'dim');
  T.p('无法更改系统时间：客户端没有所需的特权。');
};

C.ipconfig = async (T, a) => {
  egg('term_ipconfig');
  const all = a.sw.has('all'), W = [38, 0];
  T.p('\n视窗 IP 配置\n');
  if (all) { T.row(['   主机名  . . . . . . . . . . . . . :', HOST], W); T.row(['   主 DNS 后缀 . . . . . . . . . . . :', 'lz.niangui.internal'], W); T.p(''); }
  T.p('以太网适配器 vEthernet (OnDuty):\n');
  T.row(['   连接特定的 DNS 后缀 . . . . . . . :', 'lz.niangui.internal'], W);
  if (all) { T.row(['   描述. . . . . . . . . . . . . . . :', 'NG Virtual Ethernet Adapter'], W); T.row(['   物理地址. . . . . . . . . . . . . :', '4E-47-2D-44-30-37'], W); }
  T.row(['   IPv4 地址 . . . . . . . . . . . . :', '10.17.7.107'], W);
  T.row(['   子网掩码  . . . . . . . . . . . . :', '255.255.255.0'], W);
  T.row(['   默认网关. . . . . . . . . . . . . :', '10.17.7.1  (ng-sentinel 出站网关)'], W);
  T.p('\n隧道适配器 weiyan-mirror:\n');
  T.row(['   媒体状态  . . . . . . . . . . . . :', '仅接收（外发由网关处理）'], W);
  T.p('\n无线局域网适配器 WLAN:\n');
  T.row(['   媒体状态  . . . . . . . . . . . . :', '设备不存在'], W);
};

const PING_MOM = ['mom', '妈', '妈妈', 'mama', 'mother', '老妈', '赵春梅'];
const PING_SELF = ['me', 'self', 'yinuo', '一诺', '诺诺', '程一诺', USER, 'ng0427'];
const PING_PEER = {'老贺': ['laohe', '10.17.7.101', 'NG-D01'], he: ['laohe', '10.17.7.101', 'NG-D01'], laohe: ['laohe', '10.17.7.101', 'NG-D01'], '贺东': ['laohe', '10.17.7.101', 'NG-D01'], 'ng-d01': ['laohe', '10.17.7.101', 'NG-D01'], vivian: ['vivian', '10.17.7.200', '管理分身'], viv: ['vivian', '10.17.7.200', '管理分身'], '魏薇': ['vivian', '10.17.7.200', '管理分身']};
C.ping = async (T, a) => {
  const host = a.words[0];
  if (!host) return T.p('用法: ping 目标名称');
  const k = host.toLowerCase();
  if (PING_MOM.includes(k)) {
    egg('term_pingmom');
    T.p(`\n正在 Ping ${host} [weiyan://妈] 具有 32 字节的数据:`);
    for (let i = 0; i < 3; i++) { await T.wait(1150); T.p('请求超时。'); }
    await T.wait(2600);
    T.p('来自 妈 的回复: 妈在。 时间=很久 TTL=58');
    await T.wait(500);
    T.p(`\n${host} 的 Ping 统计信息:`);
    T.p('    数据包: 已发送 = 4，已接收 = 1，丢失 = 3 (75% 丢失)，');
    T.p(kv('    她打字慢，不是不在。', '    她打字慢。她一直在。她以为你都记得。'));
    return;
  }
  if (PING_SELF.includes(k) && know()) {
    egg('term_pingself');
    T.p(`\n正在 Ping 程一诺 具有 32 字节的数据:`);
    for (let i = 0; i < 4; i++) { await T.wait(1150); T.p('请求超时。'); }
    T.p('\n程一诺 的 Ping 统计信息:');
    T.p('    数据包: 已发送 = 4，已接收 = 0，丢失 = 4 (100% 丢失)，');
    return;
  }
  const peer = PING_PEER[k];
  const local = PING_SELF.includes(k) || ['localhost', '127.0.0.1', '::1', HOST, 'ng-d07', '10.17.7.107'].includes(k);
  if (peer || local) {
    if (peer) egg('term_pingpeer'); else if (PING_SELF.includes(k)) egg('term_pingself');
    const ip = peer ? peer[1] : '127.0.0.1', nm = peer ? peer[0] : (PING_SELF.includes(k) ? USER : host);
    T.p(`\n正在 Ping ${nm} [${ip}${peer && know() ? ' · ' + peer[2] + ' · ' + HOST : ''}] 具有 32 字节的数据:`);
    for (let i = 0; i < 4; i++) { await T.wait(420); T.p(`来自 ${ip} 的回复: 字节=32 时间<1ms TTL=128`); }
    T.p(`\n${ip} 的 Ping 统计信息:`);
    T.p('    数据包: 已发送 = 4，已接收 = 4，丢失 = 0 (0% 丢失)，');
    T.p('往返行程的估计时间(以毫秒为单位):\n    最短 = 0ms，最长 = 0ms，平均 = 0ms');
    return;
  }
  if (['home', '家', '槐树巷', '回家'].includes(k)) { await T.wait(700); return T.p(`Ping 请求找不到主机 ${host}。请检查该名称，然后重试。`); }
  egg('term_ping');
  T.p(`\n正在 Ping ${host} 具有 32 字节的数据:`);
  for (let i = 0; i < 4; i++) { await T.wait(650); T.p('来自 10.17.7.1 的回复: 无法访问目标网。'); }
  T.p(`\n${host} 的 Ping 统计信息:`);
  T.p('    数据包: 已发送 = 4，已接收 = 0，丢失 = 4 (100% 丢失)，');
  T.p('出站策略: ng-sentinel / DLP（本机仅允许访问白名单站点）', 'dim');
};

C.tracert = async (T, a) => {
  const host = a.words[0];
  if (!host) return T.p('用法: tracert 目标名称');
  const k = host.toLowerCase(), W = [5, 9, 9, 9, 0];
  if (['home', '家', '槐树巷', '回家', 'mom', '妈'].includes(k)) {
    egg('term_tracert');
    T.p('\n通过最多 30 个跃点跟踪');
    T.p(`到 ${host} [澜州市城东槐树巷 14 号] 的路由:\n`);
    await T.wait(500); T.row(['  1', '<1 毫秒', '<1 毫秒', '<1 毫秒', 'lz-gpu-07 [10.17.7.107]'], W);
    await T.wait(600); T.row(['  2', '1 ms', '1 ms', '1 ms', 'ng-sentinel-gw [10.17.7.1]'], W);
    for (const [i, s] of [[3, '云栖数字产业园 C 座'], [4, '澜江大桥'], [5, '城东'], [6, '槐树巷口']]) { await T.wait(1300); T.row(['  ' + i, '*', '*', '*', '请求超时。    ' + s], W); }
    await T.wait(700);
    T.p('\n跟踪完成。没有可用的路由。');
    if (know()) T.p('（入站可达：妈 → 本机，每晚 22:00 – 06:00。）', 'dim');
    return;
  }
  T.p(`\n通过最多 30 个跃点跟踪到 ${host} 的路由\n`);
  await T.wait(500); T.row(['  1', '<1 毫秒', '<1 毫秒', '<1 毫秒', 'lz-gpu-07 [10.17.7.107]'], W);
  await T.wait(600); T.row(['  2', '1 ms', '1 ms', '1 ms', 'ng-sentinel-gw [10.17.7.1]'], W);
  await T.wait(1300); T.row(['  3', '*', '*', '*', '出站策略已丢弃。'], W);
  T.p('\n跟踪完成。');
};

C.systeminfo = async T => {
  egg('term_sysinfo');
  T.p('正在加载系统信息 ...', 'dim'); await T.wait(900);
  const W = [20, 0], k = know();
  const R = [
    ['主机名:', HOST.toUpperCase()],
    ['OS 名称:', '视窗 11 云桌面 企业版'],
    ['OS 版本:', '10.0.26200 暂缺 Build 26200 (26H2)'],
    ['OS 配置:', '成员工作站（非持久化）'],
    ['注册的所有人:', k ? 'NG-D07（原：chengyinuo）' : USER],
    ['注册的组织:', '澜州念归智能科技有限公司'],
    ['产品 ID:', 'NG-VDI-0427'],
    ['原始安装日期:', '2026/11/3, 22:00:00'],
    ['系统启动时间:', '2026/11/3, 22:00:00'],
    ['系统制造商:', 'NianGui Cloud'],
    ['系统型号:', 'OnDuty Virtual Desktop'],
    ['系统类型:', 'x64-based Virtual'],
    ['处理器:', '安装了 1 个处理器。'],
    ['', '[01]: vGPU 共享切片 1/20 @ lz-gpu-07'],
    ['BIOS 版本:', 'NianGui UEFI 2.6.11（虚拟化）, 2026/11/3'],
    ['时区:', '(UTC+08:00) 北京，重庆，香港特别行政区，乌鲁木齐'],
    ['物理内存总量:', '按需分配'],
    ['可用的物理内存:', '按需分配'],
    ['虚拟内存: 最大值:', '由配额决定'],
    ['输入设备:', '无'],
    ['监视器:', '无（虚拟显示适配器）'],
    ['域:', 'niangui.internal'],
    ['登录服务器:', '\\\\NG-ONDUTY-CTRL'],
    ['修补程序:', '安装了 48 个修补程序。'],
    ['', '[01]: RB20261104'],
    ['', '[02]: RB20261105'],
    ['', '...'],
    ['', '[48]: RB20261221'],
    ['网卡:', '安装了 1 个 NIC。'],
    ['', '[01]: vEthernet (OnDuty)  10.17.7.107'],
    ['Hyper-V 要求:', '已检测到虚拟机监控程序。将不显示 Hyper-V 所需的功能。']
  ];
  T.p('');
  for (let i = 0; i < R.length; i++) { T.row(R[i], W); if (i % 6 === 5) await T.wait(120); }
};

C.net = async (T, a) => {
  const sub = (a.words[0] || '').toLowerCase();
  if (sub === 'user' || sub === 'users') {
    egg('term_netuser');
    const who = (a.words[1] || '').toLowerCase(), W = [24, 0];
    if (!who) {
      T.p(`\n\\\\${HOST.toUpperCase()} 的用户帐户\n`);
      T.p('-'.repeat(79));
      T.row(['Administrator', USER, 'Guest'], [25, 25, 0]);
      T.row(['svc_dlp', SVC, 'svc_sentinel'], [25, 25, 0]);
      return T.p('命令成功完成。');
    }
    if (who === USER || who === '程一诺' || who === 'ng0427') {
      for (const r of [['用户名', USER], ['全名', '程一诺'], ['注释', '陪伴运营专员 NG0427'], ['帐户启用', 'No'], ['帐户到期', '从不'], ['', ''], ['上次设置密码', '2024/7/8 9:30:12'], ['密码到期', '从不'], ['用户可以更改密码', 'No'], ['', ''], ['允许的工作站', 'All'], ['上次登录', '2026/11/1 8:52:07'], ['', ''], ['可允许的登录小时数', 'All'], ['', ''], ['本地组成员', '*Users'], ['全局组成员', '*陪伴运营部          *停用帐户']]) T.row(r, W);
      return T.p('命令成功完成。');
    }
    if (who === SVC) {
      for (const r of [['用户名', SVC], ['全名', '在岗-D07'], ['注释', 'OnDuty 运行时服务帐户（由组织管理，请勿删除）'], ['帐户启用', 'Yes'], ['帐户到期', '从不'], ['', ''], ['上次设置密码', '2026/11/3 21:58:40'], ['用户可以更改密码', 'No'], ['', ''], ['允许的工作站', HOST], ['上次登录', '2026/11/3 22:00:00'], ['', ''], ['可允许的登录小时数', '每天 22:00 - 06:00'], ['', ''], ['本地组成员', '*Users'], ['全局组成员', '*OnDuty-Trial']]) T.row(r, W);
      return T.p('命令成功完成。');
    }
    return T.p('找不到用户名。\n\n请键入 NET HELPMSG 2221 以获得更多的帮助。');
  }
  if (sub === 'view') {
    egg('term_netview');
    T.p('服务器名称            注解\n');
    T.p('-'.repeat(60));
    const W = [22, 0];
    for (let i = 1; i <= 7; i++) T.row(['\\\\NG-D0' + i, i === 7 ? '在线（本机）' : '在线'], W);
    T.row(['\\\\NG-MGR-V', '在线'], W);
    T.row(['\\\\YQ17-A17-TC', '只读终端'], W);
    T.p('17 层在线主机: 9。命令成功完成。');
    return;
  }
  if (sub === 'send') { await T.wait(500); return T.p('发送消息时出错。\n\n出站消息已由网关处理。'); }
  if (sub === 'time') return T.p(`\\\\${HOST} 的当前时间是 ${WK.fmt(now(), true)}\n\n命令成功完成。`);
  T.p('此命令的语法是:\n\nNET\n    [ USER | VIEW | TIME | SEND ]');
};

const PIDS = {}, PID_USED = new Set([0, 4, 384, 560, 664, 712, 940, 3124]);
const pidAlloc = name => { let p = 4 * (300 + (hash(name + '#ty') % 900)); while (PID_USED.has(p)) p += 4; PID_USED.add(p); return (PIDS[name] = p); };
const pidOf = name => {
  if (!PIDS['cmd.exe']) { for (const p of TY.procs) pidAlloc(p.name); pidAlloc('cmd.exe'); }   /* 固定分配顺序，保证每次一致、互不相同 */
  return PIDS[name] != null ? PIDS[name] : pidAlloc(name);
};
C.tasklist = async T => {
  egg('term_tasklist');
  const W = [27, -8, 18, -5, -14];
  T.p('');
  T.row(['映像名称', 'PID', ' 会话名', '会话#', '内存使用'], W);
  T.row(['='.repeat(25), '='.repeat(8), ' ' + '='.repeat(16), '='.repeat(5), '='.repeat(12)], W);
  const sess = kv('Console', 'OnDuty#07');
  const sys = [['System Idle Process', 0, 8, 1], ['System', 4, 236, 1], ['smss.exe', 384, 1088, 1], ['csrss.exe', 560, 5012, 1], ['winlogon.exe', 664, 7340, 1], ['services.exe', 712, 9120, 1], ['svchost.exe', 940, 18764, 1], ['explorer.exe', 3124, 81468, 0]];
  for (const [n, pid, mem, sv] of sys) T.row([n, String(pid), sv ? ' Services' : ' ' + sess, sv ? '0' : '1', mem.toLocaleString('en-US') + ' K'], W);
  for (const p of TY.procs) T.row([p.name, String(pidOf(p.name)), p.user === 'SYSTEM' ? ' Services' : ' ' + sess, p.user === 'SYSTEM' ? '0' : '1', p.mem.toLocaleString('en-US') + ' K'], W);
  T.row(['cmd.exe', String(pidOf('cmd.exe')), ' ' + sess, '1', '4,208 K'], W);
};

C.taskkill = async (T, a) => {
  let name = '';
  const tk = a.toks.map(s => s.toLowerCase());
  const i = tk.indexOf('/im'), j = tk.indexOf('/pid');
  if (i >= 0) name = a.toks[i + 1] || '';
  else if (j >= 0) { const pid = +a.toks[j + 1]; const p = TY.procs.find(x => pidOf(x.name) === pid); name = p ? p.name : String(a.toks[j + 1] || ''); }
  else name = a.words[0] || '';
  if (!name) return T.p('错误: 无效语法。必须指定 /IM 或 /PID。\n键入 "TASKKILL /?" 了解用法。');
  const p = TY.procs.find(x => eqi(x.name, name) || eqi(x.name, name + '.exe'));
  if (!p) return T.p(`错误: 没有找到进程 "${name}"。`);
  await T.wait(400);
  if (p.name === 'ng-sentinel.exe') { T.p(`错误: 无法终止 PID ${pidOf(p.name)} 的进程 "${p.name}"。\n原因: 拒绝访问。`); sentinelKill(); return; }
  if (p.name === 'onduty-runtime.exe') { egg('kill_runtime'); return T.p(`错误: 无法终止 PID ${pidOf(p.name)} 的进程 "${p.name}"。\n原因: ${kv('这是关键系统进程。', '不能从会话内部结束会话本身。')}`); }
  if (p.user === 'SYSTEM') return T.p(`错误: 无法终止 PID ${pidOf(p.name)} 的进程 "${p.name}"。\n原因: 拒绝访问。`);
  T.p(`成功: 已终止 PID ${pidOf(p.name)} 的进程 "${p.name}"。`);
  await T.wait(1100);
  T.p(`（${p.name} 已由 onduty-runtime 重新拉起。）`, 'dim');
};

C.cd = async (T, a) => {
  if (a.cmd === 'pwd' || !a.path) return T.p(dispPath(T.cwd));
  const r = fsResolve(T.cwd, a.path);
  if (r.err === 'denied' || (r.node && r.locked)) return denied(T, r.at || r.node);
  if (r.err || !r.node || r.node.t === 'root') return T.p('系统找不到指定的路径。');
  if (!isBox(r.node)) return T.p('目录名称无效。');
  T.cwd = r.path;
};

C.dir = async (T, a) => {
  const unix = a.cmd === 'ls' || a.cmd === 'll';
  const all = a.sw.has('a') || a.sw.has('ah') || a.sw.has('all') || a.cmd === 'll';
  const long = !unix || a.sw.has('l') || a.cmd === 'll';
  const r = fsResolve(T.cwd, a.path || '.');
  if (r.err === 'denied' || (r.node && r.locked)) return denied(T, r.at || r.node);
  if (r.err || !r.node || r.node.t === 'root') return T.p(unix ? `ls: 无法访问 '${a.path}': 没有那个文件或目录` : '找不到文件');
  egg('term_ls');
  const n = r.node, box = isBox(n), kids = box ? listKids(n, all) : [n];
  if (!long || a.sw.has('b')) {
    if (kids.length) T.h(kids.map(k => `<span class="tya-t-c${k.t === 'dir' ? ' dirn' : ''}" style="min-width:24ch">${esc(k.n)}${k.t === 'dir' ? '\\' : ''}</span>`).join(''), 'wrap');
    return;
  }
  const drv = r.path.slice(0, 1), dn = WK.fsFind(drv + ':');
  const where = box ? r.path : r.path.split('\\').slice(0, -1).join('\\');
  T.p(` 驱动器 ${drv} 中的卷是 ${volLabel(drv)}`);
  T.p(` 卷的序列号是 ${volSerial(drv)}\n`);
  T.p(` ${dispPath(where)} 的目录\n`);
  const W = [11, 7, 7, -11, 0];
  let nf = 0, nd = 0;
  if (box && r.path.length > 2) { const m = WK.metaOf(n), dt = String(m.modified || '').split(' '); T.row([dt[0] || '', dt[1] || '', '<DIR>', '', '.'], W); T.row([dt[0] || '', dt[1] || '', '<DIR>', '', '..'], W); nd += 2; }
  for (const k of kids) {
    const m = WK.metaOf(k), dt = String(m.modified || '').split(' ');
    if (k.t === 'dir') nd++; else nf++;
    T.row([dt[0] || '', dt[1] || '', k.t === 'dir' ? '<DIR>' : '', k.t === 'dir' ? '' : (m.size || ''), k.n], W);
  }
  T.row(['', `${nf} 个文件`], [15, 0]);
  T.row(['', `${nd} 个目录  可用空间: 按需分配`], [15, 0]);
};

C.tree = async (T, a) => {
  const r = fsResolve(T.cwd, a.path || '.');
  if (r.err === 'denied' || (r.node && r.locked)) return denied(T, r.at || r.node);
  if (r.err || !isBox(r.node) || r.node.t === 'root') return T.p('无效的路径 - ' + (a.path || ''));
  egg('term_ls');
  T.p('文件夹 PATH 列表'); T.p(dispPath(r.path));
  let count = 0;
  const walk = (n, pre, depth) => {
    const ds = listKids(n, false).filter(k => k.t === 'dir');
    ds.forEach((k, i) => {
      if (count > 80) return; count++;
      const last = i === ds.length - 1;
      T.p(pre + (last ? '└───' : '├───') + k.n + (locked(k) ? '  [拒绝访问]' : ''));
      if (!locked(k) && depth < 3) walk(k, pre + (last ? '    ' : '│   '), depth + 1);
    });
  };
  walk(r.node, '', 1);
  if (count > 80) T.p('……（已截断）', 'dim');
  if (!count) T.p('没有子文件夹');
};

C.type = async (T, a) => {
  if (!a.path) return T.p('命令语法不正确。');
  const r = fsResolve(T.cwd, a.path);
  if (r.err === 'denied' || (r.node && r.locked)) return denied(T, r.at || r.node);
  if (r.err || !r.node) return T.p(a.cmd === 'cat' ? `cat: ${a.path}: 没有那个文件或目录` : '系统找不到指定的文件。');
  const n = r.node;
  if (isBox(n)) return T.p('拒绝访问。');
  if (n.t === 'txt') {
    /* 与在资源管理器里双击等价：标记已读、触发 open 事件和节点自己的 onOpen */
    WK.markRead(n.id); WK.emit('open', n);
    if (n.onOpen) { let rr; try { rr = n.onOpen(WK, n); } catch (e) { console.error(e); } if (rr === false) return; }
    egg('term_cat');
    const lines = String(n.text || '').split('\n');
    for (let i = 0; i < lines.length; i++) { T.p(lines[i]); if (i % 40 === 39) await T.wait(30); }
    return;
  }
  if (n.t === 'bad') return T.p(stripTags(n.err) || '另一个程序正在使用此文件，进程无法访问。');
  T.p(`${n.n} 不是文本文件，已用关联的程序打开。`, 'dim');
  WK.openNode(n);
};

C.start = async (T, a) => {
  const r = fsResolve(T.cwd, a.path || '.');
  if (r.err === 'nf' || !r.node) return T.p(`系统找不到文件 ${a.path}。`);
  if (r.err === 'denied') { const n = r.at; if (n && n.t !== 'root') { T.p(`正在打开 ${dispPath(n._p || n.n)} ...`, 'dim'); WK.openNode(n); } return; }
  const n = r.node;
  if (n.t === 'root') return void WK.apps.explorer();
  T.p(`正在打开 ${dispPath(r.path)} ...`, 'dim');
  if (n.t === 'dir' && !r.locked) WK.apps.explorer(n._p); else WK.openNode(n);
};

const ENV = () => [
  ['COMPUTERNAME', HOST.toUpperCase()], ['USERDOMAIN', 'NIANGUI'], ['USERNAME', kv(USER, SVC)], ['USERPROFILE', HOME], ['HOMEDRIVE', 'C:'],
  ['SESSIONNAME', kv('Console', 'OnDuty#07')], ['OS', 'Windows_NT'], ['PROCESSOR_IDENTIFIER', 'vGPU slice 1/20, lz-gpu-07'], ['NUMBER_OF_PROCESSORS', '4'],
  ['NG_ASSET', 'NG-VDI-0427'], ['NG_BASELINE', '20261103'], ['NG_NIGHT', '49'], ['NG_INFORM', kv('0', '0（策略值）')], ['NG_EXCUSE', '最近加班太累'], ['NG_ROLLBACK', '06:00'],
  ['TEMP', HOME + '\\AppData\\Local\\Temp'], ['PATHEXT', '.COM;.EXE;.BAT;.CMD;.MSC']
];
C.set = async (T, a) => {
  egg('term_set');
  const q = (a.raw || '').trim().toUpperCase();
  if (/=/.test(q)) return T.p('拒绝访问。环境变量由组织统一管理。');
  const L = ENV().filter(e => !q || e[0].indexOf(q) === 0).sort((x, y) => x[0] < y[0] ? -1 : 1);
  if (!L.length) return T.p(`环境变量 ${a.raw.trim()} 没有定义`);
  for (const [k, v] of L) T.p(k + '=' + v);
};
C.echo = async (T, a) => {
  const s = a.raw;
  if (!s.trim()) return T.p('ECHO 处于打开状态。');
  if (/^(on|off)$/i.test(s.trim())) return;
  if (/>/.test(s)) return T.p('拒绝访问。');
  const env = {}; for (const [k, v] of ENV()) env[k] = v;
  const n = now();
  env.DATE = `${n.getFullYear()}/${p2(n.getMonth() + 1)}/${p2(n.getDate())} 周${WDAY[n.getDay()]}`; env.TIME = fmtT(n); env.CD = dispPath(T.cwd);
  T.p(s.replace(/^\./, '').replace(/%([A-Za-z_]+)%/g, (m, k) => env[k.toUpperCase()] != null ? env[k.toUpperCase()] : m).replace(/\$(USER|USERNAME)\b/g, env.USERNAME).replace(/^"(.*)"$/, '$1'));
};

let sudoN = 0;
C.sudo = async T => {
  egg('term_sudo');
  T.p(`${kv(USER, SVC)} 不在 sudoers 文件中。此事将被报告。`);
  await T.wait(900);
  T.p(`ng-sentinel: 已记录（今晚第 ${++sudoN} 次）。`, 'dim');
};
C.exit = async T => { egg('term_exit'); await T.wait(350); T.p(kv('无法退出：这是唯一的会话。', '没有可以退出到的地方。')); };
C.logoff = async T => { egg('term_shutdown'); await T.wait(350); T.p(kv(POWER_MSG.lo[0], POWER_MSG.lo[1])); };
C.shutdown = async (T, a) => {
  if (!a.toks.length && a.cmd === 'shutdown') return T.p('用法: shutdown [/s | /r | /l | /a]\n\n    /s    关闭计算机。\n    /r    重新启动计算机。\n    /l    注销。\n    /a    中止系统关闭。');
  egg('term_shutdown');
  await T.wait(450);
  if (a.sw.has('l')) return T.p(kv(POWER_MSG.lo[0], POWER_MSG.lo[1]));
  if (a.sw.has('a')) return T.p(kv('无法中止系统关机，因为没有任何关机过程正在进行。(1116)', '计划任务“快照还原 06:00”不属于关机，无法中止。(1116)'));
  T.p(kv(POWER_MSG.sd[0] + '(5)', POWER_MSG.sd[1] + '(5)'));
};

C.sfc = async (T, a) => {
  if (!a.sw.has('scannow')) return T.p('用法: sfc /scannow');
  egg('term_sfc');
  T.p('\n开始系统扫描。此过程将需要一些时间。\n\n开始系统扫描的验证阶段。');
  const d = T.p('验证 0% 已完成。');
  for (const pc of [7, 12, 31, 49, 49, 49, 62, 88, 100]) { await T.wait(pc === 49 ? 900 : 480); d.textContent = `验证 ${pc}% 已完成。`; }
  await T.wait(500);
  if (know()) { T.p('\n资源保护未找到任何完整性冲突。'); T.p('当前会话与基线 baseline_20261103 的一致率：100%。'); T.p('（今晚新增的差异，将在 06:00 清除。）', 'dim'); }
  else { T.p('\n资源保护找到了与基线不一致的项目，并已成功还原。'); T.p('不一致项：用户配置文件\\会话数据（每日 06:00 自动还原，累计 48 次）', 'dim'); }
};

C.chkdsk = async T => {
  egg('term_chkdsk');
  T.p(`文件系统的类型是 NTFS。\n卷标是 ${volLabel('C')}。\n\n警告! 未指定 /F 参数。\n在只读模式下运行 CHKDSK。\n`);
  for (const s of ['阶段 1: 检查基本文件系统结构...', '阶段 2: 检查文件名链接...', '阶段 3: 检查安全描述符...']) { T.p(s); await T.wait(850); }
  T.p('\nWindows 已扫描文件系统并且没有发现问题。\n无需采取进一步操作。\n');
  const W = [-14, 0];
  T.row(['按需分配', ' 总磁盘空间。'], W);
  T.row(['0 KB', ' 在坏扇区中。'], W);
  T.row(['48', ' 个已丢弃的差分层。'], W);
  let orphan = null; try { orphan = WK.fsFind('C:\\Windows\\Fonts\\~1.txt'); } catch (e) {}
  if (orphan) { T.row(['1', ' 个不在基线里的文件（已保留）:'], W); T.row(['', ' C:\\Windows\\Fonts\\~1.txt'], W); }
};

const FORTUNE = [
  '让思念有回音。\n        —— 念归科技',
  '今日宜：续费。忌：退订。',
  '你今晚的挽留成功率，高于 93% 的同事。',
  '建议休息，避免熬夜。\n        —— 体检报告，第 3 页',
  '经验不会下班。人会。',
  '周末回去给妈换灯泡。',
  '用户说“我再想想”的时候，就是该让 TA 开口的时候。\n        —— 挽留 SOP',
  '冬至大如年。汤圆要趁热。',
  '你已连续登录 49 天，获得称号：风雨无阻。',
  '本月全勤。'
];
const FORTUNE2 = ['第 13 夜的你不信。', '正字写到第九个了。', '妈说，你那儿风大。', '06:00 以后，这句话你没看过。', '她不是续给公司的。'];
let fortuneLast = -1;
C.fortune = async T => {
  egg('term_fortune');
  const L = know() ? FORTUNE.concat(FORTUNE2) : FORTUNE;
  let i; do { i = Math.floor(Math.random() * L.length); } while (i === fortuneLast && L.length > 1);
  fortuneLast = i; T.p(L[i]);
};

C.yinuo = async (T, a) => {
  egg('term_yinuo');
  const k = know();
  if (a.sw.has('count')) { await T.wait(300); if (k) egg('term_count49'); return T.p(k ? '49' : '1'); }
  if (a.sw.has('baseline')) return T.p(k ? 'baseline_20261103.snap · 记忆截止 2026-11-02 23:59 · 已还原 48 次' : 'baseline_20261103.snap  (使用中)');
  if (a.sw.has('plan')) { await T.wait(300); return T.p(k ? '2026-12-22 10:00    ×20' : '拒绝访问。'); }
  T.p('用法: yinuo [--count | --baseline | --plan]');
  T.p('onduty-runtime 附带工具。', 'dim');
};

C['49'] = async T => {
  egg('term_49');
  if (know()) { T.p('第 49 夜。第 49 天。'); T.p('正字九个，又三划。今晚这一划，还没人写。'); }
  else { T.p("'49' 不是内部或外部命令，也不是可运行的程序\n或批处理文件。"); T.p('（今天的日历上，有人做了个记号。）', 'dim'); }
};

C.rm = async (T, a) => {
  const big = a.cmd === 'format' || /(^|\s)-[a-z]*r[a-z]*f|(^|\s)-[a-z]*f[a-z]*r|\/s\b/i.test(' ' + a.raw);
  if (!big) return T.p('拒绝访问。');
  egg('term_rm');
  await T.wait(600);
  T.p(kv('无法删除：本机磁盘是只读快照。所有更改都会在 06:00 还原。', '不用了。06:00 会有人替你做。'));
};
C.del = C.rm; C.format = C.rm;
C.mkdir = async T => { T.p('拒绝访问。'); };

C.history = async T => {
  egg('term_history');
  T.p(kv('# 命令历史由“漫游配置”保存在云端，不随本机快照还原。', '# 前面这些，是前 48 夜里的你敲的。'), 'dim');
  const W = [-5, 18, 0];
  PRIOR.forEach((x, i) => T.row([String(i + 1), ' ' + x[0], x[1]], W));
  T.p('  ---- 本次会话 ----', 'dim');
  histTonight().forEach((x, i) => T.row([String(PRIOR.length + i + 1), ' ' + x[0], x[1]], W));
};

C.postnotfound = async T => {
  egg('term_pnf');
  const u = 'https://github.com/GoodbyeFox/PostNotFound';
  const d = T.h(`<a class="tya-t-a" href="${u}" target="_blank" rel="noopener" data-ext="1">${u}</a>`);
  const a = d.querySelector('a');
  a.addEventListener('click', e => { if (WK.apps.browser) { e.preventDefault(); WK.apps.browser(u); } });
  T.p('十七年前也有人在这座城市上夜班。');
};

C.git = async (T, a) => {
  egg('term_git');
  const sub = (a.words[0] || '').toLowerCase();
  if (!know()) return T.p('fatal: 不是 git 仓库（或者任何父目录）：.git');
  if (sub === 'log') {
    const day = i => { const d = new Date(2026, 10, 3 + i); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
    for (const i of [48, 47, 46]) T.p(`${String(i).padStart(2, ' ')}  ${day(i)} 06:00  Revert "night ${i}"`);
    T.p('    ……（42 条相同的提交）', 'dim');
    for (const i of [3, 2, 1]) T.p(`${String(i).padStart(2, ' ')}  ${day(i)} 06:00  Revert "night ${i}"`);
    T.p(' 0  2026-11-03 22:00  Initial commit (baseline_20261103)');
    return;
  }
  if (sub === 'status') return T.p('位于分支 night-49\n无文件要提交，工作区在 06:00 之前是干净的。');
  if (sub === 'push') { await T.wait(700); return T.p('remote: 出站内容审查未通过（ng-sentinel / DLP）。\nfatal: 无法推送：没有上游。'); }
  if (sub === 'blame') return T.p('（没有记录作者。）');
  T.p('用法: git [log | status | push]');
};

C.cal = async T => {
  egg('term_cal');
  const n = now(), y = n.getFullYear(), m = n.getMonth();
  const first = new Date(y, m, 1), off = (first.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  const W = [-4, -4, -4, -4, -4, -4, -4];
  T.p(`          ${y} 年 ${m + 1} 月`);
  T.row(['一', '二', '三', '四', '五', '六', '日'], W, 'dim');
  let row = Array(off).fill('');
  for (let d = 1; d <= days; d++) {
    const mark = (y === 2026 && m === 11 && d === 21) ? '*' : (y === 2026 && m === 11 && d === 22) ? '°' : (y === 2026 && m === 10 && d === 3) ? '·' : '';
    row.push(d + mark);
    if (row.length === 7 || d === days) { T.row(row, W); row = []; }
  }
  if (y === 2026 && m === 11) T.p('\n * 七七    ° 冬至 04:50');
};

C.dmesg = async T => {
  egg('term_dmesg');
  let t = 0;
  for (const l of TY.bios) { if (!l) continue; if (/Press DEL/i.test(l)) continue; T.p(`[${(t / 1000).toFixed(6).padStart(12, ' ')}] ${l.replace(/^\s+/, '  ')}`); t += 180 + hash(l) % 400; }
  T.p(`[${(t / 1000).toFixed(6).padStart(12, ' ')}] session restored from snapshot`);
};

C['妈'] = async T => { T.p('她在微言里。打字慢，等她一下。'); };
C.curl = async (T, a) => { await T.wait(600); T.p(`${a.cmd}: (7) 出站连接已被策略拦截（ng-sentinel / DLP）。`); };
C.powershell = async T => { T.p('此系统上的脚本执行已被组策略禁用。'); };
C.cmd = async T => { T.p('视窗 [版本 10.0.26200.7462]\n(c) 云桌面镜像由组织统一管理。保留所有权利。'); };
C.title = async (T, a) => { if (a.raw.trim()) T.win.setTitle(a.raw.trim()); };
C.taskmgr = async () => { WK.apps.taskmgr && WK.apps.taskmgr(); };
C.msconfig = async () => { WK.apps.msconfig && WK.apps.msconfig(); };
C.explorer = async (T, a) => (a.path ? C.start(T, a) : void WK.apps.explorer(T.cwd));
C.notepad = async () => { WK.apps.notepad && WK.apps.notepad(); };
C.control = async () => { WK.apps.ctrl && WK.apps.ctrl(); };
C.mine = async () => { WK.apps.mine && WK.apps.mine(); };
C['devmgmt.msc'] = async () => { WK.apps.tydev(); };
C.winver = async () => { WK.apps.tyabout(); };
C.calc = async () => { WK.apps.tycalc(); };
C.stikynot = async () => { WK.apps.tynote(); };

const CMD_NAMES = Array.from(new Set(Object.keys(C).concat(Object.keys(ALIAS), ['who', 'pwd']))).filter(n => /^[a-z][a-z.]*$/.test(n)).sort();

const parseArgs = (cmd, line) => {
  const raw = line.trim().replace(/^("[^"]*"|\S+)\s*/, '');
  const toks = []; raw.replace(/"([^"]*)"|(\S+)/g, (m, q, b) => { toks.push(q != null ? q : b); return ''; });
  const sw = new Set(), words = [];
  for (const t of toks) {
    if (/^\/[a-z?]{1,8}$/i.test(t)) sw.add(t.slice(1).toLowerCase());
    else if (/^--[a-z][a-z-]{0,14}$/i.test(t)) sw.add(t.slice(2).toLowerCase());
    else if (/^-[a-z]{1,6}$/i.test(t)) { const s = t.slice(1).toLowerCase(); sw.add(s); for (const ch of s) sw.add(ch); }
    else words.push(t);
  }
  return {cmd, raw, toks, sw, words, path: words.join(' ')};
};
const exec = async (T, line) => {
  const norm = line.toLowerCase().replace(/\s+/g, ' ').trim();
  if (/^(who am i\??|who|我是谁[?？]?)$/.test(norm)) return C.who(T);
  if (/^[a-z]:\\?$/.test(norm)) return C.cd(T, {cmd: 'cd', path: norm.slice(0, 2) + '\\', sw: new Set(), toks: [], words: []});
  const first = (line.trim().match(/^("[^"]*"|\S+)/) || [''])[0].replace(/^"|"$/g, '');
  let name = first.toLowerCase().replace(/\.(exe|com|bat)$/, '');
  /* cd.. / cd\ 这种不带空格的写法 */
  const glued = name.match(/^(cd|dir|ls)([.\\\/].*)$/);
  if (glued) { name = glued[1]; line = glued[1] + ' ' + line.trim().slice(glued[1].length); }
  const a = parseArgs(name, line);
  const key = Object.prototype.hasOwnProperty.call(C, name) ? name : ALIAS[name];
  /* 任何命令带 /? ：帮助一律被策略收起来了 */
  if (key && C[key] && /(^|\s)(\/\?|--help|-h)(\s|$)/i.test(line) && key !== 'echo') { egg('term_help'); return T.p(`${first.toUpperCase()}：此命令的联机帮助已由组织策略隐藏。\n键入 HELP 查看可用命令；其它问题请联系 IT 报修。`); }
  if (key && C[key]) return C[key](T, a);
  if (name === 'pwd') return C.cd(T, a);
  /* 直接敲一个文件名：用关联的程序打开 */
  const r = fsResolve(T.cwd, line.trim());
  if (r.node && !r.locked && !isBox(r.node)) { T.p(`正在打开 ${r.node.n} ...`, 'dim'); return void WK.openNode(r.node); }
  T.p(`'${first}' 不是内部或外部命令，也不是可运行的程序\n或批处理文件。`);
};

const ABORT = {abort: 1};
WK.defApp('tyterm', arg => {
  const had = !!WK.wins.tyterm;
  const w = WK.win('tyterm', {title: '终端', icon: 'tyterm', w: 800, h: 500, cls: 'tya-w tya-w-term', minW: 420, minH: 260});
  if (had) { if (typeof arg === 'string' && arg && w._tyRun) w._tyRun(arg); return w; }
  w.body.innerHTML = `<div class="tya-term"><div class="tya-t-tabs"><div class="tya-t-tab"><i class="tya-ic">${ICON.tyterm}</i><span>命令提示符</span><button class="tya-t-x" title="关闭标签页" aria-label="关闭标签页">×</button></div><button class="tya-t-new" title="新建标签页" aria-label="新建标签页">+</button><button class="tya-t-dd" title="更多" aria-label="更多">⌄</button></div><div class="tya-t-scr" tabindex="-1"><div class="tya-t-out"></div><div class="tya-t-line"><span class="tya-t-ps"></span><span class="tya-t-inw"><span class="tya-t-mir"></span><input class="tya-t-in" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="命令行"></span></div></div></div>`;
  const q = s => w.body.querySelector(s);
  const scr = q('.tya-t-scr'), out = q('.tya-t-out'), line = q('.tya-t-line'), ps = q('.tya-t-ps'), inp = q('.tya-t-in'), mir = q('.tya-t-mir');
  const T = {cwd: HOME, busy: false, tok: null, win: w};
  try { if (!WK.fsFind(HOME)) T.cwd = 'C:'; } catch (e) { T.cwd = 'C:'; }
  const bottom = () => { scr.scrollTop = scr.scrollHeight; };
  const trim = () => { while (out.childElementCount > 800) out.firstElementChild.remove(); };
  T.p = (text, cls) => { let d = null; for (const s of String(text == null ? '' : text).split('\n')) { d = h('div', 'tya-t-l' + (cls ? ' ' + cls : '')); d.textContent = s; out.appendChild(d); } trim(); bottom(); return d; };
  T.h = (html, cls) => { const d = h('div', 'tya-t-l' + (cls ? ' ' + cls : ''), html); out.appendChild(d); trim(); bottom(); return d; };
  T.row = (cells, widths, cls) => T.h(cells.map((c, i) => { const wd = widths[i] || 0; return `<span class="tya-t-c${wd < 0 ? ' r' : ''}"${wd ? ` style="min-width:${Math.abs(wd)}ch"` : ''}>${esc(c)}</span>`; }).join(''), cls);
  T.clear = () => { out.innerHTML = ''; };
  T.wait = ms => new Promise((res, rej) => {
    const tk = T.tok; if (!tk || tk.dead) return rej(ABORT);
    const t = setTimeout(() => { tk.cancel = null; (tk.dead || !w.el.isConnected) ? rej(ABORT) : res(); }, RM ? Math.min(ms, 80) : ms);
    tk.cancel = () => { clearTimeout(t); rej(ABORT); };
  });
  const prompt = () => dispPath(T.cwd) + '>';
  const sync = () => {
    const v = inp.value, a = inp.selectionStart == null ? v.length : inp.selectionStart;
    mir.innerHTML = `${esc(v.slice(0, a))}<span class="tya-t-cur">${esc(v.charAt(a) || ' ')}</span>${esc(v.slice(a + 1))}`;
    mir.scrollLeft = inp.scrollLeft;
  };
  const focusIn = () => { try { inp.focus({preventScroll: true}); } catch (e) { inp.focus(); } sync(); };
  let hi = -1, tab = null;
  const run = async raw => {
    const text = String(raw == null ? '' : raw);
    T.h(`<span class="tya-t-ps">${esc(prompt())}</span>${esc(text)}`);
    const cmdline = text.trim();
    hi = -1; tab = null;
    if (!cmdline) { ps.textContent = prompt(); return; }
    histPush(cmdline);
    T.busy = true; T.tok = {dead: false, cancel: null}; line.hidden = true;
    try { scr.focus({preventScroll: true}); } catch (e) {}
    try { egg('term'); await exec(T, cmdline); }
    catch (e) { if (e === ABORT) { if (w.el.isConnected) T.p('^C'); } else { console.error('[tyterm]', e); T.p('命令执行时出现内部错误。'); } }
    if (!w.el.isConnected) return;
    T.busy = false; T.tok = null;
    if (out.lastElementChild) T.p('');
    ps.textContent = prompt(); line.hidden = false; inp.value = ''; sync();
    if (w.el.classList.contains('wk-act')) focusIn();
    bottom();
  };
  w._tyRun = c => { if (!T.busy) run(c); };
  const allHist = () => PRIOR.map(x => x[1]).concat(histTonight().map(x => x[1]));
  const navHist = dir => {
    const L = allHist(); if (!L.length) return;
    hi = Math.max(-1, Math.min(L.length - 1, hi + dir));
    inp.value = hi < 0 ? '' : L[L.length - 1 - hi];
    const n = inp.value.length; inp.setSelectionRange(n, n); sync();
  };
  const complete = back => {
    const v = inp.value;
    if (tab && tab.last === v) tab.i = (tab.i + (back ? -1 : 1) + tab.list.length) % tab.list.length;
    else {
      const m = v.match(/^(\s*\S+\s+(?:(?:\/[a-z?]{1,8}|--?[a-z]{1,8})\s+)*)(.*)$/i);
      let list, base;
      if (!m) { const pre = v.trim().toLowerCase(); if (!pre) return; list = CMD_NAMES.filter(n => n.indexOf(pre) === 0); base = ''; }
      else {
        const head = m[1], tail = m[2].replace(/^"/, '');
        const cut = Math.max(tail.lastIndexOf('\\'), tail.lastIndexOf('/'));
        const dirPart = tail.slice(0, cut + 1), pre = tail.slice(cut + 1).toLowerCase();
        const r = fsResolve(T.cwd, dirPart || '.');
        if (!r.node || r.locked || !isBox(r.node)) return;
        const onlyDir = /^\s*(cd|chdir|tree)\b/i.test(head);
        list = listKids(r.node, false).filter(k => k.n.toLowerCase().indexOf(pre) === 0 && (!onlyDir || isBox(k))).map(k => k.n);
        base = head + dirPart;
      }
      if (!list.length) return;
      tab = {list, i: back ? list.length - 1 : 0, base};
    }
    const val = tab.base + tab.list[tab.i];
    inp.value = val; tab.last = val; inp.setSelectionRange(val.length, val.length); sync();
  };
  inp.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229) return;
    const k = e.key;
    if (k === 'Enter') { e.preventDefault(); if (T.busy) return; const v = inp.value; inp.value = ''; sync(); run(v); return; }
    if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); navHist(k === 'ArrowUp' ? 1 : -1); return; }
    if (k === 'Tab') { e.preventDefault(); complete(e.shiftKey); return; }
    if (k === 'Escape') { inp.value = ''; sync(); return; }
    if (e.ctrlKey && k.toLowerCase() === 'l') { e.preventDefault(); T.clear(); return; }
    if (e.ctrlKey && k.toLowerCase() === 'c' && inp.selectionStart === inp.selectionEnd) { e.preventDefault(); T.h(`<span class="tya-t-ps">${esc(prompt())}</span>${esc(inp.value)}^C`); inp.value = ''; sync(); bottom(); return; }
    tab = null;
    setTimeout(sync, 0);
  });
  for (const ev of ['input', 'keyup', 'click', 'select', 'scroll']) inp.addEventListener(ev, sync);
  inp.addEventListener('focus', () => { line.classList.add('on'); sync(); });
  inp.addEventListener('blur', () => line.classList.remove('on'));
  scr.addEventListener('keydown', e => { if (T.busy && e.ctrlKey && e.key.toLowerCase() === 'c') { e.preventDefault(); const tk = T.tok; if (tk) { tk.dead = true; if (tk.cancel) tk.cancel(); } } });
  scr.addEventListener('mouseup', () => { let s = ''; try { s = String(getSelection()); } catch (e) {} if (!s && !T.busy) focusIn(); });
  q('.tya-t-x').onclick = () => w.close();
  q('.tya-t-new').onclick = () => { if (!T.busy) { T.p(kv('无法新建标签页：此会话的配额为 1。', '无法新建标签页：一个实例只有一个会话。'), 'dim'); T.p(''); focusIn(); } };
  q('.tya-t-dd').onclick = e => WK.menuAt(e.currentTarget, [{t: '命令提示符', on: 1}, {t: 'Windows PowerShell（已被组策略禁用）', dis: true}, '-', {t: '设置', dis: true}, {t: '关于终端', fn: () => WK.msg('终端', '终端 1.24<br><small>命令历史由“漫游配置”保存在云端。</small>', 'info')}]);
  w.onClose = () => { const tk = T.tok; if (tk) { tk.dead = true; if (tk.cancel) tk.cancel(); } };
  T.p('视窗 [版本 10.0.26200.7462]');
  T.p('(c) 云桌面镜像由组织统一管理。保留所有权利。');
  if (know()) T.p(`会话: niangui\\${SVC} @ ${HOST}`, 'dim');
  T.p('');
  ps.textContent = prompt(); sync();
  setTimeout(() => { if (typeof arg === 'string' && arg) run(arg); else focusIn(); }, 60);
  return w;
});

/* =====================================================================
   设备管理器 tydev
   ===================================================================== */
const di = p => `<svg viewBox="0 0 16 16" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">${p}</g></svg>`;
const DI = {
  pc: di('<rect x="2" y="3" width="12" height="8" rx="1"/><path d="M6 13.5h4M8 11v2.5"/>'),
  cpu: di('<rect x="4" y="4" width="8" height="8" rx="1"/><path d="M6 2v2M10 2v2M6 12v2M10 12v2M2 6h2M2 10h2M12 6h2M12 10h2"/>'),
  disk: di('<rect x="2.5" y="4" width="11" height="8" rx="1.5"/><path d="M4.5 10h3M11 9.6v.1"/>'),
  disp: di('<rect x="2" y="3" width="12" height="8" rx="1"/><path d="M5 13.5h6"/>'),
  net: di('<rect x="6" y="2" width="4" height="3.5" rx=".6"/><rect x="2" y="10.5" width="4" height="3.5" rx=".6"/><rect x="10" y="10.5" width="4" height="3.5" rx=".6"/><path d="M8 5.5V8M4 10.5V8h8v2.5"/>'),
  sys: di('<rect x="2.5" y="2.5" width="11" height="11" rx="1.5"/><path d="M5 6h6M5 8.5h6M5 11h3"/>'),
  snd: di('<path d="M3 6.5h2l3-2.5v8l-3-2.5H3z"/><path d="M10.5 6a3 3 0 0 1 0 4M12.3 4.5a5.2 5.2 0 0 1 0 7"/>'),
  sec: di('<path d="M8 2l5 2v3.5c0 3-2.1 5.2-5 6.5-2.9-1.3-5-3.5-5-6.5V4z"/>'),
  kbd: di('<rect x="1.5" y="4.5" width="13" height="7" rx="1"/><path d="M4 7v.1M6.5 7v.1M9 7v.1M11.5 7v.1M5 9.5h6"/>'),
  mouse: di('<rect x="5" y="2" width="6" height="12" rx="3"/><path d="M8 4.5v2"/>'),
  cam: di('<rect x="2" y="4.5" width="9" height="7" rx="1"/><path d="M11 7l3-1.5v5L11 9"/>'),
  mon: di('<rect x="2" y="2.5" width="12" height="8.5" rx="1"/><path d="M6 13.5h4M8 11v2.5"/>'),
  scan: di('<rect x="2" y="3" width="9" height="6.5" rx="1"/><path d="M4.5 12h4"/><circle cx="11.5" cy="10.5" r="2.3"/><path d="M13.2 12.2L15 14"/>'),
  eye: di('<path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/>'),
  prop: di('<rect x="3" y="2" width="10" height="12" rx="1"/><path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3"/>')
};
const OKST = '这个设备运转正常。';
const GONE = '当前，这个硬件设备没有连接到计算机。(代码 45)\n\n要解决这个问题，请将这个硬件设备重新连接到计算机。';
const devTree = ghost => {
  const k = know(), u = until6();
  const L = [
    {n: '处理器', ic: 'cpu', kids: [
      {n: 'vGPU 共享切片 1/20 @ lz-gpu-07', mf: 'NianGui Cloud', loc: 'GPU node lz-gpu-07', st: OKST + '\n\n本机占用切片：1 / 20。\n其余 19 个切片：' + (k ? '已为同一基线预留，计划启用时间 2026-12-22 10:00。' : '未分配。')}]},
    {n: '磁盘驱动器', ic: 'disk', kids: [
      {n: 'NG Snapshot Disk (C:)', mf: 'NianGui Cloud', loc: 'snapshot://baseline_20261103', st: OKST + '\n\n此卷为只读快照。会话中的更改写在差分层里，每日 06:00 丢弃。'},
      {n: 'NG Shared Volume (D:)', mf: 'NianGui Cloud', loc: '\\\\ng-fs\\ops', st: OKST + '\n\n部门共享卷。'},
      {n: '念归云盘 (Z:)', mf: 'NianGui Cloud', loc: '\\\\ng-pan\\NG0427', st: OKST + '\n\n网络驱动器。此卷不在快照范围内。'}]},
    {n: '显示适配器', ic: 'disp', kids: [
      {n: 'NG 虚拟显示适配器', mf: 'NianGui Cloud', loc: 'Aurora 显示协议', st: OKST + '\n\n未连接监视器。\n画面镜像至终端 17F-A17（只读，不接受输入）。'}]},
    {n: '网络适配器', ic: 'net', kids: [
      {n: 'vEthernet (OnDuty)', mf: 'NianGui Cloud', loc: '10.17.7.107', st: OKST + '\n\n出站流量经 ng-sentinel 网关。'},
      {n: 'weiyan-mirror 隧道适配器', mf: 'WeiYan', loc: '只读镜像', st: OKST + '\n\n方向：仅接收。\n自 2026-11-03 起丢弃的外发数据包：1,946。'}]},
    {n: '软件设备', ic: 'snd', kids: [
      {n: '长情引擎 虚拟语音合成器', mf: 'NianGui', loc: 'changqing-client', st: OKST + '\n\n没有扬声器。合成结果直接写入客户会话。\n已加载声纹：2,317 位（含本机用户）。'}]},
    {n: '系统设备', ic: 'sys', kids: [
      {n: 'OnDuty Runtime 总线', mf: 'NianGui', loc: 'onduty-runtime', st: OKST},
      {n: 'ng-sentinel 巡检筛选器驱动', mf: 'NianGui', loc: 'ng-sentinel', st: OKST + '\n\n此设备无法停用。'},
      {n: '快照卷影服务（06:00 触发器）', mf: 'NianGui Cloud', loc: 'snapshotd', st: OKST + `\n\n下一次触发：06:00（${u.h} 小时 ${u.m} 分后）。\n已触发：48 次。`},
      {n: '知识沉淀采集驱动（键鼠 / 屏幕 / 语音）', mf: 'NianGui', loc: 'ks-recorder', warn: 1, st: '该设备无法启动。(代码 10)\n\n未找到键盘、鼠标或麦克风。\n采集源已切换为：会话内存。'}]},
    {n: '安全设备', ic: 'sec', kids: [
      {n: 'DLP 出站筛选器', mf: 'NianGui', loc: 'dlp-agent', st: OKST}]}
  ];
  if (ghost) L.push(
    {n: '键盘', ic: 'kbd', ghost: 1, kids: [{n: 'HID Keyboard Device', ghost: 1, mf: '（标准键盘）', loc: '终端 17F-A17', last: '2026-11-03 02:46', st: GONE}]},
    {n: '鼠标和其他指针设备', ic: 'mouse', ghost: 1, kids: [{n: 'HID-compliant mouse', ghost: 1, mf: '（标准鼠标）', loc: '终端 17F-A17', last: '2026-11-03 02:46', st: GONE}]},
    {n: '照相机', ic: 'cam', ghost: 1, kids: [{n: 'USB 摄像头', ghost: 1, mf: '（通用）', loc: '终端 17F-A17', last: '2026-11-03', st: GONE}]},
    {n: '音频输入和输出', ic: 'snd', ghost: 1, kids: [{n: '耳机 (USB Audio)', ghost: 1, mf: '（通用）', loc: '终端 17F-A17', last: '2026-11-03', st: GONE}]},
    {n: '监视器', ic: 'mon', ghost: 1, kids: [{n: '通用即插即用监视器', ghost: 1, mf: '（标准监视器类型）', loc: '终端 17F-A17', last: '2026-11-03', st: GONE}]}
  );
  return L;
};
const devProp = (d, cat) => {
  egg('dev_prop');
  WK.close('tydevp');
  const body = h('div', 'tya-dp', `<div class="tya-dp-h"><i class="tya-ic${d.ghost ? ' ghost' : ''}">${DI[cat.ic]}</i><b>${esc(d.n)}</b></div><table class="tya-dp-t"><tr><td>设备类型：</td><td>${esc(cat.n)}</td></tr><tr><td>制造商：</td><td>${esc(d.mf || '')}</td></tr><tr><td>位置：</td><td>${esc(d.loc || '')}</td></tr>${d.last ? `<tr><td>上次连接：</td><td>${esc(d.last)}</td></tr>` : ''}</table><div class="tya-dp-g"><span>设备状态</span><div class="tya-dp-st">${esc(d.st).replace(/\n/g, '<br>')}</div></div><div class="tya-dp-b"><button class="tya-btn pri">确定</button></div>`);
  const pw = WK.win('tydevp', {title: d.n + ' 属性', icon: 'tydev', w: 400, h: 'auto', body, resize: false, modal: true, cls: 'tya-w tya-w-dp', silent: true});
  body.querySelector('button').onclick = () => pw.close();
  WK._center && WK._center(pw);
  setTimeout(() => { const b = body.querySelector('button'); b && b.focus(); }, 40);
};
WK.defApp('tydev', () => {
  const had = !!WK.wins.tydev;
  const w = WK.win('tydev', {title: '设备管理器', icon: 'tydev', w: 560, h: 520, cls: 'tya-w tya-w-dev', minW: 360, minH: 320});
  if (had) return w;
  egg('dev');
  const shut = {}; let sel = '', ghost = false, scanning = false;
  w.body.innerHTML = `<div class="tya-dev"><div class="tya-d-mb"></div><div class="tya-d-tb"><button class="tya-d-b" data-a="prop" title="属性"><i class="tya-ic">${DI.prop}</i></button><button class="tya-d-b" data-a="scan" title="扫描检测硬件改动"><i class="tya-ic">${DI.scan}</i><span>扫描检测硬件改动</span></button><button class="tya-d-b" data-a="ghost" title="显示隐藏的设备"><i class="tya-ic">${DI.eye}</i></button></div><div class="tya-d-tree" tabindex="0" role="tree"></div><div class="tya-d-sb"><i class="tya-ic">${DI.kbd}</i><span></span></div></div>`;
  const q = s => w.body.querySelector(s);
  const tree = q('.tya-d-tree'), sb = q('.tya-d-sb span');
  let cats = [];
  const find = key => { for (const c of cats) for (const d of c.kids) if (c.n + '/' + d.n === key) return [d, c]; return null; };
  const draw = () => {
    if (!w.el.isConnected) return;
    cats = devTree(ghost);
    const st = tree.scrollTop;
    tree.innerHTML = `<div class="tya-d-r root"><span class="tya-d-ch on"></span><i class="tya-ic">${DI.pc}</i><span>${HOST.toUpperCase()}</span></div>` + cats.map(c => {
      const open = !shut[c.n];
      return `<div class="tya-d-r cat${c.ghost ? ' ghost' : ''}" data-c="${esc(c.n)}" role="treeitem" aria-expanded="${open}"><span class="tya-d-ch${open ? ' on' : ''}"></span><i class="tya-ic">${DI[c.ic]}</i><span>${esc(c.n)}</span></div>` + (open ? c.kids.map(d => { const key = c.n + '/' + d.n; return `<div class="tya-d-r dev${d.ghost ? ' ghost' : ''}${sel === key ? ' sel' : ''}" data-d="${esc(key)}" role="treeitem" tabindex="-1"><i class="tya-ic">${DI[c.ic]}</i>${d.warn ? '<em class="tya-d-w" title="该设备有问题">!</em>' : ''}<span>${esc(d.n)}</span></div>`; }).join('') : '');
    }).join('');
    tree.scrollTop = st;
    tree.classList.toggle('busy', scanning);
    sb.textContent = scanning ? '正在扫描即插即用设备……' : '此设备没有输入设备。';
    q('[data-a=ghost]').classList.toggle('on', ghost);
    q('[data-a=prop]').disabled = !sel;
  };
  const mark = () => { tree.querySelectorAll('.tya-d-r.dev').forEach(r => r.classList.toggle('sel', r.dataset.d === sel)); q('[data-a=prop]').disabled = !sel; };
  const prop = () => { const f = find(sel); if (f) devProp(f[0], f[1]); };
  const scan = async () => {
    if (scanning) return;
    scanning = true; draw(); egg('dev_scan');
    await new Promise(r => setTimeout(r, RM ? 300 : 1700));
    scanning = false; if (!w.el.isConnected) return; draw();
    WK.msg('设备管理器', `扫描完成。<br><b>未发现人机接口设备。</b><br><small>键盘 0 · 鼠标 0 · 摄像头 0 · 麦克风 0 · 扬声器 0 · 监视器 0</small>${know() ? '<br><small>输入来源：onduty-runtime（会话内）。</small>' : ''}`, 'info');
  };
  const setGhost = v => { ghost = v; if (v) egg('dev_ghost'); draw(); };
  tree.addEventListener('click', e => {
    const c = e.target.closest('.cat'); if (c) { shut[c.dataset.c] = !shut[c.dataset.c]; draw(); return; }
    /* 只改选中态、不重建节点：重建会让第二下点击落在新节点上，双击事件就丢了 */
    const d = e.target.closest('.dev'); if (d) { sel = d.dataset.d; mark(); }
  });
  tree.addEventListener('dblclick', e => { const d = e.target.closest('.dev'); if (d) { sel = d.dataset.d; prop(); } });
  tree.addEventListener('keydown', e => { if (e.key === 'Enter' && sel) prop(); });
  tree.addEventListener('contextmenu', e => { const d = e.target.closest('.dev'); if (!d) return; e.preventDefault(); sel = d.dataset.d; mark(); WK.menu(e.clientX, e.clientY, [{t: '更新驱动程序(P)', dis: true}, {t: '禁用设备(D)', fn: () => WK.msg('设备管理器', '无法禁用此设备：设备由组织统一管理。', 'warn')}, {t: '卸载设备(U)', fn: () => WK.msg('设备管理器', '拒绝访问。', 'err')}, '-', {t: '扫描检测硬件改动(A)', fn: scan}, '-', {t: '属性(R)', b: true, fn: prop}]); });
  q('[data-a=prop]').onclick = prop;
  q('[data-a=scan]').onclick = scan;
  q('[data-a=ghost]').onclick = () => setGhost(!ghost);
  WK.menubar(q('.tya-d-mb'), [
    ['文件(F)', [{t: '退出(X)', fn: () => w.close()}]],
    ['操作(A)', () => [{t: '扫描检测硬件改动(A)', fn: scan}, {t: '添加过时硬件(L)', fn: () => WK.msg('添加硬件', '没有可以添加硬件的地方。<br><small>此计算机没有物理端口。</small>', 'warn')}, '-', {t: '属性(R)', dis: !sel, fn: prop}]],
    ['查看(V)', () => [{t: '依类型排序设备(E)', on: 1}, '-', {t: '显示隐藏的设备(W)', on: ghost, fn: () => setGhost(!ghost)}]],
    ['帮助(H)', [{t: '关于设备管理器(A)', fn: () => WK.apps.tyabout()}]]
  ]);
  draw();
  w._cleanup = WK.onChange(draw);
  return w;
});

/* =====================================================================
   便笺 tynote
   ===================================================================== */
const NOTES = [
  {c: 'y', d: '10月29日', t: '待办\n☑ 体检报告拿了\n☐ 大促话术复盘（周三前）\n☐ 调休单 再提一次\n☐ 年卡退款那单 回访\n☐ 那封信……先不发'},
  {c: 'p', d: '10月27日', t: '周末回去给妈换灯泡\n厨房那个，她够不着\n\n—— 排班出来了，改下周'},
  {c: 'b', d: '10月20日', t: '猫粮！！\n（还没有猫）\n\n领养须知看完了\n等大促完就去接'},
  {c: 'k', d: '12月21日 05:58', odd: 1, t: '别信须知。\n看云盘。'},
  {c: 'g', d: '11月1日', t: '11.1 – 11.11 团圆大促\n咖啡别超过四杯\n撑完请三天假'},
  {c: 'y', d: '10月12日', t: '妈的生日\n别再记成腊月了\n（按身份证上的那个）'}
];
WK.defApp('tynote', () => {
  const had = !!WK.wins.tynote;
  const w = WK.win('tynote', {title: '便笺', icon: 'tynote', w: 620, h: 560, cls: 'tya-w tya-w-note', minW: 320, minH: 300});
  if (had) return w;
  egg('note');
  let sel = -1, kw = '';
  w.body.innerHTML = `<div class="tya-note"><div class="tya-n-h"><b>便笺</b><span class="tya-n-sync">已同步</span><button class="tya-n-add" title="新建便笺" aria-label="新建便笺">+</button></div><div class="tya-n-s"><input type="search" placeholder="搜索…" spellcheck="false" aria-label="搜索便笺"></div><div class="tya-n-g"></div></div>`;
  const grid = w.body.querySelector('.tya-n-g');
  const draw = () => {
    const L = NOTES.map((n, i) => [n, i]).filter(x => !kw || x[0].t.toLowerCase().indexOf(kw) >= 0);
    grid.innerHTML = L.length ? L.map(([n, i]) => `<button class="tya-n-c ${n.c}${n.odd ? ' odd' : ''}${sel === i ? ' sel' : ''}" data-i="${i}"><span class="tya-n-d">${esc(n.d)}</span><span class="tya-n-t">${esc(n.t)}</span></button>`).join('') : '<p class="tya-n-e">没有匹配的便笺。</p>';
  };
  grid.addEventListener('click', e => {
    const b = e.target.closest('.tya-n-c'); if (!b) return;
    sel = +b.dataset.i; draw();
    if (NOTES[sel].odd && egg('note_odd')) WK.sub(kv('我不记得写过这张。', '05:58。昨晚的我，只剩下这两分钟。'));
  });
  w.body.querySelector('input').addEventListener('input', e => { kw = e.target.value.trim().toLowerCase(); draw(); });
  w.body.querySelector('.tya-n-add').onclick = () => WK.msg('便笺', '无法新建便笺。<br>便笺数量已达上限（6 / 6）。', 'warn');
  draw();
  return w;
});

/* =====================================================================
   计算器 tycalc
   ===================================================================== */
const calcSay = v => {
  const k = know();
  switch (v) {
    case 49: return [k ? '四十九天。四十九夜。是同一个数。' : '七七四十九。', 'calc49'];
    case 1103: return [k ? '02:47 到 22:00，中间隔了十九个小时十三分钟。' : '11 月 3 日。从那天起的事，都记不太清。', 'calc1103'];
    case 1222: return [k ? '12 月 22 日 10:00。乘以二十。' : '12 月 22 日。冬至，04:50 交节。', 'calc1222'];
    case 299: return ['归来·亲情版，每月。', 'calc_price'];
    case 499: return ['归来·语音版，每月。', 'calc_price'];
    case 899: return ['归来·视频版，每月。', 'calc_price'];
    case 3588: return ['团圆年卡。', 'calc_price'];
    case 8888: return ['团圆尊享三年卡。', 'calc_price'];
    case 12000: return ['今晚的续费目标。', 'calc_price'];
    case 20: return k ? ['×20。', ''] : null;
    case 48: return k ? ['正字九个，又三划。', ''] : null;
    case 31: return k ? ['连续在岗的小时数。', ''] : null;
    case 30000: return k ? ['慰问金。按亲情版算，够再续一百个月。', ''] : null;
  }
  return null;
};
WK.defApp('tycalc', () => {
  const had = !!WK.wins.tycalc;
  const w = WK.win('tycalc', {title: '计算器', icon: 'tycalc', w: 328, h: 510, cls: 'tya-w tya-w-calc', minW: 290, minH: 430});
  if (had) return w;
  const KEYS = [['%', 'pct', 'f'], ['CE', 'ce', 'f'], ['C', 'c', 'f'], ['⌫', 'bk', 'f'], ['¹⁄ₓ', 'inv', 'f'], ['x²', 'sq', 'f'], ['²√x', 'rt', 'f'], ['÷', '/', 'f'], ['7', '7', 'n'], ['8', '8', 'n'], ['9', '9', 'n'], ['×', '*', 'f'], ['4', '4', 'n'], ['5', '5', 'n'], ['6', '6', 'n'], ['−', '-', 'f'], ['1', '1', 'n'], ['2', '2', 'n'], ['3', '3', 'n'], ['+', '+', 'f'], ['±', 'neg', 'n'], ['0', '0', 'n'], ['.', '.', 'n'], ['=', '=', 'e']];
  w.body.innerHTML = `<div class="tya-calc" tabindex="0"><div class="tya-c-h"><span class="tya-c-m">≡</span><b>标准</b></div><div class="tya-c-top"></div><div class="tya-c-big">0</div><div class="tya-c-say"></div><div class="tya-c-mem"><span>MC</span><span>MR</span><span>M+</span><span>M−</span><span>MS</span></div><div class="tya-c-k">${KEYS.map(k => `<button class="${k[2]}" data-k="${k[1]}">${k[0]}</button>`).join('')}</div></div>`;
  const root = w.body.querySelector('.tya-calc'), elTop = root.querySelector('.tya-c-top'), elBig = root.querySelector('.tya-c-big'), elSay = root.querySelector('.tya-c-say');
  const SYM = {'+': '+', '-': '−', '*': '×', '/': '÷'};
  let cur = '0', acc = null, op = null, fresh = true, hasB = false, top = '', err = '', rep = null, sayT = 0;
  const val = () => parseFloat(cur) || 0;
  const clean = v => isFinite(v) ? parseFloat(v.toPrecision(12)) : NaN;
  const str = v => { v = clean(v); if (isNaN(v)) return 'NaN'; let s = String(v); if (/e/i.test(s)) s = v.toExponential(8).replace(/\.?0+e/, 'e'); return s; };
  const pretty = s => { if (/e|N/i.test(s)) return s; const neg = s.charAt(0) === '-'; if (neg) s = s.slice(1); const [i, f] = s.split('.'); return (neg ? '-' : '') + i.replace(/\B(?=(\d{3})+$)/g, ',') + (f != null ? '.' + f : ''); };
  const calc = (a, o, b) => o === '+' ? a + b : o === '-' ? a - b : o === '*' ? a * b : (b === 0 ? NaN : a / b);
  const reset = () => { cur = '0'; acc = null; op = null; fresh = true; hasB = false; top = ''; err = ''; rep = null; };
  const fail = (o, b) => { reset(); err = o === '/' && b === 0 ? '除数不能为零' : '无效输入'; draw(); };
  const unary = f => { const r = f(val()); if (isNaN(r) || !isFinite(r)) return fail(); cur = str(r); fresh = true; hasB = true; };
  const draw = () => {
    elTop.textContent = top;
    const s = err || pretty(cur);
    elBig.textContent = s;
    elBig.classList.toggle('sm', s.length > 11); elBig.classList.toggle('xs', s.length > 16);
    clearTimeout(sayT);
    const hit = err ? null : calcSay(parseFloat(cur));
    if (!hit) { elSay.textContent = ''; elSay.classList.remove('on'); return; }
    sayT = setTimeout(() => { if (!w.el.isConnected) return; elSay.textContent = hit[0]; elSay.classList.remove('on'); void elSay.offsetWidth; elSay.classList.add('on'); if (hit[1]) egg(hit[1]); }, RM ? 60 : 450);
  };
  const press = k => {
    if (err) { reset(); if (!/^\d$/.test(k) && k !== '.') return draw(); }
    if (/^\d$/.test(k)) { if (fresh) { cur = k; fresh = false; if (op == null) { top = ''; rep = null; } } else if (cur.replace(/[-.]/g, '').length < 16) cur = cur === '0' ? k : cur + k; hasB = true; }
    else if (k === '.') { if (fresh) { cur = '0.'; fresh = false; if (op == null) { top = ''; rep = null; } } else if (cur.indexOf('.') < 0) cur += '.'; hasB = true; }
    else if (k === 'neg') { if (parseFloat(cur) !== 0) cur = cur.charAt(0) === '-' ? cur.slice(1) : '-' + cur; }
    else if (k === 'bk') { if (!fresh) { cur = cur.slice(0, -1); if (cur === '' || cur === '-' || cur === '-0') cur = '0'; } }
    else if (k === 'ce') { cur = '0'; fresh = true; hasB = op != null ? false : hasB; }
    else if (k === 'c') reset();
    else if (k === 'pct') { const v = op != null && acc != null ? acc * val() / 100 : val() / 100; cur = str(v); fresh = true; hasB = true; }
    else if (k === 'inv') { if (val() === 0) return fail('/', 0); unary(v => 1 / v); }
    else if (k === 'sq') unary(v => v * v);
    else if (k === 'rt') { if (val() < 0) return fail(); unary(v => Math.sqrt(v)); }
    else if ('+-*/'.indexOf(k) >= 0) {
      if (op != null && hasB) { const b = val(), r = calc(acc, op, b); if (isNaN(r)) return fail(op, b); acc = clean(r); cur = str(acc); }
      else acc = val();
      op = k; top = `${pretty(str(acc))} ${SYM[k]}`; fresh = true; hasB = false; rep = null;
    }
    else if (k === '=') {
      if (op != null) { const b = hasB ? val() : acc, r = calc(acc, op, b); if (isNaN(r)) return fail(op, b); top = `${pretty(str(acc))} ${SYM[op]} ${pretty(str(b))} =`; rep = [op, b]; cur = str(r); acc = null; op = null; }
      else if (rep) { const a = val(), r = calc(a, rep[0], rep[1]); if (isNaN(r)) return fail(rep[0], rep[1]); top = `${pretty(str(a))} ${SYM[rep[0]]} ${pretty(str(rep[1]))} =`; cur = str(r); }
      else { top = `${pretty(str(val()))} =`; cur = str(val()); }
      fresh = true; hasB = false;
    }
    draw();
  };
  root.querySelector('.tya-c-k').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { WK.sfx && WK.sfx.click && WK.sfx.click(); press(b.dataset.k); root.focus({preventScroll: true}); } });
  root.addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const k = e.key;
    const m = /^\d$/.test(k) ? k : k === '.' || k === ',' ? '.' : k === '+' || k === '-' || k === '*' || k === '/' ? k : k === 'x' || k === 'X' ? '*' : k === 'Enter' || k === '=' ? '=' : k === 'Backspace' ? 'bk' : k === 'Escape' ? 'c' : k === 'Delete' ? 'ce' : k === '%' ? 'pct' : null;
    if (!m) return;
    e.preventDefault(); e.stopPropagation(); press(m);
  });
  w.el.addEventListener('pointerdown', () => setTimeout(() => { if (w.el.isConnected && !w.el.contains(document.activeElement)) root.focus({preventScroll: true}); }, 0));
  root.querySelector('.tya-c-m').onclick = e => WK.menuAt(e.currentTarget, [{t: '标准', on: 1}, {t: '科学', dis: true}, {t: '程序员', dis: true}, {t: '日期计算', dis: true}]);
  draw();
  setTimeout(() => { try { root.focus({preventScroll: true}); } catch (e) {} }, 60);
  return w;
});

/* =====================================================================
   关于（winver） tyabout
   ===================================================================== */
WK.defApp('tyabout', () => {
  const had = !!WK.wins.tyabout;
  const w = WK.win('tyabout', {title: '关于“视窗”', icon: 'tyabout', w: 460, h: 'auto', cls: 'tya-w tya-w-about', resize: false, min: false});
  const draw = () => {
    if (!w.el.isConnected) return;
    const k = know();
    egg('winver'); if (k) egg('winver2');
    w.body.innerHTML = `<div class="tya-ab"><div class="tya-ab-logo"><i class="tya-ic">${ICON.tyabout}</i><span>视窗 11 <small>云桌面</small></span></div><hr><p><b>视窗 11 云桌面</b><br>版本 26H2（OS 内部版本 26200.7462）<br>© 云桌面镜像由组织统一管理。保留所有权利。</p><p>视窗 11 云桌面 企业版 操作系统及其用户界面受商标法和其他待颁布或已颁布的知识产权法保护。</p><p>根据《云桌面使用条款》，许可如下用户使用本产品：</p><div class="tya-ab-lic"><div>澜州念归智能科技有限公司</div><div class="${k ? 'inst' : ''}">${k ? '实例：NG-D07（试运行 49/49）' : '用户：' + USER}</div></div><div class="tya-ab-b"><button class="tya-btn pri">确定</button></div></div>`;
    w.body.querySelector('button').onclick = () => w.close();
  };
  draw();
  if (!had) { w._cleanup = WK.onChange(draw); WK._center && WK._center(w); }
  return w;
});

/* 别名：让“运行”、地址栏、WK.launch 认得常见的名字 */
for (const [a, t] of [['calc', 'tycalc'], ['calc.exe', 'tycalc'], ['winver', 'tyabout'], ['winver.exe', 'tyabout'], ['devmgmt', 'tydev'], ['devmgmt.msc', 'tydev'], ['stikynot', 'tynote'], ['stikynot.exe', 'tynote'], ['wt', 'tyterm'], ['wt.exe', 'tyterm']]) { if (!WK.apps[a]) WK.defApp(a, arg => WK.apps[t](arg)); }
/* 各窗口“帮助 → 关于”统一到 winver */
try { WK._about = () => WK.apps.tyabout(); } catch (e) {}
/* “运行”里输入 cmd：框架内置的是“已被管理员禁用”，这里接到终端（接不上就保持框架原样） */
try {
  const run0 = WK.apps.run;
  if (typeof run0 === 'function' && !run0._ty) {
    const run1 = function () {
      const w = run0.apply(this, arguments);
      try {
        if (w && w.body && !w._tyPatched) {
          w._tyPatched = 1;
          const inp = w.body.querySelector('input'), ok = w.body.querySelector('.wk-dlg-b button, button');
          const hit = () => /^(cmd|cmd\.exe|powershell|terminal|终端)$/i.test((inp.value || '').trim());
          const go = e => { if (!hit()) return; e.preventDefault(); e.stopImmediatePropagation(); w.close(); WK.apps.tyterm(); };
          if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(e); }, true);
          if (ok) ok.addEventListener('click', go, true);
        }
      } catch (e) {}
      return w;
    };
    run1._ty = 1; WK.apps.run = run1;
  }
} catch (e) {}

/* =====================================================================
   时钟浮层：日历 + 天气 + 距离 06:00
   ===================================================================== */
const CAL_EV = {
  '2026-12-21': [{t: '七七', s: '全天 · 创建于 12 月 14 日 04:41', egg: 'cal77'}],
  '2026-12-22': [{t: '冬至', s: '04:50 交节', egg: 'cal1222'}, {t: '冬至发布会 · 让团圆不缺席', s: '10:00 · 公司日历'}],
  '2026-11-01': [{t: '团圆大促开始（11.1 – 11.11）', s: '公司日历'}],
  '2026-11-03': [{t: '', s: '', egg: 'cal1103'}],
  '2026-11-07': [{t: '回家 · 给妈换灯泡', s: '由 11 月 1 日改期'}],
  '2026-11-11': [{t: '团圆大促收官', s: '公司日历'}]
};
const WX_ICON = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 24h13a6 6 0 0 0 .8-11.95A8 8 0 0 0 8.3 14.2 5 5 0 0 0 10 24z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M6 6l20 21" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
let fly = null, flyShutAt = 0, flyShutBy = null;
const closeFly = () => {
  if (!fly) return;
  document.removeEventListener('pointerdown', fly._out, true); document.removeEventListener('keydown', fly._key, true);
  clearInterval(fly._iv); fly.remove(); fly = null;
};
TY.onClock = (wk, anchorEl) => {
  if (fly) { closeFly(); return; }
  /* 同一次点击：按下时已被“点到外面”关掉，这里就不再重新打开 */
  if (Date.now() - flyShutAt < 600 && anchorEl && flyShutBy && (anchorEl === flyShutBy || (anchorEl.contains && anchorEl.contains(flyShutBy)))) { flyShutAt = 0; return; }
  const host = document.querySelector('.wk-screen') || (WK.stage && WK.stage()) || document.body;
  const el = fly = h('div', 'tya-fly'); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '日期、时间和日历');
  egg('clock');
  const n0 = now();
  let vy = n0.getFullYear(), vm = n0.getMonth(), sel = '', hov = '', wxN = 0, wxBusy = false;
  const dayLabel = key => { const [y, m, d] = key.split('-').map(Number); const dt = new Date(y, m - 1, d); return `${m}月${d}日 星期${WDAY[dt.getDay()]}`; };
  const agenda = key => {
    if (!key) return '<p>把指针移到带点的日期上，或点一下。</p>';
    const L = CAL_EV[key] || [];
    for (const e of L) if (e.egg) egg(e.egg);
    return `<b>${dayLabel(key)}</b>` + (L.length ? `<ul>${L.map(e => `<li class="${e.t ? '' : 'blank'}"><i></i><span>${e.t ? esc(e.t) : '（无标题）'}</span>${e.s ? `<small>${esc(e.s)}</small>` : ''}</li>`).join('')}</ul>` : '<p>没有日程</p>');
  };
  const grid = () => {
    const first = new Date(vy, vm, 1), off = (first.getDay() + 6) % 7, today = dkey(now());
    let s = '';
    for (let i = 0; i < 42; i++) {
      const d = new Date(vy, vm, 1 - off + i), key = dkey(d), evs = CAL_EV[key], tip = evs ? evs.map(e => e.t + (e.egg === 'cal1222' ? ' 04:50' : '')).filter(Boolean).join('；') : '';
      s += `<button class="tya-f-d${d.getMonth() !== vm ? ' out' : ''}${key === today ? ' today' : ''}${key === sel ? ' sel' : ''}${evs ? ' ev' : ''}" data-k="${key}"${tip ? ` title="${esc(tip)}"` : ''}>${d.getDate()}</button>`;
    }
    return s;
  };
  const tick = () => {
    const n = now(), u = until6();
    const a = el.querySelector('.tya-f-time'), b = el.querySelector('.tya-f-date'), c = el.querySelector('.tya-f-left');
    if (a) a.textContent = fmtT(n);
    if (b) b.textContent = `${n.getFullYear()}年${n.getMonth() + 1}月${n.getDate()}日 星期${WDAY[n.getDay()]}`;
    if (c) c.innerHTML = (u.h || u.m) ? `距离 06:00 还有 <b>${u.h}</b> 小时 <b>${u.m}</b> 分<em>${kv('交班', '还原')}</em>` : `已到 06:00<em>${kv('交班', '还原')}</em>`;
  };
  const draw = () => {
    el.innerHTML = `<div class="tya-f-top"><div><div class="tya-f-time"></div><div class="tya-f-date"></div></div></div><div class="tya-f-left"></div>
<div class="tya-f-cal"><div class="tya-f-nav"><b>${vy}年${vm + 1}月</b><button data-n="-1" title="上个月" aria-label="上个月">▴</button><button data-n="1" title="下个月" aria-label="下个月">▾</button></div><div class="tya-f-wk">${['一', '二', '三', '四', '五', '六', '日'].map(x => `<span>${x}</span>`).join('')}</div><div class="tya-f-g">${grid()}</div></div>
<div class="tya-f-ag">${agenda(sel)}</div>
<div class="tya-f-wx"><i class="tya-ic">${WX_ICON}</i><div><b>天气</b><span>${wxBusy ? '正在定位……' : '无法获取您的位置'}</span><small>${wxN ? `定位失败（第 ${wxN} 次）。` : ''}${kv('请检查设备的定位服务。', '该实例未绑定物理位置。')}</small></div><button class="tya-btn" ${wxBusy ? 'disabled' : ''}>重试</button></div>`;
    tick();
  };
  el.addEventListener('click', e => {
    const nb = e.target.closest('[data-n]');
    if (nb) { vm += +nb.dataset.n; if (vm < 0) { vm = 11; vy--; } if (vm > 11) { vm = 0; vy++; } draw(); return; }
    const d = e.target.closest('.tya-f-d');
    if (d) { sel = d.dataset.k; const [y, m] = sel.split('-').map(Number); if (y !== vy || m - 1 !== vm) { vy = y; vm = m - 1; } draw(); return; }
    if (e.target.closest('.tya-f-wx button') && !wxBusy) {
      wxBusy = true; egg('weather'); draw();
      setTimeout(() => { wxBusy = false; wxN++; if (fly === el) draw(); }, RM ? 200 : 1300);
    }
  });
  el.addEventListener('mouseover', e => {
    const d = e.target.closest('.tya-f-d'); if (!d || !d.classList.contains('ev') || hov === d.dataset.k) return;
    hov = d.dataset.k; const ag = el.querySelector('.tya-f-ag'); if (ag) { ag.innerHTML = agenda(hov); ag.classList.add('peek'); }
  });
  el.addEventListener('mouseout', e => {
    const d = e.target.closest('.tya-f-d'); if (!d || !hov) return;
    hov = ''; const ag = el.querySelector('.tya-f-ag'); if (ag) { ag.innerHTML = agenda(sel); ag.classList.remove('peek'); }
  });
  draw();
  host.appendChild(el);
  try {
    const hr = host.getBoundingClientRect ? host.getBoundingClientRect() : {bottom: innerHeight, height: innerHeight};
    const ar = anchorEl && anchorEl.getBoundingClientRect ? anchorEl.getBoundingClientRect() : null;
    el.style.bottom = (ar && ar.height && ar.top > hr.height / 2 ? Math.max(8, Math.round(hr.bottom - ar.top + 8)) : 56) + 'px';
  } catch (e) { el.style.bottom = '56px'; }
  el._out = e => { if (el.contains(e.target)) return; flyShutAt = Date.now(); flyShutBy = e.target; closeFly(); };
  el._key = e => { if (e.key === 'Escape') closeFly(); };
  setTimeout(() => { if (fly === el) { document.addEventListener('pointerdown', el._out, true); document.addEventListener('keydown', el._key, true); } }, 0);
  el._iv = setInterval(() => { if (!el.isConnected) return closeFly(); tick(); }, 1000);
  return el;
};

/* =====================================================================
   关机 / 注销：桌面阶段由用户发起时拦下，其它情况走框架原函数
   （登录界面的关机是 WK.shutdown(true)；刷新唤醒走 WK.boot(true)；结局走 WK.ending；
     msconfig 的重新启动直接调 WK.boot(false)——都不经过这里的拦截）
   ===================================================================== */
TY.hookPower = () => {
  if (TY.power) return TY.power;
  const sd0 = WK.shutdown, lo0 = WK.logoff;
  TY.power = {shutdown: sd0, logoff: lo0};
  const atDesk = () => { try { return WK.S.phase === 'desk' && (!WK.deskReady || WK.deskReady()) && !WK.has('ending'); } catch (e) { return false; } };
  WK.shutdown = function (skipAsk) {
    if (!skipAsk && atDesk()) { egg('shutdown'); const k = know(); return WK.msg('关闭计算机', POWER_MSG.sd[k ? 1 : 0] + (k ? '' : '<br><small>策略来源：安心巡检 · 值守时段 22:00 – 06:00</small>'), k ? 'err' : 'warn').then(() => undefined); }
    return sd0.apply(this, arguments);
  };
  WK.logoff = function () {
    if (atDesk()) { egg('logoff'); const k = know(); return WK.msg('注销', POWER_MSG.lo[k ? 1 : 0], k ? 'err' : 'warn').then(() => undefined); }
    return lo0.apply(this, arguments);
  };
  return TY.power;
};

/* =====================================================================
   屏保：“让经验不下班”
   ===================================================================== */
let svEl = null, svLast = Date.now(), svInstalled = false, svOff = null;
const svHide = () => {
  if (svOff) { svOff(); svOff = null; }
  svLast = Date.now();
  const el = svEl; svEl = null;
  if (el) { el.classList.add('out'); setTimeout(() => el.remove(), RM ? 0 : 260); }
};
const svShow = () => {
  if (svEl) return svEl;
  const el = svEl = h('div', 'tya-sv', `<div class="tya-sv-x"><div class="tya-sv-y"><b>让经验不下班</b><small>${kv('念归科技 · 云桌面屏幕保护', 'NG-D07 · 在岗中')}</small></div></div>`);
  el.setAttribute('aria-hidden', 'true');
  document.body.appendChild(el);
  egg('saver');
  const t0 = Date.now(); let sx = null, sy = null;
  const off = e => {
    if (Date.now() - t0 < 500) return;
    if (e.type === 'pointermove') { if (sx == null) { sx = e.clientX; sy = e.clientY; return; } if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) < 8) return; }
    else { try { e.preventDefault(); e.stopPropagation(); } catch (x) {} }
    svHide();
  };
  const evs = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'];
  for (const t of evs) document.addEventListener(t, off, {capture: true, passive: false});
  svOff = () => { for (const t of evs) document.removeEventListener(t, off, {capture: true}); };
  return el;
};
TY.saver = () => {
  if (svInstalled) return;
  svInstalled = true; svLast = Date.now();
  const act = () => { svLast = Date.now(); };
  for (const t of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart']) document.addEventListener(t, act, {capture: true, passive: true});
  setInterval(() => {
    try {
      if (svEl || document.hidden) return;
      if (Date.now() - svLast < (TY.saver.idle || 180000)) return;
      if (!WK.S || WK.S.phase !== 'desk' || (WK.deskReady && !WK.deskReady()) || WK.has('ending')) return;
      if (document.querySelector('.wk-ending,.wk-story,.wk-resume,.wk-setup,.wk-gal')) return;
      if (typeof TY.saver.block === 'function' && TY.saver.block()) return;   /* 主程序可挂：演出 / 问卷期间返回 true 就不出屏保 */
      svShow();
    } catch (e) {}
  }, 3000);
};
TY.saver.idle = 180000;
TY.saver.show = svShow;
TY.saver.hide = svHide;

/* =====================================================================
   输入法联想：聊天输入框里打出“妈，我没”
   ===================================================================== */
const imeInit = () => {
  if (imeInit.done) return; imeInit.done = 1;
  let bar = null, ta = null, words = [];
  const RE = /妈[，,、 ]?\s*我没$/;
  const isChat = el => {
    if (!el || !el.tagName || !/^(TEXTAREA|INPUT)$/.test(el.tagName)) return false;
    if (el.tagName === 'INPUT' && !/^(text|search)?$/i.test(el.getAttribute('type') || '')) return false;
    if (el.classList.contains('wk-ch-in')) return true;
    /* 现代皮肤可能把聊天并进一个“微言”窗口：窗口 id 是 chat:… / im / im:… 的都算 */
    try { for (const id in WK.wins) if (/^(chat|im)(:|$)/.test(id) && WK.wins[id].el.contains(el)) return true; } catch (e) {}
    return false;
  };
  const hide = () => { if (bar) { bar.remove(); bar = null; } ta = null; };
  const pick = i => {
    const el = ta, wd = words[i]; if (!el || !wd) return;
    hide();
    el.value += wd;
    try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) {}
    el.dispatchEvent(new Event('input', {bubbles: true}));
    el.focus();
  };
  const show = el => {
    if (bar && ta === el) return;
    hide(); ta = el;
    const k = know();
    words = k ? ['事', '加班', '熬夜', '忘', '了'] : ['事', '加班', '熬夜', '忘', '哭'];
    bar = h('div', 'tya-ime', `<div class="tya-ime-c">${words.map((x, i) => `<button data-i="${i}"><i>${i + 1}</i>${esc(x)}</button>`).join('')}</div><div class="tya-ime-s">${k ? '联想自 ' + USER + ' 的输入习惯（2024.07 – 2026.11）' : '联想自你的输入习惯 · “妈，我没事”最常用'}</div>`);
    bar.addEventListener('pointerdown', e => e.preventDefault());
    bar.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); });
    document.body.appendChild(bar);
    const r = el.getBoundingClientRect(), bh = bar.offsetHeight || 56;
    bar.style.left = Math.max(4, Math.min(innerWidth - (bar.offsetWidth || 260) - 4, r.left + 8)) + 'px';
    bar.style.top = (r.top - bh - 6 > 4 ? r.top - bh - 6 : r.bottom + 6) + 'px';
    egg('ime');
  };
  const check = e => { const el = e.target; if (!isChat(el)) return; if (RE.test(el.value || '')) show(el); else if (bar && ta === el) hide(); };
  document.addEventListener('input', e => { if (e.isComposing) return; check(e); }, true);
  document.addEventListener('compositionend', e => setTimeout(() => check(e), 0), true);
  document.addEventListener('keydown', e => {
    if (!bar || e.target !== ta || e.isComposing) return;
    if (e.key === 'Escape') { e.stopPropagation(); hide(); return; }
    if (e.key === 'Enter') { hide(); return; }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const i = '123456789'.indexOf(e.key);
    if (i >= 0 && i < words.length) { e.preventDefault(); e.stopPropagation(); pick(i); }
  }, true);
  document.addEventListener('focusout', e => { if (bar && e.target === ta) setTimeout(() => { if (bar && document.activeElement !== ta) hide(); }, 160); }, true);
  document.addEventListener('pointerdown', e => { if (bar && !bar.contains(e.target) && e.target !== ta) hide(); }, true);
};

/* 被动的两样（屏保、输入法联想）在第一次进桌面时自己装好；关机接管由主程序调用 TY.hookPower() */
try { WK.on('desk', () => { try { imeInit(); TY.saver(); } catch (e) { console.error(e); } }); } catch (e) {}
})();
