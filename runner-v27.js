'use strict';
const $ = s => document.querySelector(s);
const cv = $('#game'), panel = $('#panel'), hud = $('#hud'), controls = $('#controls');
let ctx = cv.getContext('2d');

const chars = [
  ['Jay','Street Runner','🧢','Jump +15%','#ed8051'],
  ['Miko','Urban Explorer','🎀','Coin value +20%','#32b9b1'],
  ['Bao Bao','Lucky Cat','🐱','Narrower collision window','#f3ac49'],
  ['Zippy','Lost Alien','👽','Tech boosts +30%','#ae84f3']
];
const gear = [
  ['Turbo Sneakers','👟',40,'Jump +20%'],
  ['Guardian Backpack','🎒',50,'Block one hit'],
  ['Lucky Magnet','🧲',60,'Collect adjacent coins'],
  ['Smart Watch','⌚',40,'Score +15%'],
  ['Hoverboard','🛹',50,'8s starting shield'],
  ['Energy Belt','🔋',30,'Flight duration +25%']
];
const maps = [
  ['Campus Dash','校園衝刺','☀️','University Route','#82c9dc','#eaf0bd','#657b65','#b8a184'],
  ['Harbour Breeze','維港疾行','⛴️','Harbour Route','#f3ad91','#fbe3ad','#436f8f','#5b627e'],
  ['Neon Madness','旺角霓虹','🌃','Neon Route','#241d50','#c15c91','#493653','#353049']
];
const pos = [
  ['coin','🪙','Coin: +10 score'],
  ['bun','🥯','Pineapple bun: 8s double score'],
  ['ufo','🛸','UFO: 6s safe flight']
];
const neg = [
  ['toxic','☠️','Toxic dim sum: lose a heart'],
  ['ped','🚶','Clumsy pedestrian: hit and slow down']
];
const obs = [
  ['LOW BARRIER','JUMP','#ff8e44'],
  ['ROADBLOCK','JUMP','#ffb357'],
  ['LOW SIGN','ROLL','#ffd24d'],
  ['BOOM GATE','ROLL','#ffe27a'],
  ['TRAM','MOVE','#5bb6f9'],
  ['BARRIER','MOVE','#b66cff']
];
const heroArt = 'assets/cover_v19.webp';
const charArt = ['assets/jay.webp','assets/miko.webp','assets/baobao.webp','assets/zippy.webp'];
const catchArt = ['assets/caught_jay.webp','assets/caught_miko.webp','assets/caught_baobao.webp','assets/caught_zippy.webp'];
const introArt = 'assets/intro_splash.webp?v=24';
const JUMP_TIME = 0.72, SLIDE_TIME = 0.6;

let character = 0, map = 0, equip = [], state = 'menu', sound = true, audio, run = null, last = 0, raf = 0;
let best = 0;
try { best = Number(localStorage.getItem('hkrBest') || 0); } catch (e) {}
const prof = new Image(); prof.src = 'assets/professor.webp';
const profBack = new Image(); profBack.src = 'assets/professor_back.webp';
const introSplash = new Image(); introSplash.src = introArt;
const hkuStages = ['assets/hku_stage1.webp','assets/hku_stage2.webp','assets/hku_stage3.webp','assets/hku_stage4.webp'].map(src=>{ const img=new Image(); img.src=src; return img; });
const catchPanels = catchArt.map(src=>{ const img=new Image(); img.src=src+'?v=24'; return img; });

function tone(freq=440,d=.12,type='sine',vol=.08){
  if(!sound) return;
  try{
    audio ||= new (window.AudioContext||window.webkitAudioContext)();
    audio.resume();
    const o=audio.createOscillator(), g=audio.createGain();
    o.type=type; o.frequency.value=freq;
    g.gain.setValueAtTime(vol,audio.currentTime);
    g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);
    o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime+d);
  }catch(e){}
}
// Replace these two MP3s with the professor's approved recordings when available.
const voiceClips={stop:new Audio('assets/audio/stop.mp3'),catch:new Audio('assets/audio/catch.mp3')};
for(const clip of Object.values(voiceClips)){clip.preload='auto';clip.volume=.9;}
function stopVoice(){for(const clip of Object.values(voiceClips)){try{clip.pause();clip.currentTime=0;}catch(e){}}try{window.speechSynthesis?.cancel()}catch(e){}}
function speakLine(text){if(!sound||!window.speechSynthesis)return;try{const u=new SpeechSynthesisUtterance(text);u.lang='zh-CN';u.rate=1;window.speechSynthesis.speak(u);}catch(e){}}
function playLine(key,text){if(!sound)return;stopVoice();const clip=voiceClips[key];clip.currentTime=0;clip.play().catch(()=>{if(sound&&((key==='stop'&&['intro','count','run'].includes(state))||(key==='catch'&&['caught','end'].includes(state))))speakLine(text);});}
const sayStop=()=>playLine('stop',"Don't run!!!");
const sayCatch=()=>playLine('catch','Hehe! I caught you!');

function render(html){ panel.hidden=false; hud.hidden=true; controls.hidden=true; panel.dataset.screen=state; panel.innerHTML=html; panel.scrollTop=0; }
const btn = (txt,act,cl='') => `<button class="${cl}" data-go="${act}">${txt}</button>`;

