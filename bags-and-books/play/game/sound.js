/* ---------- sound (synthesized, no files) ---------- */
let customBuf=null, customTried=false;
function audio(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}} if(AC&&AC.state==='suspended')AC.resume(); if(AC&&!customTried){customTried=true;loadCustomSound();} if(AC&&MUS.on) startMusic();}
function loadCustomSound(){
  customBuf=null;
  try{const d=localStorage.getItem('bb-snd'); if(!d||!AC) return;
    const bin=atob(d.split(',')[1]), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
    AC.decodeAudioData(u.buffer).then(b=>{customBuf=b;}).catch(()=>{});
  }catch(e){}
}
/* ---------- card sounds: soft, felt-table realistic ----------
   Real cards on felt have almost no high "click": a paper swish while sliding, a muffled tap on landing. */
let NZ=null, MIX=null;
function bus(){ // one gentle master chain: soft compressor + a touch of room
  if(MIX||!AC) return MIX;
  const comp=AC.createDynamicsCompressor(); comp.threshold.value=-22; comp.ratio.value=3; comp.attack.value=0.005; comp.release.value=0.15;
  const master=AC.createGain(); master.gain.value=3.2;
  const room=AC.createConvolver(), len=AC.sampleRate*0.35, ir=AC.createBuffer(2,len,AC.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,4)*0.5;}
  room.buffer=ir; const wet=AC.createGain(); wet.gain.value=0.12;
  comp.connect(master); comp.connect(room); room.connect(wet); wet.connect(master); master.connect(AC.destination);
  MIX=comp; return MIX;
}
function noiseBuf(){ if(NZ) return NZ; const n=AC.sampleRate*1.5; NZ=AC.createBuffer(1,n,AC.sampleRate); const d=NZ.getChannelData(0);
  let b0=0,b1=0,b2=0; for(let i=0;i<n;i++){const w=Math.random()*2-1; b0=0.99765*b0+w*0.099; b1=0.963*b1+w*0.2965; b2=0.57*b2+w*1.0527; d[i]=(b0+b1+b2+w*0.1848)*0.18;} // pinkish: warmer than white noise
  return NZ; }
function burst(t,dur,{type='bandpass',f0=1200,f1=null,q=0.8,vol=0.1,attack=0.004}={}){
  const src=AC.createBufferSource(); src.buffer=noiseBuf(); const f=AC.createBiquadFilter(), g=AC.createGain();
  f.type=type; f.Q.value=q; f.frequency.setValueAtTime(f0,t); if(f1) f.frequency.exponentialRampToValueAtTime(f1,t+dur);
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+attack); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  src.connect(f); f.connect(g); g.connect(bus()); src.start(t,Math.random()*1.2,dur+0.05);
}
const rnd=(a,b)=>a+Math.random()*(b-a);
/* a card set down on the felt: a muffled tap with a little body */
function cardTap(vol=1,delay=0){
  if(!soundOn||!AC) return; const t=AC.currentTime+delay;
  burst(t,0.05,{type:'lowpass',f0:rnd(900,1300),q:0.5,vol:0.16*vol,attack:0.002});
  const o=AC.createOscillator(), g=AC.createGain(); o.type='sine'; o.frequency.setValueAtTime(rnd(150,190),t); o.frequency.exponentialRampToValueAtTime(90,t+0.06);
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.05*vol,t+0.003); g.gain.exponentialRampToValueAtTime(0.0001,t+0.07);
  o.connect(g); g.connect(bus()); o.start(t); o.stop(t+0.08);
}
/* a card slid across the table: a soft paper swish */
function cardSwish(vol=1,delay=0,dur=0.11){
  if(!soundOn||!AC) return; const t=AC.currentTime+delay;
  burst(t,dur,{type:'bandpass',f0:rnd(2400,3000),f1:rnd(900,1200),q:0.9,vol:0.06*vol,attack:0.02});
}
/* throwing a card into the middle: swish, then it lands */
function cardThrow(landMs){ cardSwish(0.9,0,Math.max(0.08,landMs/1000*0.8)); cardTap(1,landMs/1000); }
/* dealing: a quick "fwip" per card */
function dealFwip(delay){ if(!soundOn||!AC) return; const t=AC.currentTime+delay;
  burst(t,0.07,{type:'bandpass',f0:rnd(2600,3400),f1:rnd(1300,1700),q:1.1,vol:0.05,attack:0.006}); cardTap(0.35,delay+0.05); }
