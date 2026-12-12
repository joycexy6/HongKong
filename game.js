'use strict';
const $=s=>document.querySelector(s),cv=$('#game'),panel=$('#panel'),hud=$('#hud'),controls=$('#controls');let ctx=cv.getContext('2d');
const chars=[['Jay','Street Runner','🧢','Jump +15%','#ed8051'],['Miko','Urban Explorer','🎀','Coin value +20%','#32b9b1'],['Bao Bao','Lucky Cat','🐱','Narrower collision window','#f3ac49'],['Zippy','Lost Alien','👽','Tech boosts +30%','#ae84f3']];
const gear=[['Turbo Sneakers','👟',40,'Jump +20%'],['Guardian Backpack','🎒',50,'Block one hit'],['Lucky Magnet','🧲',60,'Collect adjacent coins'],['Smart Watch','⌚',40,'Score +15%'],['Hoverboard','🛹',50,'8s starting shield'],['Energy Belt','🔋',30,'Flight duration +25%']];
const maps=[['Campus Dash','校園衝刺','☀️','Easy','#82c9dc','#eaf0bd','#657b65','#b8a184'],['Harbour Breeze','維港疾行','⛴️','Normal','#f3ad91','#fbe3ad','#436f8f','#5b627e'],['Neon Madness','旺角霓虹','🌃','Hard','#241d50','#c15c91','#493653','#353049']];
const pos=[['coin','🪙','Coin: +10 score'],['bun','🥯','Pineapple bun: 8s double score'],['ufo','🛸','UFO: 6s safe flight']];
const neg=[['toxic','☠️','Toxic dim sum: lose a heart'],['ped','🚶','Clumsy pedestrian: hit and slow down']];
const obs=[
  ['LOW BARRIER','JUMP','#ff8e44'],
  ['ROADBLOCK','JUMP','#ffb357'],
  ['LOW SIGN','SLIDE','#ffd24d'],
  ['BOOM GATE','SLIDE','#ffe27a'],
  ['TRAIN','SWITCH','#5bb6f9'],
  ['WALL','SWITCH','#b66cff']
];
const heroArt='assets/cover.webp';
const charArt=['assets/jay.webp','assets/miko.webp','assets/baobao.webp','assets/zippy.webp'];
const JUMP_TIME=.72, SLIDE_TIME=.60;
let character=0,map=0,equip=[],state='menu',sound=true,audio,run=null,last=0,raf=0;let best=0;try{best=Number(localStorage.getItem('hkrBest')||0)}catch(e){}const prof=new Image();prof.src='assets/professor.webp';const profBack=new Image();profBack.src='assets/professor_back.webp';
function tone(freq=440,d=.12,type='sine',vol=.08){if(!sound)return;try{audio ||= new (window.AudioContext||window.webkitAudioContext)();audio.resume();let o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(vol,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+d)}catch(e){}}
function say(){if(!sound)return;try{let u=new SpeechSynthesisUtterance('Hey! Stop! Don’t run!');u.lang='en-GB';u.rate=1.02;u.pitch=.95;speechSynthesis.speak(u)}catch(e){tone(190,.3,'square')}}
function render(html){panel.hidden=false;hud.hidden=true;controls.hidden=true;panel.dataset.screen=state;panel.innerHTML=html;panel.scrollTop=0}const btn=(txt,act,cl='')=>`<button class="${cl}" data-go="${act}">${txt}</button>`;
function menu(){state='menu';render(`<span class="tag">香港街機 • ENDLESS RUNNER</span><div class="covercard"><img class="coverart" src="${heroArt}" alt="Hong Kong Rush cover art"></div><div class="crewstrip">${chars.map((c,i)=>`<div class="crewcard"><img class="miniThumb" src="${charArt[i]}" alt="${c[0]}"><small>${c[0]}</small></div>`).join('')}</div><h1>HONG KONG<br>RUSH!</h1><p>Four runners. Three iconic Hong Kong maps. One very determined professor chasing after you.</p><p>🏆 Personal best: ${best.toLocaleString()}</p>${btn('START RUN','characters','primary')}${btn('How to play','help')}${btn(sound?'🔊 Sound on':'🔇 Sound off','sound')}<small>Swipe to run • Mobile-first • Free to play</small>`)}
function characters(){state='characters';render(`<span class="tag">STEP 1 / 3</span><h2>Choose your runner</h2><div class="runnerPreview"><img src="${charArt[character]}" alt="${chars[character][0]} portrait"><div><b>${chars[character][0]}</b><div>${chars[character][1]}</div><small>${chars[character][3]}</small></div></div><div class="grid chars">${chars.map((c,i)=>`<button class="tile charcard ${i===character?'active':''}" data-char="${i}"><img class="charthumb" src="${charArt[i]}" alt="${c[0]} portrait"><div class="charinfo"><b>${c[0]}</b><span>${c[1]}</span><small>${c[3]}</small></div></button>`).join('')}</div>${btn('NEXT: GEAR UP','gear','primary')}${btn('Back','menu')}`)}
function gearpage(){state='gear';let cost=equip.reduce((s,i)=>s+gear[i][2],0);render(`<span class="tag">STEP 2 / 3</span><h2>Gear up!</h2><p>Budget: ${100-cost}/100 • Slots: ${equip.length}/2</p><div class="grid">${gear.map((g,i)=>`<button class="tile ${equip.includes(i)?'active':''}" data-gear="${i}" ${!equip.includes(i)&&(equip.length===2||cost+g[2]>100)?'disabled':''}><span class="emoji">${g[1]}</span><b>${g[0]}</b>${g[2]} pts<br><small>${g[3]}</small></button>`).join('')}</div>${btn('NEXT: MAP','maps','primary')}${btn('Back','characters')}`)}
function mappage(){state='maps';render(`<span class="tag">STEP 3 / 3</span><h2>Where to run?</h2><div class="runnerPreview"><img src="${charArt[character]}" alt="${chars[character][0]} portrait"><div><b>${chars[character][0]}</b><div>${chars[character][1]}</div><small>Ready for ${maps[map][0]}</small></div></div>${maps.map((m,i)=>`<button class="maptile ${map===i?'active':''}" data-map="${i}" style="background:linear-gradient(120deg,${m[5]}77,#24203d)"><b>${m[2]} ${m[0]}</b>${m[1]} • ${m[3]}</button>`).join('')}${btn('READY, SET, RUN!','start','primary')}${btn('Back','gear')}`)}
function help(){state='help';render(`<h2>How to play</h2><p>Swipe left/right to switch lanes. Swipe up to jump over orange obstacles. Swipe down to roll under yellow signs. Move away from blue / purple blocking obstacles. You can also use the arrow buttons or keyboard.</p><p>Three hearts. The professor catches up when you get hit!</p><p><b>Positive items</b><br>${pos.filter(x=>x[0]!=='coin').map(x=>x[1]+' '+x[2]).join('<br>')}<br>🪙 Collect coins for score.</p><p><b>Negative items</b><br>${neg.map(x=>x[1]+' '+x[2]).join('<br>')}</p>${btn('Back','menu','primary')}`)}
function start(){run={t:0,dist:0,score:0,coins:0,hp:3,lane:1,x:1,jump:0,slide:0,objects:[],spawn:.25,travel:0,hudTime:0,buffer:null,shield:equip.includes(1)?1:0,inv:equip.includes(4)?8:0,boost:{},hit:0,streak:0,slow:0,notice:'',noticeTime:0,count:2.5,prof:4.5};state='count';panel.hidden=true;hud.hidden=false;controls.hidden=false;last=performance.now();$('#runnerAvatar').src=charArt[character];$('#runnerName').textContent=chars[character][0];$('#runnerSkill').textContent=chars[character][1];tone(440,.15);say();updateHud()}
function act(a){if(state!=='run')return;
 if(a==='left'||a==='right'){run.lane=Math.max(0,Math.min(2,run.lane+(a==='left'?-1:1)));return}
 if(a==='jump'&&run.jump<=0&&run.slide<=0){run.jump=JUMP_TIME;tone(540,.09,'triangle');return}
 if(a==='slide'&&run.slide<=0){run.jump=0;run.slide=SLIDE_TIME;tone(400,.08,'triangle');return}
 if(a==='jump'&&Math.max(run.jump,run.slide)<.18)run.buffer=a;
}
function pause(){if(state!=='run'&&state!=='count')return;run.oldState=state;state='pause';render(`<h2>Paused</h2>${btn('Resume','resume','primary')}${btn('Restart','start')}${btn('Main menu','menu')}`)}
function resume(){state=run.oldState||'run';panel.hidden=true;hud.hidden=false;controls.hidden=false;last=performance.now()}
function finish(){state='end';let score=Math.floor(run.score);if(score>best){best=score;try{localStorage.setItem('hkrBest',best)}catch(e){}}let rank=score>=10000?'Hong Kong Legend':score>=6000?'Neon Master':score>=3000?'Harbour Hero':score>=1000?'Campus Rookie':'Lost Tourist';tone(150,.5,'triangle');render(`<img class="prof" src="assets/professor.webp" alt="Cartoon professor"><h2>Class dismissed!</h2><span class="tag">${rank}</span><h1>${score.toLocaleString()}</h1><p>${Math.floor(run.dist)} m • 🪙 ${run.coins} • Best ${best}</p>${btn('RUN AGAIN','start','primary')}${btn('Change runner / gear / map','characters')}${btn('Main menu','menu')}`)}
panel.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;tone(660,.06);if(b.dataset.char!==undefined){character=+b.dataset.char;characters()}else if(b.dataset.gear!==undefined){let i=+b.dataset.gear;equip=equip.includes(i)?equip.filter(x=>x!==i):[...equip,i];gearpage()}else if(b.dataset.map!==undefined){map=+b.dataset.map;mappage()}else{let a=b.dataset.go;({menu,characters,gear:gearpage,maps:mappage,help,start,resume,sound:()=>{sound=!sound;menu()}}[a]||(()=>{}))()}});$('#pause').onclick=pause;controls.addEventListener('pointerdown',e=>{let b=e.target.closest('button');if(b){e.preventDefault();act(b.dataset.act)}});let touch;cv.addEventListener('pointerdown',e=>{touch=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)});function swipe(e){if(!touch)return;let dx=e.clientX-touch[0],dy=e.clientY-touch[1];if(Math.max(Math.abs(dx),Math.abs(dy))<18)return;touch=null;act(Math.abs(dx)>Math.abs(dy)?dx<0?'left':'right':dy<0?'jump':'slide')}cv.addEventListener('pointermove',swipe);cv.addEventListener('pointerup',e=>{swipe(e);touch=null});cv.addEventListener('pointercancel',()=>touch=null);document.addEventListener('keydown',e=>{let a={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',ArrowDown:'slide',' ':'jump'}[e.key];if(a&&['run','count'].includes(state)){e.preventDefault();act(a)}if(e.key==='Escape'){state==='pause'?resume():pause()}});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function spawn(){
 const r=run, level=Math.min(1,r.t/100), safe=Math.floor(Math.random()*3), other=[0,1,2].filter(x=>x!==safe);
 const lanes=other.sort(()=>Math.random()-.5); const kind=()=>Math.floor(Math.random()*6);
 r.objects.push({z:1,lane:lanes[0],kind:'ob',type:r.t<8?Math.floor(Math.random()*4):kind()});
 if(r.t>12&&Math.random()<.12+level*.32+map*.07)r.objects.push({z:1,lane:lanes[1],kind:'ob',type:kind()});
 // Collectibles are placed in a single readable trail; no item overlaps an obstacle row.
 const roll=Math.random();
 if(r.t>8&&roll<.13)r.objects.push({z:1,lane:safe,kind:'good',type:Math.random()<.55?1:2});
 else if(r.t>15&&roll<.23)r.objects.push({z:1,lane:lanes[0],kind:'bad',type:Math.random()<.5?0:1});
 else for(let j=0;j<3;j++)r.objects.push({z:1+j*.10,lane:safe,kind:'coin'});
 // Move hazards out of the obstacle row into an otherwise unoccupied lane, preserving a safe lane.
 if(r.objects.at(-1).kind==='bad'){r.objects.pop();r.objects.push({z:1,lane:safe,kind:'coin'});if(!r.objects.some(o=>o.kind==='ob'&&o.z===1&&o.lane===lanes[1]))r.objects.push({z:1,lane:lanes[1],kind:'bad',type:Math.random()<.5?0:1});}
}
function addScore(n){run.score+=n*(equip.includes(3)?1.15:1)*(run.boost.bun>0?2:1)}function notice(t){run.notice=t;run.noticeTime=2}function hurt(){if(run.inv>0||run.hit>0||run.boost.ufo>0)return;if(run.shield){run.shield--;notice('Backpack shield!');tone(350,.2);return}run.hp--;run.hit=1.5;run.prof=2.5;run.streak=0;notice('Professor is catching up!');tone(130,.25,'sawtooth');if(run.hp<=0)finish()}
function pickup(o){
  if(o.kind==='coin'){
    let n=character===1?12:10;run.coins++;addScore(n);tone(880,.06,'triangle',.04)
  }else if(o.kind==='good'){
    let [key,emoji,label]=pos[o.type];notice(label);tone(720,.2,'triangle');
    if(key==='bun') run.boost.bun=8;
    if(key==='ufo') run.boost.ufo=6*(equip.includes(5)?1.25:1)*(character===3?1.3:1);
  }else if(o.kind==='bad'){
    if(run.inv>0||run.boost.ufo>0)return;notice(neg[o.type][2]);
    if(o.type===0) hurt();
    if(o.type===1){ hurt(); run.slow=1.5; }
    tone(180,.18,'square')
  }
}
function jumpHeight(r){return r.jump>0?Math.sin(Math.PI*(1-r.jump/JUMP_TIME))*144*(character===0?1.15:1)*(equip.includes(0)?1.2:1):0}
function update(dt){
 let r=run;if(state==='count'){r.count-=dt;if(r.count<=0){state='run';tone(740,.2)}return}if(state!=='run')return;
 r.t+=dt;const difficulty=1-Math.exp(-r.t/65);const speed=(.64+map*.055+difficulty*.39)*(r.slow>0?.85:1);
 r.travel+=speed*dt;r.dist+=dt*speed*85;addScore(dt*speed*85);
 for(let k of ['jump','slide','inv','hit','prof','slow','noticeTime'])r[k]=Math.max(0,r[k]-dt);
 for(let k of Object.keys(r.boost))r.boost[k]=Math.max(0,r.boost[k]-dt);
 if(r.buffer&&!r.jump&&!r.slide){const a=r.buffer;r.buffer=null;act(a)}
 r.x+=(r.lane-r.x)*(1-Math.exp(-dt*24));
 r.spawn-=dt;if(r.spawn<=0){spawn();r.spawn=Math.max(.83,1.26-map*.07-difficulty*.30)+Math.random()*.12}
 for(let o of r.objects){let prev=o.z;o.z-=dt*speed;
 if(!o.done&&prev>.13&&o.z<=.13){o.done=true;const near=Math.abs(o.lane-r.x)<(character===2?.33:.43);
 if(o.kind==='ob'){const clear=!near||r.boost.ufo>0||((o.type===0||o.type===1)&&jumpHeight(r)>38)||((o.type===2||o.type===3)&&r.slide>.025);if(!clear)hurt();else{addScore(20);r.streak++;if(r.streak%10===0)addScore(300);else if(r.streak%5===0)addScore(100)}}
 else if(near||(o.kind==='coin'&&(equip.includes(2)||r.boost.ufo>0)&&Math.abs(o.lane-r.x)<1.4))pickup(o);
 if(state==='end')break;}}
 r.objects=r.objects.filter(o=>o.z>-.10);r.hudTime+=dt;if(r.hudTime>.085){r.hudTime=0;updateHud()}
}
function updateHud(){$('#score').textContent='★ '+Math.floor(run.score);$('#coins').textContent='🪙 '+run.coins;$('#life').textContent='♥'.repeat(Math.max(0,run.hp));const names={bun:'2× SCORE',ufo:'FLIGHT'};$('#effects').textContent=(run.noticeTime>0?run.notice:'')+' '+Object.entries(run.boost).filter(x=>x[1]>0).map(x=>(names[x[0]]||x[0])+' '+Math.ceil(x[1])+'s').join(' · ')}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}function poly(points,c){ctx.fillStyle=c;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill()}function circle(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}function text(t,x,y,size,c='#fff'){ctx.fillStyle=c;ctx.font=`bold ${size}px system-ui, sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,x,y)}
function project(z,lane){let p=Math.max(0,1-z),q=p*p;return {x:210+(lane-1)*(20+124*q),y:190+485*q,s:.13+1.05*q}}
function staticBackground(){let m=maps[map],g=ctx.createLinearGradient(0,0,0,740);g.addColorStop(0,m[4]);g.addColorStop(.55,m[5]);g.addColorStop(1,m[5]);ctx.fillStyle=g;ctx.fillRect(0,0,420,740);circle(map===2?312:310,112,38,map===2?'#f8cbec':'#fff4c2');if(map===1){rect(0,205,420,175,'#5d9bb4');for(let i=0;i<15;i++){let x=i*31,y=195-(i*47%100);rect(x,y,25,205-y,m[6]);for(let j=y+10;j<200;j+=12)rect(x+5,j,4,5,'#e6c6a0')}rect(35,230,65,8,'#fff6dc');rect(45,217,40,14,'#f5f0d7');rect(53,211,8,7,'#336e73')}else{for(let i=0;i<12;i++){let x=i*39-12,y=map===0?90+(i*29%85):45+(i*47%130);rect(x,y,35,300-y,m[6]);for(let j=y+12;j<285;j+=24){rect(x+5,j,8,13,map===2?(i%2?'#e98bab':'#f3c06b'):'#d6e0cb');rect(x+21,j,8,13,map===2?'#83c8d6':'#b0c5ad')}}if(map===0){rect(110,120,200,155,'#b67c65');poly([[95,120],[210,67],[325,120]],'#704b55');rect(190,182,40,92,'#78544d');text('HKU',210,147,24,'#fff1c8')}}poly([[178,190],[242,190],[420,740],[0,740]],m[7]);poly([[172,190],[178,190],[0,740],[0,670]],'#d5bc9b');poly([[242,190],[248,190],[420,670],[420,740]],'#d5bc9b');}
const bgCache=[];function background(t){let m=maps[map];if(!bgCache[map]){let c=document.createElement("canvas");c.width=420;c.height=740;let old=ctx;ctx=c.getContext("2d");staticBackground();ctx=old;bgCache[map]=c}ctx.drawImage(bgCache[map],0,0);for(let i=0;i<12;i++){let z=1-((i/12+t)%1),p=project(z,0.5),p2=project(z-.025,0.5),p3=project(z,1.5),p4=project(z-.025,1.5);ctx.strokeStyle='#e7d8b7';ctx.lineWidth=1+p.s*3;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p2.x,p2.y);ctx.moveTo(p3.x,p3.y);ctx.lineTo(p4.x,p4.y);ctx.stroke()}for(let i=0;i<5;i++){let q=((i/5+t*.65)%1),y=200+q*q*470,s=.2+q*.85;for(let side of [-1,1]){let x=210+side*(45+q*q*202);if(map===0){rect(x-4*s,y-70*s,8*s,70*s,'#775b45');circle(x,y-75*s,27*s,'#418b69');circle(x-12*s,y-62*s,20*s,'#65aa74')}else if(map===1){rect(x-3*s,y-60*s,6*s,60*s,'#39495e');circle(x,y-60*s,8*s,'#ffe7aa')}else{rect(x-16*s,y-75*s,32*s,62*s,side===1?'#195b75':'#7c315d');ctx.strokeStyle=side===1?'#64e5e0':'#ff88bb';ctx.lineWidth=2*s;ctx.strokeRect(x-16*s,y-75*s,32*s,62*s);text(side===1?'旺角':'茶餐',x,y-45*s,12*s,'#fff1d2')}}}}
function runner(x,y,scale,t,jumpP,slideP){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(scale,scale);
  let c=chars[character][4],stride=Math.sin(t*18)*10;
  const skin=character===2?'#efaa52':character===3?'#9ae2ad':'#dfaa87';
  const bodyAccent=character===2?'#ffcf70':'#f4cb69';
  const jumping=jumpP>=0, sliding=slideP>=0;
  if(sliding){
    ctx.translate(0,-30);ctx.rotate(slideP*Math.PI*2);
    ctx.scale(.88,.88);circle(0,0,27,c);circle(0,-15,17,skin);circle(0,8,15,bodyAccent);
    if(character===2){poly([[-16,-21],[-17,-36],[-3,-27]],skin);poly([[16,-21],[17,-36],[3,-27]],skin)}
    else if(character===3){ctx.strokeStyle='#d5fff3';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-15,21,0,Math.PI*2);ctx.stroke()}
    else{circle(0,-21,15,'#41354b');if(character===0)rect(-17,-31,34,8,'#3f90b2');else circle(16,-12,8,'#493044')}
    ctx.strokeStyle='#fff0d6';ctx.lineWidth=10;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-14,6);ctx.lineTo(-7,22);ctx.moveTo(14,6);ctx.lineTo(7,22);ctx.stroke();ctx.restore();return;
  }else if(jumping){
    ctx.strokeStyle='#30334e';ctx.lineWidth=10;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-8,-26);ctx.lineTo(-18,-2);ctx.moveTo(8,-26);ctx.lineTo(18,-2);ctx.stroke();
    ctx.strokeStyle='#fff0d6';ctx.lineWidth=7;
    ctx.beginPath();ctx.moveTo(-18,-2);ctx.lineTo(-5,10);ctx.moveTo(18,-2);ctx.lineTo(5,10);ctx.stroke();
    ctx.strokeStyle=skin;ctx.lineWidth=9;
    ctx.beginPath();ctx.moveTo(-14,-48);ctx.lineTo(-30,-58);ctx.moveTo(14,-48);ctx.lineTo(30,-58);ctx.stroke();
    rect(-17,-56,34,32,c);rect(-12,-52,24,24,bodyAccent);circle(0,-70,18,skin);
  }else{
    ctx.strokeStyle='#30334e';ctx.lineWidth=12;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-9,-25);ctx.lineTo(-12+stride,-5);ctx.moveTo(9,-25);ctx.lineTo(12-stride,-5);ctx.stroke();
    ctx.strokeStyle='#fff0d6';ctx.lineWidth=8;
    ctx.beginPath();ctx.moveTo(-12+stride,-5);ctx.lineTo(-18+stride,-2);ctx.moveTo(12-stride,-5);ctx.lineTo(18-stride,-2);ctx.stroke();
    ctx.strokeStyle=skin;ctx.lineWidth=10;
    ctx.beginPath();ctx.moveTo(-15,-48);ctx.lineTo(-24,-29+stride*.6);ctx.moveTo(15,-48);ctx.lineTo(24,-29-stride*.6);ctx.stroke();
    rect(-17,-56,34,32,c);rect(-12,-52,24,24,bodyAccent);circle(0,-70,18,skin);
  }
  if(character===2){
    poly([[-17,-75],[-17,-96],[-3,-85]],'#efaa52');poly([[17,-75],[17,-96],[3,-85]],'#efaa52');
    ctx.strokeStyle='#f0a948';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(12,-29);ctx.quadraticCurveTo(37,-34,29,-52);ctx.stroke();
  }else if(character===3){
    ctx.strokeStyle='#d5fff3';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-70,23,0,Math.PI*2);ctx.stroke();circle(0,-94,4,'#ffe780');
  }else{
    poly([[-18,-71],[-18,-86],[4,-91],[18,-82],[17,-66],[5,-77],[-11,-68]],'#41354b');
    if(character===0){rect(-19,-87,38,7,'#3f90b2');rect(-19,-82,28,5,'#3f90b2')}
    else{circle(13,-63,9,'#493044');circle(11,-72,4,'#f4a8ba')}
  }
  ctx.restore()
}
function draw(){
  let r=run,active=r&&['run','count','pause','end'].includes(state),t=active?r.t:performance.now()/2500;
  background(active?r.travel:0);
  if(!active)return;
  for(let o of [...r.objects].sort((a,b)=>b.z-a.z)){
    if(o.z>1||o.z<0||o.done)continue;
    let p=project(o.z,o.drawLane??o.lane),s=p.s*1.22;
    if(o.kind==='coin'){
      circle(p.x,p.y-30*s,17*s,'#e2a53e');circle(p.x,p.y-30*s,13*s,'#ffe17b');text('$',p.x,p.y-30*s,16*s,'#b87832')
    }else if(o.kind==='good'||o.kind==='bad'){
      circle(p.x,p.y-34*s,28*s,o.kind==='good'?'#43d7bdc9':'#b9449ccc');if(o.kind==='good'&&o.type===1){let x=p.x,y=p.y-34*s;ctx.fillStyle='#f2b34e';ctx.beginPath();ctx.ellipse(x,y,23*s,17*s,0,0,Math.PI*2);ctx.fill();rect(x-17*s,y+2*s,34*s,5*s,'#fff6a4');ctx.strokeStyle='#9b6327';ctx.lineWidth=2*s;for(let k=-12;k<=12;k+=8){ctx.beginPath();ctx.moveTo(x+k*s,y-12*s);ctx.lineTo(x+(k+7)*s,y);ctx.stroke();ctx.beginPath();ctx.moveTo(x+k*s,y);ctx.lineTo(x+(k+7)*s,y-12*s);ctx.stroke()}text('2×',x,y-26*s,19*s,'#fff')}else text((o.kind==='good'?pos:neg)[o.type][1],p.x,p.y-34*s,40*s);if(o.kind==='bad')text('!',p.x+22*s,p.y-56*s,18*s,'#ffb1b8')
    }else{
      let type=o.type,col=obs[type][2];
      if(type===0||type===1){rect(p.x-34*s,p.y-46*s,68*s,46*s,col);ctx.strokeStyle='#fff3d2';ctx.lineWidth=3*s;ctx.strokeRect(p.x-34*s,p.y-46*s,68*s,46*s);for(let i=-24;i<=24;i+=16){ctx.beginPath();ctx.moveTo(p.x+i*s,p.y-42*s);ctx.lineTo(p.x+(i+14)*s,p.y-4*s);ctx.stroke()}text('↑ JUMP',p.x,p.y-68*s,19*s,'#fff7df')}
      else if(type===2||type===3){rect(p.x-38*s,p.y-94*s,7*s,94*s,'#ddd1bb');rect(p.x+31*s,p.y-94*s,7*s,94*s,'#ddd1bb');rect(p.x-42*s,p.y-94*s,84*s,24*s,col);ctx.strokeStyle='#5b4f3d';ctx.lineWidth=2*s;ctx.strokeRect(p.x-42*s,p.y-94*s,84*s,24*s);text('↓ ROLL',p.x,p.y-114*s,19*s,'#fff7df')}
      else if(type===4){rect(p.x-36*s,p.y-81*s,72*s,81*s,col);rect(p.x-18*s,p.y-106*s,36*s,25*s,'#99ddff');text('↔ MOVE',p.x,p.y-128*s,18*s,'#fff7df')}
      else if(type===5){rect(p.x-42*s,p.y-70*s,84*s,70*s,col);ctx.strokeStyle='#e7c3ff';ctx.lineWidth=3*s;ctx.strokeRect(p.x-42*s,p.y-70*s,84*s,70*s);text('↔ MOVE',p.x,p.y-92*s,18*s,'#fff7df')}
    }
  }
  const jumpProgress=r.jump>0?1-r.jump/JUMP_TIME:-1;
  const slideProgress=r.slide>0?1-r.slide/SLIDE_TIME:-1;
  let p=project(.13,r.x),height=r.jump>0?jumpHeight(r):0;
  if(r.boost.ufo>0)height=126;
  ctx.fillStyle='#17162e77';ctx.beginPath();ctx.ellipse(p.x,p.y,slideProgress>=0?30:24,slideProgress>=0?10:8,0,0,Math.PI*2);ctx.fill();
  if(r.inv>0||r.shield)circle(p.x,p.y-height-45,49,'#65e2e044');
  if(r.hit<=0||Math.floor(r.hit*12)%2===0)runner(p.x,p.y-height,slideProgress>=0?.82:.98,t,jumpProgress,slideProgress);
  if(r.boost.ufo>0)text('🛸',p.x,p.y-height-120,58);
  if(state==='count'||r.prof>0){
    let s=state==='count'?1:.72, w=118*s, h=145*s;
    if(state==='count'){
      if(prof.complete&&prof.naturalWidth){const ph=230,pw=ph*prof.naturalWidth/prof.naturalHeight;ctx.drawImage(prof,210-pw/2,420,pw,ph)}
      else text('👨🏻‍🏫',60,640,45);
      text('別跑！ / DON’T RUN!',210,310,24,'#ffdc74');
      text(String(Math.max(1,Math.ceil(r.count))),210,385,75,'#fff');
    }else{
      if(profBack.complete&&profBack.naturalWidth){const ph=104+Math.min(1,r.prof/2)*22,pw=ph*profBack.naturalWidth/profBack.naturalHeight;ctx.drawImage(profBack,project(.13,r.x).x-pw/2+Math.sin(t*11)*5,724-ph+Math.sin(t*22)*3,pw,ph)}
      else text('🏃‍♂️',60,640,45);
    }
  }
}
function frame(now){let dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;if(run&&['run','count'].includes(state)){update(dt);draw()}else if(state==='pause')draw();raf=requestAnimationFrame(frame)}menu();raf=requestAnimationFrame(frame);
