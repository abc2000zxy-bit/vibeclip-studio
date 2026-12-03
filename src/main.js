import './style.css';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import * as THREE from 'three';
import { GIFEncoder, quantize, applyPalette } from 'gifenc';

const $ = (s) => document.querySelector(s);
const app = $('#app');
const state = {
  tab:'Studio', occasion:'Birthday', title:'Happy Birthday!', name:'Dear Friend',
  message:'Wishing you endless happiness, love and beautiful moments. Have a wonderful day!',
  effect:'Fireworks', entrance:'Fall from top', object:'🎈', objectName:'3D balloons',
  font:'Gold 3D', duration:10, intensity:75, particles:true, moving:true, music:true,
  photoUrl:'', photoFile:null, audioFile:null, audioUrl:null, playing:false,
  layerTiming:{title:{start:0,duration:8},name:{start:1,duration:7},object:{start:0,duration:10}},
  photoBlur:0, photoOpacity:32, draftName:'My greeting', stageShape:'sphere', stageSpeed:7,
  videoBitrate:5, mixAudio:false
};
const occasions = ['Birthday','Marriage Anniversary','Wedding','Congratulations','Diwali','Holi','Christmas',"Valentine's Day",'Good Morning','Custom'];
const effects = ['Fireworks','Confetti','Snowfall','Flower rain','Glitter','Bubbles','Light rays','Heart shower'];
const entrances = ['Fall from top','Rise from bottom','Fly from left','Fly from right','Zoom from centre','Rotate into view','Bounce in','Fade in'];
const objects = [{name:'3D balloons',emoji:'🎈'},{name:'3D cake',emoji:'🎂'},{name:'3D hearts',emoji:'💖'},{name:'3D rings',emoji:'💍'},{name:'3D gift box',emoji:'🎁'},{name:'Butterflies',emoji:'🦋'},{name:'Flowers',emoji:'🌸'},{name:'Stars',emoji:'⭐'},{name:'Champagne',emoji:'🥂'}];
const templates = [
  {name:'Golden Celebration',bg:'linear-gradient(145deg,#241239,#75376c 55%,#172e53)',color:'#ffe5a0'},
  {name:'Pink Dream',bg:'linear-gradient(145deg,#4c1e46,#a94d7a 55%,#44204c)',color:'#ffd5eb'},
  {name:'Royal Elegance',bg:'linear-gradient(145deg,#102b35,#1c5360 55%,#18233f)',color:'#e9d18d'},
  {name:'Neon Party',bg:'linear-gradient(145deg,#16143f,#542b76 55%,#111c42)',color:'#b7f6ff'}
];
let template = templates[0];

function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

