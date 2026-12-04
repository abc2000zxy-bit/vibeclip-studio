import './style.css';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import * as THREE from 'three';
import { GIFEncoder, quantize, applyPalette } from 'gifenc';

const $ = (s) => document.querySelector(s);
const app = $('#app');

const state = {
  tab: 'Studio',
  occasion: 'Birthday',
  title: 'Happy Birthday!',
  name: 'Dear Friend',
  message: 'Wishing you endless happiness, love and beautiful moments. Have a wonderful day!',
  effect: 'Fireworks',
  entrance: 'Fall from top',
  object: '🎈',
  objectName: '3D balloons',
  font: 'Gold 3D',
  duration: 10,
  intensity: 75,
  particles: true,
  moving: true,
  music: true,
  photoUrl: '',
  photoFile: null,
  audioFile: null,
  audioUrl: null,
  playing: false,
  layerTiming: {
    title: { start: 0, duration: 8 },
    name: { start: 1, duration: 7 },
    object: { start: 0, duration: 10 }
  },
  photoBlur: 0,
  photoOpacity: 32,
  stageShape: 'sphere',
  stageSpeed: 7,
  videoBitrate: 5,
  mixAudio: false
};

const occasions = ['Birthday', 'Marriage Anniversary', 'Wedding', 'Congratulations', 'Diwali', 'Holi', 'Christmas', "Valentine's Day", 'Good Morning', 'Custom'];
const effects = ['Fireworks', 'Confetti', 'Snowfall', 'Flower rain', 'Glitter', 'Bubbles', 'Light rays', 'Heart shower'];
const entrances = ['Fall from top', 'Rise from bottom', 'Fly from left', 'Fly from right', 'Zoom from centre', 'Rotate into view', 'Bounce in', 'Fade in'];
const objects = [
  { name: '3D balloons', emoji: '🎈' },
  { name: '3D cake', emoji: '🎂' },
  { name: '3D hearts', emoji: '💖' },
  { name: '3D rings', emoji: '💍' },
  { name: '3D gift box', emoji: '🎁' },
  { name: 'Butterflies', emoji: '🦋' },
  { name: 'Flowers', emoji: '🌸' },
  { name: 'Stars', emoji: '⭐' },
  { name: 'Champagne', emoji: '🥂' }
];
const templates = [
  { name: 'Golden Celebration', bg: 'linear-gradient(145deg,#241239,#75376c 55%,#172e53)', color: '#ffe5a0' },
  { name: 'Pink Dream', bg: 'linear-gradient(145deg,#4c1e46,#a94d7a 55%,#44204c)', color: '#ffd5eb' },
  { name: 'Royal Elegance', bg: 'linear-gradient(145deg,#102b35,#1c5360 55%,#18233f)', color: '#e9d18d' },
  { name: 'Neon Party', bg: 'linear-gradient(145deg,#16143f,#542b76 55%,#111c42)', color: '#b7f6ff' }
];
let template = templates[0];

