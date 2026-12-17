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
  ['Sneakers', '👟', 40, 'Jump +20%', 'assets/gear_sneakers.png'],
  ['Backpack', '🎒', 50, 'Block one hit', 'assets/gear_backpack.png'],
  ['Lucky Magnet', '🧲', 60, 'Collect adjacent coins', 'assets/gear_magnet.png'],
  ['Smart Watch', '⌚', 40, 'Score +15%', 'assets/gear_watch.png'],
  ['Hoverboard', '🛹', 50, '8s starting shield', 'assets/gear_hoverboard.png'],
  ['Energy Belt', '🔋', 30, 'Flight duration +25%', 'assets/gear_belt.png']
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
const charArt = ['assets/1. Jay.jpg','assets/2. Miko.jpg','assets/3. Baobao.jpg','assets/4. Zippy.jpg'];
// Character selection screen artwork
const selectScreenArt = [
  'assets/1. Jay.jpg',
  'assets/2. Miko.jpg',
  'assets/3. Baobao.jpg',
  'assets/4. Zippy.jpg'
];
const catchArt = ['assets/caught_jay.webp','assets/caught_miko.webp','assets/caught_baobao.webp','assets/caught_zippy.webp'];
const introArt = 'assets/intro_splash.webp?v=27';
const JUMP_TIME = 0.72, SLIDE_TIME = 0.6;

let character = 0, map = 1, equip = [], state = 'menu', sound = true, audio, run = null, last = 0, raf = 0;

const bgm1 = new Audio('assets/audio/bgm1.mp3');
const bgm2 = new Audio('assets/audio/bgm2.mp3');

let audioUnlocked = false;

function unlockAudio() {
  if (audioUnlocked) return;
  audioUnlocked = true;

  if (sound && ['menu', 'characters', 'gear', 'maps', 'help'].includes(state)) {
    playMenuBgm();
  }
}

document.addEventListener('pointerdown', unlockAudio, { once: true });

for (const music of [bgm1, bgm2]) {
  music.preload = 'auto';
  music.loop = true;
  music.volume = 0.35;
  music.load();
}

function stopBgm1() {
  bgm1.pause();
  bgm1.currentTime = 0;
}

function stopBgm2() {
  bgm2.pause();
  bgm2.currentTime = 0;
}

function stopAllBgm() {
  stopBgm1();
  stopBgm2();
}

function playMenuBgm() {
  console.log('playMenuBgm called, sound =', sound);
  if (!sound) return;

  bgm2.pause();
  bgm2.currentTime = 0;

  if (bgm1.paused) {
    bgm1.play().catch(() => {});
  }
}

function playRunBgm() {
  if (!sound) return;

  bgm1.pause();
  bgm1.currentTime = 0;

  bgm2.pause();
  bgm2.currentTime = 0;
  bgm2.play().catch(() => {});
}

let best = 0;
let pickupPopup = {
  text: '',
  time: 0,
  duration: 2.8
};
try { best = Number(localStorage.getItem('hkrBest') || 0); } catch (e) {}
const prof = new Image(); prof.src = 'assets/professor.webp';
const profBack = new Image(); profBack.src = 'assets/professor_back.webp';
const introSplash = new Image(); introSplash.src = introArt;
const hkuStages = ['assets/hku_stage1.webp','assets/hku_stage2.webp','assets/hku_stage3.webp','assets/hku_stage4.webp'].map(src=>{ const img=new Image(); img.src=src; return img; });
const catchPanels = catchArt.map(src=>{ const img=new Image(); img.src=src+'?v=24'; return img; });
const runnerBackArt = ['assets/runner_back_jay.png','assets/runner_back_miko.png','assets/runner_back_baobao.png','assets/runner_back_zippy.png'];
const runnerSprites = runnerBackArt.map(src=>{ const img=new Image(); img.src=src; return img; });
const magnetArt = new Image();
magnetArt.src = 'assets/gear_magnet.png';

const RUN_FRAME_COUNT = 16;
const RUN_ROW_COUNT = 5;

const runSheet = new Image();
const runnerRunFrames = Array.from(
  { length: RUN_ROW_COUNT },
  () => Array(RUN_FRAME_COUNT).fill(null)
);

const professorRunFrames = runnerRunFrames[4];

runSheet.onload = () => {
  const frameW = runSheet.naturalWidth / RUN_FRAME_COUNT;
  const frameH = runSheet.naturalHeight / RUN_ROW_COUNT;

  for (let row = 0; row < RUN_ROW_COUNT; row++) {
    for (let col = 0; col < RUN_FRAME_COUNT; col++) {
      const frameCanvas = document.createElement('canvas');

      frameCanvas.width = frameW;
      frameCanvas.height = frameH;

      const frameCtx = frameCanvas.getContext('2d');

      frameCtx.drawImage(
        runSheet,
        col * frameW,
        row * frameH,
        frameW,
        frameH,
        0,
        0,
        frameW,
        frameH
      );

      runnerRunFrames[row][col] = frameCanvas;
    }
  }

  console.log('Runner sprite sheet loaded: 5 characters × 16 frames');
};

runSheet.onerror = () => {
  console.error('Failed to load assets/runner_sheet.png');
};

runSheet.src = 'assets/runner_sheet.png';

const slideSprites = ['jay','miko','baobao','zippy'].map(n=>{const img=new Image();img.src=`assets/${n}_slide.png`;return img;});
const jumpSprites = ['jay','miko','baobao','zippy'].map(n=>{const img=new Image();img.src=`assets/${n}_jump.png`;return img;});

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

