/* ---- connection quality: signal bars at each seat, and a short report after each hand ---- */
var LAG={up:[],dn:[],seat:{},me:null};
const med=a=>{ if(!a.length) return null; const b=a.slice().sort((x,y)=>x-y); return b[Math.floor(b.length/2)]; };
function sigLvl(ms){ return ms==null?0:ms<450?3:ms<1200?2:1; }
function sigFor(p){
  if(!ONL.on||!ONL.seats) return '';
  const a=toA(p); if(a!==ONL.me&&(!ONL.seats[a]||ONL.gone.has(a))) return '';
  const ms=a===ONL.me?LAG.me:LAG.seat[a], l=sigLvl(ms); if(!l) return '';
  return `<span class="sig s${l}" title="Connection: ${ms} ms"><i></i><i></i><i></i></span>`;
}
function appKind(){ const u=navigator.userAgent||'';
  return /Instagram/.test(u)?'instagram':/FBAN|FBAV/.test(u)?'facebook':/Snapchat/.test(u)?'snapchat':/TikTok|musical_ly/i.test(u)?'tiktok':
    (navigator.standalone||matchMedia('(display-mode: standalone)').matches)?'homescreen':/CriOS/.test(u)?'chrome-ios':/iPhone|iPad/.test(u)?'safari-ios':/Android/.test(u)?'android':'desktop'; }