function render(){
  disposeStage();
  app.innerHTML = `
<div class="app-shell">
<header class="topbar"><div class="brand"><div class="brand-mark">✦</div><div><h1>VIBECLIP STUDIO</h1><small>ANIMATION · 3D · CREATIVE</small></div></div><span class="pill">✧ CREATIVE EDITION</span></header>
<section class="hero"><div><h2>Make every moment magical.</h2><p>Create eye-catching animated greetings with 3D-style text, flying graphics, your own photos and music.</p><button class="primary" id="jumpPreview">✦ Start creating</button></div><div style="font-size:66px">🎉</div></section>
<nav class="tabs">${['Studio','Motion','3D Objects','3D Stage','Timeline','Media','Export'].map(t=>`<button class="tab ${state.tab===t?'active':''}" data-tab="${t}">${t}</button>`).join('')}</nav>
<div class="layout">
<section class="panel"><h3>✧ Live greeting preview</h3>
<div class="preview ${state.playing?'playing':''}" id="preview" style="background:${template.bg}">
${state.photoUrl?`<img class="preview-photo" src="${esc(state.photoUrl)}" alt="Greeting background">`:''}
<div class="graphic g1">${state.effect==='Flower rain'?'🌸':state.effect==='Snowfall'?'❄️':'✨'}</div><div class="graphic g2">${state.effect==='Heart shower'?'💗':'🎊'}</div><div class="graphic g3">🌟</div><div class="graphic g4">${state.effect==='Fireworks'?'🎆':'💫'}</div>
<div class="preview-content"><div class="preview-kicker">A SPECIAL GREETING FOR YOU</div><span class="preview-object">${state.object}</span><div class="preview-title" style="color:${template.color};${state.font==='Neon'?'text-shadow:0 0 8px #fff,0 0 25px #71eaff,0 0 48px #9e4cff;':state.font==='Chrome'?'background:linear-gradient(#fff,#9ca8bb,#fff);color:transparent;background-clip:text;':''}">${esc(state.title)}</div><div class="preview-name">${esc(state.name)}</div><div class="preview-message">${esc(state.message)}</div><div class="preview-kicker">MADE WITH LOVE ♡</div></div>
</div>
<div class="actions"><button class="primary" id="play">${state.playing?'❚❚ Pause animation':'▶ Play animation'}</button><button class="secondary" id="stop">↺ Reset</button></div>
<p class="muted">Preview animation uses CSS motion. Export below records the animated canvas-style scene where browser support permits.</p>
<div class="timeline"><span></span></div><div class="muted">00:00 &nbsp; • &nbsp; ${state.duration}s greeting duration</div>
</section>
<section class="panel" id="controls">${renderControls()}</section>
</div>
<p class="bottom-note">VIBECLIP STUDIO · Create. Animate. Celebrate. Share. · Your media stays on your device.</p>
</div>`;
  bind();
}