function menu() {
  state = 'menu';
  stopVoice();
  playMenuBgm();
  panel.style.justifyContent = '';
  render(`
    <div class="menuScreen">
      <img class="menuBgFull" src="./assets/menu_bg.jpeg" alt="Hong Kong Rush">
      <div class="menuBox">
        <div class="menuBestBadge">🏆 PERSONAL BEST: ${best.toLocaleString()}</div>
        <button class="gameBtn gameBtnStart" type="button" data-go="characters">
          <span>👟</span><span>START RUNNING</span>
        </button>
        <button class="gameBtn gameBtnHelp" type="button" data-go="help">
          <span>🎮</span><span>HOW TO PLAY</span>
        </button>

        <button class="gameBtn" type="button" data-go="sound">
          ${sound ? '🔊 SOUND ON' : '🔇 SOUND OFF'}
        </button>
      </div>
    </div>
  `);
}



function characters() {
  stopVoice();
  state = 'characters';
  playMenuBgm();

  render(`
    <div class="character-select-screen">

      <img
        class="character-select-art"
        src="${selectScreenArt[character]}"
        alt="${chars[character][0]} character selection"
      >

      <!-- Four invisible clickable character selection areas -->
      <div class="character-hotspots">
        ${chars.map((c, i) => `
          <button
            class="character-hotspot"
            data-char="${i}"
            aria-label="Select ${c[0]}"
          ></button>
        `).join('')}
      </div>

      <!-- Clickable overlay on the illustrated NEXT button -->
      <button
        class="next-gear-hotspot"
        data-go="gear"
        aria-label="Next: Gear Up"
      ></button>

      <!-- Back button -->
      <button
        class="character-back"
        data-go="menu"
      >BACK</button>

    </div>
  `);
}


function gearpage() {
  state = 'gear';
  playMenuBgm();

  const cost = equip.reduce((sum, i) => sum + gear[i][2], 0);
  const remaining = 100 - cost;
  const budgetPercent = remaining;

  // Inventory：最多兩格
  const loadoutHTML = [0, 1].map(slot => {
    const itemIndex = equip[slot];

    if (itemIndex !== undefined) {
      const item = gear[itemIndex];

      return `
        <div class="loadout-slot filled">
          <img src="${item[4]}" alt="${item[0]}">
        </div>
      `;
    }

    return `
      <div class="loadout-slot empty">
        <span class="empty-plus">+</span>
        <small>EMPTY SLOT</small>
      </div>
    `;
  }).join('');

  // 六款道具
  const gearHTML = gear.map((item, i) => {
    const selected = equip.includes(i);
    const disabled = !selected &&
      (equip.length >= 2 || cost + item[2] > 100);

    return `
      <button
        class="gear-card ${selected ? 'equipped' : ''}"
        data-gear="${i}"
        ${disabled ? 'disabled' : ''}
      >
        <div class="gear-art">
          <img src="${item[4]}" alt="${item[0]}">
        </div>

        <b class="gear-name">${item[0]}</b>
        <span class="gear-price">${item[2]} PTS</span>
        <span class="gear-description">${item[3]}</span>

        <span class="gear-action">
          ${selected ? '✓ EQUIPPED' : '+ EQUIP'}
        </span>
      </button>
    `;
  }).join('');

  render(`
    <div class="gear-heading">
      <span class="tag">STEP 2 / 3</span>
      <h2>GEAR UP!</h2>
    </div>

    <div class="gear-status">

      <div class="budget-box">
        <span>🪙 BUDGET</span>
        <strong>${remaining} / 100</strong>

        <div class="budget-track">
          <div
            class="budget-fill"
            style="width:${budgetPercent}%"
          ></div>
        </div>
      </div>

      <div class="loadout-box">
        <span>YOUR INVENTORY</span>
        <strong>${equip.length} / 2 SLOTS</strong>

        <div class="loadout-slots">
          ${loadoutHTML}
        </div>
      </div>

    </div>

    <h3 class="gear-section-title">CHOOSE YOUR GEAR</h3>

    <div class="gear-grid">
      ${gearHTML}
    </div>

    ${btn('NEXT: MAP →', 'maps', 'primary next-button')}
    <button class="gear-back" data-go="characters">← BACK</button>
  `);
}