function menu(){
  state='menu';stopVoice();
  render(`<span class="tag">香港街機 • ENDLESS RUNNER</span><div class="covercard"><img class="coverart" src="${heroArt}" alt="Hong Kong Rush cover art"></div><h1>RUN THE CITY!</h1><p>Four runners. Three iconic Hong Kong maps. One very determined professor chasing after you.</p><p>🏆 Personal best: ${best.toLocaleString()}</p>${btn('START RUN','characters','primary')}${btn('How to play','help')}${btn(sound?'🔊 Sound on':'🔇 Sound off','sound')}<small>Swipe to run • Mobile-first • Free to play</small>`);
}
function characters(){
  stopVoice(); state='characters';
  render(`<span class="tag">STEP 1 / 3</span><h2>Choose your runner</h2><div class="runnerPreview"><img src="${charArt[character]}" alt="${chars[character][0]} portrait"><div><b>${chars[character][0]}</b><div>${chars[character][1]}</div><small>${chars[character][3]}</small></div></div><div class="grid chars">${chars.map((c,i)=>`<button class="tile charcard ${i===character?'active':''}" data-char="${i}"><img class="charthumb" src="${charArt[i]}" alt="${c[0]} portrait"><div class="charinfo"><b>${c[0]}</b><span>${c[1]}</span><small>${c[3]}</small></div></button>`).join('')}</div>${btn('NEXT: GEAR UP','gear','primary')}${btn('Back','menu')}`);
}
function gearpage(){
  state='gear';
  const cost=equip.reduce((s,i)=>s+gear[i][2],0);
  render(`<span class="tag">STEP 2 / 3</span><h2>Gear up!</h2><p>Budget: ${100-cost}/100 • Slots: ${equip.length}/2</p><div class="grid">${gear.map((g,i)=>`<button class="tile ${equip.includes(i)?'active':''}" data-gear="${i}" ${!equip.includes(i)&&(equip.length===2||cost+g[2]>100)?'disabled':''}><span class="emoji">${g[1]}</span><b>${g[0]}</b>${g[2]} pts<br><small>${g[3]}</small></button>`).join('')}</div>${btn('NEXT: MAP','maps','primary')}${btn('Back','characters')}`);
}
function mappage(){
  state='maps';
  render(`<span class="tag">STEP 3 / 3</span><h2>Where to run?</h2><div class="runnerPreview"><img src="${charArt[character]}" alt="${chars[character][0]} portrait"><div><b>${chars[character][0]}</b><div>${chars[character][1]}</div><small>Ready for ${maps[map][0]}</small></div></div>${maps.map((m,i)=>`<button class="maptile ${map===i?'active':''}" data-map="${i}" style="background:linear-gradient(120deg,${m[5]}77,#24203d)"><b>${m[2]} ${m[0]}</b>${m[1]}<br><small>${m[3]}</small></button>`).join('')}${btn('READY, SET, RUN!','start','primary')}${btn('Back','gear')}`);
}
function help(){
  state='help';
  render(`<h2>How to play</h2><p>Swipe left/right to switch lanes. Swipe up to jump over orange obstacles. Swipe down to roll under yellow signs. Move away from blue / purple lane blockers like the tram. You can also use the arrow buttons or keyboard.</p><p>Three hearts. The professor catches up when you get hit!</p><p><b>Positive items</b><br>${pos.filter(x=>x[0]!=='coin').map(x=>x[1]+' '+x[2]).join('<br>')}<br>🪙 Collect coins for score.</p><p><b>Negative items</b><br>${neg.map(x=>x[1]+' '+x[2]).join('<br>')}</p>${btn('Back','menu','primary')}`);
}

function start(){
  for(const clip of Object.values(voiceClips)){ try{ clip.load(); }catch(e){} }
  run={t:0,dist:0,score:0,coins:0,hp:3,lane:1,x:1,jump:0,slide:0,objects:[],spawn:.40,travel:0,hudTime:0,buffer:null,shield:equip.includes(1)?1:0,inv:equip.includes(4)?8:0,boost:{},hit:0,streak:0,slow:0,notice:'',noticeTime:0,intro:1.8,count:.65,prof:4.8,oldState:'run',caught:0,caughtLen:1.35};
  state='intro'; panel.hidden=true; hud.hidden=true; controls.hidden=true; last=performance.now();
  $('#runnerAvatar').src=charArt[character]; $('#runnerName').textContent=chars[character][0]; $('#runnerSkill').textContent=chars[character][1];
  tone(440,.15); sayStop(); updateHud();
}
function pause(){
  if(!['run','count','intro'].includes(state)) return;
  run.oldState=state; state='pause';
  render(`<h2>Paused</h2>${btn('Resume','resume','primary')}${btn('Restart','start')}${btn('Main menu','menu')}`);
}
function resume(){ state=run.oldState||'run'; panel.hidden=true; hud.hidden=false; controls.hidden=state==='intro'; last=performance.now(); }
function finish(){
  state='end';
  const score=Math.floor(run.score), record=score>best;
  if(score>best){ best=score; try{ localStorage.setItem('hkrBest',best); }catch(e){} }
  const rank=score>=12000?'Hong Kong Legend':score>=8000?'Neon Master':score>=4500?'Harbour Hero':score>=1800?'Campus Rookie':'Lost Tourist';
  render(`<div class="result-head"><span class="tag">RUN COMPLETE • ${maps[map][0]}</span><h2>CAUGHT!</h2><div class="catch-scene poster"><img class="catch-poster" src="${catchArt[character]}" alt="Caught result art for ${chars[character][0]}"><span class="catch-label">Hehe! I caught you!</span></div><p>Xi Li caught ${chars[character][0]} on the ${maps[map][0]} route.</p></div><div class="result-score"><small>FINAL SCORE</small><h1>${score.toLocaleString()}</h1><strong>${rank}</strong>${record?'<span class="record">NEW PERSONAL BEST!</span>':''}</div><div class="result-stats"><div><small>DISTANCE</small><b>${Math.floor(run.dist)} m</b></div><div><small>COINS</small><b>${run.coins}</b></div><div><small>BEST</small><b>${best.toLocaleString()}</b></div></div><div class="result-actions"><button class="primary" data-go="start">RUN AGAIN</button><button data-go="characters">Change runner / gear / map</button><button data-go="menu">Main menu</button></div>`);
}