/* a riffle shuffle: the two halves purring together, then squared up */
function riffle(delay=0){
  if(!soundOn||!AC) return; const t0=AC.currentTime+delay, n=46, len=0.6;
  for(let i=0;i<n;i++){const x=i/n, t=t0+len*(x+0.35*x*(1-x))+rnd(-0.004,0.004);
    burst(t,0.012,{type:'bandpass',f0:rnd(3200,5200),q:1.5,vol:0.035*(0.6+0.4*Math.sin(Math.PI*x)),attack:0.001});}
  burst(t0+len+0.04,0.18,{type:'bandpass',f0:1800,f1:700,q:0.7,vol:0.05,attack:0.03}); // the bridge
  cardTap(0.6,delay+len+0.24); cardTap(0.4,delay+len+0.3);                               // squared up on the felt
}
/* sweeping a book off the table */
function gather(){ if(!soundOn||!AC) return; const t=AC.currentTime;
  burst(t,0.22,{type:'bandpass',f0:1500,f1:600,q:0.6,vol:0.045,attack:0.04}); cardTap(0.4,0.2); }
/* a soft clock tick for the last seconds */
function tick(last){ if(!soundOn||!AC) return; const t=AC.currentTime;
  [[last?1760:1320,0.22,0.09],[last?3520:2640,0.06,0.04]].forEach(([f,v,d])=>{const o=AC.createOscillator(), g=AC.createGain();
    o.type='sine'; o.frequency.value=f; g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(v,t+0.002); g.gain.exponentialRampToValueAtTime(0.0001,t+d);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t+d+0.02);});
  burst(t,0.012,{type:'highpass',f0:3000,q:0.7,vol:0.12,attack:0.001});
  try{last&&navigator.vibrate&&navigator.vibrate(30);}catch(e){} }
/* ---------- original table music: a smooth lounge loop, composed and played live in code ----------
   Eb major, 84 bpm, swung 8ths. Electric piano (FM), upright-style bass, brushes, soft kick, a vibraphone now and then. */