function mappage() {
  state = 'maps';
  playMenuBgm();

  const mapCards = [
    {
      name: 'HKU Centennial Campus',
      image: 'assets/hku_stage4.webp'
    },
    {
      name: 'Hong Kong Harbour',
      image: 'assets/harbour-v27-2.webp'
    },
    {
      name: 'Hong Kong Neon Nights',
      image: 'assets/Night 1.png'
    }
  ];

  render(`
    <div class="map-select-screen">

      <div class="map-heading">
        <span class="tag">STEP 3 / 3</span>
        <h2>CHOOSE YOUR MAP</h2>
      </div>

      <div class="map-carousel" id="mapCarousel">

        <button class="map-arrow map-arrow-left"
          type="button" aria-label="Previous map">
          ‹
        </button>

        <div class="map-cards">
          ${mapCards.map((m, i) => `
            <button
              class="map-card ${map === i ? 'active' : ''}"
              data-map="${i}"
              type="button"
              aria-label="${m.name}"
            >
              <img src="${m.image}" alt="${m.name}">
              <span class="map-card-overlay"></span>
            </button>
          `).join('')}
        </div>

        <button class="map-arrow map-arrow-right"
          type="button" aria-label="Next map">
          ›
        </button>

      </div>

      <div class="map-caption">
        <h3 id="mapName">${mapCards[map].name}</h3>
        <span id="mapCounter">${map + 1} / 3</span>
      </div>

      ${btn('NEXT →', 'mission', 'primary next-button')}
      <button class="map-back" data-go="gear">← BACK</button>

    </div>
  `);

  const carousel = $('#mapCarousel');
  const cards = [...carousel.querySelectorAll('.map-card')];

  function selectMap(index) {
    map = (index + mapCards.length) % mapCards.length;

    cards.forEach((card, i) => {
      card.classList.toggle('active', i === map);
    });

    $('#mapName').textContent = mapCards[map].name;
    $('#mapCounter').textContent = `${map + 1} / 3`;
  }

  carousel.querySelector('.map-arrow-left').onclick = () => {
    selectMap(map - 1);
  };

  carousel.querySelector('.map-arrow-right').onclick = () => {
    selectMap(map + 1);
  };

  cards.forEach((card, i) => {
    card.onclick = () => selectMap(i);
    carousel.querySelectorAll('.map-dot').forEach((dot, i) => {
    dot.onclick = () => selectMap(i);
});
  });

  // Swipe left / right
  let startX = 0;
  let startY = 0;

  carousel.addEventListener('pointerdown', e => {
    startX = e.clientX;
    startY = e.clientY;
  });

  carousel.addEventListener('pointerup', e => {
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      selectMap(map + (dx < 0 ? 1 : -1));
    }
  });
}

function showMission() {
  // Avoid opening duplicate mission windows
  if ($('#missionOverlay')) return;

  const overlay = document.createElement('div');
  overlay.id = 'missionOverlay';
  overlay.className = 'mission-overlay';

  overlay.innerHTML = `
    <div class="mission-card">

    <div class="map-heading mission-heading">
      <h2>MISSION</h2>
    </div>

    <img
      class="mission-professor"
      src="assets/professor.webp"
      alt="Professor Li Xi"
    >

    <p class="mission-description">
      Run as far as you can before<br>
      Prof. Xi Li catches you!
    </p>

    <button class="primary" data-go="start" type="button">
      READY, SET, GO!!!
    </button>

  </div>
  `;

  panel.appendChild(overlay);
}

