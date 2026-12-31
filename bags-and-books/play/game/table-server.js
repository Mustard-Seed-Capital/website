/* ---- table server (Cloud Function): deals, plays bots, covers timeouts; nobody's phone holds other players' cards ---- */
const SRV_URL='https://us-central1-bags-and-books.cloudfunctions.net/table';
const GRACE=2500; /* the server gives a real player this much extra before it moves for them */
/* every table event comes through here, from the live listener or from a direct check */
function pollHand(key,tok){
  if(ONL.spec||ONL.me<0) return; const code=ONL.code, t0=Date.now();
  const tick=async()=>{ if(tok!==ONL.tok||ONL.code!==code||ONL.myHands[key]||Date.now()-t0>60e3) return;
    try{ const {F,db}=FB, d=await F.getDoc(F.doc(db,'tables',code,'hands',key)); if(d.exists()&&tok===ONL.tok){ ONL.myHands[key]=d.data().cards; if(ONL.handWait) ONL.handWait(); return; } }catch(e){}
    setTimeout(tick,1800); };
  setTimeout(tick,2500);
}
function evIn(id,x){ const have=ONL.ev[id];
  if(have){ if(have.local) confirmMine(id,x); return; }
  ONL.ev[id]=x; onEv(id,x); }
/* if the live connection stalls, ask the database directly for the move we're waiting on */
function pollEv(id){
  if(!FB||!ONL.code) return; const tok=ONL.tok, code=ONL.code, t0=Date.now();
  const tick=async()=>{
    if(tok!==ONL.tok||ONL.code!==code||(ONL.ev[id]&&!ONL.ev[id].local)||Date.now()-t0>90e3) return;
    try{ const {F,db}=FB, d=await F.getDoc(F.doc(db,'tables',code,'ev',id));
      if(d.exists()&&tok===ONL.tok&&ONL.code===code){ LAG.saves=(LAG.saves||0)+1; evIn(id,d.data({serverTimestamps:'estimate'})); return; } }catch(e){}
    setTimeout(tick,1800);
  };
  setTimeout(tick,2500);
}
/* my move hasn't reached the database after a few seconds: hand it to the table server directly */
function relayMine(id,d){
  const tok=ONL.tok, code=ONL.code;
  setTimeout(async()=>{
    if(tok!==ONL.tok||!ONL.srv||!(ONL.ev[id]&&ONL.ev[id].local)) return;
    try{ const t=await FB.auth.currentUser.getIdToken(); LAG.relays=(LAG.relays||0)+1;
      await fetch(SRV_URL,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify({code,id,mv:d})}); }catch(e){}
    pollEv(id);
  },3000);
}
/* my own bid or card shows the moment I tap it; the server's copy confirms it a beat later */
function mineNow(id,d){ const loc=Object.assign({by:FB.uid,local:true},d); ONL.ev[id]=loc; onEv(id,loc); }
function confirmMine(id,x){
  const h=ONL.ev[id], same=x.s===h.s&&x.c===h.c&&x.v===h.v;
  ONL.ev[id]=x; evClock(id,x);
  const t0=ONL.sentAt&&ONL.sentAt[id]; if(t0&&!FF){ LAG.up.push(Date.now()-t0); LAG.me=med(LAG.up.slice(-6)); renderSeats(); }
  if(!same){ toast('Time ran out, so the table moved for you.',2600); resync(); }
}
/* something went wrong between this phone and the table: rebuild the table from the server */
let resyncing=false;
function resync(){
  if(resyncing||!ONL.on||!ONL.code) return; resyncing=true; const c=ONL.code;
  onlineUnsub(); ONL.tok++; clearTimers(); stopClock(); clearTrick(true); ONL.on=false; ONL.code=null; ONL.wait=null; ONL.watch=null; ONL.handWait=null;
  rejoinTable(c).finally(()=>{resyncing=false;});
}
/* after my move, nudge the server so the bots after me go right away */
function srvNext(){
  if(!ONL.srv||!ONL.code||!FB) return; const code=ONL.code;
  FB.auth.currentUser.getIdToken().then(t=>fetch(SRV_URL,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify({code,id:'next'})})).catch(()=>{});
}
