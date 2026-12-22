'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const data = window.portfolio;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const hasHover = matchMedia('(hover: hover) and (pointer: fine)');
const limit = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const ease = t => t*t*(3-2*t);
const make = (tag, cls = '', content = '') => {
  const node = document.createElement(tag);
  node.className = cls;
  if (content) node.textContent = content;
  return node;
};

document.title = data.name + ' ' + data.english + ' — ' + data.title;
$$('[data-field]').forEach(el => el.textContent = data[el.dataset.field]);
$('.ticket-phone').href = 'tel:' + data.phone;
$('.ticket-email').href = 'mailto:' + data.email;
$('.resume').href = data.resume;
$('.resume').download = data.resume.split('/').pop();
$('meta[name=description]').content = data.name + '的作品集。' + data.bio;
if (data.logo) {
  if (!$('.logo img').src.startsWith('data:')) $('.logo img').src = data.logo;
}
else $('.logo img').replaceWith(make('span','custom-mark',data.initials));
for (const [sel,src] of [['.photo-model',data.badgePhoto],['.pixel',data.pixelPhoto],['.pop',data.popPhoto]]) {
  if(src) $(sel).style.background = 'url("'+src+'") center / cover no-repeat';
}
$$('.signature').forEach(el => {
  if(el.querySelector('img'))return;
  if (data.signature) {
    const img = make('img'); img.alt = ''; img.src = data.signature; el.append(img);
  } else el.textContent = data.english;
});
data.experience.forEach(item => {
  const row = make('div','job');
  row.append(make('strong','',item.position),make('b','',item.date),make('p','',item.text));
  $('#jobs').append(row);
});

// 天空、远处的字、花坡和终端各占一层。实际画布始终只有视口大小。
const hero = $('.hero'), land = $('.land'), about = $('.about');
const anchors = $$('.header nav a[href^="#"]');
const scrollIcon = $('.scroll'), header = $('.header');
const screenLink = $('.screen'), canvas = $('.zoom'), ctx = canvas.getContext('2d');
const terrain = $('.terrain'), title = $('.display'), autograph = $('.world>.signature');
const letters = $$('.display img'), orbit = $('#orbit'), front = $('#crt'), detail=$('#detail');
const mix = (a,b,t) => a+(b-a)*t;
const interval = (p,a,b) => ease(limit((p-a)/(b-a)));
const loaded = el => el.complete && el.naturalWidth > 0;
let stage, pending=0, current, oldProgress, refreshBadge=()=>{};
// 场景和电脑使用相同的绕拍角度、俯仰和相机距离。每张纹理 2 列 7 行。
const hillSheets = $$('#landscapes img'), flightPreview = $('#flight-preview');
// 花坡帧表只给画布取样，不能出现在透明的电脑屏幕下方。
const sweep = make('img');
sweep.decoding='async';
sweep.dataset.src='meadow-motion.webp';
const tileWidth=1344, tileHeight=284, perSheet=14;
let valley, composite, closeComposite, face, reflection;
let storedQ=-1, faceSource;
// 轻量图集上部为 8×8 个原机位，下部为 4×7 个花坡采样及正面近景。
// 每一层独立换回原图。orbit 本身含完整 64 帧，detail 只提高末段清晰度。
const previewY=8*178;
const fullScene=()=>loaded(orbit) && loaded(front) && hillSheets.every(loaded);

// 首屏本身包含原尺寸花坡和电脑。开始移动时才取动态贴图。
function requestLayer(img,priority='low'){
  if(!img?.dataset?.src)return;
  img.fetchPriority=priority;
  img.src=img.dataset.src;
  delete img.dataset.src;
}
function startLayers(){
  requestLayer(orbit,'high');
  requestLayer(sweep,'high');
  requestLayer(front);
  requestLayer(detail);
}
// 连续快速滑动时跳过已离开的机位，不让八张大图同时占满连接。
let hillTimer, requestedSheet=-1;
function refineHill(index){
  if(index===requestedSheet)return;
  requestedSheet=index;
  clearTimeout(hillTimer);
  hillTimer=setTimeout(()=>{
    requestLayer(hillSheets[index],'auto');
    if(index+1<hillSheets.length && !navigator.connection?.saveData)requestLayer(hillSheets[index+1]);
  },110);
}
function drawValley(q){
  const last=perSheet*hillSheets.length-1, frame=q*last;
  const sheet=Math.floor(frame/perSheet);
  if(q>0 && hillSheets[sheet]?.dataset?.src)refineHill(sheet);
  const hd=loaded(hillSheets[Math.floor(frame/perSheet)]) &&
    loaded(hillSheets[Math.floor(Math.ceil(frame)/perSheet)]);
  const c=valley, w=tileWidth, h=tileHeight;
  // 只用等宽的花坡原帧。弱网下先让首帧跟随机位，避免放大 336px 预览。
  if(!hd && !loaded(sweep) && loaded(terrain)){
    ctx.drawImage(terrain,-12,.634,24,24*h/w);
    return;
  }
  const count=hd?last:loaded(sweep)?14:27;
  const n=q*count, k=Math.floor(n), blend=n-k;
  // 相邻帧先补偿焦距，再合成。即使反向滚动，接触阴影也始终贴着机脚。
  const zoom=u=>1+1.73*u*u;
  const scale=zoom(q);
  function sample(index,weight){
    const ratio=scale/zoom(index/count);
    c.globalAlpha=weight;
    if(hd){
      const img=hillSheets[Math.floor(index/perSheet)], i=index%perSheet;
      c.drawImage(img,i%2*w,Math.floor(i/2)*h,w,h,w*(1-ratio)*.5,0,w*ratio,h*ratio);
    }else if(loaded(sweep)){
      const i=index%3, j=Math.floor(index/3);
      c.drawImage(sweep,i*w,j*h,w,h,w*(1-ratio)*.5,0,w*ratio,h*ratio);
    }else{
      // 顶端留一行透明像素，避免放大时采样到上一格的草地。
      c.drawImage(flightPreview,index%4*336,previewY+Math.floor(index/4)*71+1,336,70,
        w*(1-ratio)*.5,4*ratio,w*ratio,(h-4)*ratio);
    }
  }
  if(q!==storedQ){
    c.clearRect(0,0,w,h);
    c.globalCompositeOperation='source-over';
    sample(k,1-blend);
    if(blend>0){
      c.globalCompositeOperation='lighter';
      sample(k+1,blend);
    }
    storedQ=q;
  }
  const width=24/scale;
  ctx.drawImage(c.canvas,-width/2,.634,width,width*h/w);
}


