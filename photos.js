/* 真实照片：TY.photos[键] = 图片地址，或 {src, tag, quad, zoomAt}（A 区机位：A-17 标签位置、亮屏四角、变焦中心，都是占图百分比）。
   art.js 的 TY.pic 有照片时输出 <img>，文字层照旧盖在上面；加载失败自动退回矢量。
   下面的样式只对照片版生效：把文字层挪到成片里空白平面的实际位置。 */
window.TY = window.TY || {};
TY.photos = Object.assign(TY.photos || {}, {
  cam_front: 'img/cam_front.jpg',
  cam_hall: 'img/cam_hall.jpg',
  cam_tea: 'img/cam_tea.jpg',
  cam_a: {src: 'img/cam_a.jpg', tag: [49, 43.6], zoomAt: [49.4, 55], quad: [[42.6, 48.1], [55.3, 44.5], [55.5, 59.2], [43.1, 64.4]]},
  cam_room: 'img/cam_room.jpg',
  pb_0247: {src: 'img/pb_0247.jpg', tag: [49, 43.6], zoomAt: [49.4, 55]},
  pb_0400: {src: 'img/pb_0400.jpg', tag: [49, 43.6], zoomAt: [49.4, 55]},
  pb_0540: {src: 'img/pb_0540.jpg', tag: [49, 43.6], zoomAt: [49.4, 55]},
  pb_0552: {src: 'img/pb_0552.jpg', tag: [49, 43.6], zoomAt: [49.4, 55]},
  ph_tangyuan: 'img/ph_tangyuan.jpg',
  ph_lost: 'img/ph_lost.jpg',
  ph_family: 'img/ph_family.jpg',
  ph_alley: 'img/ph_alley.jpg',
  ph_table: 'img/ph_table.jpg',
  ph_grave: 'img/ph_grave.jpg',
  ph_sn: 'img/ph_sn.jpg',
  ph_he: 'img/ph_he.jpg',
  ph_desk: 'img/ph_desk.jpg',
  live_lu: 'img/live_lu.jpg',
  tofu: 'img/tofu.jpg',
  watch: 'img/watch.jpg',
  qy_office: 'img/qy_office.jpg',
  launch_kv: 'img/launch_kv.jpg',
  end_model: 'img/end_model.jpg',
  end_expire: 'img/end_expire.jpg',
  end_fork: 'img/end_fork.jpg',
  end_dawn: 'img/end_dawn.jpg',
  end_court: 'img/end_court.jpg'
});
(function(){
  var css = [
    /* 成片已经做过监控质感，不再叠滤镜 */
    '.ty-pic-photo.ty-pic-cctv>img{filter:none}',
    /* A-17 的屏幕在成片里是一块白，指针改成深色才看得见 */
    '.ty-pic-photo .ty-ov-cur{background:#1c2026;box-shadow:0 0 .15cqw rgba(0,0,0,.6)}',
    /* 前台电子屏：比矢量版低一点 */
    '.ty-pic-photo.ty-pic-cam_front .ty-ov-led{translate:0 1.9cqw}',
    /* 茶水间白板 */
    '.ty-pic-photo.ty-pic-cam_tea .ty-ov-wb{translate:1.4cqw 2.6cqw}',
    /* 寻猫启事：纸是正的；左上角贴着猫的照片，“汤圆”往下让一点 */
    '.ty-pic-photo.ty-pic-ph_lost .ty-ov-box{left:18.5%!important;top:19.5%!important;width:62%!important;height:64%!important;transform:none!important}',
    '.ty-pic-photo.ty-pic-ph_lost .ty-ov-box>span:nth-child(2){top:30%!important}',
    '.ty-pic-photo.ty-pic-ph_lost .ty-ov-box>span:nth-child(3){top:33%!important}',
    /* 铭牌：深色拉丝金属，字改成浅色刻印；避开左侧两颗螺丝和右端的方块码 */
    '.ty-pic-photo.ty-pic-ph_sn .ty-ov-box{left:25%!important;top:40%!important;width:52.5%!important;height:30%!important;transform:rotate(3.8deg)!important}',
    '.ty-pic-photo.ty-pic-ph_sn .ty-ov-print{left:11%!important;color:#eef1f4!important;text-shadow:0 .08em .1em rgba(0,0,0,.75),0 0 .5em rgba(0,0,0,.45)}',
    /* 豆腐坊招牌 */
    '.ty-pic-photo.ty-pic-tofu .ty-ov-print{left:16%!important;width:71%!important;top:12.2%!important;font-size:8cqw!important}',
    /* 清源智媒前台标语：放在水滴徽标下面 */
    '.ty-pic-photo.ty-pic-qy_office .ty-ov-print{top:35%!important}'
  ].join('\n');
  var st = document.createElement('style'); st.id = 'ty-photo-css'; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);
})();
