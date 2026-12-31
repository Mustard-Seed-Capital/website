/* ---------- player ratings: 1 to 5 stars, average of the last 50 games you were rated in ---------- */
async function ratingOf(uid){
  const c=RCACHE[uid]; if(c&&(c.p||Date.now()-c.t<300e3)) return c.p||c;
  if(!FB) return null;
  const {F,db}=FB;
  const p=F.getDocs(F.query(F.collection(db,'users',uid,'rates'),F.orderBy('at','desc'),F.limit(50))).then(s=>{
    let sum=0,n=0,q=0; const qAt=[]; s.forEach(d=>{const x=d.data().stars; if(Number.isInteger(x)&&x>=1&&x<=5){sum+=x;n++;}
      if(d.id.startsWith('q_')){q++; const t=d.data().at; if(t&&t.toMillis) qAt.push(t.toMillis());}});
    return RCACHE[uid]={avg:n?sum/n:0,n,q,qAt,t:Date.now()};
  }).catch(e=>{console.warn(e); delete RCACHE[uid]; return null;});
  RCACHE[uid]={p}; return p;
}
function starRow(avg){const f=Math.round(avg*2)/2; return [1,2,3,4,5].map(i=>`<i class="${f>=i?'f':f>=i-.5?'h':''}">★</i>`).join('');}
function rtHtml(r,long){
  if(!r||r.p) return '';
  if(r.n<3) return `<span class="rt new">${long?'New player · not enough ratings yet':'New'}</span>`;
  return `<span class="rt">${long?starRow(r.avg)+' ':'★ '}${r.avg.toFixed(1)}${long?` <small>from ${r.n} recent rating${r.n>1?'s':''}${r.q?` · quit ${r.q} game${r.q>1?'s':''}`:''}</small>`:''}</span>`;
}
function rtTag(uid,long){
  if(!uid||!FB) return '';
  const c=RCACHE[uid]; if(c&&!c.p) return `<span class="rtslot">${rtHtml(c,long)}</span>`;
  ratingOf(uid).then(r=>{document.querySelectorAll(`.rtslot[data-u="${uid}"]`).forEach(el=>{el.innerHTML=rtHtml(r,el.dataset.l==='1');});});
  return `<span class="rtslot" data-u="${esc(uid)}" data-l="${long?1:0}"></span>`;
}
async function myRatingLine(el){
  if(!el) return;
  const pr=PROFILE.botRates||[], pavg=pr.length?pr.reduce((a,b)=>a+b,0)/pr.length:0;
  const practice=pr.length?`<span class="rt sub">Practice (bots) ${starRow(pavg)} ${pavg.toFixed(1)}</span>`:'';
  el.innerHTML=practice;
  if(!PROFILE.handle) return;
  if(!FB){ if(!await connect()) return; }
  const r=await ratingOf(FB.uid);
  el.innerHTML=`<span class="rt">Player rating ${r&&r.n>=3?`${starRow(r.avg)} ${r.avg.toFixed(1)} <small>last ${r.n} rating${r.n>1?'s':''}</small>`:'<small>New. Play online to get rated.</small>'}</span>${practice}`;
}
function rateBlock(v,nx){
  if(ONL.spec||!FB) return;
  const others=[0,1,2,3].filter(a=>a!==ONL.me&&ONL.seats[a]&&ONL.seats[a].uid!==FB.uid);
  if(!others.length) return;
  const picked={};
  const el=document.createElement('div'); el.className='ratebox';
  el.innerHTML=`<h4>Rate the table <small>optional · they’ll see their stars</small></h4>`+others.map(a=>{const s=ONL.seats[a], fr=friendsList().some(f=>f.uid===s.uid);
      return `<div class="rrow" data-a="${a}"><div class="mini">${avatarSVG(s.av)}</div><div class="rn"><b>${esc(s.name)}</b>${ONL.gone.has(a)?(ONL.ev[`${ONL.g}.q${a}`]&&!ONL.ev[`${ONL.g}.q${a}`].drop?'<em>quit</em>':ONL.bye.has(a)?'<em>left</em>':'<em>lost connection</em>'):(partnersOn()&&a%2===ONL.me%2?'<em>partner</em>':'')}</div>
        <div class="stars">${[1,2,3,4,5].map(k=>`<button data-k="${k}" aria-label="${k} star${k>1?'s':''}">★</button>`).join('')}</div>
        ${fr?'':`<button class="addf" data-a="${a}" aria-label="Add ${esc(s.name)} as a friend">＋</button>`}</div>`;}).join('')+
    `<button class="btn ghost sm" id="rateSend" disabled>Send ratings</button>`+
    `<h4 class="gotr">How they rated you</h4><div class="gotlist" id="gotR">${others.filter(a=>!ONL.gone.has(a)).map(a=>`<div class="grow" data-a="${a}"><b>${esc(ONL.seats[a].name)}</b><span class="gst">waiting…</span></div>`).join('')||'<small>Nobody else is still at the table.</small>'}</div>`;
  const top=v.querySelector('.sheet .lede'); if(top) top.after(el); else nx.before(el);
  watchMyRates(el);
  el.querySelectorAll('.rrow').forEach(r=>r.querySelectorAll('.stars button').forEach(b=>b.onclick=()=>{
    const a=+r.dataset.a, k=+b.dataset.k; picked[a]=k; audio(); snap(0.2,800+k*250);
    r.querySelectorAll('.stars button').forEach(x=>x.classList.toggle('on',+x.dataset.k<=k));
    el.querySelector('#rateSend').disabled=false;}));
  el.querySelectorAll('.addf').forEach(b=>b.onclick=()=>{addFriendSeat(ONL.seats[+b.dataset.a]); b.textContent='✓'; b.disabled=true;});
  const send=el.querySelector('#rateSend');
  send.onclick=async()=>{send.disabled=true; send.textContent='Sending…';
    const res=await Promise.all(Object.entries(picked).map(([a,k])=>sendRate(+a,k)));
    el.querySelectorAll('.stars button').forEach(b=>b.disabled=true);
    send.textContent=res.every(Boolean)?'Thanks. Ratings sent ✓':'Some ratings didn’t send';};
}
/* after a game: see the stars the other players gave you, as they come in */
let myRatesOff=null;
function watchMyRates(box){
  if(!FB||!ONL.code) return; if(myRatesOff){ try{myRatesOff();}catch(e){} myRatesOff=null; }
  const {F,db}=FB, code=ONL.code, g=ONL.g, seats=ONL.seats.slice(), seen=new Set();
  const q=F.query(F.collection(db,'users',FB.uid,'rates'),F.where('code','==',code),F.where('g','==',g));
  const off=F.onSnapshot(q,snap=>{
    snap.forEach(d=>{ if(d.id.startsWith('q_')||seen.has(d.id)) return; seen.add(d.id);
      const x=d.data(), a=x.fs, s=seats[a]; if(!s||!Number.isInteger(x.stars)) return;
      const row=box&&box.isConnected&&box.querySelector(`.grow[data-a="${a}"] .gst`);
      if(row){ row.innerHTML=starRow(x.stars); row.classList.add('in'); }
      else toast(`${s.name} rated you ${'★'.repeat(x.stars)}${'☆'.repeat(5-x.stars)}`,3200);
      delete RCACHE[FB.uid];
    });
  },e=>console.warn(e));
  myRatesOff=off; setTimeout(()=>{ if(myRatesOff===off){ off(); myRatesOff=null; } },5*60e3);
}
async function sendRate(a,k){
  const s=ONL.seats[a]; if(!s||!FB) return false; const {F,db}=FB;
  try{ await F.setDoc(F.doc(db,'users',s.uid,'rates',`${FB.uid}_${ONL.code}_${ONL.g}`),{from:FB.uid,stars:k,at:F.serverTimestamp(),code:ONL.code,g:ONL.g,fs:ONL.me,ts:a});
    delete RCACHE[s.uid]; return true; }
  catch(e){ console.warn(e); return false; }
}
/* practice games: the bots grade how you played (kept separate from your real player rating) */
function botGrade(won){
  const gr=G.gr||{ok:0,bad:0,pen:0}, h=(gr.ok+gr.bad)||1;
  let s=1+4*gr.ok/h-gr.pen*0.5+(won?0.5:0); s=Math.max(1,Math.min(5,Math.round(s)));
  const pr=PROFILE.botRates||[]; pr.push(s); PROFILE.botRates=pr.slice(-50);
  const by=partnersOn()?NAMES[2]:NAMES[oppSeat()];
  const why=s>=5?'Clean game. Bids made and no wasted books.':s>=4?'Solid. Just a slip or two.':s>=3?'Some sets cost you. Tighten up those bids.':'Rough one. Count your sure books before you bid.';
  return `<div class="grade"><div><b>${esc(String(by).replace(' 🤖',''))}</b> rated your play</div><div class="gstars">${starRow(s)}</div><small>${why} Practice stars stay private. Real players rate you online.</small></div>`;
}

/* boot */
setTimeout(()=>{
  if(/[?&#]fresh/.test(location.href)) return;
  if(PREVIEW) return; /* no online server in the preview, so don't ask for a username here */
  if(needsName()){ if(PROFILE.skipOnb!==todayKey()) connect(true).then(ok=>{ if(ok&&needsName()&&!document.querySelector('.veil')) onboard(); }); }
  else startSocial();
},400);