// 终端的近景图以每米 800 像素渲染。开口沿曲面玻璃与橙色压条的交界走。
const glass = new Path2D('M -682 -506 Q 0 -527 682 -506 C 739 -504 771 -467 776 -416 Q 815 0 776 416 C 771 467 739 504 682 506 Q 0 527 -682 506 C -739 504 -771 467 -776 416 Q -815 0 -776 -416 C -771 -467 -739 -504 -682 -506 Z');
function buffer(w,h){
  const layer=make('canvas');
  layer.width=w; layer.height=h;
  return layer.getContext('2d');
}
function prepareScene(){
  storedQ=-1;
  valley ??= buffer(tileWidth,tileHeight);
  composite ??= buffer(512,356);
  closeComposite ??= buffer(1024,712);
  const source=loaded(front)?front:flightPreview;
  if(faceSource===source)return;
  faceSource=source;
  // 在原生纹理尺寸烘焙一次玻璃的暖光。滚动时不运行模糊滤镜。
  const rim=buffer(2800,2160);
  if(source===front)rim.drawImage(front,0,0);
  else rim.drawImage(flightPreview,1344,previewY,644,497,0,0,2800,2160);
  rim.translate(1400,808);
  rim.fillStyle='#fffcf6';
  for(const [blur,color] of [[146,'#ff902acc'],[65,'#ff9c10'],[22,'#ffb323']]){
    rim.shadowColor=color;
    rim.shadowBlur=blur;
    rim.fill(glass);
  }
  face=rim.canvas;
  if(reflection)return;
  const bloom=buffer(448,448);
  bloom.translate(224,224);
  const glow=bloom.createRadialGradient(0,0,51,0,0,212);
  glow.addColorStop(0,'rgba(255,181,70,.34)');
  glow.addColorStop(.45,'rgba(255,167,62,.16)');
  glow.addColorStop(1,'rgba(255,133,34,0)');
  bloom.fillStyle=glow;
  bloom.fillRect(-224,-224,448,448);
  reflection=bloom.canvas;
}
function backdrop(w,h,place){
  const c=buffer(canvas.width,canvas.height);
  c.scale(c.canvas.width/w,c.canvas.height/h);
  const sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#032a61');sky.addColorStop(.28,'#144781');
  sky.addColorStop(.75,'#337eb9');sky.addColorStop(1,'#56a0cc');
  c.fillStyle=sky; c.fillRect(0,0,w,h);
  c.save();
  c.translate(title.offsetLeft+title.offsetWidth/2,title.offsetTop+title.offsetHeight/2);
  c.rotate(-.35*Math.PI/180);
  for(const img of letters){
    if(!loaded(img))continue;
    c.drawImage(img,img.offsetLeft-title.offsetWidth/2,img.offsetTop-title.offsetHeight/2,img.offsetWidth,img.offsetHeight);
  }
  c.restore();
  const pen=autograph.querySelector('img'), sign=place(autograph);
  if(pen && loaded(pen)) c.drawImage(pen,...sign);
  else {
    c.font='600 '+getComputedStyle(autograph).fontSize+' Caveat,cursive';
    c.textBaseline='middle';c.textAlign='center';c.fillStyle='#fff0d8';
    c.fillText(data.english,sign[0]+sign[2]/2,sign[1]+sign[3]/2);
  }
  return c.canvas;
}
// 从远景到屏幕的距离变化。相邻段在节点处共用切线，避免突然变速。
const travel = [[0,0,0],[.1,.034,.61],[.2,.111,.97],[.32,.25,1.37],
  [.44,.419,1.48],[.55,.587,1.68],[.65,.762,1.45],[.745,.848,.62],
  [.86,.902,.50],[.965,.975,.86],[1,1,.28]];
function distanceAt(t){
  const i=travel.findIndex(([u])=>u>=t);
  if(i<=0) return t;
  const [a,x0,m0]=travel[i-1], [b,x1,m1]=travel[i], u=(t-a)/(b-a);
  return mix(x0,x1,ease(u))+(b-a)*u*(1-u)*mix(m0,-m1,u);
}
function cameraAt(p){
  const {w,h,x,y,unitX,unitY,end}=stage;
  const t=distanceAt(p), orbitTime=limit(p/.47), center=interval(p,.1,.68);
  const turn=1-Math.pow(1-ease(orbitTime),1/1.32);
  const sx=unitX*Math.pow(end/unitX,t), sy=unitY*Math.pow(end/unitY,t);
  const cx=mix(x,w*.5,turn), cy=mix(y,h*.5,center);
  return {cx,cy,sx,sy,turn,orbitTime};
}
// 按连续角度混合相邻两个 Blender 机位，保持半透明边缘的覆盖率。
// 最后 16 个角度使用两倍分辨率，避免键盘前沿在贴近时变糊。
function pose(turn){
  const n=turn*63, a=Math.floor(n), u=n-a;
  const c=n>47?closeComposite:composite;
  const {width:w,height:h}=c.canvas;
  c.clearRect(0,0,w,h);
  c.globalCompositeOperation='source-over';
  function sample(index,weight){
    c.globalAlpha=weight;
    if(index>=48 && loaded(detail)){
      const k=index-48;
      c.drawImage(detail,k%4*1024,Math.floor(k/4)*712,1024,712,0,0,w,h);
    }else if(loaded(orbit)){
      c.drawImage(orbit,index%8*512,Math.floor(index/8)*356,512,356,0,0,w,h);
    }else{
      c.drawImage(flightPreview,index%8*256,Math.floor(index/8)*178,256,178,0,0,w,h);
    }
  }
  sample(a,1-u);
  if(u>0){
    c.globalCompositeOperation='lighter';
    sample(a+1,u);
  }
  c.globalAlpha=1;
  return c.canvas;
}
function paintZoom(p,camera){
  const {w,h,sky} = stage;
  const {cx,cy,sx,sy,turn,orbitTime} = camera;
  ctx.setTransform(1,0,0,1,0,0);
  // 外壳铺满视口后，不再复制天空和标题。
  if(sx*1.18<w/2 || sy*.775<h/2) ctx.drawImage(sky,0,0);
  else ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  ctx.translate(cx,cy);
  ctx.scale(sx,sy);
  if(p>0)startLayers();
  if(cy+.634*sy<h) drawValley(orbitTime);
  const near=interval(p,.463,.512);
  if(near<1)ctx.drawImage(pose(turn),-2.36,-1.140305,4.72,3.281875);
  if(near>0){
    ctx.globalAlpha=near;
    ctx.drawImage(face,-1.75,-1.01,3.5,2.7);
    ctx.globalAlpha=1;
  }
  if(near<1){
    ctx.globalAlpha=1-near;
    ctx.globalCompositeOperation='lighter';
    ctx.drawImage(reflection,-2.06-.15*(1-turn),-1.85,4.12,3.7);
    ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=1;
  }
  // 到达正面前维持整块白色玻璃。档案固定在终点，随后只让边框从视口四周退出。
  const reveal=interval(p,.592,.749);
  if(reveal>0){
    ctx.scale(1/800,1/800);
    ctx.globalCompositeOperation='destination-out';
    ctx.globalAlpha=reveal;
    ctx.fill(glass);
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
  }
}

