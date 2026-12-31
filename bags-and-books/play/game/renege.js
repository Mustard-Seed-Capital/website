/* ---------- calling a renege ---------- */
function renegeSheet(){
  if(!G||!realOn()||G.phase!=='play'){ toast('You can call a renege while the hand is being played.'); return; }
  if(ONL.on&&ONL.spec){ toast('Spectators can’t call reneges.'); return; }
  if(G.renCalls>=2){ toast('That’s 2 calls this hand. Watch close next hand.'); return; }
  const done=G.tricks.reduce((a,b)=>a+b,0)+(G.trick.length?1:0);
  if(!done){ toast('Nobody’s played yet.'); return; }
  const who=[1,2,3].filter(q=>!partnersOn()||!isPartner(q));
  let tp=who[0], tb=done, tu=null;
  const v=sheet(`<div id="renS"></div>`,{mid:true});
  const draw=()=>{
    v.querySelector('#renS').innerHTML=`<h2>🚩 Call a renege</h2>
      <p class="lede">Name who did it, which book, and the suit they didn’t follow.<br><b>Right:</b> their team loses 100 and their books this hand. <b>Wrong:</b> your team loses 50.</p>
      <h4>Who</h4><div class="seg tseg">${who.map(q=>`<label><input type="radio" name="rp" value="${q}" ${q===tp?'checked':''}><span>${esc(String(NAMES[q]).replace(' 🤖',''))}</span></label>`).join('')}</div>
      <h4>Book</h4><div class="pk rbk">${Array.from({length:done},(_,i)=>i+1).map(b=>`<button data-b="${b}" class="${b===tb?'on':''}">${b}</button>`).join('')}</div>
      <h4>Suit they didn’t follow</h4><div class="pk rsu">${['H','C','D','S'].map(u=>`<button data-u="${u}" class="${u===tu?'on':''}">${SUIT_I[u]} ${SUIT_N[u]}</button>`).join('')}</div>
      <button class="btn" id="rGo" ${tu?'':'disabled'}>Call it</button>`;
    v.querySelectorAll('input[name="rp"]').forEach(i=>i.onchange=()=>{tp=+i.value;draw();});
    v.querySelectorAll('.rbk button').forEach(b=>b.onclick=()=>{tb=+b.dataset.b;draw();});
    v.querySelectorAll('.rsu button').forEach(b=>b.onclick=()=>{tu=b.dataset.u;draw();});
    v.querySelector('#rGo').onclick=async()=>{ const go=v.querySelector('#rGo'); go.disabled=true; go.textContent='Checking…';
      G.renCalls++; say(0,`Renege! ${String(NAMES[tp]).replace(' 🤖','')}, book ${tb}, ${SUIT_N[tu]}.`,2600);
      if(ONL.on){ const r=await srvCall(toA(tp),tb,tu); v.remove(); if(!r.ok&&r.err) toast(r.err==='late'?'Too late, that hand is over.':'Couldn’t send the call. Try again.',2600); return; }
      v.remove(); renResolve(0,tp,tb,tu);
    };
  };
  draw();
}
/* offline: check the call against what really happened */
function renResolve(caller,tp,b,u){
  const hit=(G.ren||[]).find(r=>r.p===tp&&r.b===b&&r.u===u&&!r.called);
  renShow(caller,tp,b,u,!!hit,G.handNo,false); if(hit) hit.called=true;
}
/* show a call's result and book the penalty (same on every phone) */
function renShow(caller,tp,b,u,ok,H,quiet){
  const R=renOf(H); if(ok) R.ok.push(teamOf(tp)); else R.bad.push(teamOf(caller));
  if(quiet||FF) return;
  const nm=q=>String(NAMES[q]).replace(' 🤖','');
  if(ok){ fireFx('RENEGE!'); later(()=>say(tp,pick(['Man… you caught that 😩','Okay okay, I renegged.','Y’all really counting cards huh 😤'])),900);
    toast(`Renege caught! ${nm(tp)} didn’t follow ${SUIT_N[u]} on book ${b}. −100 and their books.`,3400); chime(teamOf(tp)!==0); }
  else { later(()=>say(tp,pick(['Wrong! Pay up 😂','I followed suit. Check again 👀','False alarm. That’s −50 for y’all.'])),900);
    toast(`Wrong call. ${nm(caller)}’s team loses 50.`,3000); chime(teamOf(caller)!==0); }
  renderSeats();
}
/* offline bots call a renege once it's provable from the cards on the table */
function botCallLater(ev){
  const real=(G.ren||[]).find(r=>r.p===ev.p&&r.b===ev.b&&r.u===ev.u&&!r.called); if(!real) return;
  const callers=[1,2,3].filter(q=>q!==ev.p&&teamOf(q)!==teamOf(ev.p)); if(!callers.length||Math.random()>0.75) return;
  const c=pick(callers), H=G.handNo;
  later(()=>{ if(!G||G.handNo!==H||real.called) return; say(c,`Hold up. RENEGE! ${String(NAMES[ev.p]).replace(' 🤖','')} on book ${ev.b}. You were out of ${SUIT_N[ev.u]}?`,2800);
    later(()=>{ if(G&&G.handNo===H&&!real.called){ real.called=true; renShow(c,ev.p,ev.b,ev.u,true,H,false);} },1200); },1400+Math.random()*1200);
}
/* end of hand: anyone who got away with it says so (no penalty) */
function renConfess(list){
  if(FF) return; let d=600;
  list.forEach(r=>{ later(()=>say(r.p,`I renegged 😏 Didn’t follow ${SUIT_N[r.u]} on book ${r.b}. Nobody caught it.`,3400),d); d+=1600; });
}
async function srvCall(t,b,u){
  try{ const tk=await FB.auth.currentUser.getIdToken();
    return await fetch(SRV_URL,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tk},body:JSON.stringify({code:ONL.code,id:`${ONL.g}.${G.handNo}.rc`,call:{t,b,u}})}).then(r=>r.json()); }
  catch(e){ return {err:'offline'}; }
}
const SEASON_LINES={harvest:["Who brought the mac & cheese? 🦃","Thankful for these books 🙏","Pass the sweet potato pie 🥧","Y'all getting carved like a turkey 🦃"],
  holiday:["All I want is books 🎄","Ho ho ho, you're set 🎅","Unwrap that bid 🎁"],newyear:["New year, same set 😂","Resolution: more books 🎆"],
  valentine:["Partner, you complete me 💘","Roses are red, you got set 🌹"],juneteenth:["Freedom and books ✊🏾"],july4:["Fireworks on this hand 🎆","Cookout rules apply 🌭"],halloween:["Boo! You got set 👻","Scary bid 🎃"]};