function renderControls(){
  if(state.tab==='Motion') return `<h3>✧ Motion & particle effects</h3><div class="section-label">ENTRANCE DIRECTION</div><div class="grid2">${entrances.map(x=>choice(x,state.entrance,'entrance')).join('')}</div><div class="section-label">BACKGROUND EFFECT</div><div class="grid2">${effects.map(x=>choice(x,state.effect,'effect')).join('')}</div><div class="toggle-row">Floating particles <input type="checkbox" id="particles" ${state.particles?'checked':''}></div><label class="field">Effect intensity <input class="range" id="intensity" type="range" min="0" max="100" value="${state.intensity}"><span class="muted">${state.intensity}%</span></label><div class="muted">The finished app can apply different entrance animations to each text and object layer.</div>`;
  if(state.tab==='3D Objects') return `<h3>✧ 3D object library</h3><p class="muted">Choose a decorative object for your scene. The full app will add depth, rotation, scaling and keyframes.</p><div class="grid3">${objects.map(o=>`<button class="choice ${state.object===o.emoji?'selected':''}" data-object="${o.emoji}" data-object-name="${o.name}" style="text-align:center;font-size:25px">${o.emoji}<br><small style="font-size:10px">${o.name}</small></button>`).join('')}</div><div class="section-label">TEXT MATERIAL</div><div class="grid2">${['Gold 3D','Neon','Chrome','Elegant'].map(x=>choice(x,state.font,'font')).join('')}</div><div class="toggle-row">Object movement <input id="moving" type="checkbox" ${state.moving?'checked':''}></div>`;
  if(state.tab==='3D Stage') return `<h3>✧ Real-time 3D stage</h3><p class="muted">Interactive Three.js 3D object preview. Drag to rotate; use the buttons to change the object.</p><div id="threeStage" class="three-stage"></div><div class="grid3">${stageButton('sphere','● Sphere')}${stageButton('torus','◎ Ring')}${stageButton('box','▣ Gift box')}</div><div class="field"><label>3D rotation speed</label><input id="stageSpeed" type="range" min="0" max="20" value="${state.stageSpeed}" class="range"></div><div class="muted">The 3D stage is a live preview. Export composition uses the greeting scene and its animated layers.</div>`;
  if(state.tab==='Timeline') return `<h3>✧ Layer timeline & keyframes</h3><p class="muted">Set when each greeting element appears and how long it stays visible.</p>${['title','name','object'].map(k=>`<div class="timeline-layer"><b>${k==='title'?'Heading':k==='name'?'Recipient name':'Decorative object'}</b><div class="field"><label>Start time: ${state.layerTiming[k].start}s</label><input class="range" type="range" min="0" max="${Math.max(0,state.duration-1)}" value="${state.layerTiming[k].start}" data-start="${k}"></div><div class="field"><label>Duration: ${state.layerTiming[k].duration}s</label><input class="range" type="range" min="1" max="${state.duration}" value="${Math.min(state.duration,state.layerTiming[k].duration)}" data-layerduration="${k}"></div><div class="timeline"><span style="margin-left:${state.layerTiming[k].start/state.duration*100}%;width:${Math.min(state.layerTiming[k].duration,state.duration-state.layerTiming[k].start)/state.duration*100}%"></span></div></div>`).join('')}<div class="actions"><button class="secondary" id="saveDraft">Save draft</button><button class="secondary" id="loadDraft">Load draft</button></div><p class="muted">Timeline settings are applied to GIF/video export. Drafts are stored locally in this browser/app.</p>`;
  if(state.tab==='Export') return `<h3>✧ Export & share studio</h3><div class="section-label">OUTPUT FORMAT</div><div class="grid2"><button class="choice selected">GIF · Animated</button><button class="choice selected">MP4 / WebM · Video</button></div><div class="field"><label>Video quality</label><select id="videoQuality"><option value="2.5" ${state.videoBitrate===2.5?'selected':''}>Standard · 720p</option><option value="5" ${state.videoBitrate===5?'selected':''}>High · 1080p</option><option value="8" ${state.videoBitrate===8?'selected':''}>Maximum · 1080p high bitrate</option></select></div><div class="toggle-row">Mix selected background music <input id="mixAudio" type="checkbox" ${state.music&&state.audioUrl?'checked':''}></div><div class="actions"><button class="primary" id="exportGif">✨ Export animated GIF</button><button class="primary" id="exportVideo">▶ Export video</button></div><div class="actions"><button class="secondary" id="exportPng">⬇ Export PNG</button><button class="secondary" id="shareV3">🟢 Share on WhatsApp</button></div><p id="exportStatus" class="muted">GIF export creates a looping animation. Video uses MP4 when supported by the device, otherwise WebM. Audio is mixed when a local audio track is selected and enabled.</p><div class="section-label">PHOTO FINISH</div><div class="field"><label>Background photo opacity: ${state.photoOpacity}%</label><input id="photoOpacity" type="range" min="0" max="100" value="${state.photoOpacity}" class="range"></div><div class="field"><label>Background blur: ${state.photoBlur}px</label><input id="photoBlur" type="range" min="0" max="18" value="${state.photoBlur}" class="range"></div><p class="muted">AI subject cut-out / background removal is not bundled in this offline-first build; photo opacity and blur are included.</p>`;
  if(state.tab==='Media') return `<h3>✧ Photos & music studio</h3><div class="section-label">YOUR PHOTOGRAPHS</div><div class="filebox"><div style="font-size:32px">🖼️</div><b>Choose a real photo</b><p class="muted">Add a photograph from your device as the greeting background.</p><input type="file" id="photoFile" accept="image/*"></div><div class="field"><label>Or use an image URL</label><input id="photoUrl" placeholder="https://example.com/photo.jpg" value="${esc(state.photoUrl)}"></div><div class="section-label">BACKGROUND MUSIC</div><div class="toggle-row">Enable music <input id="musicOn" type="checkbox" ${state.music?'checked':''}></div><div class="filebox"><div style="font-size:32px">🎵</div><b>Choose your MP3 song</b><p class="muted">Use music you own or have permission to use.</p><input type="file" id="audioFile" accept="audio/*"></div><div class="muted">${state.audioFile?`Selected: ${esc(state.audioFile.name)}`:'No audio selected yet.'}</div><div class="actions"><button class="secondary" id="audioPlay">▶ Play / pause music</button><button class="secondary" id="audioClear">Remove music</button></div>`;
  return `<h3>✧ Greeting editor</h3><div class="field"><label>Occasion</label><select id="occasion">${occasions.map(x=>`<option ${state.occasion===x?'selected':''}>${x}</option>`).join('')}</select></div><div class="section-label">DESIGN TEMPLATE</div><div class="grid2">${templates.map(t=>`<button class="choice ${template.name===t.name?'selected':''}" data-template="${t.name}">${t.name}</button>`).join('')}</div><div class="field"><label>Main heading</label><input id="title" value="${esc(state.title)}" maxlength="70"></div><div class="field"><label>Recipient's name</label><input id="name" value="${esc(state.name)}" maxlength="50"></div><div class="field"><label>Your message</label><textarea id="message">${esc(state.message)}</textarea></div><div class="section-label">3D TYPOGRAPHY</div><div class="grid2">${['Gold 3D','Neon','Chrome','Elegant'].map(x=>choice(x,state.font,'font')).join('')}</div><div class="field"><label>Animation length: ${state.duration} seconds</label><input id="duration" class="range" type="range" min="5" max="60" step="5" value="${state.duration}"></div><div class="actions"><button class="primary" id="saveSettings">✓ Apply settings</button><button class="secondary" id="downloadImage">⬇ Save preview image</button></div><div class="actions"><button class="primary" id="whatsappText">🟢 Send wish on WhatsApp</button><button class="secondary" id="whatsappImage">📤 Share greeting image</button></div><p class="muted">WhatsApp text sharing opens a chat/contact picker. Image sharing opens Android share options; choose WhatsApp. WhatsApp does not allow a website to silently send messages.</p>`;
}