// 只接管首屏内的纵向滚轮。触摸滑动、系统缩放、其他章节仍用浏览器的原生行为。
let flight=null, waitForScene=0, waitExpired=false;
function stopFlight(){
  flight=null;
  clearTimeout(waitForScene);
  waitForScene=0;
}
// 首次操作早于图集到达时保留目标。加载失败或超时后放行，避免困在首屏。
function canFly(){
  return stage && (stage.ready || (ctx && !ctx.isContextLost?.() &&
    (loaded(flightPreview) || fullScene() || (!waitExpired && !flightPreview.complete))));
}
function releasePending(){
  if(!waitForScene)return;
  waitExpired=true;
  const to=flight?.to;
  stopFlight();
  if(to!=null)window.scrollTo({top:Math.round(to*stage.h),behavior:'instant'});
}
function startFlight(){
  if(stage.ready){requestDraw();return}
  if(!waitForScene)waitForScene=setTimeout(releasePending,1800);
}
function recoverCamera(){
  startLayers();
  hillSheets.forEach(img=>requestLayer(img));
  releasePending();
}
flightPreview.addEventListener('error',recoverCamera);
if(flightPreview.complete && !loaded(flightPreview))recoverCamera();
function requestDraw(){
  if (!pending) pending=requestAnimationFrame(draw);
}
function moveWheel(e){
  if(!canFly() || !e.cancelable || e.defaultPrevented ||
    e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !e.deltaY ||
    Math.abs(e.deltaX)>Math.abs(e.deltaY) || document.querySelector('dialog[open]')) return;
  const h=stage.h, y=scrollY;
  const by=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?h:1);
  if(y>h+.75 || (!flight && ((y<=0 && by<0) || (y>=h-.75 && by>0))))return;
  e.preventDefault();
  const p=flight?.p ?? limit(y/h);
  const wasRolling=flight?.kind==='wheel';
  const keep=wasRolling && (flight.to-p)*by>0;
  let to=limit((keep?flight.to:p)+by/limit(h,690,1000));
  if(by>0 && to>.95)to=1;
  if(by<0 && to<.04) to=0;
  // 改变方向时丢弃尚未走过的路程，始终从眼前这帧折返。
  flight={kind:'wheel',p,to,speed:keep?flight.speed:0,last:flight?.last??performance.now()};
  startFlight();
}
function advance(now){
  const f=flight;
  const dt=limit((now-f.last)/1000,0,.034);
  f.last=now;
  if(f.kind==='wheel'){
    // 临界阻尼的解析解。时间用秒计，在不同刷新率下走同一条曲线。
    const diff=f.to-f.p, omega=13, maxRate=diff<0 ? .75 : .525;
    const d=limit(diff,-2*maxRate/omega,2*maxRate/omega);
    const decay=Math.exp(-omega*dt), dv=(f.speed-omega*d)*dt;
    const next=f.p+d+(dv-d)*decay;
    f.speed=(f.speed-omega*dv)*decay;
    f.p=Math.abs(diff)<.00035 || (f.to-next)*diff<=0 ? f.to : next;
  } else {
    f.elapsed+=dt;
    const t=limit(f.elapsed/f.duration);
    // 仅在两端缓入和刹车，中段保留分镜的时间比例。
    const edge=.09;
    const ramp=u=>u*u/(2*edge);
    const value=t<edge?ramp(t):t>1-edge?1-edge-ramp(1-t):t-edge/2;
    f.p=t>=1 ? f.to : mix(f.from,f.to,value/(1-edge));
  }
  const y=Math.round(stage.h*f.p);
  if(scrollY!==y)window.scrollTo({top:y,behavior:'instant'});
  if(f.p===f.to) flight=null;
  else requestDraw();
  return f.p;
}
function playTo(to,seconds){
  const p=flight?.p ?? limit(scrollY/stage.h);
  if(p===to){stopFlight();return}
  flight={kind:'play',from:p,p,to,duration:Math.max(.32,Math.abs(p-to)*seconds),elapsed:0,last:performance.now()};
  startFlight();
}
function draw(now){
  pending=0;
  if(!stage) return;
  const {h,works,contact,ready} = stage;
  const p=flight && ready ? advance(now) : limit(scrollY/h);
  const simple=!ready;
  const complete=p>=1;
  if (oldProgress!==p){
    const useCamera=!simple&&!complete;
    const moving=useCamera && p>0;
    const startAbout=simple ? .52 : .738;
    hero.style.visibility=complete?'hidden':'';
    if(hero.inert!==(p>=startAbout)) hero.inert=p>=startAbout;
    if(about.inert!==(p<startAbout)) about.inert=p<startAbout;
    hero.classList.toggle('opaque',useCamera&&p<.566);
    document.body.classList.toggle('room-lit',complete);
    // 静止状态使用与画布相同机位的原帧图层，标题、签名仍独立排版。
    const poster=p===0 && loaded(terrain);
    hero.classList.toggle('painted',ready&&!poster);
    hero.classList.toggle('in-transit',moving);
    hero.style.opacity=simple?1-interval(p,.16,.83):'';
    scrollIcon.style.opacity=1-interval(p,0,.14);
    const camera=cameraAt(useCamera?p:0);
    if(useCamera&&!poster)paintZoom(p,camera);
    if(p<startAbout){
      const {cx,cy,sx,sy,turn}=camera;
      screenLink.style.transform='translate3d('+(cx-sx*(1-.065*(1-turn)))+'px,'+(cy-sy*.645)+'px,0) scale('+
        (sx*mix(1.55,1.98,turn)/100)+','+(sy*1.29/100)+')';
    }
    oldProgress=p;
  }
  const pos=scrollY;
  const section=pos+h*.4>=contact?3:pos+h*.4>=works?2:p>(simple ? .57 : .71)?1:0;
  if(current!==section){
    current=section;
    anchors.forEach((link,i)=>i===section?link.setAttribute('aria-current','location'):link.removeAttribute('aria-current'));
    document.body.dataset.section=current;
  }
  header.classList.toggle('over-paper',pos>h*1.025&&pos<works-h*.04);
  refreshBadge();
}
function measure(){
  const h=$('.step').offsetHeight, w=hero.offsetWidth;
  if(!h||!w)return;
  const frame=hero.getBoundingClientRect();
  const place=el=>{
    const box=el.getBoundingClientRect();
    return [box.left-frame.left,box.top-frame.top,box.width,box.height];
  };
  const field=place(land), [left,top,lw,lh]=field;
  const ready=!!ctx && !ctx.isContextLost?.() && (loaded(flightPreview) || fullScene());
  stage={h,w,ready,field,x:left+lw*842/1672,y:top+lh*525/941,
    unitX:lw*71.4/1672,unitY:lh*77/941,end:Math.max(w*.583,h*.903),
    works:$('#portfolio').getBoundingClientRect().top+scrollY,
    contact:$('#contact').getBoundingClientRect().top+scrollY};
  if(ready){
    clearTimeout(waitForScene);
    waitForScene=0;
    const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(3600000/(w*h)),4096/Math.max(w,h));
    const width=Math.max(1,Math.round(w*ratio)), height=Math.max(1,Math.round(h*ratio));
    if(canvas.width!==width || canvas.height!==height){canvas.width=width;canvas.height=height}
    prepareScene();
    stage.sky=backdrop(w,h,place);
  }else if(flight && !waitForScene)stopFlight();
  oldProgress=-1;
  requestDraw();
}
let measuring=0;
function invalidate(){
  if(!measuring)measuring=requestAnimationFrame(()=>{measuring=0;measure()});
}
addEventListener('wheel',moveWheel,{passive:false});
addEventListener('touchstart',stopFlight,{passive:true});
addEventListener('pointerdown',stopFlight,{passive:true});
addEventListener('keydown',e=>{
  if(['Tab','Escape','ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key)) stopFlight();
});
addEventListener('popstate',stopFlight);
addEventListener('scroll',requestDraw,{passive:true});
addEventListener('resize',invalidate);
addEventListener('load',invalidate);
motion.addEventListener('change',invalidate);
canvas.addEventListener('contextlost',invalidate);
canvas.addEventListener('contextrestored',invalidate);
document.fonts.ready.then(invalidate);
const sizes=new ResizeObserver(invalidate);
sizes.observe(about);sizes.observe(hero);
for(const img of [...$$('.world img'),flightPreview,front]) img.addEventListener('load',invalidate);
for(const img of [orbit,detail,sweep,...hillSheets]) img.addEventListener('load',()=>{
  if(!stage?.ready){if(fullScene())invalidate();return}
  storedQ=oldProgress=-1;
  requestDraw();
});
measure();

$$('a[href^="#"]').forEach(link=>link.addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
  event.preventDefault();
  const dest=link.getAttribute('href');
  if(location.hash!==dest){try{history.pushState(null,'',dest)}catch(e){if(e.name!=='SecurityError')throw e}}
  // 鼠标和触屏共用同一段镜头。减少动态效果时，键盘仍可通过顶部导航直达。
  const skipCamera=motion.matches && event.detail===0 && !hero.contains(link);
  if(!skipCamera && canFly() && scrollY<=stage.h+.75 && (dest==='#home'||dest==='#about')){
    playTo(dest==='#about'?1:0,hero.contains(link)?4.1:2.2);
    return;
  }
  stopFlight();
  const top=$(dest).getBoundingClientRect().top+scrollY;
  window.scrollTo({top,behavior:motion.matches?'instant':'smooth'});
}));