const MUS={on:true,vol:0.5,playing:false,timer:null,next:0,step:0,gain:null};
try{const m=JSON.parse(localStorage.getItem('bb-music')||'null'); if(m){MUS.on=!!m.on; MUS.vol=Math.max(0,Math.min(1,+m.vol));}}catch(e){}
function saveMusic(){try{localStorage.setItem('bb-music',JSON.stringify({on:MUS.on,vol:MUS.vol}));}catch(e){}}
const BPM=84, SPB=60/BPM, SWING=0.62, hz=n=>440*Math.pow(2,(n-69)/12);
const PROG=[ // [bass root, rootless voicing]
  [39,[55,58,62,65]], // Ebmaj9
  [36,[51,55,58,62]], // Cm9
  [41,[56,60,63,67]], // Fm9
  [34,[56,60,62,67]], // Bb13
  [44,[55,58,60,63]], // Abmaj9
  [43,[53,57,58,62]], // Gm9
  [41,[56,60,63,67]], // Fm9
  [46,[56,60,63,65]]  // Bb9sus
];
function musicBus(ctx){
  if(MUS.gain&&MUS.gain.context===ctx) return MUS.gain;
  const g=ctx.createGain(); g.gain.value=MUS.vol*0.8;
  const warm=ctx.createBiquadFilter(); warm.type='lowpass'; warm.frequency.value=5200;
  const len=ctx.sampleRate*1.6, ir=ctx.createBuffer(2,len,ctx.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3)*0.4;}
  const rv=ctx.createConvolver(); rv.buffer=ir; const wet=ctx.createGain(); wet.gain.value=0.22;
  g.connect(warm); warm.connect(ctx.destination); warm.connect(rv); rv.connect(wet); wet.connect(ctx.destination);
  MUS.gain=g; return g;
}
function mNoise(ctx){ if(mNoise.b&&mNoise.b.sampleRate===ctx.sampleRate) return mNoise.b; const n=ctx.sampleRate; const b=ctx.createBuffer(1,n,ctx.sampleRate); const d=b.getChannelData(0); for(let i=0;i<n;i++)d[i]=Math.random()*2-1; mNoise.b=b; return b; }
function ePiano(ctx,out,t,m,dur,vel){
  const f=hz(m), car=ctx.createOscillator(), mod=ctx.createOscillator(), mg=ctx.createGain(), amp=ctx.createGain(), trem=ctx.createOscillator(), tg=ctx.createGain(), lp=ctx.createBiquadFilter();
  car.type='sine'; car.frequency.value=f; mod.type='sine'; mod.frequency.value=f;
  mg.gain.setValueAtTime(f*1.3,t); mg.gain.exponentialRampToValueAtTime(f*0.12,t+0.5);
  mod.connect(mg); mg.connect(car.frequency);
  amp.gain.setValueAtTime(0.0001,t); amp.gain.exponentialRampToValueAtTime(0.07*vel,t+0.012); amp.gain.exponentialRampToValueAtTime(0.035*vel,t+0.7); amp.gain.setTargetAtTime(0.0001,t+dur,0.18);
  trem.frequency.value=4.6; tg.gain.value=0.012*vel; trem.connect(tg); tg.connect(amp.gain);
  lp.type='lowpass'; lp.frequency.value=2600;
  car.connect(amp); amp.connect(lp); lp.connect(out);
  [car,mod,trem].forEach(o=>{o.start(t);o.stop(t+dur+1.2);});
}
function bassNote(ctx,out,t,m,dur){
  const o=ctx.createOscillator(), o2=ctx.createOscillator(), g=ctx.createGain(), lp=ctx.createBiquadFilter();
  o.type='sine'; o.frequency.value=hz(m); o2.type='triangle'; o2.frequency.value=hz(m); const g2=ctx.createGain(); g2.gain.value=0.35;
  lp.type='lowpass'; lp.frequency.setValueAtTime(900,t); lp.frequency.exponentialRampToValueAtTime(380,t+0.25);
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.16,t+0.015); g.gain.exponentialRampToValueAtTime(0.07,t+0.35); g.gain.setTargetAtTime(0.0001,t+dur,0.08);
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(lp); lp.connect(out); [o,o2].forEach(x=>{x.start(t);x.stop(t+dur+0.6);});
}
function kick(ctx,out,t,v=1){ const o=ctx.createOscillator(), g=ctx.createGain(); o.frequency.setValueAtTime(105,t); o.frequency.exponentialRampToValueAtTime(42,t+0.14);
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.22*v,t+0.004); g.gain.exponentialRampToValueAtTime(0.0001,t+0.32); o.connect(g); g.connect(out); o.start(t); o.stop(t+0.35); }
function brush(ctx,out,t,v=1,len=0.16){ const s=ctx.createBufferSource(); s.buffer=mNoise(ctx); const f=ctx.createBiquadFilter(), g=ctx.createGain();
  f.type='bandpass'; f.frequency.value=2800; f.Q.value=0.6; g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.06*v,t+0.02); g.gain.exponentialRampToValueAtTime(0.0001,t+len);
  s.connect(f); f.connect(g); g.connect(out); s.start(t,Math.random()*0.5,len+0.05); }
function hat(ctx,out,t,v=1){ const s=ctx.createBufferSource(); s.buffer=mNoise(ctx); const f=ctx.createBiquadFilter(), g=ctx.createGain();
  f.type='highpass'; f.frequency.value=7500; g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.022*v,t+0.002); g.gain.exponentialRampToValueAtTime(0.0001,t+0.05);
  s.connect(f); f.connect(g); g.connect(out); s.start(t,Math.random()*0.5,0.08); }