function choice(label,current,key){return `<button class="choice ${label===current?'selected':''}" data-${key}="${label}">${label}</button>`;}
function stageButton(key,label){return `<button class="choice ${(state.stageShape||'sphere')===key?'selected':''}" data-stage="${key}">${label}</button>`;}

function bind(){
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{state.tab=b.dataset.tab;render();});
  $('#jumpPreview').onclick=()=>{$('#preview').scrollIntoView({behavior:'smooth',block:'center'});};
  $('#play').onclick=()=>{state.playing=!state.playing;render();};
  $('#stop').onclick=()=>{state.playing=false;render();};
  document.querySelectorAll('[data-template]').forEach(b=>b.onclick=()=>{template=templates.find(t=>t.name===b.dataset.template);render();});
  document.querySelectorAll('[data-entrance]').forEach(b=>b.onclick=()=>{state.entrance=b.dataset.entrance;render();});
  document.querySelectorAll('[data-effect]').forEach(b=>b.onclick=()=>{state.effect=b.dataset.effect;render();});
  document.querySelectorAll('[data-font]').forEach(b=>b.onclick=()=>{state.font=b.dataset.font;render();});
  document.querySelectorAll('[data-object]').forEach(b=>b.onclick=()=>{state.object=b.dataset.object;state.objectName=b.dataset.objectName;render();});
  document.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>{state.stageShape=b.dataset.stage;render();});
  document.querySelectorAll('[data-start]').forEach(el=>el.oninput=()=>{state.layerTiming[el.dataset.start].start=+el.value;render();});
  document.querySelectorAll('[data-layerduration]').forEach(el=>el.oninput=()=>{state.layerTiming[el.dataset.layerduration].duration=+el.value;render();});

  const saveDraft=$('#saveDraft');
  if(saveDraft)saveDraft.onclick=()=>{
    localStorage.setItem('vibeclip-draft',JSON.stringify({state:{...state,photoFile:null,audioFile:null,audioUrl:null,photoUrl:''},templateName:template.name}));
    alert('Draft saved on this device. Selected media files need to be chosen again after reopening.');
  };
  const loadDraft=$('#loadDraft');
  if(loadDraft)loadDraft.onclick=()=>{
    try{
      const d=JSON.parse(localStorage.getItem('vibeclip-draft'));
      if(!d)throw new Error('No saved draft found');
      Object.assign(state,d.state);
      template=templates.find(t=>t.name===d.templateName)||templates[0];
      render();
    }catch(e){alert(e.message);}
  };

  const bindClick=(id,fn)=>{const el=$(id);if(el)el.onclick=fn;};
  bindClick('#exportGif',exportAnimatedGif);
  bindClick('#exportVideo',exportVideo);
  bindClick('#exportPng',downloadPreview);
  bindClick('#shareV3',shareGreetingImage);

  const q=$('#videoQuality');if(q)q.onchange=()=>state.videoBitrate=Number(q.value);
  const mix=$('#mixAudio');if(mix)mix.onchange=()=>state.mixAudio=mix.checked;
  const po=$('#photoOpacity');if(po)po.oninput=()=>{state.photoOpacity=+po.value;render();};
  const pb=$('#photoBlur');if(pb)pb.oninput=()=>{state.photoBlur=+pb.value;render();};
  const ss=$('#stageSpeed');if(ss)ss.oninput=()=>{state.stageSpeed=+ss.value;};

  const on=(id,fn,evt='input')=>{const el=$(id);if(el)el.addEventListener(evt,fn);};
  on('#title',e=>{state.title=e.target.value;updatePreviewText('.preview-title',state.title);});
  on('#name',e=>{state.name=e.target.value;updatePreviewText('.preview-name',state.name);});
  on('#message',e=>{state.message=e.target.value;updatePreviewText('.preview-message',state.message);});
  on('#occasion',e=>state.occasion=e.target.value);
  on('#duration',e=>{state.duration=+e.target.value;render();});
  on('#intensity',e=>{state.intensity=+e.target.value;render();});
  on('#particles',e=>state.particles=e.target.checked);
  on('#moving',e=>state.moving=e.target.checked);
  on('#musicOn',e=>state.music=e.target.checked);
  // File pickers and the URL field fire "change" when the user finishes choosing or typing.
  on('#photoUrl',e=>{state.photoUrl=e.target.value;render();},'change');
  on('#photoFile',e=>{
    const f=e.target.files[0];
    if(f){state.photoUrl=URL.createObjectURL(f);state.photoFile=f;state.tab='Media';render();}
  },'change');
  on('#audioFile',e=>{
    const f=e.target.files[0];
    if(f){
      // Remove the previous track so the new one is loaded on re-render.
      document.querySelector('#backgroundAudio')?.remove();
      state.audioFile=f;state.audioUrl=URL.createObjectURL(f);render();
    }
  },'change');

  const audio=$('#backgroundAudio');
  if(!audio && state.audioUrl){
    const a=document.createElement('audio');
    a.id='backgroundAudio';a.src=state.audioUrl;a.loop=true;a.hidden=true;
    document.body.appendChild(a);
  }
  const ap=$('#audioPlay');if(ap)ap.onclick=()=>{const a=$('#backgroundAudio');if(a){if(a.paused)a.play();else a.pause();}};
  const ac=$('#audioClear');if(ac)ac.onclick=()=>{const a=$('#backgroundAudio');if(a)a.remove();state.audioUrl=null;state.audioFile=null;render();};
  const save=$('#saveSettings');if(save)save.onclick=()=>{state.tab='Studio';render();};
  const dl=$('#downloadImage');if(dl)dl.onclick=downloadPreview;
  const wt=$('#whatsappText');if(wt)wt.onclick=shareWhatsAppText;
  const wi=$('#whatsappImage');if(wi)wi.onclick=shareGreetingImage;

  if(state.tab==='3D Stage')init3DStage();
}