// 用悬点与卡片之间的距离控制织带伸长，用有阻尼的弹簧还原工牌摆动。
const badge = $('.badge'), strap = $('.hanger'), card = $('.polaroid');
let drag = null, animID = 0, x = 0, y = 0, vx = 0, vy = 0, lastT = 0;
let swung = false, strapLength = 1;
const strapSize = new ResizeObserver(()=>{
  strapLength=Math.max(1,badge.offsetTop-strap.offsetHeight*.07);
});
strapSize.observe(badge);
strapSize.observe(strap);
function paintBadge(){
  const len = strapLength;
  const angle = Math.atan2(x,len + y);
  const lean = limit(-angle*.52 + vx*.002,-.57,.57);
  const tilt = limit(-vx*.34,-16,16);
  badge.style.transform = 'translate3d('+x+'px,'+y+'px,0) rotate('+lean+'rad) perspective(800px) rotateY('+tilt+'deg)';
  strap.style.transform = 'translate3d('+x+'px,'+y+'px,0) rotate('+(-angle*.54)+'rad)';
}
function tick(now){
  const dt = Math.min(2.2,(now-lastT)/16.67) || 1;
  lastT = now;
  vx = (vx - x*.041*dt)*Math.pow(.916,dt);
  vy = (vy - y*.069*dt)*Math.pow(.872,dt);
  x += vx * dt; y += vy * dt;
  if (Math.abs(x)+Math.abs(y)+Math.abs(vx)+Math.abs(vy) < .35 || motion.matches) {
    x = y = vx = vy = animID = 0;
  } else animID = requestAnimationFrame(tick);
  paintBadge();
}
function flick(tap){
  if (motion.matches) {x=y=vx=vy=0; paintBadge();return;}
  if (tap){vx = -badge.offsetWidth*.082;vy = 1.8;}
  cancelAnimationFrame(animID);
  lastT = performance.now();
  animID = requestAnimationFrame(tick);
}
badge.addEventListener('pointerdown', e => {
  if (drag || e.button !== 0) return;
  cancelAnimationFrame(animID);
  badge.setPointerCapture(e.pointerId);
  const scale = badge.parentElement.getBoundingClientRect().width/badge.parentElement.offsetWidth;
  drag = {id:e.pointerId,startX:e.clientX-x*scale,startY:e.clientY-y*scale,from:e.clientX,top:e.clientY,moved:false,scale};
});
badge.addEventListener('pointermove', e => {
  if (e.pointerId !== drag?.id) return;
  const w = badge.offsetWidth;
  const a = limit((e.clientX-drag.startX)/drag.scale,-w*.68,w*1.14);
  const b = limit((e.clientY-drag.startY)/drag.scale,-badge.offsetTop*.6,w*.32);
  vx = limit(a-x,-13,13); vy = limit(b-y,-8,8);
  x=a; y=b;
  if (Math.hypot(e.clientX-drag.from,e.clientY-drag.top)>4) drag.moved = true;
  paintBadge();
});
badge.addEventListener('lostpointercapture', e => {
  if (drag?.id !== e.pointerId) return;
  flick(!drag.moved); drag = null;
});
badge.addEventListener('click',e => {if(e.detail===0)flick(true)});
refreshBadge = () => {
  if(scrollY>=stage.h*.88 && scrollY<stage.works && !swung && !drag){swung=true;flick(true)}
  if(scrollY<stage.h*.08)swung=false;
};
let pinnedPhoto = false;
function photoState(open){
  card.classList.toggle('active',open);
  card.setAttribute('aria-pressed',String(pinnedPhoto));
}
card.addEventListener('pointerenter',e => {if(e.pointerType==='mouse'&&hasHover.matches)photoState(true)});
card.addEventListener('pointerleave',()=>photoState(pinnedPhoto));
card.addEventListener('click',()=>{pinnedPhoto=!pinnedPhoto;photoState(pinnedPhoto)});

// 列表和详情共用一个项目索引。预览在左侧文字与箭头之间跟随指针。
const list = $('.work-list'), preview = $('.preview'), film = $('.film'), highlight = $('.highlight');
const dialog = $('#case'), works = data.projects, two = n => String(n+1).padStart(2,'0');
function loadCovers(){
  for(const img of [...list.querySelectorAll('img[data-src]'),...film.querySelectorAll('img[data-src]')]){
    requestLayer(img,'auto');
  }
}
const rows = works.map((work,i)=>{
  const row = make('button','row');
  row.type='button';
  row.setAttribute('aria-haspopup','dialog');
  const info = make('span','info');
  const subtitle=work.name+(work.gallery||work.heading?' / ':'　/　')+work.category;
  info.append(make('span','title',work.title),make('span','category',subtitle));
  const cover=make('span','work-thumb');
  const thumbnail=make('img');
  thumbnail.decoding='async';
  thumbnail.dataset.src=work.thumbnail||work.preview||work.image;
  thumbnail.alt='';
  cover.append(thumbnail);
  cover.classList.toggle('sheet',!!work.gallery);
  cover.classList.toggle('drama-cover',!!work.media||!!work.book);
  film.append(cover.cloneNode(true));
  row.append(make('span','num',two(i)),info,cover);
  row.insertAdjacentHTML('beforeend','<svg class="arrow" aria-hidden="true" viewBox="0 0 38 30"><use href="#arrow"/></svg>');
  row.addEventListener('pointermove',e=>{if(e.pointerType==='mouse' && hasHover.matches)focusWork(i,e)});
  row.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse' && hasHover.matches)focusWork(i,e)});
  row.addEventListener('focus',()=>{if(row.matches(':focus-visible')) focusWork(i)});
  row.addEventListener('click',()=>openWork(i));
  list.append(row);
  return row;
});
if('IntersectionObserver' in window){
  const coversObserver=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)){loadCovers();coversObserver.disconnect()}
  },{rootMargin:'65% 0px'});
  coversObserver.observe(list);
  $('.header nav a[href="#portfolio"]').addEventListener('click',loadCovers,{once:true});
}else loadCovers();
let selected = 0, goalX,goalY,posX,posY,frame=0;
function glide(){
  const speed = motion.matches ? 1 : .19;
  const ddx=(goalX-posX)*speed, ddy=(goalY-posY)*speed;
  posX+=ddx;posY+=ddy;
  const rest = Math.abs(ddx)+Math.abs(ddy) < .075 || motion.matches;
  const rot = rest ? 0 : limit(ddx*.175,-10,10), incline = rest?0:limit(ddy*.19,-9,9);
  preview.style.transform = 'translate3d('+posX+'px,'+posY+'px,0) translate(-50%,-50%) perspective(960px) rotateZ('+rot*.32+'deg) rotateY('+rot+'deg) rotateX('+(-incline)+'deg)';
  frame = rest ? 0 : requestAnimationFrame(glide);
}
function focusWork(i,e,reset=false){
  if (reset || i!==selected){
    rows[selected].classList.remove('on');
    selected = i;
    rows[i].classList.add('on');
    preview.classList.toggle('series-preview',!!works[i].gallery);
    film.style.transform='translate3d(0,'+(-100*i)+'%,0)';
    highlight.style.height = rows[i].offsetHeight+'px';
    highlight.style.transform = 'translateY('+rows[i].offsetTop+'px)';
  }
  if (preview.offsetWidth === 0) return;
  const bounds=list.getBoundingClientRect(), pw=preview.offsetWidth/2;
  const minX = Math.min(bounds.width*.62, rows[i].querySelector('.info').offsetWidth+pw+bounds.width*.08);
  goalX=e ? limit(e.clientX-bounds.left,minX,bounds.width-pw-bounds.width*.065) : bounds.width*.658;
  const margin = preview.offsetHeight*.5;
  goalY=limit(e ? e.clientY-bounds.top : rows[i].offsetTop+rows[i].offsetHeight/2, works[i].gallery ? margin : margin*.86, bounds.height-margin*.76);
  if (reset){posX=goalX;posY=goalY}
  if (!frame) frame = requestAnimationFrame(glide);
}
new ResizeObserver(()=>focusWork(selected,null,true)).observe(list);
focusWork(0,null,true);

