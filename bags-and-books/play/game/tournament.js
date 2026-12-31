/* ---------- Weekend Tournament: Real Spades, online, Friday 12:00 AM to Sunday 11:59 PM Eastern ---------- */
const TOUR_TIERS=[{k:'open',n:'Weekend Open',buy:1000,lvl:1},{k:'t10',n:'Spade Street',buy:10000,lvl:5},{k:'t25',n:'Back Room',buy:25000,lvl:10},
  {k:'t50',n:'High Roller',buy:50000,lvl:15},{k:'t100',n:'Penthouse',buy:100000,lvl:20},{k:'t250',n:'Kingpin',buy:250000,lvl:25}];
function etNow(ms){ const o={}; new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',weekday:'short',hour:'2-digit',hourCycle:'h23'})
  .formatToParts(new Date(ms||Date.now())).forEach(x=>o[x.type]=x.value); return {date:`${o.year}-${o.month}-${o.day}`,dow:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(o.weekday),h:+o.hour}; }
const addDaysS=(d,n)=>{const t=new Date(d+'T12:00:00Z'); t.setUTCDate(t.getUTCDate()+n); return t.toISOString().slice(0,10);};
function tourWeek(){ const e=etNow(); return e.dow===5?e.date:e.dow===6?addDaysS(e.date,-1):e.dow===0?addDaysS(e.date,-2):null; }
function lastWeek(){ const e=etNow(); const back={0:2,1:3,2:4,3:5,4:6,5:7,6:8}[e.dow]; return addDaysS(e.date,-back); }
function payPlanC(n,pot){ const prize=Math.floor(pot*0.9); if(n>=10) return [30,18,12,6,6,3.6,3.6,3.6,3.6,3.6].map(x=>Math.floor(prize*x/90));
  if(n<=1) return [pot]; const pc=[50,30,20].slice(0,n), t=pc.reduce((a,b)=>a+b,0); return pc.map(x=>Math.floor(prize*x/t)); }
async function srvTour(b){ try{ if(!await connect()) return {err:'offline'}; const t=await FB.auth.currentUser.getIdToken();
  return await fetch(SRV_URL,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify(Object.assign({act:'tour'},b))}).then(r=>r.json()); }catch(e){ return {err:'offline'}; } }