function startCaught(){
  if(state==='caught'||state==='end') return;
  state='caught';
  hud.hidden=true; controls.hidden=true;
  stopVoice();
  sayCatch();
  tone(150,.38,'triangle');
  run.caught=run.caughtLen||1.2;
}

function act(a){
  if(state!=='run') return;
  if(a==='left'||a==='right'){ run.lane=Math.max(0,Math.min(2,run.lane+(a==='left'?-1:1))); return; }
  if(a==='jump'&&run.jump<=0&&run.slide<=0){ run.jump=JUMP_TIME; tone(540,.09,'triangle'); return; }
  if(a==='slide'&&run.slide<=0){ run.jump=0; run.slide=SLIDE_TIME; tone(400,.08,'triangle'); return; }
}

panel.addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b) return; tone(660,.06);
  if(b.dataset.char!==undefined){ character=+b.dataset.char; characters(); }
  else if(b.dataset.gear!==undefined){ const i=+b.dataset.gear; equip=equip.includes(i)?equip.filter(x=>x!==i):[...equip,i]; gearpage(); }
  else if(b.dataset.map!==undefined){ map=+b.dataset.map; mappage(); }
  else {
    const a=b.dataset.go;
    ({menu,characters,gear:gearpage,maps:mappage,help,start,resume,sound:()=>{sound=!sound;if(!sound)stopVoice();menu();}}[a]||(()=>{}))();
  }
});
$('#pause').onclick=pause;
controls.addEventListener('pointerdown',e=>{ const b=e.target.closest('button'); if(b){ e.preventDefault(); act(b.dataset.act); }});
let touch;
cv.addEventListener('pointerdown',e=>{ touch=[e.clientX,e.clientY]; cv.setPointerCapture(e.pointerId); });
function swipe(e){
  if(!touch||state!=='run') return;
  const dx=e.clientX-touch[0], dy=e.clientY-touch[1];
  if(Math.max(Math.abs(dx),Math.abs(dy))<18) return;
  touch=null; act(Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'jump':'slide'));
}
cv.addEventListener('pointermove',swipe); cv.addEventListener('pointerup',e=>{ swipe(e); touch=null; }); cv.addEventListener('pointercancel',()=>touch=null);
document.addEventListener('keydown',e=>{
  const a={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',ArrowDown:'slide',' ':'jump'}[e.key];
  if(a&&state==='run'){ e.preventDefault(); act(a); }
  if(e.key==='Escape'){ state==='pause'?resume():pause(); }
});
document.addEventListener('visibilitychange',()=>{ if(document.hidden) pause(); });

function weightedObstacleType(time){
  const pool=time<10?[0,1,2,3]:[0,0,1,1,2,2,3,3,4,5];
  return pool[Math.floor(Math.random()*pool.length)];
}
function spawn(){
  const r=run, level=Math.min(1,r.t/110), safe=Math.floor(Math.random()*3), other=[0,1,2].filter(x=>x!==safe);
  const lanes=other.sort(()=>Math.random()-.5);
  const firstType=weightedObstacleType(r.t);
  r.objects.push({z:1,lane:lanes[0],kind:'ob',type:firstType});
  if(r.t>14&&Math.random()<.10+level*.22+map*.05){
    let secondType=weightedObstacleType(r.t);
    if(firstType>=4&&secondType>=4) secondType=Math.floor(Math.random()*4);
    r.objects.push({z:1,lane:lanes[1],kind:'ob',type:secondType});
  }
  const roll=Math.random();
  if(r.t>7&&roll<.12) r.objects.push({z:1.02,lane:safe,kind:'good',type:Math.random()<.55?1:2});
  else if(r.t>15&&roll<.19) r.objects.push({z:1.02,lane:safe,kind:'bad',type:Math.random()<.5?0:1});
  else for(let j=0;j<3;j++) r.objects.push({z:1+j*.11,lane:safe,kind:'coin'});
}
function addScore(n){ run.score += n*(equip.includes(3)?1.15:1)*(run.boost.bun>0?2:1); }
function notice(t){ run.notice=t; run.noticeTime=2; }
function hurt(){
  if(run.inv>0||run.hit>0||run.boost.ufo>0) return;
  if(run.shield){ run.shield--; notice('Backpack shield!'); tone(350,.2); return; }
  run.hp--; run.hit=1.5; run.prof=2.5; run.streak=0; notice('Professor is catching up!'); tone(130,.25,'sawtooth');
  if(run.hp<=0) startCaught();
}
function pickup(o){
  if(o.kind==='coin'){ const n=character===1?12:10; run.coins++; addScore(n); tone(880,.06,'triangle',.04); }
  else if(o.kind==='good'){
    const [key,,label]=pos[o.type]; notice(label); tone(720,.2,'triangle');
    if(key==='bun') run.boost.bun=8;
    if(key==='ufo') run.boost.ufo=6*(equip.includes(5)?1.25:1)*(character===3?1.3:1);
  } else if(o.kind==='bad'){
    if(run.inv>0||run.boost.ufo>0) return;
    notice(neg[o.type][2]);
    if(o.type===0) hurt();
    if(o.type===1){ hurt(); run.slow=1.5; }
    tone(180,.18,'square');
  }
}
function jumpHeight(r){ return r.jump>0?Math.sin(Math.PI*(1-r.jump/JUMP_TIME))*156*(character===0?1.15:1)*(equip.includes(0)?1.2:1):0; }
function update(dt){
  const r=run;
  if(state==='intro'){
    r.intro-=dt; r.travel+=dt*.52;
    if(r.intro<=0){ state='count'; hud.hidden=false; controls.hidden=false; tone(620,.12,'triangle'); }
    return;
  }
  if(state==='count'){
    r.count-=dt; r.travel+=dt*.58;
    if(r.count<=0){ state='run'; tone(740,.2); }
    return;
  }
  if(state==='caught'){
    r.caught=Math.max(0,r.caught-dt);
    r.travel+=dt*.24;
    if(r.caught<=0) finish();
    return;
  }
  if(state!=='run') return;
  r.t+=dt;
  const difficulty=1-Math.exp(-r.t/72);
  const speed=(.98+difficulty*.54)*(r.slow>0?.90:1);
  r.travel+=speed*dt; r.dist+=dt*speed*96; addScore(dt*speed*96);
  for(const k of ['jump','slide','inv','hit','prof','slow','noticeTime']) r[k]=Math.max(0,r[k]-dt);
  for(const k of Object.keys(r.boost)) r.boost[k]=Math.max(0,r.boost[k]-dt);
  r.x += (r.lane-r.x)*(1-Math.exp(-dt*34));
  r.spawn-=dt;
  if(r.spawn<=0){ spawn(); r.spawn=Math.max(.58,.90-difficulty*.20)+Math.random()*.08; }
  for(const o of r.objects){
    const prev=o.z; o.z-=dt*speed;
    if(!o.done&&prev>.13&&o.z<=.13){
      o.done=true;
      const near=Math.abs(o.lane-r.x)<(character===2?.33:.43);
      if(o.kind==='ob'){
        const clear=!near||r.boost.ufo>0||((o.type===0||o.type===1)&&jumpHeight(r)>42)||((o.type===2||o.type===3)&&r.slide>.03);
        if(!clear) hurt();
        else { addScore(20); r.streak++; if(r.streak%10===0) addScore(300); else if(r.streak%5===0) addScore(100); }
      } else if(near||(o.kind==='coin'&&(equip.includes(2)||r.boost.ufo>0)&&Math.abs(o.lane-r.x)<1.4)) pickup(o);
      if(state==='end'||state==='caught') break;
    }
  }
  r.objects=r.objects.filter(o=>o.z>-.10);
  r.hudTime+=dt; if(r.hudTime>.085){ r.hudTime=0; updateHud(); }
}
function updateHud(){
  $('#score').textContent='★ '+Math.floor(run.score);
  $('#coins').textContent='🪙 '+run.coins;
  $('#life').textContent='♥'.repeat(Math.max(0,run.hp));
  const names={bun:'2× SCORE',ufo:'FLIGHT'};
  $('#effects').textContent=(run.noticeTime>0?run.notice:'')+' '+Object.entries(run.boost).filter(x=>x[1]>0).map(x=>(names[x[0]]||x[0])+' '+Math.ceil(x[1])+'s').join(' · ');
}


function drawImageCover(img,x,y,w,h,alpha=1){
  if(!img||!img.complete||!img.naturalWidth) return false;
  const iw=img.naturalWidth, ih=img.naturalHeight;
  const scale=Math.max(w/iw,h/ih);
  const dw=iw*scale, dh=ih*scale;
  const dx=x+(w-dw)/2, dy=y+(h-dh)/2;
  ctx.save();
  ctx.globalAlpha=alpha;
  ctx.drawImage(img,dx,dy,dw,dh);
  ctx.restore();
  return true;
}
function drawImageContain(img,x,y,w,h,alpha=1,bg='#23274a'){
  if(!img||!img.complete||!img.naturalWidth) return false;
  const iw=img.naturalWidth, ih=img.naturalHeight;
  const scale=Math.min(w/iw,h/ih);
  const dw=iw*scale, dh=ih*scale;
  const dx=x+(w-dw)/2, dy=y+(h-dh)/2;
  ctx.save();
  ctx.fillStyle=bg; ctx.fillRect(x,y,w,h);
  ctx.globalAlpha=alpha;
  ctx.drawImage(img,dx,dy,dw,dh);
  ctx.restore();
  return true;
}
function campusStageState(){
  const dist=run?run.dist:0;
  const seg=320;
  const idx=Math.floor(dist/seg)%4;
  const prog=(dist%seg)/seg;
  return {idx,prog,name:['HKU Corridor','HKU Canteen','HKU Red Wall','Main Building'][idx],surface:['corridor','canteen','redwall','main'][idx]};
}

function rect(x,y,w,h,c){ ctx.fillStyle=c; ctx.fillRect(x,y,w,h); }
function poly(points,c){ ctx.fillStyle=c; ctx.beginPath(); points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.closePath(); ctx.fill(); }
function circle(x,y,r,c){ ctx.fillStyle=c; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill(); }
function text(t,x,y,size,c='#fff'){ ctx.fillStyle=c; ctx.font=`bold ${size}px system-ui, sans-serif`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(t,x,y); }
function project(z,lane){ const p=Math.max(0,1-z), q=p*p; return {x:210+(lane-1)*(20+124*q), y:190+485*q, s:.13+1.05*q}; }

function staticBackground(){
  const m=maps[map], g=ctx.createLinearGradient(0,0,0,740);
  g.addColorStop(0,m[4]); g.addColorStop(.55,m[5]); g.addColorStop(1,m[5]);
  ctx.fillStyle=g; ctx.fillRect(0,0,420,740);
  if(map===0){
    // campus stage images are drawn dynamically in background() so we just keep a soft base here
    return;
  }
  if(map===2){ circle(315,112,40,'#f5b6ea'); circle(315,112,22,'#ffe9fb'); } else { circle(310,112,38,'#fff4c2'); }

  if(map===1){
    rect(0,210,420,530,'#6fb4cf'); rect(0,355,420,385,'#63a5c1');
    const skyline=[28,62,46,120,84,52,65,140,40,88,96]; let x=0;
    skyline.forEach((w,i)=>{ const h=90+(i*37%120); rect(x,210-h,w,h,m[6]); for(let j=210-h+12;j<208;j+=16){ rect(x+5,j,4,6,'#f0d9b2'); if(w>50) rect(x+w-12,j,4,6,'#f0d9b2'); } x+=w-4; });
    rect(282,44,26,164,'#4d5a7a'); rect(289,28,12,22,'#4d5a7a'); ctx.strokeStyle='#dbe8ff'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(295,28); ctx.lineTo(295,12); ctx.stroke();
    circle(90,183,28,'#f9f2d8'); circle(90,183,22,'#4f6d87');
    for(let a=0;a<8;a++){ const ang=a*Math.PI/4; ctx.strokeStyle='#f9f2d8'; ctx.lineWidth=1.6; ctx.beginPath(); ctx.moveTo(90,183); ctx.lineTo(90+Math.cos(ang)*22,183+Math.sin(ang)*22); ctx.stroke(); }
    for(let i=0;i<10;i++){ ctx.strokeStyle='rgba(255,255,255,.18)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(0,377+i*7); ctx.lineTo(420,377+i*7+Math.sin(i)*3); ctx.stroke(); }
  } else if(map===2){
    const cols=['#2e245a','#4b2d78','#243a76','#552a67'];
    for(let i=0;i<12;i++){ const x=i*38-10,w=34+(i%3)*6,h=150+(i*43%120); rect(x,205-h,w,h,cols[i%cols.length]); for(let j=205-h+14;j<202;j+=18){ rect(x+4,j,7,7,i%2?'#69f1ff':'#ff9dd0'); rect(x+w-12,j,7,7,i%2?'#ffe374':'#8ef6ff'); } }
    for(let i=0;i<5;i++){ const x=i*78+10; rect(x,92,52,16,i%2?'#15394f':'#5a2452'); ctx.strokeStyle=i%2?'#66eff4':'#ff75bb'; ctx.lineWidth=2; ctx.strokeRect(x,92,52,16); text(i%2?'NEON':'夜市',x+26,100,10,'#fff6d2'); }
    for(let i=0;i<9;i++){ ctx.strokeStyle='rgba(85,227,255,.11)'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(0,150+i*9); ctx.lineTo(420,130+i*9); ctx.stroke(); }
  }
  poly([[178,190],[242,190],[420,740],[0,740]],m[7]);
  poly([[172,190],[178,190],[0,740],[0,670]],'#d5bc9b');
  poly([[242,190],[248,190],[420,670],[420,740]],'#d5bc9b');
}
const bgCache=[];
function background(t){
  if(map===0){
    const stage=campusStageState(), i=stage.idx;
    const floor=['#c58e65','#d3a47e','#c78c71','#c4967d'][i];
    const img=hkuStages[i];
    rect(0,0,420,740,floor);
    // Align the architectural reference's ground entrance with the game horizon.
    if(img.complete&&img.naturalWidth){
      const cut=img.naturalHeight*[.49,.51,.49,.55][i];
      ctx.drawImage(img,0,0,img.naturalWidth,cut,0,0,420,190);
    }
    // A continuous opaque ground plane, shared by all three lanes.
    const g=ctx.createLinearGradient(0,190,0,740);
    g.addColorStop(0,'#e9c7a4'); g.addColorStop(1,floor);
    rect(0,190,420,550,g);
    // Paving joints in the same perspective as obstacles.
    for(let j=0;j<18;j++){
      const z=1-((j/18+t)%1), p=project(z,1), y=p.y;
      ctx.strokeStyle='rgba(100,65,47,.22)';ctx.lineWidth=.5+p.s*1.5;
      ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(420,y);ctx.stroke();
    }
    for(let l=-3;l<=5;l+=.5){
      const a=project(1,l),b=project(-.07,l);
      ctx.strokeStyle='rgba(110,72,52,.14)';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    }
    // Side scenery uses depth-scaled architectural elements, never entering lanes.
    for(let j=5;j>=0;j--){
      const q=((j/6+t*.7)%1), y=190+485*q*q, k=.13+q*q;
      for(const side of [-1,1]){
        const x=210+side*(39+205*q*q);
        if(i<2){
          rect(x-9*k,y-145*k,18*k,145*k,'#e6c6a9');
          rect(x-11*k,y-119*k,22*k,67*k,'#237960');
          if(k>.35)text('HKU',x,y-85*k,12*k,'#fff5db');
          if(i===1){rect(x+side*14*k-12*k,y-27*k,24*k,7*k,'#805a43');rect(x+side*14*k-9*k,y-20*k,4*k,20*k,'#674e42');}
        }else{
          rect(x-17*k,y-20*k,34*k,20*k,'#e9d1b7');
          circle(x,y-24*k,20*k,'#65934b');circle(x+6*k,y-31*k,13*k,'#83af55');
          if(i===3){rect(x-2*k,y-100*k,4*k,80*k,'#405750');circle(x,y-100*k,7*k,'#ffe6a2');}
        }
      }
    }
    for(let j=0;j<12;j++){
      const z=1-((j/12+t)%1);
      for(const l of [.5,1.5]){const a=project(z,l),b=project(z-.026,l);ctx.strokeStyle='rgba(255,246,225,.86)';ctx.lineWidth=1+a.s*2;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
    }
    text(stage.name,210,155,13,'#fff');
    return;
  }

  coastalCityBackground(t);

}

const cityScenes=[['Central','Tsim Sha Tsui','Stanley'],['Mong Kok','Lan Kwai Fong','Temple Street']];
const cityImages=['harbour','night'].map(k=>Array.from({length:3},(_,i)=>{const im=new Image();im.src=`assets/${k}-v27-${i}.webp`;return im;}));
const cityCache=[[],[]];
function coastalCityBackground(t){
  const night=map===2, group=map-1, i=Math.floor((run?run.dist:0)/320)%3;
  const floor=(night?['#39334e','#44364d','#42364b']:['#b59b84','#b7a08a','#c3a78a'])[i];
  const img=cityImages[group][i];
  if(!cityCache[group][i]&&img.complete&&img.naturalWidth){
    const c=document.createElement('canvas');c.width=420;c.height=740;const old=ctx;ctx=c.getContext('2d');
    rect(0,0,420,740,floor);
    const cut=img.naturalHeight*(night?[.63,.66,.72][i]:[.58,.59,.58][i]);
    ctx.drawImage(img,0,0,img.naturalWidth,cut,0,0,420,190);
    const g=ctx.createLinearGradient(0,190,0,740);g.addColorStop(0,night?'#62536a':'#e6c6a5');g.addColorStop(1,floor);rect(0,190,420,550,g);
    if(!night){poly([[244,190],[420,190],[420,675]],'#6799af');poly([[244,190],[250,190],[420,675],[420,696]],'#c5b29a');}
    else {poly([[0,190],[176,190],[0,690]],'#685268');poly([[244,190],[420,190],[420,690]],'#685268');}
    ctx=old;cityCache[group][i]=c;
  }
  if(cityCache[group][i])ctx.drawImage(cityCache[group][i],0,0);else rect(0,0,420,740,floor);
  for(let j=0;j<18;j++){
    const z=1-((j/18+t)%1), a=project(z,-.5),b=project(z,2.5);
    ctx.strokeStyle=night?'rgba(181,153,190,.13)':'rgba(100,65,47,.20)';ctx.lineWidth=.5+a.s;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  }
  for(let l=-.5;l<=2.5;l+=.5){const a=project(1,l),b=project(-.07,l);ctx.strokeStyle=night?'#75647d55':'#8c695333';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
  const depths=Array.from({length:6},(_,j)=>(j/6+t*.7)%1).sort((a,b)=>a-b);
  for(const q of depths){
    const y=190+485*q*q,k=.13+q*q;
    for(const side of [-1,1]){
      const x=210+side*(45+205*q*q);
      if(!night){
        if(side===1){rect(x-2*k,y-34*k,4*k,34*k,'#485864');rect(x-12*k,y-32*k,24*k,3*k,'#697c83');}
        if(side===-1&&i===2){rect(x-16*k,y-52*k,32*k,52*k,'#e5bf83');rect(x-20*k,y-56*k,40*k,10*k,'#497c95');rect(x-10*k,y-40*k,20*k,23*k,'#956f55');}
        else if(side===-1){rect(x-13*k,y-15*k,26*k,15*k,'#e3cfb4');circle(x,y-20*k,17*k,'#648d52');circle(x-6*k,y-28*k,11*k,'#83a85e');}
        if(side===1||i!==2){rect(x-2*k,y-96*k,4*k,96*k,'#42514f');circle(x,y-96*k,7*k,'#ffe5a7');rect(x-8*k,y-78*k,16*k,32*k,'#a94e57');if(k>.4)text(['中環','尖沙咀','赤柱'][i],x,y-62*k,8*k,'#fff1c8');}
      }else{
        const sign=(i===0?['旺角','電玩']:i===1?['蘭桂坊','CAFE']:['廟街','夜市'])[side===1?1:0];
        const glow=side===1?'#73dbeb':'#ee91bc';
        rect(x-12*k,y-106*k,24*k,106*k,'#353047');rect(x-15*k,y-92*k,30*k,36*k,'#442d52');ctx.strokeStyle=glow;ctx.lineWidth=1.5*k;ctx.strokeRect(x-15*k,y-92*k,30*k,36*k);if(k>.27)text(sign,x,y-74*k,9*k,glow);
        if(i===2){rect(x-15*k,y-31*k,30*k,31*k,'#7a534c');rect(x-19*k,y-35*k,38*k,7*k,'#b4674a');circle(x,y-43*k,7*k,'#f8aa58');}
        else {rect(x-9*k,y-42*k,18*k,30*k,'#8a6c85');rect(x-8*k,y-41*k,16*k,3*k,glow);}
      }
    }
  }
  for(let j=0;j<12;j++){const z=1-((j/12+t)%1);for(const l of [.5,1.5]){const a=project(z,l),b=project(z-.026,l);ctx.strokeStyle=night?'#e4d7ed':'#fff1db';ctx.lineWidth=1+a.s*2;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}}
  rect(140,142,140,24,night?'#30243ddd':'#594b48cc');text(cityScenes[group][i],210,154,13,'#fff');
}

function runner(x,y,scale,t,jumpP,slideP){
  ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale);
  const c=chars[character][4], stride=Math.sin(t*18)*10;
  const skin=character===2?'#efaa52':character===3?'#9ae2ad':'#dfaa87';
  const bodyAccent=character===2?'#ffcf70':'#f4cb69';
  const sliding=slideP>=0, jumping=jumpP>=0;

  if(sliding){
    ctx.translate(0,-30); ctx.rotate(slideP*Math.PI*2); ctx.scale(.88,.88);
    circle(0,0,27,c); circle(0,-15,17,skin); circle(0,8,15,bodyAccent);
    if(character===2){ poly([[-16,-21],[-17,-36],[-3,-27]],skin); poly([[16,-21],[17,-36],[3,-27]],skin); }
    else if(character===3){ ctx.strokeStyle='#d5fff3'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(0,-15,21,0,Math.PI*2); ctx.stroke(); }
    else { circle(0,-21,15,'#41354b'); if(character===0) rect(-17,-31,34,8,'#3f90b2'); else circle(16,-12,8,'#493044'); }
    ctx.strokeStyle='#fff0d6'; ctx.lineWidth=10; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(-14,6); ctx.lineTo(-7,22); ctx.moveTo(14,6); ctx.lineTo(7,22); ctx.stroke();
    ctx.restore(); return;
  }
  if(jumping){
    ctx.strokeStyle='#30334e'; ctx.lineWidth=10; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(-8,-26); ctx.lineTo(-18,-2); ctx.moveTo(8,-26); ctx.lineTo(18,-2); ctx.stroke();
    ctx.strokeStyle='#fff0d6'; ctx.lineWidth=7;
    ctx.beginPath(); ctx.moveTo(-18,-2); ctx.lineTo(-5,10); ctx.moveTo(18,-2); ctx.lineTo(5,10); ctx.stroke();
    ctx.strokeStyle=skin; ctx.lineWidth=9;
    ctx.beginPath(); ctx.moveTo(-14,-48); ctx.lineTo(-30,-58); ctx.moveTo(14,-48); ctx.lineTo(30,-58); ctx.stroke();
    rect(-17,-56,34,32,c); rect(-12,-52,24,24,bodyAccent); circle(0,-70,18,skin);
  } else {
    ctx.strokeStyle='#30334e'; ctx.lineWidth=12; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(-9,-25); ctx.lineTo(-12+stride,-5); ctx.moveTo(9,-25); ctx.lineTo(12-stride,-5); ctx.stroke();
    ctx.strokeStyle='#fff0d6'; ctx.lineWidth=8;
    ctx.beginPath(); ctx.moveTo(-12+stride,-5); ctx.lineTo(-18+stride,-2); ctx.moveTo(12-stride,-5); ctx.lineTo(18-stride,-2); ctx.stroke();
    ctx.strokeStyle=skin; ctx.lineWidth=10;
    ctx.beginPath(); ctx.moveTo(-15,-48); ctx.lineTo(-24,-29+stride*.6); ctx.moveTo(15,-48); ctx.lineTo(24,-29-stride*.6); ctx.stroke();
    rect(-17,-56,34,32,c); rect(-12,-52,24,24,bodyAccent); circle(0,-70,18,skin);
  }
  if(character===2){
    poly([[-17,-75],[-17,-96],[-3,-85]],'#efaa52'); poly([[17,-75],[17,-96],[3,-85]],'#efaa52');
    ctx.strokeStyle='#f0a948'; ctx.lineWidth=8; ctx.beginPath(); ctx.moveTo(12,-29); ctx.quadraticCurveTo(37,-34,29,-52); ctx.stroke();
  } else if(character===3){
    ctx.strokeStyle='#d5fff3'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(0,-70,23,0,Math.PI*2); ctx.stroke(); circle(0,-94,4,'#ffe780');
  } else {
    poly([[-18,-71],[-18,-86],[4,-91],[18,-82],[17,-66],[5,-77],[-11,-68]],'#41354b');
    if(character===0){ rect(-19,-87,38,7,'#3f90b2'); rect(-19,-82,28,5,'#3f90b2'); }
    else { circle(13,-63,9,'#493044'); circle(11,-72,4,'#f4a8ba'); }
  }
  ctx.restore();
}

function draw(){
  const r=run, active=r&&['run','count','intro','pause','end','caught'].includes(state), t=active?r.t:performance.now()/2500;
  background(active?r.travel:0);
  if(!active) return;

  if(state==='intro'){
    background(0);
    if(introSplash.complete&&introSplash.naturalWidth){
      drawImageContain(introSplash,0,0,420,740,1,'#1f2444');
    } else {
      ctx.fillStyle='#1f2444'; ctx.fillRect(0,0,420,740);
    }
    return;
  }
  if(state==='caught'){
    background(r.travel);
    const pgr=1-(r.caught/(r.caughtLen||1.2));
    ctx.fillStyle='rgba(20,18,36,.26)'; ctx.fillRect(0,0,420,740);
    const img=catchPanels[character];
    if(img.complete&&img.naturalWidth){
      const zoom=1+pgr*.035;
      const iw=img.naturalWidth, ih=img.naturalHeight;
      const scale=Math.max(420/iw,740/ih)*zoom;
      const dw=iw*scale, dh=ih*scale;
      const dx=(420-dw)/2, dy=(740-dh)/2;
      ctx.save();
      ctx.drawImage(img,dx,dy,dw,dh);
      ctx.restore();
    }
    ctx.fillStyle='rgba(10,12,28,.10)'; ctx.fillRect(0,0,420,740);
    return;
  }

  for(const o of [...r.objects].sort((a,b)=>b.z-a.z)){
    if(o.z>1||o.z<0||o.done) continue;
    const p=project(o.z,o.lane), s=p.s*1.34;
    if(o.kind==='coin'){
      circle(p.x,p.y-34*s,22*s,'#e2a53e'); circle(p.x,p.y-34*s,17*s,'#ffe17b'); text('$',p.x,p.y-34*s,19*s,'#b87832');
    } else if(o.kind==='good'||o.kind==='bad'){
      circle(p.x,p.y-38*s,35*s,o.kind==='good'?'#43d7bdc9':'#b9449ccc');
      if(o.kind==='good'&&o.type===1){
        const x=p.x,y=p.y-38*s; ctx.fillStyle='#f2b34e'; ctx.beginPath(); ctx.ellipse(x,y,23*s,17*s,0,0,Math.PI*2); ctx.fill(); rect(x-17*s,y+2*s,34*s,5*s,'#fff6a4');
        ctx.strokeStyle='#9b6327'; ctx.lineWidth=2*s;
        for(let k=-12;k<=12;k+=8){ ctx.beginPath(); ctx.moveTo(x+k*s,y-12*s); ctx.lineTo(x+(k+7)*s,y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x+k*s,y); ctx.lineTo(x+(k+7)*s,y-12*s); ctx.stroke(); }
        text('2×',x,y-26*s,19*s,'#fff');
      } else {
        text((o.kind==='good'?pos:neg)[o.type][1],p.x,p.y-38*s,50*s);
      }
      if(o.kind==='bad') text('!',p.x+28*s,p.y-62*s,22*s,'#ffb1b8');
    } else {
      const type=o.type, col=obs[type][2];
      if(type===0||type===1){
        rect(p.x-34*s,p.y-46*s,68*s,46*s,col); ctx.strokeStyle='#fff3d2'; ctx.lineWidth=3*s; ctx.strokeRect(p.x-34*s,p.y-46*s,68*s,46*s);
        for(let i=-24;i<=24;i+=16){ ctx.beginPath(); ctx.moveTo(p.x+i*s,p.y-42*s); ctx.lineTo(p.x+(i+14)*s,p.y-4*s); ctx.stroke(); }
        text('↑ JUMP',p.x,p.y-68*s,19*s,'#fff7df');
      } else if(type===2||type===3){
        rect(p.x-38*s,p.y-98*s,7*s,98*s,'#ddd1bb'); rect(p.x+31*s,p.y-98*s,7*s,98*s,'#ddd1bb'); rect(p.x-42*s,p.y-98*s,84*s,24*s,col);
        ctx.strokeStyle='#5b4f3d'; ctx.lineWidth=2*s; ctx.strokeRect(p.x-42*s,p.y-98*s,84*s,24*s); text('↓ ROLL',p.x,p.y-118*s,19*s,'#fff7df');
      } else if(type===4){
        rect(p.x-40*s,p.y-88*s,80*s,88*s,col); rect(p.x-22*s,p.y-117*s,44*s,29*s,'#99ddff'); rect(p.x-22*s,p.y-64*s,44*s,18*s,'#99ddff');
        for(let wx=-14;wx<=14;wx+=12){ rect(p.x+wx*s,p.y-109*s,7*s,8*s,'#f5f1d3'); rect(p.x+wx*s,p.y-57*s,7*s,8*s,'#f5f1d3'); }
        text('↔ TRAM',p.x,p.y-137*s,18*s,'#fff7df');
      } else if(type===5){
        rect(p.x-42*s,p.y-70*s,84*s,70*s,col); ctx.strokeStyle='#e7c3ff'; ctx.lineWidth=3*s; ctx.strokeRect(p.x-42*s,p.y-70*s,84*s,70*s); text('↔ MOVE',p.x,p.y-92*s,18*s,'#fff7df');
      }
    }
  }

  const jumpProgress=r.jump>0?1-r.jump/JUMP_TIME:-1;
  const slideProgress=r.slide>0?1-r.slide/SLIDE_TIME:-1;
  let p=project(.13,r.x), height=r.jump>0?jumpHeight(r):0;
  if(r.boost.ufo>0) height=126;
  ctx.fillStyle='#17162e77'; ctx.beginPath(); ctx.ellipse(p.x,p.y,slideProgress>=0?30:24,slideProgress>=0?10:8,0,0,Math.PI*2); ctx.fill();
  if(r.inv>0||r.shield) circle(p.x,p.y-height-45,49,'#65e2e044');
  if(r.hit<=0||Math.floor(r.hit*12)%2===0) runner(p.x,p.y-height,slideProgress>=0?.82:.98,t,jumpProgress,slideProgress);
  if(r.boost.ufo>0) text('🛸',p.x,p.y-height-120,58);

  if(state==='count'||r.prof>0){
    if(state==='count'){
      if(profBack.complete&&profBack.naturalWidth){ const ph=108,pw=ph*profBack.naturalWidth/profBack.naturalHeight; ctx.drawImage(profBack,p.x-pw/2,724-ph,pw,ph); }
      text('GO!',210,330,54,'#ffea95');
    } else {
      if(profBack.complete&&profBack.naturalWidth){ const ph=104+Math.min(1,r.prof/2)*22,pw=ph*profBack.naturalWidth/profBack.naturalHeight; ctx.drawImage(profBack,p.x-pw/2+Math.sin(t*11)*5,724-ph+Math.sin(t*22)*3,pw,ph); }
    }
  }
}

function frame(now){
  const dt=Math.min(.05,Math.max(0,(now-last)/1000)); last=now;
  if(run&&['run','count','intro','caught'].includes(state)){ update(dt); draw(); }
  else if(state==='pause') draw();
  raf=requestAnimationFrame(frame);
}
menu(); raf=requestAnimationFrame(frame);