function stats(a){ if(!a.length) return {n:0}; const b=a.slice().sort((x,y)=>x-y), q=f=>b[Math.min(b.length-1,Math.floor(b.length*f))]; return {n:b.length,med:q(.5),p90:q(.9),max:b[b.length-1]}; }
function sendLag(){
  if(FF||ONL.spec||ONL.me<0||!G) return;
  const c=navigator.connection||{};
  post(`lag.${ONL.g}.${G.handNo}.${ONL.me}`,{s:ONL.me,up:stats(LAG.up),dn:stats(LAG.dn),net:c.effectiveType||'',rtt:c.rtt||0,app:appKind(),saves:LAG.saves||0,relays:LAG.relays||0,v:3});
  LAG.up=LAG.up.slice(-6); LAG.dn=[]; LAG.saves=0; LAG.relays=0;
}
let srvOk=null;
async function srvUp(){
  if(srvOk!==null) return srvOk;
  try{ const c=new AbortController(); const t=setTimeout(()=>c.abort(),3500);
    const r=await fetch(SRV_URL,{signal:c.signal}); clearTimeout(t); srvOk=r.ok&&!!(await r.json()).ok; }
  catch(e){ srvOk=false; }
  setTimeout(()=>{srvOk=null;},60e3); return srvOk;
}
let warmAt=0;
function srvWarm(force){ if(!force&&Date.now()-warmAt<180e3) return; warmAt=Date.now(); fetch(SRV_URL).catch(()=>{}); }
function iLead(){return [0,1,2,3].find(a=>ONL.seats[a]&&!ONL.gone.has(a))===ONL.me;}
function srvAsk(id,delay,lead){
  if(!ONL.srv||ONL.spec||ONL.me<0) return Promise.resolve(false);
  const tok=ONL.tok, code=ONL.code; let tries=0;
  return new Promise(done=>{
    const go=async()=>{
      if(tok!==ONL.tok||ONL.code!==code) return done(false);
      if(ONL.ev[id]) return done(true);
      try{
        const t=await FB.auth.currentUser.getIdToken();
        const r=await fetch(SRV_URL,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify({code,id})}).then(x=>x.json());
        if(r.wait&&!ONL.ev[id]) return setTimeout(go,Math.min(r.wait+150,20000));
        if(r.ok||r.done) return done(true);
        if(r.err==='not now'&&++tries<12) return setTimeout(go,2000); /* the table isn't ready for this move yet: ask again shortly */
        if(++tries<10&&r.err!=='not seated'&&r.err!=='no') return setTimeout(go,Math.min(1500*tries,6000));
        done(false);
      }catch(e){ console.warn('srv',e); if(++tries<10) setTimeout(go,Math.min(1500*tries,6000)); else done(false); }
    };
    setTimeout(go,(delay||0)+(lead===false||lead&&!iLead()?2500:0));
  });
}
function waitFor(id,cb){
  const tok=ONL.tok; ONL.wait=null;
  if(ONL.ev[id]){const d=ONL.ev[id]; setTimeout(()=>{if(tok===ONL.tok)cb(d);},0); return;}
  ONL.wait={id,cb,tok}; ffEnd(); if(!FF) pollEv(id);
}
function ffEnd(){
  if(!FF||!ONL.evReady) return; FF=false; soundOn=ONL.snd;
  if(G&&ONL.on){renderSeats(); renderHand(); if(!ONL.spec) toast('You’re back in. It’s live now.',2200); if(ONL.dropped) postBack();}
}
function turnMs(){ /* time left on the current turn, by the table's clock */
  if(!ONL.on||!ONL.lastAt) return TURN_MS;
  return Math.max(3000,Math.min(TURN_MS,TURN_MS-(Date.now()+(ONL.skew||0)-ONL.lastAt)));
}
function evClock(id,d){
  if(d&&d.at&&d.at.toMillis&&/\.(deal|b\d|p\d+)$/.test(id)){ const at=d.at.toMillis(); ONL.lastAt=Math.max(ONL.lastAt||0,at);
    const t0=ONL.sentAt&&ONL.sentAt[id]; if(t0) ONL.skew=at-(t0+(Date.now()-t0)/2);
    else if(!FF&&ONL.skew!=null&&d.by!==(FB&&FB.uid)&&!d.local){ const lag=Date.now()+ONL.skew-at; if(lag>-500&&lag<60000) LAG.dn.push(Math.max(0,Math.round(lag))); } }
}
function onEv(id,d){
  if(id.startsWith('lag.')) return;
  if(/^\d+\.tp$/.test(id)){ if(!FF){ const me=(d.list||[]).find(x=>x.a===ONL.me); if(me) later(()=>toast(`🚩 Tournament: +${me.p} points${me.bonus?` (incl. +${me.bonus} bonus)`:''}`,4200),2500); } return; }
  { const m=id.match(/^(\d+)\.(\d+)\.(rc\d+|cf)$/); if(m){ if(+m[1]!==ONL.g||!G) return;
      if(m[3]==='cf'){ if(+m[2]===G.handNo) renConfess((d.list||[]).map(r=>({p:toL(r.a),b:r.b,u:r.u}))); return; }
      renShow(toL(d.s),toL(d.t),d.b,d.u,!!d.ok,+m[2],false); return; } }
  evClock(id,d);
  if(d&&typeof d.ms==='number'&&typeof d.s==='number'&&d.s!==ONL.me&&!FF){ LAG.seat[d.s]=d.ms; }
  if(!FF&&/\.p51$/.test(id)) setTimeout(sendLag,1500);
  if(ONL.host&&typeof d.s==='number'&&ONL.seats[d.s]&&d.by===ONL.seats[d.s].uid) ONL.miss[d.s]=0;
  if(typeof d.s==='number'&&ONL.seats&&ONL.seats[d.s]&&d.by===ONL.seats[d.s].uid&&d.at&&d.at.toMillis){ ONL.heard=ONL.heard||{}; ONL.heard[d.s]=Math.max(ONL.heard[d.s]||0,d.at.toMillis()); }
  if(id.startsWith('c.')) return chatIn(d,id);
  if(id.startsWith('t.')) return throwIn(d);
  ONL.lastEv=Date.now();
  if(id.startsWith('left.')) return leftIn(d.s,d);
  if(id.startsWith('back.')) return backIn(d.s);
  if(/\.k\d$/.test(id)){ if(G&&id.startsWith(`${ONL.g}.${G.handNo}.`)&&[0,1,2,3].includes(d.s)&&!FF){const p=toL(d.s); if(p!==0){markTracker(p); toast(`🤓 ${nmOf(p)} paid for the card tracker. Newbie!`,2600);} } return; }
  if(ONL.handWait) ONL.handWait();
  if(ONL.watch) ONL.watch(id,d);
  if(ONL.watchDeal&&id===ONL.watchDeal[0]){const f=ONL.watchDeal[1]; ONL.watchDeal=null; f();}
  if(ONL.wait&&ONL.wait.id===id){const w=ONL.wait; ONL.wait=null; clearTimeout(ONL.fbT); setTimeout(()=>{if(w.tok===ONL.tok)w.cb(d);},0); return;}
  /* someone called blind nil before their turn came up */
  if(G&&G.phase==='bid'&&d.blind&&id.startsWith(`${ONL.g}.${G.handNo}.b`)){
    const p=toL(d.s); if(G.bids[p]===null){G.bids[p]=0;G.blind[p]=true;renderSeats();say(p,pick(VOTE_LINES.go),2200,true);snap(0.3,1400);}
  }
}
function throwIn(d){
  if(FF||!G||d.s===ONL.me&&!ONL.spec) return;
  if(![0,1,2,3].includes(d.s)||![0,1,2,3].includes(d.to)||!GIFTS.some(t=>t.k===d.k)) return;
  const f=toL(d.s); if(MUTED.has(f)||(PROFILE.blocked||[]).includes(NAMES[f])) return;
  throwAt(f,toL(d.to),d.k);
}
function chatIn(d,id){
  const ok=QUICK.concat(QUICK_EXTRA,QUICK_REAL,...Object.values(SEASON_LINES)); if(typeof d.s!=='number'||typeof d.t!=='string') return;
  if(!ok.includes(d.t)&&chatBad(d.t)) return; /* typed messages are checked again here, so a tampered phone can't get around the filter */
  const p=toL(d.s); if(MUTED.has(p)||(PROFILE.blocked||[]).includes(NAMES[p])) return;
  say(p,d.t,2800,true); if(d.s!==ONL.me) cardTap(0.25);
  if(id&&!FF&&Date.now()-((d.at&&d.at.toMillis)?d.at.toMillis():Date.now())<20e3) botBanter(id,d.s,d.t);
}
function leftIn(a,d){
  if(typeof a!=='number') return;
  ONL.leftN[a]=(ONL.leftN[a]||0)+1;
  if(ONL.gone.has(a)) return;
  ONL.gone.add(a); ONL.goneG[a]=ONL.g;
  if(!ONL.on) return;
  const quit=!!(d&&d.q), bye=!!(d&&d.bye);
  if(bye) ONL.bye.add(a); else ONL.bye.delete(a);
  if(a===ONL.me&&!ONL.spec){ if(quit||bye) return; /* we left on purpose */
    ONL.dropped=true; onlineNames();
    if(!FF){ if(Date.now()-(ONL.rejoinAt||0)<180e3) postBack(); else droppedBar(); }
    return; }
  const p=toL(a); toast(quit?`${NAMES[p]} quit. A bot plays their seat now.`:bye?`${NAMES[p]} left the table.${G&&!G.over?' A bot plays their seat now.':''}`:`${NAMES[p]} lost connection. A bot plays for them until they’re back.`,3400);
  if(quit&&!FF&&!ONL.srv&&ONL.table&&ONL.seats[a]&&ONL.table.host===ONL.seats[a].uid){ const tk=ONL.tok;
    setTimeout(()=>{ if(tk!==ONL.tok||!ONL.on||ONL.host) return; if(ONL.table&&ONL.seats[a]&&ONL.table.host!==ONL.seats[a].uid) return;
      toast('The host left and the table couldn’t continue. No penalty for you.',4200); onlineLeave(false); openLobby(); },8000); }
  onlineNames();
  if(ONL.host&&ONL.drv&&toA(ONL.drv[1])===a) drive(...ONL.drv);
}
function backIn(a){
  if(typeof a!=='number') return;
  ONL.backN[a]=(ONL.backN[a]||0)+1;
  if(!ONL.gone.has(a)) return;
  ONL.gone.delete(a); ONL.miss[a]=0;
  if(!ONL.on) return;
  if(a===ONL.me){ONL.dropped=false; const b=document.getElementById('dropBar'); if(b) b.remove(); if(!FF) toast('You’re back in your seat.',2200); onlineNames(); renderHand(); return;}
  onlineNames(); if(!FF) toast(`${NAMES[toL(a)]} is back.`,2200);
}
function droppedBar(){
  if(document.getElementById('dropBar')) return;
  const b=document.createElement('div'); b.id='dropBar'; b.className='invban';
  b.innerHTML='<span>⏸️</span><div>You missed 3 turns, so a bot is playing your seat.</div><button class="btn sm" id="dbBack">I’m back</button>';
  document.body.appendChild(b);
  b.querySelector('#dbBack').onclick=()=>{b.remove(); postBack();};
}
function postBack(){
  if(!ONL.on||ONL.spec||ONL.me<0) return;
  post(`back.${ONL.g}.${ONL.me}.${ONL.backN[ONL.me]||0}`,{s:ONL.me});
}