function updatePreviewText(selector,value){const el=$(selector);if(el)el.textContent=value;}

function greetingText(){return `${state.title}\n${state.name}\n\n${state.message}\n\nMade with love ♡\nCreated with VibeClip Studio`;}

function shareWhatsAppText(){
  const url=`https://wa.me/?text=${encodeURIComponent(greetingText())}`;
  window.open(url,'_blank','noopener,noreferrer');
}

async function shareGreetingImage(){
  try{
    const blob=await canvasBlob(buildGreetingCanvas());
    if(!blob)throw new Error('Could not create greeting image.');
    const file=new File([blob],'vibeclip-greeting.png',{type:'image/png'});
    // Browsers with file sharing: native share sheet with the image attached.
    if(navigator.canShare && navigator.canShare({files:[file]})){
      await navigator.share({title:state.title,text:greetingText(),files:[file]});
      return;
    }
    // Capacitor Android: write a temporary PNG and open the native share sheet.
    if(Capacitor.isNativePlatform()){
      const base64=await blobToBase64(blob);
      const saved=await Filesystem.writeFile({path:`vibeclip-greeting-${Date.now()}.png`,data:base64,directory:Directory.Cache});
      await Share.share({title:state.title,text:greetingText(),files:[saved.uri],dialogTitle:'Share your VibeClip Studio greeting'});
      return;
    }
    // Plain browser fallback: download the image and ask the user to attach it.
    downloadBlob(blob,'vibeclip-greeting.png');
    alert('Greeting image saved. Open WhatsApp, choose a chat and attach vibeclip-greeting.png.');
  }catch(error){
    alert(`Sharing could not be started: ${error.message}`);
  }
}