// 作品索引和海报页码分开管理。第 0 页为整张合集，1–18 为各自的海报。
const caseStage=$('.case-stage'), visual=$('.case-image');
const mediaMark=$('.media-mark');
const posterGrid=$('.poster-grid'), posterCount=$('#poster-count'), allPosters=$('#poster-overview');
const prevPage=$('#poster-prev'), nextPage=$('#next-case');
const nextWorkLabel=nextPage.textContent;
let openIndex=0, page=0, swipeStart=null, art=$('.case-cover');
let hoverLoad, nearbyLoad;

// 每张图独占一个节点。已显示的节点不改 src，避免浏览器下载新图时保留上一帧。
function picture(src,priority='auto'){
  const image=new Image();
  image.className='case-cover';
  image.draggable=false;
  image.decoding='async';
  image.fetchPriority=priority;
  image.src=src;
  return image;
}
// 水印随原图、快速预览或视频的实际画幅定位，黑边不计入宽高。
function updateMediaRatio(event){
  if(event && event.target!==art)return;
  const video=art instanceof HTMLVideoElement;
  const w=video?art.videoWidth:art.naturalWidth;
  const h=video?art.videoHeight:art.naturalHeight;
  const ratio=w && h ? w/h : video ? 9/16 : works[openIndex].gallery ? 3/4 : 16/9;
  visual.style.setProperty('--media-ratio',ratio);
}
for(const type of ['load','loadedmetadata','resize'])visual.addEventListener(type,updateMediaRatio,true);
function displayPicture(image,alt){
  image.alt=alt;
  if(art!==image){
    art.replaceWith(image);
    art=image;
    updateMediaRatio();
  }
}
function showCover(work,full,alt){
  if(!work.thumbnail || loaded(full)){
    displayPicture(full,alt);
    return;
  }
  const small=picture(work.thumbnail,'high');
  displayPicture(small,alt);
  full.addEventListener('load',()=>{
    if(art===small && works[openIndex]===work && dialog.open)displayPicture(full,alt);
  },{once:true});
}
const galleryCaches=new WeakMap();
function cacheFor(work){
  if(!galleryCaches.has(work)){
    const quick=[work.preview,...(work.gallery.previews||[])].map(src=>{
      const image=picture(src);
      image.decode?.().catch(()=>{}); // 预解码失败时仍可等高清图就绪。
      return image;
    });
    galleryCaches.set(work,{quick,originals:new Map()});
  }
  return galleryCaches.get(work);
}
function loadPoster(work,n,priority='low'){
  const {originals}=cacheFor(work);
  let entry=originals.get(n);
  if(entry){
    if(priority==='high')entry.image.fetchPriority='high';
    originals.delete(n);
  }else{
    const image=picture(n===0?work.image:work.gallery.files[n-1],priority);
    entry={image,ready:false};
    const finish=()=>{
      entry.ready=loaded(image);
      if(!entry.ready && originals.get(n)===entry) originals.delete(n);
      return entry.ready;
    };
    entry.decoded=image.decode ? image.decode().then(finish,finish) :
      new Promise(resolve=>{image.onload=image.onerror=()=>resolve(finish())});
  }
  originals.set(n,entry);
  // 常驻合集，另外只保留最近六张高清单图。
  if(originals.size>6+Number(originals.has(0))){
    for(const key of originals.keys()){
      if(key!==0){originals.delete(key);break}
    }
  }
  return entry;
}
works.forEach((work,i)=>{
  if(!work.gallery)return;
  let fetching=false;
  const warm=()=>{
    if(!fetching && !work.gallery.previews){
      fetching=true;
      const script=document.createElement('script');
      script.src='narrative-previews.js';
      script.fetchPriority='low';
      script.onload=()=>{
        work.gallery.previews=window.narrativePreviews;
        const cache=galleryCaches.get(work);
        if(cache && cache.quick.length===1)
          cache.quick.push(...work.gallery.previews.map(src=>picture(src)));
      };
      script.onerror=()=>{fetching=false};
      document.head.append(script);
    }
    loadPoster(work,0);
  };
  rows[i].addEventListener('pointerenter',warm,{once:true});
  rows[i].addEventListener('focus',warm,{once:true});
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){warm();observer.disconnect()}
    },{rootMargin:'160px'});
    observer.observe(rows[i]);
  }
});

function showPoster(number){
  const work=works[openIndex], gallery=work.gallery;
  if(!gallery) return;
  clearTimeout(hoverLoad);
  clearTimeout(nearbyLoad);
  const {files,titles}=gallery, total=files.length;
  page=limit(number,0,total);
  const index=page-1, overview=!page, target=page;
  const wasFocused=overview && (document.activeElement===allPosters || document.activeElement===prevPage);
  const alt=overview ? work.alt : '海报 '+two(index)+'，'+titles[index];
  const entry=loadPoster(work,target,'high');
  const quick=cacheFor(work).quick[target];

  // 预览、热区、页码在同一帧更新。高清图只有在仍然浏览此页时才能替换预览。
  displayPicture(entry.ready||!quick ? entry.image : quick,alt);
  if(!entry.ready && quick){
    entry.decoded.then(ready=>{
      if(ready && dialog.open && works[openIndex]===work && page===target && art===quick){
        displayPicture(entry.image,alt);
      }
    });
  }
  dialog.classList.toggle('overview',overview);
  posterGrid.hidden = !overview;
  mediaMark.dataset.fit=posterGrid.children[index]?.dataset.fit||'';
  allPosters.hidden=prevPage.hidden=overview;
  posterCount.hidden=false;
  posterCount.textContent=overview ? '海报合集　·　'+total+' 张' : two(index)+' / '+total;
  const lastPoster=page===total;
  nextPage.classList.toggle('next-work',lastPoster);
  nextPage.textContent=lastPoster ? nextWorkLabel : '下一页';
  if(wasFocused) nextPage.focus({preventScroll:true});

  // 只延后预取，连续翻页不会滞留在中间页。
  nearbyLoad=setTimeout(()=>{
    if(!dialog.open || works[openIndex]!==work || page!==target)return;
    if(target<total)loadPoster(work,target+1);
    if(target>1)loadPoster(work,target-1);
  },80);
}