const seasonLines=()=>{const st=seasonTheme(); return st?(SEASON_LINES[st.id]||[]):[];};
const QUICK_REAL=["Count your cards before you call it 👀","Y'all can't count","I'm watching every card","Renege? Prove it.","Scared money don't make money","This ain't the kids' table","Pay attention or pay up","That book is ours"];
function coachHint(){
  if(realOn()){toast('Real Spades: no coach. You’re on your own.',2600);return;}
  if(ONL.on){toast('Coach is off at online tables so every game stays fair.',2800);return;}
  if(!G||G.phase==='bid'){ if(G&&G.phase==='bid'&&G.turn===0) toast(`Coach counts about ${suggestBid(0)===0?'Nil':suggestBid(0)} for this hand.`,2600); else toast('Coach helps on your turn.'); return;}
  if(G.phase!=='play'||G.turn!==0||busy){toast('Coach helps on your turn.');return;}
  const c=botChoose(0), led=G.trick.length?G.trick[0].c.s:null, nm=(c.joker?(c.joker==='big'?'Big Joker':'Little Joker'):rankLabel(c)+SYM[c.s]);
  const L=legal(0), low=L.every(x=>power(x)>=power(c));
  let why='best play here';
  if(G.bids[0]===0&&!G.tricks[0]) why='keeps your nil safe';
  else if(led&&c.s==='S'&&led!=='S') why='cut it with a spade';
  else if(isBoss(c,0)&&!(G.trick.length&&curWin().p===2)) why='this one should win the book';
  else if(G.trick.length&&partnersOn()&&curWin().p===2) why='your partner has it, throw low';
  else if(low) why='throw off your lowest card';
  sel=c.id; renderHand(); cardSwish(0.3,0,0.05);
  toast(`💡 Coach: play the ${nm}, ${why}. Tap it to play.`,3400); track&&track('coach');
}
[1,2,3].forEach(p=>{const b=document.createElement('button'); b.className='gift'; b.textContent='🎁'; b.setAttribute('aria-label','Throw something at this player');
  b.onclick=e=>{e.stopPropagation(); giftSheet(p);}; document.querySelector(`#seat${p} .av`).appendChild(b);}); $('#bTrack').onclick=trackerSheet; $('#bChat').onclick=chatSheet; $('#bMenu').onclick=menuSheet;
function relayout(){
  renderHand(); sizeTable();
  trickEls.forEach(d=>{if(d.style.opacity==='0')return; d.style.transition='none'; place(d,slotPt(+d.dataset.p),+d.dataset.rot,1);});
}
let rlT; addEventListener('resize',()=>{relayout();clearTimeout(rlT);rlT=setTimeout(relayout,300);});

/* boot: show a dealt table behind the start screen */
try{const s=JSON.parse(localStorage.getItem('bb-opts')||'null'); if(s) opts=Object.assign(opts,s);}catch(e){}
G=newGameState(); dealHand(); G.phase='idle';
renderSeats(); renderHand(); sizeTable();