function esc(s = '') {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function choice(label, current, key) {
  return `<button class="choice \( {label === current ? 'selected' : ''}" data- \){key}="\( {label}"> \){label}</button>`;
}

function stageButton(key, label) {
  return `<button class="choice \( {(state.stageShape || 'sphere') === key ? 'selected' : ''}" data-stage=" \){key}">${label}</button>`;
}

function render() {
  disposeStage();
  app.innerHTML = `
    <div class="app-shell">
      <header class="topbar">
        <div class="brand">
          <div class="brand-mark">✦</div>
          <div>
            <h1>VIBECLIP STUDIO</h1>
            <small>ANIMATION · 3D · CREATIVE</small>
          </div>
        </div>
        <span class="pill">✧ CREATIVE EDITION</span>
      </header>

      <section class="hero">
        <div>
          <h2>Make every moment magical.</h2>
          <p>Create eye-catching animated greetings with 3D-style text, flying graphics, your own photos and music.</p>
          <button class="primary" id="jumpPreview">✦ Start creating</button>
        </div>
        <div style="font-size:66px">🎉</div>
      </section>

      <nav class="tabs">
        ${['Studio', 'Motion', '3D Objects', '3D Stage', 'Timeline', 'Media', 'Export'].map(t =>
          `<button class="tab \( {state.tab === t ? 'active' : ''}" data-tab=" \){t}">${t}</button>`
        ).join('')}
      </nav>

      <div class="layout">
        <section class="panel">
          <h3>✧ Live greeting preview</h3>
          <div class="preview \( {state.playing ? 'playing' : ''}" id="preview" style="background: \){template.bg}">
            \( {state.photoUrl ? `<img class="preview-photo" src=" \){esc(state.photoUrl)}" alt="Greeting background">` : ''}
            <div class="graphic g1">${state.effect === 'Flower rain' ? '🌸' : state.effect === 'Snowfall' ? '❄️' : '✨'}</div>
            <div class="graphic g2">${state.effect === 'Heart shower' ? '💗' : '🎊'}</div>
            <div class="graphic g3">🌟</div>
            <div class="graphic g4">${state.effect === 'Fireworks' ? '🎆' : '💫'}</div>
            <div class="preview-content">
              <div class="preview-kicker">A SPECIAL GREETING FOR YOU</div>
              <span class="preview-object">${state.object}</span>
              <div class="preview-title" style="color:\( {template.color}"> \){esc(state.title)}</div>
              <div class="preview-name">${esc(state.name)}</div>
              <div class="preview-message">${esc(state.message)}</div>
              <div class="preview-kicker">MADE WITH LOVE ♡</div>
            </div>
          </div>
          <div class="actions">
            <button class="primary" id="play">${state.playing ? '❚❚ Pause' : '▶ Play'}</button>
            <button class="secondary" id="stop">↺ Reset</button>
          </div>
        </section>

        <section class="panel" id="controls">
          ${renderControls()}
        </section>
      </div>
    </div>
  `;
  bind();
}

function renderControls() {
  if (state.tab === 'Motion') {
    return `
      <h3>✧ Motion & particle effects</h3>
      <div class="section-label">ENTRANCE DIRECTION</div>
      <div class="grid2">${entrances.map(x => choice(x, state.entrance, 'entrance')).join('')}</div>
      <div class="section-label">BACKGROUND EFFECT</div>
      <div class="grid2">${effects.map(x => choice(x, state.effect, 'effect')).join('')}</div>
      <div class="toggle-row">Floating particles <input type="checkbox" id="particles" ${state.particles ? 'checked' : ''}></div>
    `;
  }

  if (state.tab === '3D Objects') {
    return `
      <h3>✧ 3D object library</h3>
      <div class="grid3">
        ${objects.map(o => `
          <button class="choice \( {state.object === o.emoji ? 'selected' : ''}" data-object=" \){o.emoji}" data-object-name="${o.name}" style="text-align:center;font-size:25px">
            \( {o.emoji}<br><small style="font-size:10px"> \){o.name}</small>
          </button>
        `).join('')}
      </div>
      <div class="section-label">TEXT MATERIAL</div>
      <div class="grid2">${['Gold 3D', 'Neon', 'Chrome', 'Elegant'].map(x => choice(x, state.font, 'font')).join('')}</div>
    `;
  }

  if (state.tab === '3D Stage') {
    return `
      <h3>✧ Real-time 3D stage</h3>
      <div id="threeStage" class="three-stage"></div>
      <div class="grid3">
        ${stageButton('sphere', '● Sphere')}
        ${stageButton('torus', '◎ Ring')}
        ${stageButton('box', '▣ Gift box')}
      </div>
      <div class="field">
        <label>3D rotation speed</label>
        <input id="stageSpeed" type="range" min="0" max="20" value="${state.stageSpeed}" class="range">
      </div>
    `;
  }

  if (state.tab === 'Timeline') {
    return `
      <h3>✧ Layer timeline</h3>
      ${['title', 'name', 'object'].map(k => `
        <div class="timeline-layer">
          <b>${k === 'title' ? 'Heading' : k === 'name' ? 'Recipient name' : 'Decorative object'}</b>
          <div class="field">
            <label>Start: ${state.layerTiming[k].start}s</label>
            <input class="range" type="range" min="0" max="\( {Math.max(0, state.duration - 1)}" value=" \){state.layerTiming[k].start}" data-start="${k}">
          </div>
          <div class="field">
            <label>Duration: ${state.layerTiming[k].duration}s</label>
            <input class="range" type="range" min="1" max="\( {state.duration}" value=" \){Math.min(state.duration, state.layerTiming[k].duration)}" data-layerduration="${k}">
          </div>
        </div>
      `).join('')}
      <div class="actions">
        <button class="secondary" id="saveDraft">Save draft</button>
        <button class="secondary" id="loadDraft">Load draft</button>
      </div>
    `;
  }

  if (state.tab === 'Export') {
    return `
      <h3>✧ Export & share</h3>
      <div class="actions">
        <button class="primary" id="exportGif">✨ Export GIF</button>
        <button class="primary" id="exportVideo">▶ Export Video</button>
      </div>
      <div class="actions">
        <button class="secondary" id="exportPng">⬇ Export PNG</button>
        <button class="secondary" id="shareV3">🟢 Share on WhatsApp</button>
      </div>
      <p id="exportStatus" class="muted">On Android the share sheet will open so you can save or send the file.</p>
    `;
  }

  if (state.tab === 'Media') {
    return `
      <h3>✧ Photos & music</h3>
      <div class="filebox">
        <b>Choose photo</b>
        <input type="file" id="photoFile" accept="image/*">
      </div>
      <div class="field">
        <label>Or image URL</label>
        <input id="photoUrl" value="${esc(state.photoUrl)}">
      </div>
      <div class="toggle-row">Enable music <input id="musicOn" type="checkbox" ${state.music ? 'checked' : ''}></div>
      <div class="filebox">
        <b>Choose music</b>
        <input type="file" id="audioFile" accept="audio/*">
      </div>
    `;
  }

  // Default: Studio tab
  return `
    <h3>✧ Greeting editor</h3>
    <div class="field">
      <label>Occasion</label>
      <select id="occasion">
        ${occasions.map(x => `<option \( {state.occasion === x ? 'selected' : ''}> \){x}</option>`).join('')}
      </select>
    </div>
    <div class="section-label">TEMPLATE</div>
    <div class="grid2">
      ${templates.map(t => `<button class="choice \( {template.name === t.name ? 'selected' : ''}" data-template=" \){t.name}">${t.name}</button>`).join('')}
    </div>
    <div class="field">
      <label>Heading</label>
      <input id="title" value="${esc(state.title)}">
    </div>
    <div class="field">
      <label>Name</label>
      <input id="name" value="${esc(state.name)}">
    </div>
    <div class="field">
      <label>Message</label>
      <textarea id="message">${esc(state.message)}</textarea>
    </div>
    <div class="field">
      <label>Duration: ${state.duration}s</label>
      <input id="duration" class="range" type="range" min="5" max="60" step="5" value="${state.duration}">
    </div>
    <div class="actions">
      <button class="primary" id="saveSettings">✓ Apply</button>
      <button class="secondary" id="downloadImage">⬇ Save image</button>
    </div>
    <div class="actions">
      <button class="primary" id="whatsappText">🟢 Send on WhatsApp</button>
      <button class="secondary" id="whatsappImage">📤 Share image</button>
    </div>
  `;
}

function bind() {
  document.querySelectorAll('[data-tab]').forEach(b => {
    b.onclick = () => {
      state.tab = b.dataset.tab;
      render();
    };
  });

  $('#jumpPreview')?.addEventListener('click', () => {
    $('#preview')?.scrollIntoView({ behavior: 'smooth' });
  });

  $('#play')?.addEventListener('click', () => {
    state.playing = !state.playing;
    render();
  });

  $('#stop')?.addEventListener('click', () => {
    state.playing = false;
    render();
  });

  document.querySelectorAll('[data-template]').forEach(b => {
    b.onclick = () => {
      template = templates.find(t => t.name === b.dataset.template);
      render();
    };
  });

  document.querySelectorAll('[data-entrance]').forEach(b => {
    b.onclick = () => {
      state.entrance = b.dataset.entrance;
      render();
    };
  });

  document.querySelectorAll('[data-effect]').forEach(b => {
    b.onclick = () => {
      state.effect = b.dataset.effect;
      render();
    };
  });

  document.querySelectorAll('[data-font]').forEach(b => {
    b.onclick = () => {
      state.font = b.dataset.font;
      render();
    };
  });

  document.querySelectorAll('[data-object]').forEach(b => {
    b.onclick = () => {
      state.object = b.dataset.object;
      state.objectName = b.dataset.objectName;
      render();
    };
  });

  document.querySelectorAll('[data-stage]').forEach(b => {
    b.onclick = () => {
      state.stageShape = b.dataset.stage;
      render();
    };
  });

  document.querySelectorAll('[data-start]').forEach(el => {
    el.oninput = () => {
      state.layerTiming[el.dataset.start].start = +el.value;
      render();
    };
  });

  document.querySelectorAll('[data-layerduration]').forEach(el => {
    el.oninput = () => {
      state.layerTiming[el.dataset.layerduration].duration = +el.value;
      render();
    };
  });

  // Inputs
  const on = (id, fn, evt = 'input') => {
    const el = $(id);
    if (el) el.addEventListener(evt, fn);
  };

  on('#title', e => state.title = e.target.value);
  on('#name', e => state.name = e.target.value);
  on('#message', e => state.message = e.target.value);
  on('#duration', e => {
    state.duration = +e.target.value;
    render();
  });
  on('#particles', e => state.particles = e.target.checked, 'change');
  on('#musicOn', e => state.music = e.target.checked, 'change');
  on('#photoUrl', e => {
    state.photoUrl = e.target.value;
    render();
  }, 'change');
  on('#photoFile', e => {
    const f = e.target.files[0];
    if (f) {
      state.photoUrl = URL.createObjectURL(f);
      state.photoFile = f;
      render();
    }
  }, 'change');
  on('#audioFile', e => {
    const f = e.target.files[0];
    if (f) {
      state.audioFile = f;
      state.audioUrl = URL.createObjectURL(f);
      render();
    }
  }, 'change');
  on('#stageSpeed', e => state.stageSpeed = +e.target.value);

  $('#saveDraft')?.addEventListener('click', () => {
    localStorage.setItem('vibeclip-draft', JSON.stringify({
      state: { ...state, photoFile: null, audioFile: null, audioUrl: null, photoUrl: '' },
      templateName: template.name
    }));
    alert('Draft saved');
  });

  $('#loadDraft')?.addEventListener('click', () => {
    try {
      const d = JSON.parse(localStorage.getItem('vibeclip-draft'));
      if (!d) throw new Error('No draft found');
      Object.assign(state, d.state);
      template = templates.find(t => t.name === d.templateName) || templates[0];
      render();
    } catch (e) {
      alert(e.message);
    }
  });

  $('#exportGif')?.addEventListener('click', exportAnimatedGif);
  $('#exportVideo')?.addEventListener('click', exportVideo);
  $('#exportPng')?.addEventListener('click', downloadPreview);
  $('#shareV3')?.addEventListener('click', shareGreetingImage);
  $('#downloadImage')?.addEventListener('click', downloadPreview);
  $('#whatsappText')?.addEventListener('click', shareWhatsAppText);
  $('#whatsappImage')?.addEventListener('click', shareGreetingImage);
  $('#saveSettings')?.addEventListener('click', () => {
    state.tab = 'Studio';
    render();
  });

  if (state.tab === '3D Stage') init3DStage();
}

// ========== SHARE & EXPORT ==========
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function downloadBlob(blob, name) {
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function saveOrShareFile(blob, filename) {
  try {
    if (Capacitor.isNativePlatform()) {
      const base64 = await blobToBase64(blob);
      const saved = await Filesystem.writeFile({
        path: filename,
        data: base64,
        directory: Directory.Cache
      });
      await Share.share({
        title: 'VibeClip Studio',
        text: 'Your greeting from VibeClip Studio',
        files: [saved.uri],
        dialogTitle: 'Save or share your greeting'
      });
    } else {
      downloadBlob(blob, filename);
    }
  } catch (err) {
    console.error(err);
    alert('Could not save/share: ' + err.message);
  }
}

function greetingText() {
  return `\( {state.title}\n \){state.name}\n\n${state.message}\n\nMade with love ♡\nCreated with VibeClip Studio`;
}

function shareWhatsAppText() {
  const url = `https://wa.me/?text=${encodeURIComponent(greetingText())}`;
  if (Capacitor.isNativePlatform()) {
    window.location.href = url;
  } else {
    window.open(url, '_blank');
  }
}

async function shareGreetingImage() {
  try {
    const blob = await canvasBlob(buildGreetingCanvas());
    if (!blob) throw new Error('Could not create image');
    await saveOrShareFile(blob, `vibeclip-greeting-${Date.now()}.png`);
  } catch (e) {
    alert('Sharing failed: ' + e.message);
  }
}

function buildGreetingCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
  grad.addColorStop(0, '#25133c');
  grad.addColorStop(0.55, '#75376c');
  grad.addColorStop(1, '#172e53');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe4a5';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText('A SPECIAL GREETING FOR YOU', 540, 190);
  ctx.font = '120px sans-serif';
  ctx.fillText(state.object, 540, 420);
  ctx.fillStyle = template.color;
  ctx.font = 'bold 92px Georgia';
  wrapText(ctx, state.title, 540, 600, 900, 110);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 58px sans-serif';
  ctx.fillText(state.name, 540, 850);
  ctx.fillStyle = '#fff0db';
  ctx.font = '34px sans-serif';
  wrapText(ctx, state.message, 540, 940, 850, 52);
  ctx.fillStyle = '#ffe4a5';
  ctx.font = '32px sans-serif';
  ctx.fillText('MADE WITH LOVE ♡', 540, 1190);
  return canvas;
}

function canvasBlob(canvas) {
  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
}

async function downloadPreview() {
  const blob = await canvasBlob(buildGreetingCanvas());
  if (!blob) {
    alert('Could not create image');
    return;
  }
  await saveOrShareFile(blob, 'vibeclip-greeting.png');
}

function drawExportFrame(ctx, t, w = 720, h = 900) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#25133c');
  g.addColorStop(0.55, '#75376c');
  g.addColorStop(1, '#172e53');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  if (state.photoUrl) {
    const img = document.querySelector('.preview-photo');
    if (img && img.complete) {
      ctx.save();
      ctx.globalAlpha = state.photoOpacity / 100;
      ctx.filter = `blur(${state.photoBlur}px)`;
      ctx.drawImage(img, 0, 0, w, h);
      ctx.restore();
    }
  }

  const L = 720, H = 900;
  ctx.save();
  ctx.scale(w / L, h / H);
  const show = k => t >= state.layerTiming[k].start && t <= state.layerTiming[k].start + state.layerTiming[k].duration;

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe4a5';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('A SPECIAL GREETING FOR YOU', L / 2, 120);

  if (show('object')) {
    ctx.font = '92px sans-serif';
    ctx.fillText(state.object, L / 2, 290 + Math.sin(t * 2) * 14);
  }
  if (show('title')) {
    ctx.fillStyle = template.color;
    ctx.font = 'bold 58px Georgia';
    wrapText(ctx, state.title, L / 2, 410, L - 90, 68);
  }
  if (show('name')) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 38px sans-serif';
    ctx.fillText(state.name, L / 2, 590);
  }

  ctx.fillStyle = '#fff0db';
  ctx.font = '22px sans-serif';
  wrapText(ctx, state.message, L / 2, 660, L - 100, 34);
  ctx.fillStyle = '#ffe4a5';
  ctx.font = '22px sans-serif';
  ctx.fillText('MADE WITH LOVE ♡', L / 2, H - 65);
  ctx.restore();
}