function configureGallery(work){
  const {columns,rows,titles}=work.gallery;
  // 部分海报的片名靠近底边，合集和单张共用同一套署名留白。
  const fit={1:'compact',5:'tight',9:'compact',10:'compact',13:'tight',14:'compact',18:'compact'};
  visual.style.setProperty('--columns',columns);
  visual.style.setProperty('--rows',rows);
  const items=document.createDocumentFragment();
  for(let i=0;i<columns*rows;i++){
    const cell=make('button');
    cell.type='button';
    cell.dataset.fit=fit[i+1]||'';
    cell.setAttribute('aria-label','查看第 '+(i+1)+' 张海报，'+titles[i]);
    cell.addEventListener('pointerenter',e=>{
      if(e.pointerType!=='mouse')return;
      clearTimeout(hoverLoad);
      hoverLoad=setTimeout(()=>loadPoster(work,i+1),90);
    });
    cell.addEventListener('pointerleave',()=>clearTimeout(hoverLoad));
    cell.addEventListener('click',()=>{showPoster(i+1);nextPage.focus({preventScroll:true})});
    items.append(cell);
  }
  posterGrid.replaceChildren(items);
  showPoster(0);
}

// 短剧图文页与全屏媒体共用左右翻页，项目编号不随页码变化。
const dramaNav=$('.drama-nav'), dramaStatus=$('#drama-status');
const dramaPrev=$('#drama-prev'), dramaNext=$('#drama-next');
const dramaCaption=$('.drama-caption'), dramaOverview=$('#drama-overview');
const dramaStart=$('#drama-start'), dramaError=$('#drama-error');
const dramaList=$('#drama-list'), dramaChoose=$('#drama-choose');
const caseActions=$('.case-actions'), chartOpen=$('#chart-open');
const chartZoom=$('#chart-zoom'), chartPlay=$('#chart-play');
// 简介占第 0 页。有热榜时它占第 1 页，片单始终只计算视频。
const firstClip=work=>work.feature?2:1;
let dramaPage=0;
let clipVolume=1, clipMuted=false;
let activePlayer;
function togglePlaylist(show){
  dramaList.hidden=!show;
  dramaChoose.setAttribute('aria-expanded',String(show));
  dramaChoose.setAttribute('aria-label',(show?'收起':'打开')+(works[openIndex].mediaType||'短剧')+'片单');
  if(show){
    const clips=works[openIndex].media;
    const offset=firstClip(works[openIndex]), selectedClip=dramaPage-offset;
    dramaList.replaceChildren(...clips.map((clip,i)=>{
      const entry=make('button');
      entry.type='button';
      const thumb=make('img');
      thumb.src=clip.poster;
      thumb.alt='';
      const preview=make('span','clip-thumb');
      preview.append(thumb);
      entry.append(make('span','',two(i)),preview,make('strong','',clip.title),make('small','',clip.episode+' · '+clip.duration));
      if(i===selectedClip)entry.setAttribute('aria-current','true');
      entry.addEventListener('click',()=>{
        if(i===selectedClip)togglePlaylist(false);
        else showDrama(i+offset,true);
        dramaChoose.focus({preventScroll:true});
      });
      return entry;
    }));
    dramaList.children[selectedClip].focus();
  }
}
function stopClip(){
  togglePlaylist(false);
  dramaError.hidden=true;
  if(art instanceof HTMLVideoElement){
    clipVolume=art.volume;
    clipMuted=art.muted;
    activePlayer?.destroy();
    activePlayer=null;
    art.pause();
    art.onerror=null;
    art.removeAttribute('src');
    art.load();
  }
}
function setChartZoom(zoomed){
  dialog.classList.toggle('zoomed',zoomed);
  chartZoom.setAttribute('aria-label',zoomed?'缩小漫剧热榜':'放大漫剧热榜');
  visual.scrollTop=0;
  visual.scrollLeft=0;
}
function showDrama(at,play=art instanceof HTMLVideoElement && !art.paused){
  const work=works[openIndex];
  const pages=work.media;
  const offset=firstClip(work), count=pages.length+offset;
  dramaPage=(at+count)%count;
  const chart=dramaPage===1 && !!work.feature;
  const slide=chart?work.feature:dramaPage?pages[dramaPage-offset]:work;
  const wasExpanded=dialog.classList.contains('screening');
  dialog.classList.toggle('screening',dramaPage!==0);
  dialog.classList.toggle('ranking',chart);
  setChartZoom(false);
  dramaCaption.hidden=!dramaPage;
  caseActions.hidden=!!dramaPage;
  dramaStart.hidden=!pages.length;
  chartOpen.hidden=!work.feature;
  chartZoom.hidden=chartPlay.hidden=!chart;
  $('#drama-caption').hidden=dramaChoose.hidden=!slide.video;
  const kind=work.mediaType||'短剧';
  $('#drama-start b').textContent='播放'+kind;
  $('#drama-start span').textContent=pages.length+' '+(work.mediaUnit||'部');
  $('.play-center').setAttribute('aria-label','播放'+kind);
  dramaList.setAttribute('aria-label',kind+'片单');
  const caption=slide.video ? slide.title+' '+slide.episode : slide.alt;
  stopClip();
  if (slide.video){
    $('#drama-caption strong').textContent=slide.title;
    $('#drama-caption small').textContent=slide.episode;
    $('#drama-choose span').textContent=two(dramaPage-offset)+' / '+two(pages.length-1);
    const video=make('video','case-cover');
    video.playsInline=true;
    video.muted=clipMuted;
    if(video.volume!==clipVolume)video.volume=clipVolume;
    video.preload='auto';
    video.setAttribute('aria-label',caption);
    if(slide.poster)video.poster=slide.poster;
    displayPicture(video,caption);
    activePlayer=window.createDramaPlayer(video,caseStage,slide,play);
  }else if(!dramaPage){
    showCover(work,picture(work.image,'high'),caption);
  }else if(art.getAttribute('src')!==slide.image){
    displayPicture(picture(slide.image,'high'),caption);
  }
  dramaStatus.textContent=(chart?slide.title:dramaPage?caption:kind+'项目简介')+'，第 '+(dramaPage+1)+' 页，共 '+count+' 页';
  $('.case-inner').scrollTop=0;
  if(wasExpanded!==!!dramaPage && !motion.matches && dialog.open){
    visual.getAnimations().forEach(a=>a.cancel());
    visual.animate([{opacity:.88},{opacity:1}],{duration:120,easing:'ease-out'});
  }
}
function playFirstClip(){
  showDrama(firstClip(works[openIndex]),true);
  dramaNext.focus({preventScroll:true});
}
dramaStart.addEventListener('click',playFirstClip);
chartPlay.addEventListener('click',playFirstClip);
chartOpen.addEventListener('click',()=>{
  showDrama(1);
  chartZoom.focus({preventScroll:true});
});
chartZoom.addEventListener('click',()=>setChartZoom(!dialog.classList.contains('zoomed')));
visual.addEventListener('click',e=>{
  if(dialog.classList.contains('ranking') && e.target===art)chartZoom.click();
});
$('#drama-retry').addEventListener('click',()=>showDrama(dramaPage,true));
dramaChoose.addEventListener('click',()=>togglePlaylist(dramaList.hidden));
dialog.addEventListener('pointerdown',e=>{
  if(!dramaList.hidden && !dramaList.contains(e.target) && !dramaChoose.contains(e.target))togglePlaylist(false);
});
dialog.addEventListener('cancel',e=>{
  if(!dramaList.hidden){
    e.preventDefault();
    togglePlaylist(false);
    dramaChoose.focus({preventScroll:true});
  }
});
dramaPrev.addEventListener('click',()=>stepCase(-1));
dramaNext.addEventListener('click',()=>stepCase(1));
dramaOverview.addEventListener('click',()=>{showDrama(0);dramaNext.focus({preventScroll:true})});