function blobToBase64(blob){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result).split(',')[1]);
    reader.onerror=reject;
    reader.readAsDataURL(blob);
  });
}

function downloadBlob(blob,name){
  const a=document.createElement('a');
  const url=URL.createObjectURL(blob);
  a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}

function buildGreetingCanvas(){
  const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
  const ctx=canvas.getContext('2d');
  const grad=ctx.createLinearGradient(0,0,1080,1350);grad.addColorStop(0,'#25133c');grad.addColorStop(.55,'#75376c');grad.addColorStop(1,'#172e53');
  ctx.fillStyle=grad;ctx.fillRect(0,0,1080,1350);
  ctx.textAlign='center';
  ctx.fillStyle='#ffe4a5';ctx.font='bold 42px sans-serif';ctx.fillText('A SPECIAL GREETING FOR YOU',540,190);
  ctx.font='120px sans-serif';ctx.fillText(state.object,540,420);
  ctx.fillStyle=template.color;ctx.font='bold 92px Georgia';wrapText(ctx,state.title,540,600,900,110);
  ctx.fillStyle='#fff';ctx.font='bold 58px sans-serif';ctx.fillText(state.name,540,850);
  ctx.fillStyle='#fff0db';ctx.font='34px sans-serif';wrapText(ctx,state.message,540,940,850,52);
  ctx.fillStyle='#ffe4a5';ctx.font='32px sans-serif';ctx.fillText('MADE WITH LOVE  ♡',540,1190);
  return canvas;
}

function canvasBlob(canvas){
  return new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
}

async function downloadPreview(){
  const blob=await canvasBlob(buildGreetingCanvas());
  if(!blob){alert('Could not create the greeting image. Please try again.');return;}
  downloadBlob(blob,'vibeclip-greeting.png');
}

