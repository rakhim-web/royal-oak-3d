'use strict';
const $ = (q, root = document) => root.querySelector(q);
const all = (q, root = document) => [...root.querySelectorAll(q)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const scenes = all('.scene');
const menu = all('nav a');
const dialog = $('dialog');
const photo = $('.photo');
const choices = all('.options button');
const stage = $('.stage');
let chapter = 0;
let slide = 0;
let gold = false;

gsap.registerPlugin(ScrollTrigger);
const lenis = reduce ? null : new Lenis({ lerp: 0.095, smoothWheel: true });
if (lenis) {
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(time => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

const canvas=$('#watch');
let studio;
let dragStart;
const repaint=()=>studio?.invalidate();
const animate=(changes,duration=.65)=>{
  if(!studio)return;
  gsap.to(studio.state,{...changes,duration:reduce?0:duration,overwrite:'auto',ease:'power3.out',onUpdate:repaint});
};
function resetPose(){
  dragStart=null;
  animate({yaw:0,pitch:0,drag:0,pointerX:0,pointerY:0});
  $('.reset').hidden=true;
}
const loader=$('.loading');
const progressText=$('.percent',loader);
const phase=$('.phase',loader);
all('[data-gallery]').forEach(btn=>btn.disabled=true);
function loadProgress(fraction){
  const label=Math.floor(fraction*100)+'%';
  if(label!==progressText.textContent)progressText.textContent=label;
  if(fraction===1)phase.textContent='Подготовка сцены';
}
OakStudio.create(canvas,loadProgress).then(result=>{
  studio=result;
  Object.assign(studio.state,{finish:Number(gold),progress:pose.progress,gallery:dialog.open,viewerAngle:slide});
  loader.classList.add('done');
  setTimeout(()=>loader.hidden=true,reduce?0:450);
  all('[data-gallery]').forEach(btn=>btn.disabled=false);
  canvas.classList.add('loaded');
  repaint();
}).catch(error=>{
  console.error('Tourbillon',error);
  loader.textContent='Не удалось открыть модель. Проверьте подключение и поддержку WebGL 2.';
  const retry=document.createElement('button');
  retry.textContent='Повторить';
  retry.onclick=()=>location.reload();
  loader.append(retry);
});

choices.forEach((button, index) => button.addEventListener('click', () => {
  gold = index === 1;
  animate({finish:Number(gold)},.95);
  document.body.classList.toggle('gold', gold);
  choices.forEach((b,i) => b.setAttribute('aria-pressed', i === index));
}));

function activate(next) {
  chapter = next;
  scenes.forEach((el, i) => el.inert = i !== next);
  $('.count span').textContent = '0' + (next + 1);
  $('.count').style.setProperty('--pos', (next * 100) + '%');
  resetPose();
}
function markMenu(n) {
  menu.forEach((item,i) => {
    if (i === n) item.setAttribute('aria-current','location');
    else item.removeAttribute('aria-current');
  });
  $('header').classList.toggle('solid', n === 3);
}

// Timeline units correspond to stage heights. Each view has a still interval.
const pose={progress:0};
const story = gsap.timeline({paused:true, defaults:{ ease:'power1.inOut' }});
if (!reduce) {
  story.to(pose,{progress:1,duration:.91},.02).to(pose,{progress:2,duration:.9},1.14);
  gsap.set('.front',{transformOrigin:'69% 51%'});
  gsap.set('.dial',{transformOrigin:'65% 50%'});
  story.to('.front .copy > *', {y:-38, opacity:0, stagger:.026, duration:.3}, .04)
    .to('.front',{scale:1.38, autoAlpha:0, duration:.60},.06)
    .fromTo('.dial',{scale:.83,autoAlpha:0},{scale:1,autoAlpha:1,duration:.59},.26)
    .from('.dial .copy > *',{y:32, opacity:0, stagger:.047, duration:.3},.52)


    .to('.dial',{scale:1.12,autoAlpha:0,duration:.58},1.22)
    .fromTo('.profile',{scale:.8,autoAlpha:0},{scale:1,autoAlpha:1,duration:.61},1.39)
    .from('.profile .copy > *',{opacity:0,y:30,stagger:.08,duration:.35},1.54)
    ;
  gsap.from('.front .copy > *',{y:25,opacity:0,duration:.9,ease:'power3.out',stagger:.12});

  gsap.fromTo('.bar,.zoom',{opacity:0},{opacity:1,duration:.7,delay:.45});
} else {
  for (let i=1;i<3;i++) story.set(scenes[i-1],{autoAlpha:0},i-.5).set(scenes[i],{autoAlpha:1},i-.5);
}
story.to({progress:0},{progress:1, duration:.4},2.1);
story.eventCallback('onUpdate', () => {
  const next = story.time() < .47 ? 0 : story.time() < 1.59 ? 1 : 2;
  if (reduce) pose.progress=next;
  if(studio&&studio.state.progress!==pose.progress){studio.state.progress=pose.progress;repaint()}
  if (next !== chapter) {
    activate(next);
    markMenu(next);
  }
});
const scroll = ScrollTrigger.create({
  trigger:'.story',start:'top top',end:() => '+=' + ($('.story').offsetHeight-stage.offsetHeight),
  animation:story, scrub:reduce ? true : .27, invalidateOnRefresh:false
});
ScrollTrigger.create({trigger:'#spec',start:'top 45%',onEnter:()=>markMenu(3),onLeaveBack:()=>markMenu(chapter)});
if (!reduce) {
  all('.card').forEach((card,i)=>gsap.from(card,{
    opacity:0,y:44,delay:i%2*.08,duration:.85,ease:'power3.out',
    scrollTrigger:{trigger:card,start:'top 95%',once:true}
  }));
}
for(let i=0;i<20;i++){
  const wave = document.createElementNS('http://www.w3.org/2000/svg','path');
  const y=35+i*9;
  wave.setAttribute('d','M0 '+y+'q55 -52 120 -10t120 -10');
  $('#ripples').append(wave);
}

function go(n) {
  const top = n===3 ? $('#spec').offsetTop : scroll.start + (scroll.end - scroll.start)*[0,1.05,2.16][n]/2.5;
  if (lenis) lenis.scrollTo(top,{duration:1.16, easing:t=>1-(1-t)**3});
  else window.scrollTo(0,top);
}
all('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  go(menu.findIndex(link=>link.hash===a.hash));
}));
$('.down').onclick=()=>go(chapter+1);
$('.paging .prev').onclick=()=>go((chapter+2)%3);
$('.paging .next').onclick=()=>go((chapter+1)%3);
window.addEventListener('load',()=>{
  ScrollTrigger.refresh();
  const n = menu.findIndex(link=>link.hash===location.hash);
  if(n>=0) go(n);
});

for(let i=0;i<8;i++){
  $('#bolts').innerHTML+='<path transform="rotate('+ (i*45+22.5)+' 130 130)" d="M125 22H135L140 30 135 38H125L120 30Z M123 30H137"/>';
}
$('#gear').innerHTML='<circle cx="130" cy="130" r="106" stroke-dasharray="6 8" stroke-width="16"/><circle cx="130" cy="130" r="96"/><circle cx="130" cy="130" r="78"/><circle cx="130" cy="130" r="15"/>';
for(let i=0;i<6;i++) $('#gear').innerHTML+='<path transform="rotate('+i*60+' 130 130)" d="M122 117 112 54 M138 117 148 54"/>';

canvas.addEventListener('pointerdown',e=>{
  if(!studio||!e.isPrimary||e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);
  const {yaw,pitch}=studio.state;
  dragStart={x:e.clientX,y:e.clientY,yaw,pitch};
});
canvas.addEventListener('pointermove',e=>{
  if(!studio||!e.isPrimary)return;
  if(dragStart){
    const dx=e.clientX-dragStart.x,dy=e.clientY-dragStart.y;
    if(Math.hypot(dx,dy)<3)return;
    $('.reset').hidden=dialog.open;
    animate({yaw:dragStart.yaw+dx*.011,pitch:dragStart.pitch+dy*.011,drag:1,pointerX:0,pointerY:0},.25);
  }else if(!reduce&&e.pointerType==='mouse'&&!dialog.open&&studio.state.drag<.02){
    animate({pointerX:(e.clientX/innerWidth-.65)*12,pointerY:(e.clientY/innerHeight-.5)*10},.7);
  }
});
canvas.addEventListener('lostpointercapture',()=>{dragStart=null});
canvas.addEventListener('pointerleave',()=>animate({pointerX:0,pointerY:0}));
canvas.ondblclick=$('.reset').onclick=resetPose;
function magnify(zoom) {
  if(!studio)return;
  $('.magnify').setAttribute('aria-pressed',zoom);
  animate({magnify:Number(zoom)});
}
function showSlide(n,instant=false) {
  slide=(n+3)%3;
  $('.toolbar small').textContent='0'+(slide+1)+' / 03  ·  '+choices[Number(gold)].textContent;
  $('.toolbar h3').textContent=['Royal Oak','Турбийон','Профиль корпуса'][slide];
  resetPose();
  magnify(false);
  animate({viewerAngle:slide},instant?0:.8);
}
all('[data-gallery]').forEach(btn=>btn.addEventListener('click',()=>{
  lenis?.stop();
  dialog.showModal();
  photo.append(canvas);
  if(studio)studio.state.gallery=true;
  showSlide(chapter,true);
  repaint();
}));
dialog.addEventListener('close',()=>{
  $('#studio').append(canvas);
  if(studio){studio.state.gallery=false;studio.state.magnify=0}
  resetPose();
  repaint();
  lenis?.start();
});
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
$('.close').onclick=()=>dialog.close();
$('.toolbar .prev').onclick=()=>showSlide(slide-1);
$('.toolbar .next').onclick=()=>showSlide(slide+1);
$('.magnify').onclick=()=>magnify($('.magnify').getAttribute('aria-pressed')!=='true');
window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.target===canvas&&studio){
    if(e.key==='Home'){e.preventDefault();resetPose();return}
    if(e.key.startsWith('Arrow')){
      e.preventDefault();
      const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
      const dy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
      animate({yaw:studio.state.yaw+.24*dx,pitch:studio.state.pitch+.24*dy,drag:1},.25);
      $('.reset').hidden=dialog.open;
      return;
    }
  }
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  const delta=e.key==='ArrowLeft'?-1:1;
  if(dialog.open)showSlide(slide+delta);
  else if($('#spec').getBoundingClientRect().top>innerHeight*.45)go((chapter+3+delta)%3);
});

