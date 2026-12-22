'use strict';
// Player state is scoped to a single film, even when the same UI is reused.
window.createDramaPlayer = function(video, stage, clip, autoplay){
  const get = selector => stage.querySelector(selector);
  const ui=get('.video-ui'), bar=get('.control-bar'), start=get('.play-center');
  const playBtn=get('.toggle-play'), seek=get('.timeline'), time=get('.elapsed');
  const total=get('.length'), tip=get('.seek-time'), hint=get('.seek-hint');
  const volume=get('.loudness'), sound=get('.sound'), speed=get('.speed'), full=get('.expand');
  const error=get('#drama-error');
  const events=new AbortController();
  const on=(node,type,cb)=>node.addEventListener(type,cb,{signal:events.signal});
  const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
  const label=(node,text)=>{node.title=text;node.setAttribute('aria-label',text)};
  const fmt=n=>[Math.floor(n/60),Math.floor(n%60)].map(x=>String(x).padStart(2,'0')).join(':');
  const [mm,ss]=clip.duration.split(':').map(Number);
  let duration=mm*60+ss, dragging=false, resume=false, grip, queued=null;
  let showTip=false, loadingTimer, disposed=false;
  ui.hidden=false;
  ui.classList.remove('failed','loading','playing','scrubbing');
  tip.hidden=hint.hidden=error.hidden=true;
  speed.textContent='1×';
  seek.max=duration;
  total.textContent=clip.duration;
  function paint(t){
    seek.value=t;
    seek.style.setProperty('--played',100*t/duration+'%');
    time.textContent=fmt(t);
    seek.setAttribute('aria-valuetext',fmt(t)+' / '+fmt(duration));
  }
  function update(){
    if(!dragging && queued===null)paint(video.currentTime||0);
  }
  function state(){
    const running=!video.paused && !video.ended;
    ui.classList.toggle('playing',running);
    label(playBtn,running?'暂停':'播放');
    start.hidden=running || dragging || !error.hidden;
    if(!running)busy(false);
  }
  function busy(wait){
    clearTimeout(loadingTimer);
    if(wait) loadingTimer=setTimeout(()=>ui.classList.add('loading'),350);
    else ui.classList.remove('loading');
  }
  function failed(){
    if(disposed)return;
    busy(false);
    error.hidden=false;
    start.hidden=true;
    ui.classList.add('failed');
  }
  function play(){
    video.play().catch(e=>{
      if(disposed || e.name==='AbortError')return;
      if(e.name==='NotAllowedError')state();
      else failed();
    });
  }
  function toggle(){ if(video.paused)play();else video.pause() }
  function jump(t){
    t=clamp(t,0,Math.max(0,duration-.02));
    paint(t);
    if(video.readyState===0){queued=t;return}
    queued=null;
    video.currentTime=t;
  }
  function ready(){
    if(Number.isFinite(video.duration) && video.duration>0){
      duration=video.duration;
      seek.max=duration;
      total.textContent=Math.abs(duration-(mm*60+ss))<1 ? clip.duration : fmt(Math.round(duration));
    }
    if(queued!==null && video.readyState>0)jump(queued);
    update();
  }
  function begin(){
    if(dragging)return;
    dragging=true;
    resume=!video.paused;
    ui.classList.add('scrubbing');
    video.pause();
    start.hidden=true;
  }
  function commit(){
    if(!dragging)return;
    dragging=false;
    ui.classList.remove('scrubbing');
    hint.hidden=true;
    tip.hidden=!showTip;
    jump(seek.valueAsNumber);
    if(resume)play();
    state();
  }
  function hover(px){
    const r=seek.getBoundingClientRect(), f=clamp((px-r.left-7)/Math.max(1,r.width-14),0,1);
    tip.textContent=fmt(dragging?seek.valueAsNumber:f*duration);
    tip.style.left=clamp(px-r.left,26,r.width-26)+'px';
    tip.hidden=false;
  }
  on(seek,'pointerdown',e=>{if(e.button===0){begin();hover(e.clientX)}});
  on(seek,'pointermove',e=>{showTip=e.pointerType==='mouse';hover(e.clientX)});
  on(seek,'pointerleave',()=>{showTip=false;if(!dragging)tip.hidden=true});
  on(seek,'input',()=>{
    if(!dragging)jump(seek.valueAsNumber);
    else {paint(seek.valueAsNumber);tip.textContent=fmt(seek.valueAsNumber)}
  });
  on(seek,'change',commit);
  on(window,'pointerup',()=>{if(!grip && dragging)commit()});
  on(window,'pointercancel',()=>{if(!grip && dragging)commit()});
  on(seek,'keydown',e=>{
    const delta={ArrowLeft:-5,ArrowRight:5,ArrowDown:-5,ArrowUp:5,PageUp:10,PageDown:-10};
    if(e.key in delta){
      e.preventDefault();
      jump(seek.valueAsNumber+delta[e.key]);
    }
    if(e.key===' '){e.preventDefault();toggle()}
  });
  // Mouse drag on the picture is relative. The lower ruler is absolute.
  on(video,'pointerdown',e=>{
    if(e.pointerType!=='mouse'||e.button!==0)return;
    grip={x:e.clientX,t:seek.valueAsNumber,id:e.pointerId};
    video.setPointerCapture(e.pointerId);
  });
  on(video,'pointermove',e=>{
    if(grip?.id!==e.pointerId)return;
    const dx=e.clientX-grip.x;
    if(!dragging && Math.abs(dx)<5)return;
    begin();
    const target=clamp(grip.t+dx*duration/video.clientWidth,0,duration);
    paint(target);
    hint.textContent=fmt(target)+' / '+fmt(duration);
    hint.hidden=false;
  });
  on(video,'pointerup',e=>{
    if(e.pointerId!==grip?.id)return;
    grip=null;
    if(dragging)commit();
    else toggle();
  });
  on(video,'lostpointercapture',()=>{if(grip){grip=null;commit()}});
  on(video,'click',e=>{if(e.pointerType==='touch'||e.pointerType==='pen')toggle()});
  on(start,'click',play);
  on(playBtn,'click',toggle);
  on(video,'timeupdate',update);
  on(video,'loadedmetadata',ready);
  on(video,'durationchange',ready);
  for(const name of ['play','pause','ended'])on(video,name,state);
  for(const name of ['waiting','seeking'])on(video,name,()=>busy(true));
  for(const name of ['canplay','playing','seeked'])on(video,name,()=>busy(false));
  on(video,'error',failed);
  function audio(){
    const silent=video.muted || video.volume===0;
    ui.classList.toggle('muted',silent);
    label(sound,silent?'取消静音':'静音');
    volume.value=silent?0:video.volume;
    volume.style.setProperty('--played',volume.valueAsNumber*100+'%');
  }
  on(video,'volumechange',audio);
  on(volume,'input',()=>{video.volume=volume.valueAsNumber;video.muted=video.volume===0});
  on(sound,'click',()=>{
    if(video.volume===0){video.volume=.7;video.muted=false}
    else video.muted=!video.muted;
  });
  on(speed,'click',()=>{
    const options=[1,1.25,1.5,2,.75];
    video.playbackRate=options[(options.indexOf(video.playbackRate)+1)%options.length];
    speed.textContent=video.playbackRate+'×';
  });
  const dialog=stage.closest('dialog');
  function fullscreenState(){
    const expanded=document.fullscreenElement===stage || dialog.classList.contains('viewport-player');
    full.classList.toggle('is-full',expanded);
    label(full,expanded?'退出全屏':'全屏');
  }
  function viewportPlayer(expanded){
    dialog.classList.toggle('viewport-player',expanded);
    fullscreenState();
  }
  on(document,'fullscreenchange',fullscreenState);
  on(dialog,'cancel',e=>{
    if(dialog.classList.contains('viewport-player')){
      e.preventDefault();
      viewportPlayer(false);
    }
  });
  on(full,'click',async()=>{
    if(document.fullscreenElement===stage)return document.exitFullscreen();
    if(dialog.classList.contains('viewport-player'))return viewportPlayer(false);
    if(document.fullscreenEnabled){
      try { await stage.requestFullscreen();return }catch{}
    }
    // 只允许视频原生全屏的浏览器改为铺满视口，保留署名和自定义控制栏。
    if(!disposed)viewportPlayer(true);
  });
  on(stage,'keydown',e=>{
    if(e.target===video && e.key===' '){e.preventDefault();toggle()}
  });
  video.tabIndex=0;
  video.draggable=false;
  paint(0);state();audio();fullscreenState();
  video.src=clip.video;
  if(autoplay)play();
  return {destroy(){
    disposed=true;
    dialog.classList.remove('viewport-player');
    events.abort();
    clearTimeout(loadingTimer);
    ui.hidden=true;
  }};
};