function status(msg) {
  const el = $('#exportStatus');
  if (el) el.textContent = msg;
}

async function exportAnimatedGif() {
  try {
    status('Rendering GIF… please wait');
    const w = 480, h = 600, frames = 24;
    const delay = Math.round(state.duration * 1000 / frames);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const gif = GIFEncoder();

    for (let i = 0; i < frames; i++) {
      drawExportFrame(ctx, i * state.duration / frames, w, h);
      const image = ctx.getImageData(0, 0, w, h);
      const palette = quantize(image.data, 256);
      const index = applyPalette(image.data, palette);
      gif.writeFrame(index, w, h, { palette, delay, repeat: 0 });
    }
    gif.finish();
    const blob = new Blob([gif.bytes()], { type: 'image/gif' });
    await saveOrShareFile(blob, 'vibeclip-greeting.gif');
    status('GIF ready – choose Save or WhatsApp');
  } catch (e) {
    status('GIF failed: ' + e.message);
    alert('GIF export failed');
  }
}

async function exportVideo() {
  let stream, recorder, chunks = [];
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');
    stream = canvas.captureStream(24);

    const mimeTypes = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
    const mime = mimeTypes.find(x => MediaRecorder.isTypeSupported(x));
    if (!mime) throw new Error('Video recording not supported');

    recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5000000 });
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    const done = new Promise(r => recorder.onstop = r);
    recorder.start();
    status('Recording video…');

    const start = performance.now();
    await new Promise(resolve => {
      function frame(now) {
        const t = Math.min(state.duration, (now - start) / 1000);
        drawExportFrame(ctx, t);
        if (t < state.duration) requestAnimationFrame(frame);
        else resolve();
      }
      requestAnimationFrame(frame);
    });

    recorder.stop();
    await done;

    const ext = mime.includes('mp4') ? 'mp4' : 'webm';
    const blob = new Blob(chunks, { type: mime });
    await saveOrShareFile(blob, `vibeclip-greeting.${ext}`);
    status('Video ready – choose Save or WhatsApp');
  } catch (e) {
    status('Video failed: ' + e.message);
    alert('Video export failed: ' + e.message);
  } finally {
    if (stream) stream.getTracks().forEach(t => t.stop());
  }
}