function help() {
  state = 'help';
  playMenuBgm();

  const svgIcon = (inner) =>
    `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 32 32">${inner}</svg>`)}`;

  const icons = {
    bun: svgIcon(`
      <circle cx="16" cy="17" r="13" fill="#43d7bdc9"/>
      <ellipse cx="16" cy="19" rx="9" ry="6.5" fill="#f2b34e"/>
      <rect x="9" y="19.8" width="14" height="2" fill="#fff6a4"/>
      <path d="M11 14 L14.5 19 M14.5 14 L11 19 M16 14 L19.5 19 M19.5 14 L16 19" stroke="#9b6327" stroke-width="1.1"/>
      <text x="16" y="8" text-anchor="middle" font-size="8" font-weight="900" fill="#fff" font-family="system-ui,sans-serif">2×</text>
    `),
    ufo: svgIcon(`
      <circle cx="16" cy="16" r="13" fill="#43d7bdc9"/>
      <text x="16" y="21" text-anchor="middle" font-size="15" font-family="system-ui,sans-serif">🛸</text>
    `),
    coin: svgIcon(`
      <circle cx="16" cy="16" r="11.5" fill="#e2a53e"/>
      <circle cx="16" cy="16" r="8.5" fill="#ffe17b"/>
      <text x="16" y="20" text-anchor="middle" font-size="11" font-weight="900" fill="#b87832" font-family="system-ui,sans-serif">$</text>
    `),
    toxic: svgIcon(`
      <circle cx="14.5" cy="17.5" r="12.5" fill="#b9449ccc"/>
      <text x="14.5" y="22.5" text-anchor="middle" font-size="14.5" font-family="system-ui,sans-serif">☠️</text>
      <text x="28" y="9" text-anchor="middle" font-size="10.5" font-weight="900" fill="#ffb1b8" font-family="system-ui,sans-serif">!</text>
    `),
    ped: svgIcon(`
      <circle cx="14.5" cy="17.5" r="12.5" fill="#b9449ccc"/>
      <text x="14.5" y="22.5" text-anchor="middle" font-size="14.5" font-family="system-ui,sans-serif">🚶</text>
      <text x="28" y="9" text-anchor="middle" font-size="10.5" font-weight="900" fill="#ffb1b8" font-family="system-ui,sans-serif">!</text>
    `)
  };

  const itemCard = (src, label) => `
    <div class="help-item-card">
      <img src="${src}" alt="">
      <span>${label}</span>
    </div>
  `;

  render(`
    <div class="help-screen">
      <h2 class="help-title">How to play</h2>

      <div class="help-section">
        <div class="help-controls-grid">
          <div class="help-control-card">
            <canvas class="help-obstacle-icon" data-icon="move" width="140" height="120"></canvas>
            <span><b>Swipe left / right</b><br>to switch lanes</span>
          </div>

          <div class="help-control-card">
            <canvas class="help-obstacle-icon" data-icon="jump" width="140" height="120"></canvas>
            <span><b>Swipe up</b><br>to jump over</span>
          </div>

          <div class="help-control-card">
            <canvas class="help-obstacle-icon" data-icon="roll" width="140" height="120"></canvas>
            <span><b>Swipe down</b><br>to roll</span>
          </div>
        </div>
      </div>

      <div class="help-section">
        <h3 class="help-positive-title">Positive items</h3>
        <div class="help-items-grid positive-grid">
          ${itemCard(icons.bun, '8s double score')}
          ${itemCard(icons.ufo, '6s safe flight')}
          ${itemCard(icons.coin, 'Collect coins for score.')}
        </div>
      </div>

      <div class="help-section">
        <h3 class="help-negative-title">Negative items</h3>
        <div class="help-items-grid negative-grid">
          ${itemCard(icons.toxic, 'Toxic dim sum: lose a heart')}
          ${itemCard(icons.ped, 'Clumsy pedestrian: hit and slow down')}
        </div>
      </div>

      ${btn('Back', 'menu', 'primary')}
    </div>
  `);

  // Draw the obstacle icons on small canvases, using the game's obstacle designs.
  document.querySelectorAll('.help-obstacle-icon').forEach(canvas => {
    const c = canvas.getContext('2d');
    const iconType = canvas.dataset.icon;

    c.save();
    c.translate(70, 110);
    c.scale(0.72, 0.72);

    const box = (x, y, w, h, color) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };

    const outline = (x, y, w, h, color, width = 3) => {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.strokeRect(x, y, w, h);
    };

    const label = (txt, x, y, size = 17) => {
      c.fillStyle = '#fff7df';
      c.font = `bold ${size}px system-ui, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(txt, x, y);
    };

    if (iconType === 'jump') {
      box(-43, -48, 86, 48, '#ff8e44');
      outline(-43, -48, 86, 48, '#fff3d2');
      c.strokeStyle = '#fff3d2';
      c.lineWidth = 4;
      for (let x = -30; x <= 20; x += 25) {
        c.beginPath();
        c.moveTo(x, -44);
        c.lineTo(x + 18, -4);
        c.stroke();
      }
      label('↑ JUMP', 0, -70, 19);

    } else if (iconType === 'roll') {
      box(-39, -100, 8, 100, '#ddd1bb');
      box(31, -100, 8, 100, '#ddd1bb');
      box(-43, -100, 86, 26, '#ffd24d');
      outline(-43, -100, 86, 26, '#5b4f3d', 2);
      label('↓ ROLL', 0, -121, 19);

    } else {
      // Tram and tall purple wall, matching the in-game drawings.
      c.save();
      c.translate(-30, 0);
      box(-23, -83, 46, 83, '#5bb6f9');
      box(-13, -110, 26, 27, '#99ddff');
      box(-13, -61, 26, 17, '#99ddff');
      for (let x = -9; x <= 9; x += 12) {
        box(x, -103, 7, 8, '#f5f1d3');
        box(x, -54, 7, 8, '#f5f1d3');
      }
      c.restore();

      c.save();
      c.translate(39, 0);
      box(-23, -105, 46, 105, '#b66cff');
      outline(-23, -105, 46, 105, '#e7c3ff');
      c.restore();

      label('↔ MOVE', 0, -132, 17);
    }

    c.restore();
  });

  panel.style.justifyContent = 'center';
}


function start(){
  stopAllBgm();
  for(const clip of Object.values(voiceClips)){ try{ clip.load(); }catch(e){} }
run={t:0,dist:0,score:0,coins:0,hp:3,lane:1,x:1,jump:0,slide:0,objects:[],spawn:.40,travel:0,hudTime:0,buffer:null,shield:equip.includes(1)?1:0,inv:equip.includes(4)?8:0,boost:{},hit:0,streak:0,slow:0,notice:'',noticeTime:0,intro:2.5,count:.65,prof:3.5,oldState:'run',caught:0,caughtLen:2.35};
  pickupPopup.time = 0;
  pickupPopup.text = '';
  state='intro'; panel.hidden=true; hud.hidden=true; controls.hidden=true; last=performance.now();
  $('#runnerAvatar').src=charArt[character]; $('#runnerName').textContent=chars[character][0]; $('#runnerSkill').textContent=chars[character][1];
  tone(440,.15); sayStop(); updateHud();
  console.log('Character image:', $('#runnerAvatar').src);
  console.log('Character source:', charArt[character]);
  console.log('Current page:', location.href);
  console.log('Current state:', state);
}

function pause(){
  if(!['run','count','intro'].includes(state)) return;
  run.oldState=state; state='pause';
  render(`<h2>Paused</h2>${btn('Resume','resume','primary')}${btn('Restart','start')}${btn('Main menu','menu')}`);
}
function resume(){ state=run.oldState||'run'; panel.hidden=true; hud.hidden=false; controls.hidden=state==='intro'; last=performance.now(); }
function finish(){
  stopAllBgm();
  state = 'end';

  const score = Math.floor(run.score);
  const record = score > best;

  if(score > best){
    best = score;
    try{
      localStorage.setItem('hkrBest', best);
    }catch(e){}
  }

  render(`
    <div class="result-head">
      <h2>You were caught by Prof. Xi Li!!!</h2>

      <div class="catch-scene poster">
        <img
          class="catch-poster"
          src="${catchArt[character]}"
          alt="Caught result art for ${chars[character][0]}"
        >
      </div>
    </div>

    <div class="result-score">
      <small>FINAL SCORE</small>
      <h1>${score.toLocaleString()}</h1>
      ${record ? '<span class="record">NEW PERSONAL BEST!</span>' : ''}
    </div>

    <div class="result-stats">
      <div>
        <small>DISTANCE</small>
        <b>${Math.floor(run.dist)} m</b>
      </div>
      <div>
        <small>COINS</small>
        <b>${run.coins}</b>
      </div>
      <div>
        <small>BEST</small>
        <b>${best.toLocaleString()}</b>
      </div>
    </div>

    <div class="result-actions">
      <button data-go="start">RUN AGAIN</button>
      <button data-go="characters">Change runner / gear / map</button>
      <button data-go="menu">Main menu</button>
    </div>
  `);
}

