/* ---------- quitting ----------
   Leaving mid-game = a quit: an automatic 1-star and a timeout from Play Online.
   Losing connection is not a quit if you come back before the game ends (a bot covers your seat meanwhile).
   No penalty if your partner already left, or if the host's connection died and the table froze. */
function gameLive(){return !!(ONL.on&&!ONL.spec&&G&&!G.over&&(G.phase==='bid'||G.phase==='play'||G.phase==='between'||G.phase==='idle'));}
function stalled(){return !ONL.srv&&Date.now()-(ONL.lastEv||Date.now())>45e3;}
function partnerGone(){return partnersOn()&&ONL.gone.has((ONL.me+2)%4);}
function aloneNow(){return ![0,1,2,3].some(a=>a!==ONL.me&&ONL.seats[a]&&!ONL.gone.has(a));}
/* another real player has made a move (or loaded in) in the last 90 seconds */
function othersActive(){ const now=Date.now()+(ONL.skew||0);
  return [0,1,2,3].some(a=>a!==ONL.me&&ONL.seats[a]&&!ONL.gone.has(a)&&now-((ONL.heard||{})[a]||0)<90e3); }
function quitCounts(){return gameLive()&&!stalled()&&!partnerGone()&&!aloneNow()&&othersActive();}
function leaveGame(){
  if(!quitCounts()){ onlineLeave(true,false); openLobby(); return; }
  const t=quitTimeoutFor(Date.now(),1);
  const v=sheet(`<h2>Leave this game?</h2>
    <p class="lede">Leaving before the game ends counts as a <b>quit</b>. You get an automatic <b>1-star</b> rating and a <b>${fmtDur(t).replace(/ (minute|hour)s?$/,'-$1')}</b> timeout from Play Online. A bot takes your seat.</p>
    <ul class="notes"><li>Lost connection? That’s not a quit. Open the app again before the game ends and you get your seat back.</li><li>If your partner leaves first, you can go with no penalty.</li></ul>
    <button class="btn" id="qStay">Stay and finish</button><button class="btn ghost warn" id="qGo">Leave anyway</button>`,{mid:true});
  v.querySelector('#qStay').onclick=()=>v.remove();
  v.querySelector('#qGo').onclick=()=>{v.remove(); noteQuit(); onlineLeave(true,true); openLobby(); toast(`You left the game. Play Online opens again in ${fmtDur(t)}.`,3600);};
}
function noteQuit(){const q=(PROFILE.quits||[]).filter(t=>Date.now()-t<864e5); q.push(Date.now()); PROFILE.quits=q.slice(-10); saveProfile();}
const QUIT_STEPS=[5,15,60]; // minutes: 1st, 2nd, 3rd+ quit in 24 hours
/* quits before this moment came from tables stuck by an old version; they don't count */
const QUIT_AMNESTY=Date.UTC(2026,10,7,21,20);
const liveQuits=()=>(PROFILE.quits||[]).filter(t=>t>QUIT_AMNESTY);
function quitTimeoutFor(now,extra){
  const n=liveQuits().filter(t=>now-t<864e5).length+(extra||0);
  return n?QUIT_STEPS[Math.min(n,QUIT_STEPS.length)-1]*60e3:0;
}
function quitWait(r){
  const now=Date.now();
  (r&&r.qAt||[]).forEach(t=>{if(!(PROFILE.quits||[]).some(x=>Math.abs(x-t)<5*60e3)) PROFILE.quits=(PROFILE.quits||[]).concat(t);});
  const q=liveQuits().filter(t=>now-t<864e5).sort((a,b)=>a-b); if(!q.length) return 0;
  const dur=QUIT_STEPS[Math.min(q.length,QUIT_STEPS.length)-1]*60e3;
  return Math.max(0,q[q.length-1]+dur-now);
}
function fmtDur(ms){const m=Math.ceil(ms/60e3); return m>=60?`${Math.round(m/60)} hour${m>=120?'s':''}`:`${m} minute${m>1?'s':''}`;}
/* at game over, anyone still at the table files the 1-star for each quit (first write wins, so it only counts once) */
function quitRatings(){
  if(ONL.spec||!FB) return;
  const {F,db}=FB;
  for(let a=0;a<4;a++){ const s=ONL.seats[a]; if(!s||a===ONL.me||s.uid===FB.uid) continue;
    const mk=`${ONL.g}.q${a}`;
    const file=()=>F.setDoc(F.doc(db,'users',s.uid,'rates',`q_${ONL.code}_${ONL.g}`),{from:FB.uid,stars:1,at:F.serverTimestamp(),code:ONL.code,g:ONL.g,fs:ONL.me,ts:a}).then(()=>{delete RCACHE[s.uid];}).catch(()=>{});
    if(ONL.ev[mk]) file();
    else if(ONL.srv&&ONL.gone.has(a)&&ONL.goneG[a]===ONL.g&&!ONL.bye.has(a)) srvAsk(mk,0,true).then(ok=>{if(ok) file();});
    else if(ONL.host&&!ONL.srv&&ONL.gone.has(a)&&ONL.goneG[a]===ONL.g&&!ONL.bye.has(a)) post(mk,{s:a,drop:1}).then(ok=>{if(ok) file();}); /* dropped and never came back */
  }
}