// 设定集的目录不占页码，每个目录入口指向本组海报。
const bookIndex=$('#book-index'), bookBar=$('#book-bar'), bookWindow=$('.book-window');
const bookZoom=$('#book-zoom'), bookHome=$('#book-home');
let bookPages=[], bookPage=0, bookWarm;
const bookImages=new Map();
function bookImage(src,priority){
  let image=bookImages.get(src);
  if(!image || (image.complete && !image.naturalWidth))image=picture(src,priority);
  image.fetchPriority=priority;
  bookImages.delete(src);
  bookImages.set(src,image);
  if(bookImages.size>5)bookImages.delete(bookImages.keys().next().value);
  return image;
}
function zoomBook(zoom,event){
  let x=dialog.classList.contains('book-poster') ? .5 : 0, y=0;
  if(zoom && event && art.naturalWidth){
    // 点击位置按实际画面换算，去掉 object-fit: contain 留下的黑边。
    const rect=art.getBoundingClientRect();
    const scale=Math.min(rect.width/art.naturalWidth,rect.height/art.naturalHeight);
    x=.5+(event.clientX-rect.left-rect.width/2)/(scale*art.naturalWidth);
    y=.5+(event.clientY-rect.top-rect.height/2)/(scale*art.naturalHeight);
  }
  dialog.classList.toggle('zoomed',zoom);
  bookZoom.setAttribute('aria-label',zoom?'缩小还原':'放大查看');
  $('#book-zoom span').textContent=zoom?'还原':'放大';
  bookWindow.scrollLeft=zoom?x*visual.clientWidth-bookWindow.clientWidth/2:0;
  bookWindow.scrollTop=zoom?y*visual.clientHeight-bookWindow.clientHeight/2:0;
}
function showBook(at){
  const work=works[openIndex], total=bookPages.length;
  if(at>total){
    openWork(openIndex+1);
    nextPage.focus({preventScroll:true});
    return;
  }
  clearTimeout(bookWarm);
  if(dialog.classList.contains('zoomed'))zoomBook(false);
  bookPage=at<0?total:at;
  const sheet=bookPages[bookPage-1];
  const label=sheet ? sheet.title+' · '+sheet.kind : work.alt;
  dialog.classList.toggle('reading',!!sheet);
  dialog.classList.toggle('book-poster',!!sheet?.poster);
  bookBar.hidden=!sheet;
  mediaMark.dataset.fit=sheet?.fit||'';
  dramaNext.setAttribute('aria-label',bookPage===total?'下一件作品':'下一页');
  if(sheet)displayPicture(bookImage(sheet.image,'high'),label);
  else showCover(work,bookImage(work.image,'high'),label);
  if(sheet){
    $('#book-info strong').textContent=sheet.title;
    $('#book-info span').textContent=sheet.kind;
    $('#book-info small').textContent=two(bookPage-1)+' / '+total;
  }
  $('.case-inner').scrollTop=0;
  if(bookPage<total)bookWarm=setTimeout(()=>bookImage(bookPages[bookPage].image,'low'),100);
}
function configureBook(work){
  dramaStatus.textContent='';
  bookPages=[];
  bookIndex.replaceChildren(...work.book.map((group,chapter)=>{
    const start=bookPages.length+1;
    bookPages.push({chapter,title:group.title,kind:'海报',image:group.poster,poster:true,fit:group.fit});
    group.sheets.forEach((image,i)=>bookPages.push({chapter,title:group.title,kind:'美术设定 '+two(i),image}));
    const entry=make('button'), thumb=make('span','book-thumb');
    entry.type='button';
    entry.setAttribute('aria-label','查看'+group.title+'海报与设定');
    const img=make('img');
    img.alt='';
    img.src=group.poster;
    thumb.append(img);
    entry.append(thumb,make('span','book-title',group.title));
    entry.addEventListener('click',()=>{
      showBook(start);
      dramaNext.focus({preventScroll:true});
    });
    return entry;
  }));
  $('#case-credit').textContent=work.book.length+' 组作品 · '+bookPages.length+' 页';
  nextPage.textContent='开始翻阅';
  showBook(0);
}
bookHome.addEventListener('click',()=>{
  const {chapter}=bookPages[bookPage-1];
  showBook(0);
  bookIndex.children[chapter].focus({preventScroll:true});
});
bookZoom.addEventListener('click',()=>zoomBook(!dialog.classList.contains('zoomed')));
// 放大后可用鼠标拖动画面，触屏保留浏览器的双向滚动。
let bookDrag=null;
visual.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse' || e.button!==0 || e.target!==art || !dialog.matches('.artbook.zoomed'))return;
  bookDrag={id:e.pointerId,x:e.clientX,y:e.clientY,left:bookWindow.scrollLeft,top:bookWindow.scrollTop};
});
visual.addEventListener('pointermove',e=>{
  if(bookDrag?.id!==e.pointerId || !(e.buttons&1))return;
  const dx=e.clientX-bookDrag.x,dy=e.clientY-bookDrag.y;
  if(!visual.hasPointerCapture(e.pointerId)){
    if(Math.hypot(dx,dy)<4)return;
    visual.setPointerCapture(e.pointerId);
    visual.classList.add('panning');
  }
  bookWindow.scrollLeft=bookDrag.left-dx;
  bookWindow.scrollTop=bookDrag.top-dy;
});
for(const type of ['pointerup','pointercancel'])window.addEventListener(type,e=>{
  if(bookDrag?.id!==e.pointerId)return;
  bookDrag=null;
  visual.classList.remove('panning');
});
visual.addEventListener('click',e=>{
  if(dialog.classList.contains('reading') && e.target===art)zoomBook(!dialog.classList.contains('zoomed'),e);
});
dialog.addEventListener('cancel',e=>{
  if(dialog.matches('.artbook.zoomed')){
    e.preventDefault();
    zoomBook(false);
  }
});