// ========== 3D STAGE ==========
let stage = null;

function disposeStage() {
  if (!stage) return;
  stage.active = false;
  window.removeEventListener('pointerup', stage.onUp);
  stage.renderer.dispose();
  stage.renderer.domElement.remove();
  stage = null;
}

function init3DStage() {
  disposeStage();
  const host = $('#threeStage');
  if (!host) return;

  const width = Math.max(240, host.clientWidth || 320);
  const height = 270;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#21172f');
  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
  camera.position.set(0, 0, 5);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  scene.add(new THREE.AmbientLight(0xffffff, 1.7));
  const light = new THREE.PointLight(0xffd58a, 35);
  light.position.set(2, 3, 4);
  scene.add(light);

  const mat = new THREE.MeshStandardMaterial({ color: 0xc58aff, metalness: 0.72, roughness: 0.22 });
  const shape = state.stageShape || 'sphere';
  let geo;
  if (shape === 'torus') geo = new THREE.TorusKnotGeometry(0.9, 0.28, 120, 16);
  else if (shape === 'box') geo = new THREE.BoxGeometry(1.5, 1.5, 1.5);
  else geo = new THREE.IcosahedronGeometry(1.15, 2);

  const mesh = new THREE.Mesh(geo, mat);
  scene.add(mesh);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.65, 0.025, 12, 120),
    new THREE.MeshStandardMaterial({ color: 0xffd98a, metalness: 0.8, roughness: 0.2 })
  );
  ring.rotation.x = 0.8;
  scene.add(ring);

  let drag = false, lastX = 0;
  const onUp = () => { drag = false; };
  renderer.domElement.onpointerdown = e => { drag = true; lastX = e.clientX; };
  renderer.domElement.onpointermove = e => {
    if (drag) {
      mesh.rotation.y += (e.clientX - lastX) * 0.01;
      lastX = e.clientX;
    }
  };
  window.addEventListener('pointerup', onUp);

  host.appendChild(renderer.domElement);
  stage = { renderer, onUp, active: true };

  function animate() {
    if (!stage || !stage.active) return;
    requestAnimationFrame(animate);
    const speed = (state.stageSpeed ?? 7) / 1000;
    mesh.rotation.x += speed;
    mesh.rotation.y += speed * 1.4;
    ring.rotation.z -= speed * 0.6;
    renderer.render(scene, camera);
  }
  animate();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text).split(' ');
  let line = '';
  for (const w of words) {
    const test = line + w + ' ';
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line.trim(), x, y);
      line = w + ' ';
      y += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line.trim(), x, y);
}

render();