// The layout is designed on a 720x900 grid and scaled to whatever canvas size is used,
// so the GIF (480x600) and the video (720x900) both show every layer.
function drawExportFrame(ctx,t,w=720,h=900){
  const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'#25133c');g.addColorStop(.55,'#75376c');g.addColorStop(1,'#172e53');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  if(state.photoUrl){
    const img=document.querySelector('.preview-photo');
    if(img&&img.complete){
      ctx.save();ctx.globalAlpha=state.photoOpacity/100;ctx.filter=`blur(${state.photoBlur}px)`;
      ctx.drawImage(img,0,0,w,h);ctx.restore();
    }
  }
  const L=720,H=900;
  ctx.save();
  ctx.scale(w/L,h/H);
  const show=(k)=>t>=state.layerTiming[k].start&&t<=state.layerTiming[k].start+state.layerTiming[k].duration;
  ctx.textAlign='center';
  ctx.fillStyle='#ffe4a5';ctx.font='bold 24px sans-serif';ctx.fillText('A SPECIAL GREETING FOR YOU',L/2,120);
  if(show('object')){ctx.font='92px sans-serif';ctx.fillText(state.object,L/2,290+Math.sin(t*2)*14);}
  if(show('title')){
    ctx.fillStyle=template.color;ctx.font='bold 58px Georgia';
    ctx.shadowColor='#0009';ctx.shadowBlur=18;
    wrapText(ctx,state.title,L/2,410,L-90,68);
    ctx.shadowBlur=0;
  }
  if(show('name')){ctx.fillStyle='#fff';ctx.font='bold 38px sans-serif';ctx.fillText(state.name,L/2,590);}
  ctx.fillStyle='#fff0db';ctx.font='22px sans-serif';wrapText(ctx,state.message,L/2,660,L-100,34);
  ctx.fillStyle='#ffe4a5';ctx.font='22px sans-serif';ctx.fillText('MADE WITH LOVE  ♡',L/2,H-65);
  const symbols=['✦','✧','❀','♥','✺'];
  for(let i=0;i<18;i++){
    const x=(i*137+Math.sin(t*1.8+i)*45)%L;
    const y=(i*83+t*(25+(i%4)*12))%(H+40)-20;
    ctx.globalAlpha=.35+(i%3)*.15;
    ctx.fillStyle=i%2?'#ffe2a7':'#ffd5f0';
    ctx.font=`${12+(i%3)*7}px sans-serif`;
    ctx.fillText(symbols[i%symbols.length],x,y);
  }
  ctx.restore();
}

function status(msg){const el=$('#exportStatus');if(el)el.textContent=msg;}

async function exportAnimatedGif(){
  try{
    status('Rendering GIF frames… please keep the app open.');
    const w=480,h=600,frames=24,delay=Math.round(state.duration*1000/frames);
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');
    const gif=GIFEncoder();
    for(let i=0;i<frames;i++){
      drawExportFrame(ctx,i*state.duration/frames,w,h);
      const image=ctx.getImageData(0,0,w,h);
      const palette=quantize(image.data,256);
      const index=applyPalette(image.data,palette);
      gif.writeFrame(index,w,h,{palette,delay,repeat:0,transparent:false});
    }
    gif.finish();
    const blob=new Blob([gif.bytes()],{type:'image/gif'});
    downloadBlob(blob,'vibeclip-greeting.gif');
    status('GIF created successfully.');
  }catch(e){
    console.error(e);
    status('GIF export failed on this device: '+e.message);
    alert('GIF export failed. Try a shorter duration or use video export.');
  }
}

async function exportVideo(){
  let audioCtx,source,dest,stream,recorder,chunks=[];
  try{
    const canvas=document.createElement('canvas');canvas.width=720;canvas.height=900;
    const ctx=canvas.getContext('2d');
    const fps=24;
    stream=canvas.captureStream(fps);
    const audioEl=$('#backgroundAudio');
    if(state.mixAudio&&state.audioUrl&&audioEl){
      audioCtx=new (window.AudioContext||window.webkitAudioContext)();
      source=audioCtx.createMediaElementSource(audioEl);
      dest=audioCtx.createMediaStreamDestination();
      source.connect(dest);source.connect(audioCtx.destination);
      dest.stream.getAudioTracks().forEach(track=>stream.addTrack(track));
      audioEl.currentTime=0;
      await audioCtx.resume();
      await audioEl.play();
    }
    const mimeTypes=['video/mp4;codecs=h264,aac','video/mp4','video/webm;codecs=vp9,opus','video/webm'];
    const mime=mimeTypes.find(x=>MediaRecorder.isTypeSupported(x));
    if(!mime)throw new Error('Video recording is not supported by this browser.');
    const bitrate=Number(state.videoBitrate||5)*1000000;
    recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:bitrate});
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    const done=new Promise(resolve=>recorder.onstop=resolve);
    recorder.start();
    status('Recording your animated greeting…');
    const start=performance.now();
    await new Promise(resolve=>{
      function frame(now){
        const t=Math.min(state.duration,(now-start)/1000);
        drawExportFrame(ctx,t);
        if(t<state.duration)requestAnimationFrame(frame);else resolve();
      }
      requestAnimationFrame(frame);
    });
    recorder.stop();
    await done;
    if(audioEl)audioEl.pause();
    const ext=mime.includes('mp4')?'mp4':'webm';
    const blob=new Blob(chunks,{type:mime});
    downloadBlob(blob,`vibeclip-greeting.${ext}`);
    status(`Video exported as ${ext.toUpperCase()}.`);
  }catch(e){
    console.error(e);
    status('Video export failed: '+e.message);
    alert('Video export failed: '+e.message);
  }finally{
    if(stream)stream.getTracks().forEach(t=>t.stop());
    if(audioCtx)await audioCtx.close().catch(()=>{});
  }
}