function vibe(ctx,out,t,m,dur){ const f=hz(m), o=ctx.createOscillator(), o2=ctx.createOscillator(), g=ctx.createGain(), g2=ctx.createGain();
  o.type='sine'; o.frequency.value=f; o2.type='sine'; o2.frequency.value=f*4; g2.gain.value=0.15;
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.045,t+0.005); g.gain.setTargetAtTime(0.0001,t+0.05,dur*0.5);
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(out); [o,o2].forEach(x=>{x.start(t);x.stop(t+dur*2.5);}); }
/* one swung 8th-note step; 8 steps a bar, 8 bars a loop */
function musicStep(ctx,out,step,t){
  const bar=Math.floor(step/8)%8, pos=step%8, beat=pos>>1, off=pos&1, [root,voice]=PROG[bar], next=PROG[(bar+1)%8][0], loop=Math.floor(step/64);
  const drop=(Math.floor(step/8)%16)===15; // a breath every 16 bars
  if(pos===0){ voice.forEach((m,i)=>ePiano(ctx,out,t+i*0.012,m,SPB*1.7,0.9)); bassNote(ctx,out,t,root,SPB*0.9); if(!drop) kick(ctx,out,t); }
  if(pos===3&&Math.random()<0.55) voice.slice(1).forEach((m,i)=>ePiano(ctx,out,t+i*0.01,m,SPB*0.8,0.55));
  if(pos===3&&!drop&&Math.random()<0.4) kick(ctx,out,t,0.6);
  if(pos===4) bassNote(ctx,out,t,root+(Math.random()<0.7?7:12),SPB*0.8);
  if(pos===7&&Math.random()<0.6) bassNote(ctx,out,t,next+(Math.random()<0.5?-1:2),SPB*0.35);
  if((beat===1||beat===3)&&!off&&!drop) brush(ctx,out,t,1,0.2);
  if(!drop) hat(ctx,out,t,off?1:0.45);
  if(loop>0&&Math.random()<0.13){ const m=voice[Math.floor(Math.random()*voice.length)]+12; vibe(ctx,out,t,m,SPB*0.8); }
}
function stepLen(step){ return (step%2===0?SWING:1-SWING)*SPB; }
function scheduleMusic(){
  if(!AC||!MUS.playing) return; const out=musicBus(AC);
  while(MUS.next<AC.currentTime+0.4){ musicStep(AC,out,MUS.step,MUS.next); MUS.next+=stepLen(MUS.step); MUS.step++; }
}
function startMusic(){
  if(!AC||MUS.playing||!MUS.on) return;
  const g=musicBus(AC); g.gain.cancelScheduledValues(AC.currentTime); g.gain.setValueAtTime(0.0001,AC.currentTime); g.gain.exponentialRampToValueAtTime(Math.max(0.0001,MUS.vol*0.8),AC.currentTime+2);
  MUS.playing=true; MUS.next=AC.currentTime+0.15; MUS.step=0; MUS.timer=setInterval(scheduleMusic,100); scheduleMusic();
}
function stopMusic(){ if(!MUS.playing) return; MUS.playing=false; clearInterval(MUS.timer);
  if(AC&&MUS.gain){MUS.gain.gain.cancelScheduledValues(AC.currentTime); MUS.gain.gain.setTargetAtTime(0.0001,AC.currentTime,0.25);} }
function setMusicVol(v){ MUS.vol=v; saveMusic(); if(AC&&MUS.gain&&MUS.playing){MUS.gain.gain.cancelScheduledValues(AC.currentTime); MUS.gain.gain.setTargetAtTime(Math.max(0.0001,v*0.8),AC.currentTime,0.1);} }
document.addEventListener('visibilitychange',()=>{ if(!AC) return; if(document.hidden) AC.suspend(); else AC.resume(); });

/* older call sites: a quiet tap */
function snap(vol=0.5,freq=2600,delay=0){ cardTap(Math.min(1,vol*1.4),delay); }
function shuffleSound(){ riffle(0); }
function chime(up=true){
  if(!soundOn||!AC) return; const notes=up?[523,659,784]:[392,330,262];
  notes.forEach((n,i)=>{const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=n;
    const t=AC.currentTime+i*0.11;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.12,t+0.02);g.gain.exponentialRampToValueAtTime(0.001,t+0.35);
    o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+0.4);});
}