/* tournament winnings land in your inbox; collect them when the app opens */
async function collectInbox(){
  if(!FB) return; const {F,db}=FB;
  try{ const s=await F.getDocs(F.collection(db,'users',FB.uid,'inbox'));
    s.forEach(d=>{ const x=d.data(), c=Math.max(0,Math.min(5e6,x.coins|0)), T=TOUR_TIERS.find(t=>t.k===x.tier);
      PROFILE.coins+=c; if(x.place<=3) PROFILE.wkBadge={place:x.place,tier:x.tier,until:Date.now()+7*864e5};
      saveProfile(); refreshMeta(); chime(true);
      toast(`🏆 ${T?T.n:'Tournament'}: you finished #${x.place} and won ${fmt(c)} coins!`,4200);
      F.deleteDoc(d.ref).catch(()=>{}); });
  }catch(e){ console.warn('inbox',e); }
}
function tourSheet(){
  const week=tourWeek(), L=lvlInfo(PROFILE.xp).L;
  const v=sheet('<div id="tourS"><h2>🚩 Weekend Tournament</h2><p class="lede">Loading…</p></div>',{mid:true});
  const box=v.querySelector('#tourS');
  (async()=>{
    if(!await connect()){ box.innerHTML='<h2>🚩 Weekend Tournament</h2><p class="lede">Couldn’t reach the server. Check your internet.</p>'; return; }
    collectInbox();
    const {F,db}=FB, wkShow=week||lastWeek();
    if(!week) await Promise.all(TOUR_TIERS.map(t=>srvTour({op:'pay',week:wkShow,tier:t.k})));
    const docs=await Promise.all(TOUR_TIERS.map(t=>F.getDoc(F.doc(db,'wk',`${wkShow}_${t.k}`)).catch(()=>null)));
    const mine=await Promise.all(TOUR_TIERS.map(t=>F.getDoc(F.doc(db,'wk',`${wkShow}_${t.k}`,'e',FB.uid)).catch(()=>null)));
    const draw=()=>{
      const e=etNow(), days=(5-e.dow+7)%7||7;
      box.innerHTML=`<h2>🚩 Weekend Tournament</h2>
        <p class="lede">${week?'Real Spades rules: no coach, no tracker, reneges allowed, call them out. Buy in once per tier. Your <b>best 10 games</b> count: win 200, lose 75, plus 25 for each nil made, renege caught or renege you got away with.'
          :`Closed right now. The next one opens <b>Friday at 12:00 AM Eastern</b>${days?` (in ${days} day${days>1?'s':''})`:''}. Here’s how last weekend finished.`}</p>
        ${TOUR_TIERS.map((t,i)=>{ const d=docs[i]&&docs[i].exists()?docs[i].data():{pot:0,n:0}, me=mine[i]&&mine[i].exists()?mine[i].data():null, lock=L<t.lvl;
          const first=payPlanC(Math.max(d.n,1),d.pot)[0]||0;
          const btn=!week?`<button class="btn ghost" data-lb="${i}">Results</button>`
            :me?`<button class="btn" data-play="${i}">Play</button><button class="btn ghost" data-lb="${i}">Board</button>`
            :lock?`<button class="btn ghost" disabled>Level ${t.lvl}</button>`:`<button class="btn" data-in="${i}">Enter · ${kfmt(t.buy)}</button>`;
          return `<div class="tier${lock&&!me?' lock':''}${me?' in':''}"><div class="tn">${t.n} <small style="opacity:.7">· ${kfmt(t.buy)} buy-in</small></div><div class="tb">${btn}</div>
            <div class="ts">Pot ${fmt(d.pot||0)} · ${d.n||0} player${d.n===1?'':'s'}${d.pot?` · 1st gets ${fmt(first)}`:''}${me?` · <b>You: ${me.pts||0} pts, ${(me.games||[]).length} game${(me.games||[]).length===1?'':'s'}</b>`:''}${d.status==='paid'?' · paid out':''}</div></div>`; }).join('')}
        <p class="fine">The pot is every buy-in. The house keeps 10%. 10+ players: top 10 get paid (1st 30%, 2nd 18%, 3rd 12%…). Fewer: top 3 split it. Coins can’t be cashed out.</p>`;
      box.querySelectorAll('[data-in]').forEach(b=>b.onclick=()=>tourEnter(TOUR_TIERS[+b.dataset.in],week,()=>{v.remove();tourSheet();}));
      box.querySelectorAll('[data-play]').forEach(b=>b.onclick=async()=>{ const t=TOUR_TIERS[+b.dataset.play]; b.disabled=true; b.textContent='Finding…';
        const ok=await findTour(t,week); if(ok) v.remove(); else {b.disabled=false; b.textContent='Play';} });
      box.querySelectorAll('[data-lb]').forEach(b=>b.onclick=()=>tourBoard(TOUR_TIERS[+b.dataset.lb],wkShow,docs[+b.dataset.lb]));
    };
    draw();
  })();
}
function tourEnter(t,week,done){
  if(PROFILE.coins<t.buy){ toast(`You need ${fmt(t.buy)} coins for ${t.n}.`,2600); return openShop(); }
  const v=sheet(`<h2>Enter ${esc(t.n)}?</h2><p class="lede">Buy-in <b>${fmt(t.buy)}</b> coins, once for the whole weekend. Play as many games as you want; your best 10 count. You have ${fmt(PROFILE.coins)}.</p>
    <ul class="notes"><li>Real Spades: no coach, no tracker, any card can be played</li><li>Renege caught: that team loses 100 and its books. Wrong call: your team loses 50</li><li>Leaving a game early counts as a quit</li></ul>
    <button class="btn" id="teGo">Pay ${fmt(t.buy)} and enter</button><button class="btn ghost" id="teNo">Not now</button>`,{mid:true});
  v.querySelector('#teNo').onclick=()=>v.remove();
  v.querySelector('#teGo').onclick=async()=>{ const b=v.querySelector('#teGo'); b.disabled=true; b.textContent='Entering…';
    PROFILE.coins-=t.buy; saveProfile(); refreshMeta();
    const r=await srvTour({op:'join',tier:t.k,n:PROFILE.handle||PROFILE.name});
    if(!r.ok){ if(r.err!=='already'){ PROFILE.coins+=t.buy; saveProfile(); refreshMeta(); }
      toast(r.err==='already'?'You’re already in this one.':r.err==='closed'?'The tournament is closed until Friday.':'Couldn’t enter. Your coins are back.',3000); v.remove(); done(); return; }
    v.remove(); chime(true); toast(`You’re in ${t.n}. Good luck! 🚩`,2600); done(); };
}
async function tourBoard(t,week,doc){
  const {F,db}=FB; const d=doc&&doc.exists()?doc.data():{};
  const v=sheet(`<h2>${esc(t.n)}</h2><p class="lede">Loading…</p>`,{mid:true});
  try{ const s=await F.getDocs(F.query(F.collection(db,'wk',`${week}_${t.k}`,'e'),F.orderBy('pts','desc'),F.limit(25))); const rows=[]; s.forEach(x=>rows.push(x.data()));
    const plan=payPlanC(Math.max(d.n||rows.length,1),d.pot||0);
    v.querySelector('.lede').outerHTML=`<p class="lede">Pot ${fmt(d.pot||0)} · ${d.n||0} players${d.status==='paid'?' · paid out':''}</p>`+
      (rows.length?rows.map((x,i)=>`<div class="lbrow${x.uid===FB.uid?' me':''}"><b>${i+1}</b><span>${esc(x.n)} <small style="opacity:.6">· ${(x.games||[]).length} games</small></span><span>${x.pts||0} pts${plan[i]?` · ${kfmt(plan[i])}`:''}</span></div>`).join(''):'<p class="lede">Nobody has played yet. Be first.</p>');
  }catch(e){ v.querySelector('.lede').textContent='Couldn’t load the board.'; }
}
async function findTour(t,week){
  if(!await connect()) return false;
  const ex={real:true,tier:t.k,wk:week};
  try{
    for(const x of await openPub('classic',null,300,t.k)) if(await trySit(x.code)) return true;
    for(const x of await openLive('classic',300,t.k)) if(await joinLive(x)) return true;
    return await createTable('classic',300,true,ex);
  }catch(e){ console.warn(e); toast('Couldn’t find a table. Try again.',2600); return false; }
}
async function findMatch(mode,pts,pool){
  pts=pts||okRnd(mode,0);
  if(!await connect()) return false;
  const extra=pool==='real'?{real:true,tier:'real'}:null;
  try{
    for(const t of await openPub(mode,null,pts,extra&&extra.tier)) if(await trySit(t.code)) return true;
    for(const t of await openLive(mode,pts,extra&&extra.tier)) if(await joinLive(t)) return true;
    return await createTable(mode,pts,true,extra);
  }catch(e){console.warn(e); toast('Couldn’t find a table. Try again.',2600); return false;}
}
async function openPub(mode,skip,pts,tier){
  const {F,db}=FB, now=Date.now(), out=[];
  const s=await F.getDocs(F.query(F.collection(db,'tables'),F.where('pub','==',true),F.where('status','==','lobby'),F.where('mode','==',mode),F.limit(25)));
  const ms=x=>x&&x.toMillis?x.toMillis():0;
  s.forEach(d=>{const x=d.data(); if(d.id!==skip&&x.host!==FB.uid&&now-ms(x.ping)<45e3&&(!pts||x.target===pts)&&((x.rules&&x.rules.tier)||'')===(tier||'')) out.push({code:d.id,created:ms(x.created)||now});});
  return out.sort((a,b)=>a.created-b.created||(a.code<b.code?-1:1));
}
/* games already being played that still have a bot in them (server-run tables only) */
async function openLive(mode,pts,tier){
  const {F,db}=FB, now=Date.now(), out=[], ms=x=>x&&x.toMillis?x.toMillis():0;
  const s=await F.getDocs(F.query(F.collection(db,'tables'),F.where('pub','==',true),F.where('status','==','playing'),F.where('mode','==',mode),F.limit(25)));
  s.forEach(d=>{const x=d.data(); if(x.srv&&(x.bots||[]).length&&now-ms(x.act||x.created)<6*60e3&&x.host!==FB.uid&&(!pts||x.target===pts)&&((x.rules&&x.rules.tier)||'')===(tier||'')) out.push({code:d.id,bots:x.bots.slice(),act:ms(x.act)});});
  return out.sort((a,b)=>b.act-a.act);
}
async function joinLive(t){
  const {F,db}=FB;
  for(const a of shuffle(t.bots.slice())){
    try{ await F.setDoc(F.doc(db,'tables',t.code,'seats',String(a)),Object.assign(mySeatInfo(),{join:true})); }catch(e){continue;}
    const ok=await rejoinTable(t.code,false);
    if(ok){ toast('Found a game in progress. You take over a bot’s seat when the next hand starts.',3600); return true; }
    F.deleteDoc(F.doc(db,'tables',t.code,'seats',String(a))).catch(()=>{});
  }
  return false;
}
async function trySit(code,before){
  const {F,db}=FB, ss=await F.getDocs(F.collection(db,'tables',code,'seats')), taken=new Set(); let skip=false;
  ss.forEach(d=>{taken.add(+d.id); const x=d.data(); if((PROFILE.blocked||[]).includes(x.name)||x.uid===FB.uid) skip=true;});
  if(skip) return false;
  for(const a of shuffle([0,1,2,3].filter(a=>!taken.has(a)))){
    try{ await F.setDoc(F.doc(db,'tables',code,'seats',String(a)),mySeatInfo()); }catch(e){continue;}
    if(before) before();
    ONL.code=code; ONL.host=false; ONL.me=a; ONL.spec=false; enterRoom(); return true;
  }
  return false;
}
function pubRoom(){
  if(RND.t) return;
  RND.n=0;
  const tick=()=>{
    const T=ONL.table;
    if(!ONL.code||ONL.on||!ONL.room||!T||!T.pub){clearInterval(RND.t); RND.t=null; return;}
    RND.n++;
    const humans=ONL.seats.filter(Boolean).length, c=T.created&&T.created.toMillis?T.created.toMillis():0;
    const start=(ONL.host&&RND.made?RND.made:(c||Date.now()))+RND_WAIT, left=Math.max(0,Math.ceil((start-Date.now())/1000));
    const ln=ONL.room.querySelector('#mmLine');
    if(ln) ln.innerHTML=humans>=4?'<b>Table full.</b> Dealing…'
      :humans>1?`<b>${humans} of 4</b> real players · ${left?`bots fill the rest in ${left}s`:'starting…'}`
      :`<b>Looking for players…</b>${left?` starting with bots in ${left}s. Real players can still jump in.`:' Starting…'}`;
    if(!ONL.host) return;
    if(RND.n%15===0) FB.F.updateDoc(tRef(),{ping:FB.F.serverTimestamp()}).catch(()=>{});
    if(!RND.starting&&(humans>=4||left===0)){RND.starting=true; startRoom().then(ok=>{if(!ok) RND.starting=false;});}
    else if(humans===1&&RND.n%8===4&&!RND.merging) mergeCheck();
  };
  RND.t=setInterval(tick,1000); tick();
}
/* two people searching at the same moment can each open a table; the newer one moves to the older one */
async function mergeCheck(){
  RND.merging=true;
  try{
    const mine=ONL.code, T=ONL.table, mc=T&&T.created&&T.created.toMillis?T.created.toMillis():Date.now();
    const list=(await openPub(T.mode,mine,T.target,T.rules&&T.rules.tier)).filter(t=>t.created<mc||(t.created===mc&&t.code<mine));
    for(const t of list){
      if(ONL.code!==mine||ONL.seats.filter(Boolean).length>1) break;
      const ok=await trySit(t.code,()=>{FB.F.updateDoc(FB.F.doc(FB.db,'tables',mine),{status:'closed'}).catch(()=>{}); onlineUnsub(); if(ONL.room){ONL.room.remove(); ONL.room=null;}});
      if(ok){toast('Found players. Moving you to their table…',2400); break;}
    }
  }catch(e){console.warn(e);}
  RND.merging=false;
}