// ---- 3D stage -------------------------------------------------------------
// One stage at a time. Each call tears down the previous renderer, so switching
// shapes or leaving the tab does not leave WebGL contexts or loops running.
let stage=null;

function disposeStage(){
  if(!stage)return;
  stage.active=false;
  window.removeEventListener('pointerup',stage.onUp);
  stage.renderer.dispose();
  stage.renderer.domElement.remove();
  stage=null;
}

function init3DStage(){
  disposeStage();
  const host=$('#threeStage');
  if(!host)return;
  const width=Math.max(240,host.clientWidth||320),height=270;

  const scene=new THREE.Scene();
  scene.background=new THREE.Color('#21172f');
  const camera=new THREE.PerspectiveCamera(42,width/height,.1,100);
  camera.position.set(0,0,5);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
  renderer.setSize(width,height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));

  scene.add(new THREE.AmbientLight(0xffffff,1.7));
  const light=new THREE.PointLight(0xffd58a,35);
  light.position.set(2,3,4);scene.add(light);

  const mat=new THREE.MeshStandardMaterial({color:0xc58aff,metalness:.72,roughness:.22});
  const shape=state.stageShape||'sphere';
  const geo=shape==='torus'
    ? new THREE.TorusKnotGeometry(.9,.28,120,16)
    : shape==='box'
      ? new THREE.BoxGeometry(1.5,1.5,1.5)
      : new THREE.IcosahedronGeometry(1.15,2);
  const mesh=new THREE.Mesh(geo,mat);scene.add(mesh);

  const ring=new THREE.Mesh(
    new THREE.TorusGeometry(1.65,.025,12,120),
    new THREE.MeshStandardMaterial({color:0xffd98a,metalness:.8,roughness:.2})
  );
  ring.rotation.x=.8;scene.add(ring);

  const dom=renderer.domElement;
  let drag=false,lastX=0;
  const onUp=()=>{drag=false;};
  dom.onpointerdown=e=>{drag=true;lastX=e.clientX;};
  dom.onpointermove=e=>{if(drag){mesh.rotation.y+=(e.clientX-lastX)*.01;lastX=e.clientX;}};
  window.addEventListener('pointerup',onUp);

  host.appendChild(dom);
  const current={renderer,onUp,active:true};
  stage=current;

  function animate(){
    if(!current.active)return;
    if(!host.isConnected){disposeStage();return;}
    requestAnimationFrame(animate);
    const speed=(state.stageSpeed??7)/1000;
    mesh.rotation.x+=speed;
    mesh.rotation.y+=speed*1.4;
    ring.rotation.z-=speed*.6;
    renderer.render(scene,camera);
  }
  animate();
}

function wrapText(ctx,text,x,y,maxWidth,lineHeight){
  const words=String(text).split(' ');
  let line='';
  for(const w of words){
    const test=line+w+' ';
    if(ctx.measureText(test).width>maxWidth&&line){
      ctx.fillText(line.trim(),x,y);
      line=w+' ';
      y+=lineHeight;
    }else{
      line=test;
    }
  }
  ctx.fillText(line.trim(),x,y);
}

render();