/* host plays bots right away, and covers a real player after they run out of time */
function drive(kind,p,id){
  if(ONL.srv){ const a=toA(p); if(a===ONL.me||ONL.spec) return; const bot=oBot(a);
    srvAsk(id,bot?(reduce?100:1400):TURN_MS+GRACE+1200,bot); return; }
  if(!ONL.host||ONL.spec) return; clearTimeout(ONL.fbT); const a=toA(p); if(a===ONL.me) return;
  ONL.drv=[kind,p,id];
  const bot=oBot(a), tok=ONL.tok;
  const auto=()=>{
    if(tok!==ONL.tok||ONL.ev[id]||!G) return;
    if(!bot){ ONL.miss[a]=(ONL.miss[a]||0)+1; if(ONL.miss[a]>=3){post(`left.${ONL.g}.${a}.${ONL.leftN[a]||0}`,{s:a,q:0});} }
    post(id,Object.assign({s:a},kind==='b'?{v:bot?suggestBid(p):Math.max(1,suggestBid(p))}:{c:botChoose(p).id}));
  };
  ONL.fbT=setTimeout(auto, bot?(reduce?120:650+Math.random()*450):(ONL.miss[a]>=1&&opts.timer?TURN_MS+1500:(opts.timer?TURN_MS+8000:120000)));
}