function startCaught(){
  if(state==='caught'||state==='end') return;
  state='caught';
  stopBgm2();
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


panel.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;

  tone(660, .06);

  if (b.dataset.char !== undefined) {
    character = +b.dataset.char;

    const art = panel.querySelector('.character-select-art');

    if (art) {
      art.src = selectScreenArt[character];
      art.alt = `${chars[character][0]} character selection`;
    }

    panel.querySelectorAll('[data-char]').forEach(btn => {
      btn.classList.toggle(
        'selected',
        Number(btn.dataset.char) === character
      );
    });

    return;
  } else if (b.dataset.gear !== undefined) {
    const i = +b.dataset.gear;
    equip = equip.includes(i)
      ? equip.filter(x => x !== i)
      : [...equip, i];
    gearpage();
  } else {
    const a = b.dataset.go;

    if (a === 'mission') {
      showMission();
      return;
    }

    if (a === 'start') {
      console.log('READY BUTTON CLICKED');

      try {
        start();
        console.log('START SUCCESS:', state);
      } catch (err) {
        console.error('START ERROR:', err);
        alert('Start error: ' + err.message);
      }

      return;
    }

    ({
      menu,
      characters,
      gear: gearpage,
      maps: mappage,
      help,
      resume,
      sound: () => {
        sound = !sound;

        if (!sound) {
          stopAllBgm();
          stopVoice();

          for (const clip of Object.values(voiceClips)) {
            clip.muted = true;
          }
        } else {
          for (const clip of Object.values(voiceClips)) {
            clip.muted = false;
          }
        }

        menu();
      }
    }[a] || (() => {}))();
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
function notice(t){
  run.notice=t;
  run.noticeTime=2;
}

function showPickupPopup(t){
  pickupPopup.text=t;
  pickupPopup.time=pickupPopup.duration;
}


function hurt(){
  if(run.inv>0||run.hit>0||run.boost.ufo>0) return;

  if(run.shield){
    run.shield--;
    showPickupPopup('BACKPACK SHIELD!');
    tone(350,.2);
    return;
  }

  run.hp--;
  run.hit=1.5;
  run.prof=2.5;
  run.streak=0;

  showPickupPopup('Prof. Xi Li is catching up!');

  tone(130,.25,'sawtooth');

  if(run.hp<=0) startCaught();
}



function pickup(o){
  if(o.kind==='coin'){
    const n=character===1?12:10;
    run.coins++;
    addScore(n);
    tone(880,.06,'triangle',.04);

  } else if(o.kind==='good'){
    const [key,,label]=pos[o.type];
    notice(label);
    tone(720,.2,'triangle');

    if(key==='bun'){
      run.boost.bun=8;
      showPickupPopup('2× SCORE');
    }

    if(key==='ufo'){
      run.boost.ufo=6*(equip.includes(5)?1.25:1)*(character===3?1.3:1);
      showPickupPopup('FLIGHT');
    }

  } else if(o.kind==='bad'){
    if(run.inv>0||run.boost.ufo>0) return;

    notice(neg[o.type][2]);
    tone(180,.18,'square');

    if(o.type===0){
      hurt();
      showPickupPopup('HP -1');
    }

    if(o.type===1){
      hurt();
      run.slow=1.5;
      showPickupPopup('SLOWED!');
    }
  }
}


function jumpHeight(r){ return r.jump>0?Math.sin(Math.PI*(1-r.jump/JUMP_TIME))*156*(character===0?1.15:1)*(equip.includes(0)?1.2:1):0; }

function update(dt){
  const r = run;

  if(pickupPopup.time > 0){
    pickupPopup.time = Math.max(0, pickupPopup.time - dt);
  }

  if(state === 'intro'){
    r.intro -= dt;
    r.travel += dt * .52;
    if(r.intro <= 0){
      state = 'count';
      hud.hidden = false;
      controls.hidden = false;
      tone(620,.12,'triangle');
    }
    return;
  }

  if(state === 'count'){
    r.count -= dt;
    r.travel += dt * .58;
    if(r.count <= 0){
      state = 'run';
      playRunBgm();
      tone(740,.2);
    }
    return;
  }

  if(state === 'caught'){
    r.caught = Math.max(0,r.caught-dt);
    r.travel += dt * .24;
    if(r.caught <= 0) finish();
    return;
  }

  if(state !== 'run') return;

  r.t += dt;

  const difficulty = 1 - Math.exp(-r.t/72);
  const speed = (.98 + difficulty*.54) * (r.slow>0 ? .90 : 1);

  r.travel += speed*dt;
  r.dist += dt*speed*96;
  addScore(dt*speed*96);

  for(const k of ['jump','slide','inv','hit','prof','slow','noticeTime']){
    r[k] = Math.max(0,r[k]-dt);
  }

  for(const k of Object.keys(r.boost)){
    r.boost[k] = Math.max(0,r.boost[k]-dt);
  }

  r.x += (r.lane-r.x)*(1-Math.exp(-dt*34));

  r.spawn -= dt;

  if(r.spawn <= 0){
    spawn();
    r.spawn = Math.max(.58,.90-difficulty*.20)+Math.random()*.08;
  }

  for(const o of r.objects){
    const prev = o.z;

    // Lucky Magnet: attract nearby coins
    const magnetAttract =
      o.kind === 'coin' &&
      equip.includes(2) &&
      o.z < .68 &&
      o.z > .13 &&
      Math.abs(o.lane-r.x) < 1.55;

    if(magnetAttract){
      // Pull coin towards player's lane
      o.lane += (r.x-o.lane)*(1-Math.exp(-dt*7));

      // Pull coin towards player faster
      o.z -= dt*speed*1.8;
    }

    // Normal object movement
    o.z -= dt*speed;

    // Collect magnet coins earlier
    const pickupZ =
      o.kind === 'coin' && equip.includes(2) ? .20 : .13;

    if(!o.done && prev>pickupZ && o.z<=pickupZ){
      o.done = true;

      const near = Math.abs(o.lane-r.x) < (character===2?.20:.13);

      if(o.kind === 'ob'){
        const clear =
          !near ||
          r.boost.ufo>0 ||
          ((o.type===0 || o.type===1) && jumpHeight(r)>42) ||
          ((o.type===2 || o.type===3) &&
            (r.slide>.03 || jumpHeight(r)>42));

        if(!clear){
          hurt();
        }else{
          addScore(20);
          r.streak++;

          if(r.streak%10===0) addScore(300);
          else if(r.streak%5===0) addScore(100);
        }

      }else if(
        near ||
        (o.kind==='coin' &&
          (equip.includes(2)||r.boost.ufo>0) &&
          Math.abs(o.lane-r.x)<1.4)
      ){
        pickup(o);
      }

      if(state==='end' || state==='caught') break;
    }
  }

  r.objects = r.objects.filter(o=>o.z>-.10);

  r.hudTime += dt;

  if(r.hudTime>.085){
    r.hudTime = 0;
    updateHud();
  }
}

function updateHud(){
  $('#score').textContent='★ '+Math.floor(run.score);
  $('#coins').textContent='💰 '+run.coins;
  $('#life').textContent='❤️'.repeat(Math.max(0,run.hp));

  const names={bun:'2× SCORE',ufo:'FLIGHT'};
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
function drawFullStage(img){
  if(!img||!img.complete||!img.naturalWidth) return false;

  ctx.drawImage(img,0,0,cv.width,cv.height);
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
  console.log(
  'BACKGROUND CHECK:',
  'map=', map,
  'image=', img?.src,
  'loaded=', img?.complete,
  'size=', img?.naturalWidth, img?.naturalHeight,
  'canvas=', cv.width, cv.height
);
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
function project(z,lane){
  const p=Math.max(0,1-z), q=p*p;
  return {
    x:210+(lane-1)*(20+124*q),
    y:450+265*q,
    s:.13+1.05*q
  };
}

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
function background(t) {
  if (map === 0) {
    const stage = campusStageState();
    const img = hkuStages[stage.idx];

    // Full-screen campus background
    if (!drawFullStage(img)) {
      rect(0, 0, 420, 740, '#c58e65');
    }

    // Keep only the three-lane dashed markings
    for (let j = 0; j < 12; j++) {
      const z = 1 - ((j / 12 + t) % 1);

      for (const lane of [0.5, 1.5]) {
        const a = project(z, lane);
        const b = project(z - 0.026, lane);

        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 1 + a.s * 2;

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    return;
  }

  // Other maps: retain their existing background for now
  coastalCityBackground(t);
}

const cityScenes=[['Central','Tsim Sha Tsui','Stanley'],['Mong Kok','Lan Kwai Fong','Temple Street']];
const cityImages = [
  // Level 2 — Harbour
  [
    'assets/harbour-v27-0.webp',
    'assets/harbour-v27-1.webp',
    'assets/harbour-v27-2.webp'
  ].map(src => {
    const img = new Image();
    img.src = src;
    return img;
  }),

  // Level 3 — Neon Nights
  [
    'assets/Night 1.png',
    'assets/Night 2.png',
    'assets/Night 3.png'
  ].map(src => {
    const img = new Image();
    img.src = src;
    return img;
  })
];
const cityCache=[[],[]];

function coastalCityBackground(t) {
  const night = map === 2;
  const group = map - 1;
  const i = Math.floor((run ? run.dist : 0) / 320) % 3;
  const img = cityImages[group][i];

  if (img && img.complete && img.naturalWidth) {
    ctx.drawImage(img, 0, 0, cv.width, cv.height);
  } else {
    rect(0, 0, cv.width, cv.height,
      night ? '#39334e' : '#6fb4cf'
    );
  }

  // Keep only the three-lane dashed markings
  for (let j = 0; j < 12; j++) {
    const z = 1 - ((j / 12 + t) % 1);

    for (const lane of [0.5, 1.5]) {
      const a = project(z, lane);
      const b = project(z - 0.026, lane);

      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 1 + a.s;

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
}



function drawProfessor(t, height = 150, x = 210) {
  const frames = professorRunFrames;

  const frame = frames[
    Math.floor(t * 25) % frames.length
  ];

  const img = frame || profBack;

  if (!img || !img.width || !img.height) return;

  const h = height;
  const w = h * img.width / img.height;

  ctx.drawImage(img, x - w / 2, 724 - h, w, h);
}



function runner(x, y, scale, t, jumpP, slideP) {

  const frames = runnerRunFrames[character] || runnerRunFrames[0];
  const frameIndex = Math.floor(t * 25) % frames.length;
  const frame = frames[frameIndex];
  const animated = frame && frame.width > 0;
  const runImg = animated ? frame : runnerSprites[character];

  const jumping = jumpP >= 0;
  const sliding = slideP >= 0;

  ctx.save();
  ctx.translate(x, y);

  if (sliding) {
    // Existing slide animation
    const img = slideSprites[character];

    if (img && img.complete && img.naturalWidth) {
      const w = 150 * scale;
      const h = 70 * scale;
      const progress = 1 - slideP;

      ctx.globalAlpha = 1;
      ctx.translate(0, -h + 2 + Math.sin(progress * Math.PI) * 1.5);
      ctx.drawImage(img, -w / 2, -h, w, h);

      ctx.strokeStyle = 'rgba(255,245,224,.48)';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';

      for (let i = 0; i < 3; i++) {
        const yy = -7 + i * 6;
        ctx.beginPath();
        ctx.moveTo(-45 - i * 4, yy);
        ctx.lineTo(-60 - i * 5, yy + 1);
        ctx.stroke();
      }
    }

  } else if (jumping) {
    // Existing jump animation
    const img = jumpSprites[character];

    if (img && img.complete && img.naturalWidth) {
      const w = 132 * scale;
      const h = 166 * scale;

      ctx.translate(0, -4);
      ctx.drawImage(img, -w / 2, -h, w, h);

    } else if (runImg && (runImg.width || runImg.naturalWidth)) {
      const imgW = runImg.width || runImg.naturalWidth;
      const imgH = runImg.height || runImg.naturalHeight;
      const h = 132 * scale;
      const w = h * imgW / imgH;

      ctx.translate(0, -3);
      ctx.drawImage(runImg, -w / 2, -h, w, h);
    }

  } else if (runImg && (runImg.width || runImg.naturalWidth)) {
    const imgW = runImg.width || runImg.naturalWidth;
    const imgH = runImg.height || runImg.naturalHeight;
    const targetH = [124, 124, 145, 112][character] || 124;
    const h = targetH * scale;
    const w = h * imgW / imgH;

    ctx.drawImage(runImg, -w / 2, -h, w, h);
  }

  ctx.restore();
}


function drawPickupPopup(dt){
  if(pickupPopup.time<=0) return;

  const progress=1-pickupPopup.time/pickupPopup.duration;

  // Rise from below, then settle in the middle.
  const ease=1-Math.pow(1-progress,3);
  const y=430-ease*105;

  // Fade in and fade out.
  const fadeIn=Math.min(1,progress*5);
  const fadeOut=Math.min(1,pickupPopup.time*2.5);
  const alpha=Math.min(fadeIn,fadeOut);

  const boxW=360;
  const boxH=66;

  ctx.save();
  ctx.globalAlpha=alpha;

  // Full black translucent background strip.
  ctx.fillStyle='rgba(0,0,0,0.88)';
  ctx.fillRect(0,y-boxH/2,420,boxH);

  // Thin golden highlight.
  ctx.fillStyle='#ffe17b';
  ctx.fillRect(0,y-boxH/2,420,3);

  // Centered description.
  ctx.font='bold 23px system-ui, sans-serif';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.fillStyle='#ffffff';
  ctx.fillText(pickupPopup.text,210,y);

  ctx.restore();
}



function draw(){
  const r=run, active=r&&['run','count','intro','pause','end','caught'].includes(state), t=active?(state==='count'?performance.now()/1000:r.t):performance.now()/2500;

  background(active?r.travel:0);
  if(!active) return;

  if(state==='intro'){
    background(0);
    if(introSplash.complete&&introSplash.naturalWidth){
      drawImageContain(introSplash,0,0,420,740,1,'#1f2444');
    } else {
      ctx.fillStyle='#1f2444';
      ctx.fillRect(0,0,420,740);
    }
    return;
  }

  if(state==='caught'){
    background(r.travel);
    const pgr=1-(r.caught/(r.caughtLen||1.2));
    ctx.fillStyle='rgba(20,18,36,.26)';
    ctx.fillRect(0,0,420,740);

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

    ctx.fillStyle='rgba(10,12,28,.10)';
    ctx.fillRect(0,0,420,740);
    return;
  }

  for(const o of [...r.objects].sort((a,b)=>b.z-a.z)){
    if(o.z>1||o.z<0||o.done) continue;

    const p=project(o.z,o.lane), s=p.s*1.34;

    if(o.kind==='coin'){
      circle(p.x,p.y-34*s,22*s,'#e2a53e');
      circle(p.x,p.y-34*s,17*s,'#ffe17b');
      text('$',p.x,p.y-34*s,19*s,'#b87832');

    } else if(o.kind==='good'||o.kind==='bad'){
      circle(p.x,p.y-38*s,35*s,o.kind==='good'?'#43d7bdc9':'#b9449ccc');

      if(o.kind==='good'&&o.type===1){
        const x=p.x,y=p.y-38*s;
        ctx.fillStyle='#f2b34e';
        ctx.beginPath();
        ctx.ellipse(x,y,23*s,17*s,0,0,Math.PI*2);
        ctx.fill();
        rect(x-17*s,y+2*s,34*s,5*s,'#fff6a4');

        ctx.strokeStyle='#9b6327';
        ctx.lineWidth=2*s;
        for(let k=-12;k<=12;k+=8){
          ctx.beginPath();
          ctx.moveTo(x+k*s,y-12*s);
          ctx.lineTo(x+(k+7)*s,y);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(x+k*s,y);
          ctx.lineTo(x+(k+7)*s,y-12*s);
          ctx.stroke();
        }
        text('2×',x,y-26*s,19*s,'#fff');
      } else {
        const iconX = o.kind === 'bad' && o.type === 0
          ? p.x - 30*s
          : p.x;

        text(
          (o.kind==='good'?pos:neg)[o.type][1],
          iconX,
          p.y-38*s,
          50*s
        );
      }

      if(o.kind==='bad'){
        text('!',p.x+28*s,p.y-62*s,22*s,'#ffb1b8');
      }

    } else {
      const type=o.type, col=obs[type][2];

      if(type===0||type===1){
        rect(p.x-34*s,p.y-46*s,68*s,46*s,col);
        ctx.strokeStyle='#fff3d2';
        ctx.lineWidth=3*s;
        ctx.strokeRect(p.x-34*s,p.y-46*s,68*s,46*s);

        for(let i=-24;i<=24;i+=16){
          ctx.beginPath();
          ctx.moveTo(p.x+i*s,p.y-42*s);
          ctx.lineTo(p.x+(i+14)*s,p.y-4*s);
          ctx.stroke();
        }
        text('↑ JUMP',p.x,p.y-68*s,19*s,'#fff7df');

      } else if(type===2||type===3){
        rect(p.x-38*s,p.y-98*s,7*s,98*s,'#ddd1bb');
        rect(p.x+31*s,p.y-98*s,7*s,98*s,'#ddd1bb');
        rect(p.x-42*s,p.y-98*s,84*s,24*s,col);

        ctx.strokeStyle='#5b4f3d';
        ctx.lineWidth=2*s;
        ctx.strokeRect(p.x-42*s,p.y-98*s,84*s,24*s);
        text('↓ ROLL',p.x,p.y-118*s,19*s,'#fff7df');

      } else if(type===4){
        rect(p.x-40*s,p.y-115*s,80*s,115*s,col);
        rect(p.x-22*s,p.y-144*s,44*s,29*s,'#99ddff');
        rect(p.x-22*s,p.y-85*s,44*s,18*s,'#99ddff');

        for(let wx=-14;wx<=14;wx+=12){
          rect(p.x+wx*s,p.y-136*s,7*s,8*s,'#f5f1d3');
          rect(p.x+wx*s,p.y-78*s,7*s,8*s,'#f5f1d3');
        }

        text('↔ TRAM',p.x,p.y-164*s,18*s,'#fff7df');

      
      } else if(type===5){
        rect(p.x-42*s,p.y-145*s,84*s,145*s,col);
        ctx.strokeStyle='#e7c3ff';
        ctx.lineWidth=3*s;
        ctx.strokeRect(p.x-42*s,p.y-145*s,84*s,145*s);
        text('↔ MOVE',p.x,p.y-167*s,18*s,'#fff7df');
      }

    }
  }

  const jumpProgress=r.jump>0?1-r.jump/JUMP_TIME:-1;
  const slideProgress=r.slide>0?1-r.slide/SLIDE_TIME:-1;

  let p=project(.20,r.x), height=r.jump>0?jumpHeight(r):0;
  p.y -= 55;

  if(r.boost.ufo>0) height=126;

  ctx.fillStyle='#17162e77';
  ctx.beginPath();
  ctx.ellipse(p.x,p.y,slideProgress>=0?30:24,slideProgress>=0?10:8,0,0,Math.PI*2);
  ctx.fill();

  if(r.inv>0||r.shield) circle(p.x,p.y-height-45,49,'#65e2e044');

  runner(p.x,p.y-height,slideProgress>=0?.82:.98,t,jumpProgress,slideProgress);

  // Lucky Magnet floating above the player
  if (
    equip.includes(2) &&
    magnetArt.complete &&
    magnetArt.naturalWidth
  ) {
    const magnetH = 48;
    const magnetW = magnetH * magnetArt.naturalWidth / magnetArt.naturalHeight;
    const floatY = Math.sin(t * 3) * 5;

    ctx.save();
    ctx.translate(p.x, p.y - height - 145 + floatY);
    ctx.drawImage(
      magnetArt,
      -magnetW / 2,
      -magnetH / 2,
      magnetW,
      magnetH
    );
    ctx.restore();
  }

  if(r.boost.ufo>0) text('🛸',p.x,p.y-height-120,58);

  if((state==='count') || (state==='run' && r.prof>0)){
    drawProfessor(
      state==='count'?performance.now()/1000:t,
      150,
      p.x
    );
  }

  if(state==='count'){
    text('GO!',210,330,54,'#ffea95');
  }

  // Pickup description popup
  drawPickupPopup();
}



function frame(now){
  const dt=Math.min(.05,Math.max(0,(now-last)/1000)); last=now;
  if(run&&['run','count','intro','caught','end'].includes(state)){ update(dt); draw(); }
  else if(state==='pause') draw();
  raf=requestAnimationFrame(frame);
}
menu(); raf=requestAnimationFrame(frame);