/* ---------- host hand-off: if the host leaves, the next player runs the table ---------- */
function handHost(a){
  const s=ONL.seats[a]; if(!s||!FB) return Promise.resolve();
  /* grab everything now: the leave clears the table state right after this call */
  const {F,db}=FB, code=ONL.code, g=ONL.g, H=G?G.handNo:0, copies=[];
  if(G&&!ONL.srv&&(G.phase==='bid'||G.phase==='play')) for(let x=0;x<4;x++){ if(x===a) continue;
    const cards=(G.hands[toL(x)]||[]).filter(c=>c&&c.s!=='?'&&!G.played.has(c.id)).map(c=>c.id);
    if(cards.length) copies.push([x,cards]); }
  const b=F.writeBatch(db);
  copies.forEach(([x,cards])=>b.set(F.doc(db,'tables',code,'hands',`${g}-${H}-${x}-x`),{uid:s.uid,cards}));
  return b.commit().then(()=>F.updateDoc(F.doc(db,'tables',code),{host:s.uid,hs:a})).catch(e=>console.warn('handoff',e));
}
function takeHost(){
  ONL.host=true;
  if(ONL.srv){ toast('The host left. You can run it back when the game ends.',3000); return; }
  toast('The host left. Your phone runs the table now.',3200);
  const tok=ONL.tok, start=Date.now();
  const go=()=>{
    if(tok!==ONL.tok||!ONL.on) return;
    const key=a=>`${ONL.g}-${G.handNo}-${a}`, need=[0,1,2,3].filter(a=>a!==ONL.me&&(G.phase==='bid'||G.phase==='play'));
    if(need.some(a=>!ONL.myHands[key(a)])&&Date.now()-start<4000) return setTimeout(go,300);
    const byId=Object.fromEntries((G.deck||[]).map(c=>[c.id,c]));
    need.forEach(a=>{const c=ONL.myHands[key(a)]; if(c) G.hands[toL(a)]=sortHand(c.filter(id=>!G.played.has(id)).map(id=>byId[id]).filter(Boolean));});
    const w=ONL.wait&&ONL.wait.id;
    if(w){ const mb=w.match(/\.b(\d)$/); if(mb) drive('b',toL(+mb[1]),w); else if(/\.p\d+$/.test(w)) drive('p',G.turn,w); }
    if(ONL.watchDeal){ const f=ONL.watchDeal[1]; setTimeout(()=>{if(ONL.watchDeal&&ONL.watchDeal[1]===f){ONL.watchDeal=null; f();}},2500); }
  };
  go();
}