function openWork(index){
  const i=(index+works.length)%works.length, work=works[i];
  stopClip();
  openIndex=i;
  focusWork(i);
  clearTimeout(bookWarm);
  dialog.classList.remove('screening','ranking','zoomed','reading','book-poster');
  dialog.classList.toggle('artbook',!!work.book);
  dialog.classList.toggle('drama',!!work.media||!!work.book);
  bookIndex.hidden=!work.book;
  bookBar.hidden=true;
  $('#book-zoom span').textContent='放大';
  bookZoom.setAttribute('aria-label','放大查看');
  dramaNext.setAttribute('aria-label','下一页');
  dialog.classList.toggle('ukiyo',work.name==='Ukiyo');
  dialog.classList.toggle('huaxu',work.name==='Huaxu');
  dramaNav.hidden=!work.media && !work.book;
  caseActions.hidden=true;
  dramaCaption.hidden=true;
  const series=!!work.gallery;
  dialog.classList.toggle('series',series);
  dialog.classList.remove('overview');
  const heading=$('#case-heading');
  $('#case-type').textContent=series?'':work.label||[work.category,work.year].filter(Boolean).join('　·　');
  $('#case-index').textContent=series?two(i):two(i)+' / '+two(works.length-1);
  heading.textContent=series?work.title:work.heading||work.name+'　'+work.title;
  $('#case-subtitle').hidden=!work.subtitle;
  $('#case-subtitle').textContent=work.subtitle||'';
  $('#case-intro').textContent=series?'':work.intro||'';
  $('#case-detail').textContent=series?'':work.detail||'';
  $('#case-credit').textContent=series || !work.role ? '' : work.role+'\n'+work.tools;
  if(series){
    heading.append(make('span','series-subtitle',work.name+' / '+work.category));
    configureGallery(work);
  }else{
    posterGrid.hidden=allPosters.hidden=prevPage.hidden=posterCount.hidden=true;
    nextPage.textContent=nextWorkLabel;
    if(work.book)configureBook(work);
    else if(work.media)showDrama(0);
    else displayPicture(picture(work.image),work.alt);
  }
  if (!dialog.open) dialog.showModal();
  $('.case-inner').scrollTop=0;
}
function stepCase(by){
  if(works[openIndex].book){showBook(bookPage+by);return}
  if(works[openIndex].media){showDrama(dramaPage+by);return}
  const gallery=works[openIndex].gallery;
  if(!gallery){ openWork(openIndex+by); return }
  const next=page+by;
  if(next>gallery.files.length){
    openWork(openIndex+1);
    if(works[openIndex].media)dramaStart.focus({preventScroll:true});
    return;
  }
  showPoster(next);
}
nextPage.addEventListener('click',()=>{
  if(works[openIndex].book){showBook(1);dramaNext.focus({preventScroll:true})}
  else if(works[openIndex].gallery)stepCase(1);
  else openWork(openIndex+1);
});
prevPage.addEventListener('click',()=>stepCase(-1));
allPosters.addEventListener('click',()=>showPoster(0));
$('.close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  clearTimeout(bookWarm);
  stopClip();
  if(mediaLinks.has(location.hash)){try{history.replaceState(null,'','#portfolio')}catch(e){if(e.name!=='SecurityError')throw e}}
  swipeStart=null;
  clearTimeout(hoverLoad);
  clearTimeout(nearbyLoad);
});
dialog.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest('video,.video-ui'))return;
  if(!dramaList.hidden){
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();
      const entries=[...dramaList.children], i=entries.indexOf(document.activeElement);
      entries[(i+(e.key==='ArrowDown'?1:-1)+entries.length)%entries.length].focus();
    }
    return;
  }
  if(e.key==='ArrowRight' || e.key==='ArrowLeft'){
    e.preventDefault();
    stepCase(e.key==='ArrowRight'?1:-1);
  }else if(works[openIndex].book && e.key==='Home'){
    e.preventDefault();
    showBook(0);
    nextPage.focus({preventScroll:true});
  }else if(works[openIndex].media && e.key==='Home'){
    e.preventDefault();
    showDrama(0);
  }else if(works[openIndex].gallery && e.key==='Home'){
    e.preventDefault();
    showPoster(0);
  }
});
caseStage.addEventListener('touchstart',e=>{
  const work=works[openIndex];
  const touch=e.touches[0];
  const controls=e.target.closest('.video-ui')||document.fullscreenElement||dialog.matches('.zoomed,.viewport-player');
  swipeStart=(work.gallery||work.media||work.book) && !controls && !e.target.closest('.drama-nav button') && e.touches.length===1 ? touch : null;
},{passive:true});
caseStage.addEventListener('touchcancel',()=>{swipeStart=null},{passive:true});
caseStage.addEventListener('touchend',e=>{
  const start=swipeStart;
  swipeStart=null;
  if(!start || e.touches.length) return;
  const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
  if(Math.abs(dx)>48 && Math.abs(dx)>1.6*Math.abs(dy)){
    if(e.cancelable)e.preventDefault();
    stepCase(dx<0?1:-1);
  }
},{passive:false});

const mediaLinks=new Map([['#drama','Overseas'],['#animation','Ukiyo'],['#huaxu','Huaxu'],['#artbook','Art']]);
function openMediaLink(){
  const name=mediaLinks.get(location.hash);
  if(!name)return;
  const index=works.findIndex(work=>work.name===name);
  if(index<0)return;
  stopFlight();
  $('#portfolio').scrollIntoView({behavior:'instant'});
  openWork(index);
}
addEventListener('hashchange',openMediaLink);
openMediaLink();

// 联系方式。点击物件、文字或键盘激活都走同一个复制流程。
const night=$('.night'), toast=$('.toast');
let toastTimer,leaveTimer;
function lightUp(which){
  clearTimeout(leaveTimer);
  night.dataset.active=which;
}
async function copyContact(key){
  const value=data[key];
  let success=false;
  try {
    await navigator.clipboard.writeText(value);
    success=true;
  } catch {
    const tmp=make('textarea');
    tmp.value=value;
    tmp.readOnly=true;
    tmp.style.cssText='position:fixed;opacity:0;left:0;top:0;font-size:16px';
    const origin=document.activeElement;
    document.body.append(tmp);
    tmp.focus();tmp.select();tmp.setSelectionRange(0,value.length);
    try{success=document.execCommand('copy')}catch{}
    tmp.remove();origin?.focus({preventScroll:true});
  }
  if(!success){
    window.prompt('请手动复制'+(key==='phone'?'电话':'邮箱'),value);
    return;
  }
  clearTimeout(toastTimer);
  toast.textContent=(key==='phone'?'电话':'邮箱')+'已复制　'+value;
  toast.classList.add('show');
  toastTimer=setTimeout(()=>toast.classList.remove('show'),2100);
}
$$('[data-copy]').forEach(el=>{
  const which=el.dataset.copy;
  el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')lightUp(which)});
  el.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')leaveTimer=setTimeout(()=>lightUp(''),175)});
  el.addEventListener('focus',()=>{if(el.matches(':focus-visible'))lightUp(which)});
  el.addEventListener('blur',()=>lightUp(''));
  el.addEventListener('click',e=>{
    lightUp(which);
    copyContact(which);
    if(e.pointerType==='touch'||!hasHover.matches)leaveTimer=setTimeout(()=>lightUp(''),2550);
  });
});