/* ---------- spades broken: shake, cracked spade, rising flames, hype sound ---------- */
function fireSound(){
  if(!soundOn||!AC) return;
  const t0=AC.currentTime, out=AC.createGain(); out.gain.value=0.75; out.connect(AC.destination);
  if(customBuf){const s=AC.createBufferSource();s.buffer=customBuf;s.connect(out);s.start(t0);return;}
  const noise=(len)=>{const b=AC.createBuffer(1,AC.sampleRate*len,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=AC.createBufferSource();s.buffer=b;return s;};
  // whoosh: filtered noise sweeping up
  {const n=noise(0.6),f=AC.createBiquadFilter(),g=AC.createGain();f.type='bandpass';f.Q.value=1.2;
   f.frequency.setValueAtTime(300,t0);f.frequency.exponentialRampToValueAtTime(3200,t0+0.45);
   g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(0.5,t0+0.2);g.gain.exponentialRampToValueAtTime(0.001,t0+0.55);
   n.connect(f);f.connect(g);g.connect(out);n.start(t0);}
  // 808 boom with a little grit
  {const o=AC.createOscillator(),g=AC.createGain(),ws=AC.createWaveShaper(),c=new Float32Array(256);
   for(let i=0;i<256;i++){const x=i/128-1;c[i]=Math.tanh(x*2.5);} ws.curve=c;
   o.type='sine';o.frequency.setValueAtTime(140,t0+0.35);o.frequency.exponentialRampToValueAtTime(38,t0+1.1);
   g.gain.setValueAtTime(0,t0+0.35);g.gain.linearRampToValueAtTime(0.55,t0+0.37);g.gain.exponentialRampToValueAtTime(0.001,t0+1.4);
   o.connect(ws);ws.connect(g);g.connect(out);o.start(t0+0.35);o.stop(t0+1.5);}
  // fire crackle
  for(let i=0;i<46;i++){const at=t0+0.4+Math.random()*1.3, n=noise(0.03),f=AC.createBiquadFilter(),g=AC.createGain();
    f.type='highpass';f.frequency.value=1800+Math.random()*2500;g.gain.setValueAtTime(0.06+Math.random()*0.12,at);g.gain.exponentialRampToValueAtTime(0.001,at+0.03);
    n.connect(f);f.connect(g);g.connect(out);n.start(at);}
}
function spadesBroken(p){
  fireSound();
  try{navigator.vibrate&&navigator.vibrate([50,40,120]);}catch(e){}
  if(p!==0&&Math.random()<0.8) say(p,pick(isPartner(p)?["Spades broke! 🔥","Now we cooking 🔥"]:["Spades broke! 🔥","It's lit now 🔥","Cut and run! 🔥"]),2200);
  else if(p===0&&partnersOn()) say(2,pick(["Ayy, you broke 'em! 🔥","That's how you open it up 🔥"]),2200);
  if(reduce){toast('♠ Spades broken');return;}
  fireFx('SPADES<br>BROKEN');
}
function fireFx(text){
  if(reduce){toast(text.replace('<br>',' '));return;}
  const fx=document.createElement('div'); fx.className='brk'; fx.setAttribute('aria-hidden','true');
  let fl='';
  for(let i=0;i<28;i++){const x=4+Math.random()*92, d=(1.2+Math.random()*1).toFixed(2), dl=(Math.random()*0.6).toFixed(2), sz=Math.round(18+Math.random()*26), dx=Math.round(Math.random()*60-30), h=Math.round(140+Math.random()*220), r=Math.round(Math.random()*40-20);
    fl+=`<span class="flame" style="left:${x}%;font-size:${sz}px;--d:${d}s;--dl:${dl}s;--dx:${dx}px;--h:${h}px;--rot:${r}deg">🔥</span>`;}
  fx.innerHTML=`<div class="brk-glow"></div>${fl}<div class="brk-sp"><span class="l">♠</span><span class="r">♠</span></div><div class="brk-t">${text}</div>`;
  const fr=felt.getBoundingClientRect(), sr=stage.getBoundingClientRect();
  Object.assign(fx.style,{left:(fr.left-sr.left)+'px',top:(fr.top-sr.top)+'px',width:fr.width+'px',height:fr.height+'px',borderRadius:getComputedStyle(felt).borderRadius});
  stage.appendChild(fx);
  felt.classList.remove('shake'); void felt.offsetWidth; felt.classList.add('shake');
  setTimeout(()=>{felt.classList.remove('shake');},600);
  setTimeout(()=>fx.remove(),2800);
}

