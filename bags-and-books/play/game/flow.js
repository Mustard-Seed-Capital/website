/* ---------- flow ---------- */
function newGame(extra){
  if(ONL.on) return onlineNewGame();
  clearTimers(); stopClock(); clearTrick(true);
  G=newGameState(); Object.assign(G,{stake:0,tour:0,blindOK:false},extra||{}); sel=null; busy=false;
  setOpps(G.tour?G.tour-1:0);
  if(opts.blind&&opts.nil){ G.hands=[[],[],[],[]]; renderSeats(); renderHand(); later(()=>gameVote(startHand),reduce?50:500); }
  else startHand();
}
function startHand(){
  if(ONL.on&&!ONL.dealt) return onlineDeal();
  if(!ONL.on) dealHand(); ONL.dealt=false; sel=null; busy=false; clearTrick(true); G.recap=[]; clearTrackers();
  G.phase='bid'; G.turn=(G.dealer+1)%4;
  G.hideHand=ONL.spec||blindEligible(0);
  renderSeats(); const sh=reduce||FF?0:1500; if(sh) shuffleFx(G.dealer); renderHand(true,reduce?0:sh+300); riffle(0); if(sh) setTimeout(()=>riffle(0),700); if(!reduce&&!FF) G.hands[0].forEach((_,i)=>dealFwip(sh/1000+0.3+i*0.07)); status(`${G.dealer===0?'You’re':NAMES[G.dealer]+' is'} shuffling…`);
  later(()=>status('Bidding'),sh);
  later(()=>preBid(nextBid), reduce?100:sh+1900);
}
const teamBidding=()=>opts.teamBid&&partnersOn();
function teamSuggest(t){const ms=members(t).filter(p=>G.bids[p]===null); return Math.max(1,ms.reduce((a,p)=>a+Math.max(1,suggestBid(p)),0));}
function setTeamBid(t,v){
  G.teamBid=G.teamBid||[null,null]; G.teamBid[t]=v;
  const ms=members(t).filter(p=>G.bids[p]===null);
  if(ms.length===1) G.bids[ms[0]]=v; else {const hi=Math.ceil(v/2); G.bids[ms[0]]=hi; G.bids[ms[1]]=(v-hi)||0.5;}
}
const teamOrder=()=>[1,3,2,0].map(k=>(G.dealer+k)%4);
const teamSum=t=>members(t).reduce((a,q)=>a+(G.bids[q]||0),0);
function teamCall(p){ /* once both partners have called, say the combined number */
  const m=partnerOf(p); if(G.bids[m]===null) return;
  const sum=teamSum(teamOf(p)); later(()=>say(p, sum?`That’s ${sum} for us.`:'Double nil, let’s go.',1800), 700);
}
function nextTeamBid(){
  const p=teamOrder().find(q=>G.bids[q]===null);
  if(p===undefined) return later(startPlay, 900);
  G.turn=p; renderSeats();
  if(ONL.on) return onlineBidTurn(p);
  if(p===0){showBid(); userClock(); return;}
  status(NAMES[p]+' is calling books…'); startClock(p);
  later(()=>{
    stopClock(); const b=suggestBid(p); G.bids[p]=b; say(p, b===0?'Nil.':`I got ${b}.`, 1600); snap(0.25,1500);
    if(b===0&&isPartner(p)) later(()=>say(oppSeat(),pick(LINES.nilBid)),900);
    teamCall(p); renderSeats(); later(nextTeamBid, reduce?50:(G.bids[partnerOf(p)]!==null?1500:700));
  }, reduce?80:800+Math.random()*400);
}
function nextBid(){
  if(teamBidding()) return nextTeamBid();
  if(G.bids.every(b=>b!==null)) return startPlay();
  if(G.bids[G.turn]!==null){G.turn=(G.turn+1)%4; return nextBid();}
  renderSeats();
  const p=G.turn;
  if(ONL.on) return onlineBidTurn(p);
  if(p===0){showBid();userClock();return;}
  status(NAMES[p]+' is bidding…'); startClock(p);
  later(()=>{
    stopClock();
    const b=suggestBid(p); G.bids[p]=b; say(p, b===0?'Nil.':`I got ${b}.`, 1800); snap(0.25,1500);
    if(b===0 && isPartner(p)) later(()=>say(oppSeat(),pick(LINES.nilBid)),900);
    G.turn=(p+1)%4; renderSeats(); later(nextBid,reduce?50:650);
  }, reduce?80:700+Math.random()*400);
}
function showBid(){
  status('');
  const panel=$('#bidPanel'), grid=$('#bidGrid'), pb=G.bids[2];
  $('#bidSub').textContent = !partnersOn()? `Every player bids for themself. ${[1,2,3].filter(q=>G.bids[q]!==null).map(q=>NAMES[q]+' '+bidTxt(q)).join(', ')||'You bid first.'}` : (pb===null? 'You bid before your partner.' : `${NAMES[2]} bid ${pb===0?'Nil':pb}.`);
  if(teamBidding()){ const pb2=G.bids[2], ob=[1,3].filter(q=>G.bids[q]!==null);
    $('#bidSub').textContent=(pb2===null?`Team bidding: call your books first, then ${NAMES[2]} calls theirs. Your numbers add up.`:`${NAMES[2]} called ${bidTxt(2)}. Add your books to it.`)
      +(ob.length===2?` They have ${teamSum(1)} together.`:' They bid after you.'); }
  const sug=suggestBid(0);
  grid.innerHTML='';
  const mk=(v,lab,cls)=>{const b=document.createElement('button');b.textContent=lab;if(cls)b.className=cls;if(v===sug)b.classList.add('sug');
    b.onclick=()=>submitBid(v);
    if(v===0&&(!opts.nil||G.bids[2]===0)) b.disabled=true; grid.appendChild(b);};
  mk(0,'NIL','nil'); for(let i=1;i<=13;i++) mk(i,String(i));
  $('#coach').innerHTML=`Coach counts about <b>${sug===0?'Nil':sug}</b> for this hand.`;
  panel.hidden=false;
}
/* ---------- blind nil: the table votes once per game; then anyone can go blind any hand ---------- */
const VOTE_LINES={
  yes:["Let’s get spicy 🌶️","Allow it. I like danger","Run it. Blind nil on","Bet. Let’s see who’s brave"],
  no:["Nah, play your cards","Absolutely not 😂","No blind nil at my table","Earn your books like everybody else"],
  go:["Going blind 🙈","Didn’t even look. Blind nil","Blind nil. Watch this 😎"]
};
function gameVote(done){
  const vp=$('#votePanel'), voters=[0,1,2,3], votes={};
  const mini=q=>`<div class="mini">${q===0?avatarSVG(PROFILE.av):$('#pic'+q).innerHTML}</div>`;
  $('#vpTitle').textContent='Blind nil this game?';
  $('#vpSub').innerHTML='If the table allows it, anyone can go <b>blind nil</b> at the start of any hand, before looking: <b>+200</b> or <b>−200</b>. Needs 3 of 4 votes.';
  const draw=()=>{$('#vpVotes').innerHTML=voters.map(q=>`<div class="vp-v ${votes[q]===true?'yes':votes[q]===false?'no':''}" data-q="${q}">${mini(q)}<b>${q===0?'You':esc(NAMES[q])}</b><span>${votes[q]===true?'ALLOW':votes[q]===false?'DENY':'…'}</span></div>`).join('');};
  draw(); vp.hidden=false; status('');
  $('#vpAct').innerHTML='<button class="go" id="vpYes">Allow 🌶️</button><button class="deny" id="vpNo">Deny</button>';
  const reveal=i=>{
    if(i>3) return finish();
    later(()=>{const y=Math.random()<0.6; votes[i]=y; draw();
      const el=document.querySelector(`.vp-v[data-q="${i}"]`); if(el) el.classList.add('pop');
      say(i,pick(y?VOTE_LINES.yes:VOTE_LINES.no),2200); snap(0.35,y?2400:900); reveal(i+1);},reduce?60:850);
  };
  const finish=()=>{
    const yes=voters.filter(q=>votes[q]).length, ok=yes>=3; G.blindOK=ok;
    $('#vpAct').innerHTML=`<div class="vp-res ${ok?'ok':'no'}" style="flex:1">${ok?`Blind nil is ON · ${yes}–${4-yes} 🔥`:`No blind nil · ${yes}–${4-yes}`}</div>`;
    chime(ok);
    later(()=>{vp.hidden=true; toast(ok?'Blind nil is on this game. Anyone can call it before looking.':'No blind nil this game.',2600); done();},reduce?200:1700);
  };
  const cast=y=>{stopClock();status('');votes[0]=y;draw();$('#vpAct').innerHTML='';say(0,pick(y?VOTE_LINES.yes:VOTE_LINES.no),1800);reveal(1);};
  $('#vpYes').onclick=()=>{audio();cast(true);}; $('#vpNo').onclick=()=>{audio();cast(false);};
  startClock(0,()=>cast(false),'Your vote');
}
function preBid(done){
  const bots=()=>{ // at most one bot goes blind a hand; more likely when its side is behind
    if(G.blindOK&&(!ONL.on||ONL.host)){
      const c=[1,2,3].filter(q=>G.bids[q]===null&&!(partnerOf(q)>=0&&G.blind[partnerOf(q)])&&(!ONL.on||oBot(toA(q))));
      const q=c.find(x=>Math.random()<(behindBy(x)>=150?0.3:behindBy(x)>=60?0.12:0.04));
      if(q&&ONL.on){post(evId('b'+toA(q)),{s:toA(q),v:0,blind:true});later(done,reduce?100:1200);return;}
      if(q){G.bids[q]=0;G.blind[q]=true;renderSeats();say(q,pick(VOTE_LINES.go),2200);snap(0.3,1400);
        if(!isPartner(q)) later(()=>say(partnersOn()?2:oppSeat(),pick(['Bet. We coming for that 😈','Bold. We’ll see 😂'])),900);
        later(done,reduce?100:1200);return;}
    }
    done();
  };
  if(G.hideHand&&!FF&&!ONL.spec) blindOffer(bots); else { if(!ONL.spec&&G.hideHand){G.hideHand=false;renderHand();} bots(); }
}
function blindOffer(cb){
  const vp=$('#votePanel'), d=behindBy(0);
  $('#vpTitle').textContent='Go blind nil?';
  $('#vpSub').innerHTML=`Decide <b>before you look</b>. Take zero books for <b>+200</b>; take one and it’s <b>−200</b>.${d>=100?` You’re down ${d}, so this could swing it.`:''}`;
  $('#vpVotes').innerHTML='';
  $('#vpAct').innerHTML='<button class="go" id="vpGo">Go blind 🙈</button><button id="vpLook">Show my cards</button>';
  vp.hidden=false; status('');
  const reveal=()=>{stopClock();status('');vp.hidden=true;G.hideHand=false;renderHand(true);G.hands[0].forEach((_,i)=>dealFwip(i*0.07));renderSeats();cb();};
  $('#vpLook').onclick=()=>{stopClock();reveal();};
  $('#vpGo').onclick=()=>{stopClock();audio();
    if(ONL.on){post(evId('b'+ONL.me),{s:ONL.me,v:0,blind:true});toast('Blind nil is on. Take zero books.',2400);reveal();return;}
    G.bids[0]=0;G.blind[0]=true;say(0,pick(VOTE_LINES.go),2000);
    if(partnersOn()) later(()=>say(2,pick(['I got you, partner 🔥','Ice cold. Let’s go'])),700);
    toast('Blind nil is on. Take zero books.',2400); reveal();};
  startClock(0,()=>reveal(),'Blind nil?',6000);
}
function submitBid(v){
  if(!G||G.phase!=='bid'||G.turn!==0) return;
  if(G.bids[0]!==null) return;
  if(ONL.on) return onlineBid(v);
  if(teamBidding()){ stopClock(); $('#bidPanel').hidden=true; G.bids[0]=v; say(0,v===0?'Nil.':`I got ${v}.`,1600); snap(0.3,1500);
    if(v===0) later(()=>say(oppSeat(),pick(LINES.nilBid)),800);
    teamCall(0); renderSeats(); later(nextTeamBid, G.bids[2]!==null?1500:600); return; }
  stopClock(); $('#bidPanel').hidden=true;
  G.bids[0]=v; say(0,v===0?'Nil.':`I got ${v}.`,1600); snap(0.3,1500);
  if(v===0) later(()=>say(oppSeat(),pick(LINES.nilBid)),800);
  G.turn=1; renderSeats(); later(nextBid,500);
}
function startPlay(){
  G.phase='play'; G.leader=(G.dealer+1)%4; G.turn=G.leader; G.trick=[]; busy=true; // nextTurn hands control over
  renderSeats(); later(nextTurn,500);
}
function nextTurn(){
  renderSeats();
  if(ONL.on) return onlineTurn();
  if(G.turn===0){busy=false; status(G.trick.length?'Your play':'Your lead'); renderHand(); userClock(); return;}
  status(''); renderHand();
  const p=G.turn; startClock(p);
  later(()=>playCard(p,botChoose(p)), reduce?80:620+Math.random()*380);
}
function tapCard(c){
  if(!G||G.phase!=='play'||G.turn!==0||busy){ if(G&&G.phase==='bid') toast('Bid first, then play.'); return; }
  const ok=realOn()?(G.trick.length||legal(0).some(x=>x.id===c.id)):legal(0).some(x=>x.id===c.id);
  if(!ok){
    if(G.trick.length) toast(`You have to follow ${({S:'spades',H:'hearts',C:'clubs',D:'diamonds'})[G.trick[0].c.s]}.`);
    else toast("Spades aren't broken yet. Lead another suit.");
    return;
  }
  if(sel!==c.id){sel=c.id;cardSwish(0.35,0,0.05);renderHand();return;}
  sel=null; playMine(c);
}
function playCard(p,c){
  busy=true; stopClock();
  const ev=renTrack(p,c); if(ev&&!ONL.on) botCallLater(ev);
  let from;
  if(p===0){const el=handEl.querySelector(`[data-id="${c.id}"]`); from=el?rel(el):{x:stage.clientWidth/2,y:stage.clientHeight};}
  else from=seatPt(p);
  const h=G.hands[p], hi=h.findIndex(x=>x.id===c.id); h.splice(hi>=0?hi:h.length-1,1);
  const ledBefore=G.trick.length?G.trick[0].c.s:null;
  const breaking=c.s==='S'&&!G.broken;
  G.trick.push({p,c}); G.played.add(c.id); if(c.s==='S') G.broken=true;
  if(breaking){ later(()=>spadesBroken(p),FLY); if(G.recap) G.recap.push(`${nmOf(p)} broke spades on book ${G.tricks.reduce((a,b)=>a+b,0)+1}`); }
  if(p===0) renderHand();
  // fly card
  const d=cardEl(c); d.classList.add('tc'); d.style.zIndex=10+G.trick.length; stage.appendChild(d);
  const rot=(Math.random()*14-7);
  d.dataset.p=p; d.dataset.rot=rot;
  place(d,from,p===0?0:rot*2,p===0?1.1:0.55);
  d.getBoundingClientRect();
  requestAnimationFrame(()=>{d.style.transition=`transform ${FLY}ms cubic-bezier(.18,.85,.25,1)`;place(d,slotPt(p),rot,1);});
  trickEls.push(d);
  cardThrow(FLY*0.85);
  renderSeats();
  if(c.s==='S'&&ledBefore&&ledBefore!=='S'&&p!==0&&Math.random()<0.55){
    later(()=>say(p,pick(isPartner(p)?LINES.partCut:LINES.oppCut)),FLY);
  }
  if(G.trick.length===4){ later(resolveTrick, FLY+(reduce?150:850)); }
  else { G.turn=(p+1)%4; later(nextTurn, FLY*0.6); }
}
function resolveTrick(){
  const cwin=curWin(), w=cwin.p; G.tricks[w]++; G.lastTrick=G.trick.map(t=>({p:t.p,c:t.c}));
  if(G.recap&&cwin.led!=='S'&&G.trick[cwin.i].c.s==='S'&&G.trick[0].p!==w){const L=G.trick[0].c; G.recap.push(`${nmOf(w)} cut ${nmOf(G.trick[0].p)==='You'?'your':nmOf(G.trick[0].p)+'’s'} ${rankLabel(L)}${SYM[L.s]||''} lead`);}
  if(w===0&&cwin.led!=='S'&&G.trick[cwin.i].c.s==='S') track('cut');
  if(G.blind[w]&&G.tricks[w]===1){
    toast(w===0?'Your blind nil got busted':`${NAMES[w]}'s blind nil got busted`,2600); chime(w===0||isPartner(w)?false:true);
    const mock=[0,1,2,3].filter(q=>q!==w&&q!==partnerOf(w)&&q!==0); if(mock.length) later(()=>say(pick(mock),pick(['BUSTED! 😂','Blind nil? More like blind FAIL 😂','Told y’all. Pay up.'])),300);
  }
  const to=seatPt(w);
  trickEls.forEach(d=>{d.style.transition=`transform ${reduce?60:420}ms ease-in, opacity ${reduce?60:420}ms ease-in`;place(d,to,0,0.35);d.style.opacity='0';});
  const old=trickEls; trickEls=[]; later(()=>old.forEach(d=>d.remove()),reduce?80:460);
  gather();
  // banter
  const r=Math.random();
  if(isPartner(w)&&r<0.22) say(2,pick(LINES.partWin));
  else if(w!==0&&!isPartner(w)&&r<0.22) say(w,pick(LINES.oppWin));
  else if(w===0&&r<0.14) say(oppSeat(),pick(LINES.oppLose));
  G.trick=[]; G.leader=w; G.turn=w; renderSeats();
  if(G.hands.every(h=>h.length===0)) later(endHand,reduce?100:700);
  else later(nextTurn,reduce?80:520);
}
const nmOf=p=>p===0?'You':String(NAMES[p]).replace(' 🤖','');
function shuffleFx(dealer){
  const S=seatPt(dealer), C=visFelt(), at={x:S.x+(C.x-S.x)*0.42, y:S.y+(C.y-S.y)*0.42};
  const w=Math.max(34,Math.min(52,(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tcw'))||52)*0.8));
  const box=document.createElement('div'); box.className='deckfx'; box.style.cssText=`left:${at.x}px;top:${at.y}px;--cw:${w}px`; stage.appendChild(box);
  const n=10, cards=[];
  for(let i=0;i<n;i++){const c=document.createElement('div'); c.className='card back'; c.style.cssText=`left:${-w/2}px;top:${-w*0.7-i*0.6}px;z-index:${i}`; box.appendChild(c); cards.push(c);}
  const half=(i)=>i%2?1:-1;
  /* two riffles: split into halves, then the halves snap back together */
  cards.forEach((c,i)=>c.animate([
    {transform:'translate(0,0) rotate(0)'},
    {transform:`translate(${half(i)*w*0.62}px,${-2}px) rotate(${half(i)*-8}deg)`,offset:0.22},
    {transform:`translate(0,${-i*0.3}px) rotate(0)`,offset:0.42},
    {transform:`translate(${half(i)*w*0.62}px,${-2}px) rotate(${half(i)*-8}deg)`,offset:0.62},
    {transform:'translate(0,0) rotate(0)',offset:0.82},
    {transform:'translate(0,0) rotate(0)'}],{duration:1100,easing:'ease-in-out',delay:i*12}));
  /* then the deal: cards fly to each seat around the table */
  setTimeout(()=>{
    for(let k=0;k<8;k++){const p=(dealer+1+k)%4, T=seatPt(p), c=cards[n-1-k]; if(!c) break;
      c.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${T.x-at.x}px,${T.y-at.y+w*0.7}px) scale(.6) rotate(${180+k*30}deg)`,opacity:0}],{duration:360,delay:k*70,easing:'ease-in',fill:'forwards'});}
    setTimeout(()=>box.animate([{opacity:1},{opacity:0}],{duration:250,fill:'forwards'}),600);
    setTimeout(()=>box.remove(),900);
  },1150);
}
function clearTrick(now){trickEls.forEach(d=>d.remove());trickEls=[];}

function endHand(){
  stopClock(); G.phase='between'; status('');
  if(realOn()&&!ONL.on) renConfess((G.ren||[]).filter(r=>!r.called));
  const noCredit=ONL.on&&(ONL.spec||onlCredited()), keepP=noCredit?JSON.stringify(PROFILE):null;
  const P=partnersOn(), n=teamCount(), R=[];
  for(let t=0;t<n;t++) R.push(scoreTeam(t));
  R.forEach((x,t)=>{G.scores[t]+=x.pts;G.bags[t]=x.bags;});
  renderSeats();
  const me=R[0], opps=R.slice(1), setThem=opps.some(x=>x.set), wonHand=me.pts>Math.max(...opps.map(x=>x.pts));
  {const gr=G.gr||(G.gr={ok:0,bad:0,pen:0}); if(me.set||(G.bids[0]===0&&G.tricks[0]>0)) gr.bad++; else gr.ok++; if(me.penalty) gr.pen++;}
  if(P){
    if(R[1].set){say(2,pick(LINES.partSet));later(()=>say(oppSeat(),pick(LINES.oppGotSet)),900);chime(true);}
    else if(R[0].set){say(oppSeat(),pick(LINES.oppSet));later(()=>say(2,pick(LINES.partGotSet)),900);chime(false);}
    else chime(wonHand);
  } else {
    if(me.set){say(oppSeat(),pick(LINES.oppSet));chime(false);}
    else if(setThem){say([1,2,3].find(q=>R[q].set),pick(LINES.oppGotSet));chime(true);}
    else chime(wonHand);
  }
  const tgt=opts.target, go=gameOverCheck(tgt,loseAt()), over=go.over, won=over&&go.winner===0; G.lastWinner=go.winner;
  const place=over?1+[1,2,3].slice(0,n-1).filter(q=>G.scores[q]>G.scores[0]).length:0; // FFA finishing place
  G.over=over;
  const blindWins=[0,1,2,3].filter(q=>G.blind[q]&&G.tricks[q]===0);
  if(blindWins.length){ const q=blindWins[0]; fireFx(`BLIND<br>NIL!`); fireSound();
    if(q===0||isPartner(q)) later(()=>say(isPartner(q)?2:(partnersOn()?2:oppSeat()),pick(['BLIND NIL! Who doubted us?! 🔥','Ice cold. Didn’t even look 🥶🔥'])),400);
    else later(()=>say(q,pick(['Didn’t even look 😎','Blind nil, baby! 🔥'])),400); }
  /* XP + boost */
  const before=lvlInfo(PROFILE.xp), items=[];
  const nilMade=G.bids[0]===0&&G.tricks[0]===0;
  if(G.tricks[0]) items.push(['Your books',G.tricks[0]*4]);
  if(me.contract>0&&!me.set) items.push(['Made the bid',15]);
  if(setThem) items.push(['Set them',20]);
  if(nilMade) items.push(G.blind[0]?['Blind nil made',100]:['Nil made',40]);
  if(me.books===13) items.push(['Boston',60]);
  if(wonHand) items.push(['Won the hand',10]);
  if(over) items.push(won?['Game win',150]:['Game played',40]);
  if(over&&won&&G.tour===3) items.push(['Tournament champion',250]);
  const mult=boostMult(), gain=Math.round(items.reduce((s,x)=>s+x[1],0)*mult);
  PROFILE.xp+=gain; PROFILE.hands++; if(nilMade)PROFILE.nils++; if(setThem)PROFILE.sets++; if(me.books===13)PROFILE.bostons++;
  let streakMsg='';
  if(over){
    if(won){PROFILE.wins++;PROFILE.streak++;PROFILE.best=Math.max(PROFILE.best,PROFILE.streak);streakMsg=`🔥 ${PROFILE.streak}-game win streak. Your next game earns ×${boostMult()} XP.`;}
    else {PROFILE.losses++; if(PROFILE.streak) streakMsg='Win streak ended. Win the next one to restart your boost.'; PROFILE.streak=0;}
  }
  /* coins: play rewards + table payout (virtual only, never cash) */
  let coins=0; const coinNotes=[];
  if(me.contract>0&&!me.set) coins+=10;
  if(setThem) coins+=10;
  if(nilMade) coins+=G.blind[0]?75:25;
  if(over) coins+=won?100:25;
  if(over&&G.stake){
    const pay=P?(won?G.stake*2:0):(place===1?G.stake*3:place===2?G.stake:0);
    if(pay){coins+=pay;coinNotes.push(`Table payout +${fmt(pay)}`);}
  }
  let tourMsg='', tourNext=false;
  if(over&&G.tour){
    if(won&&G.tour<3){tourNext=true;tourMsg=`You win ${TOUR_ROUNDS[G.tour-1]}! Next up: the ${TOUR_ROUNDS[G.tour]}.`;}
    else if(won){coins+=1500;coinNotes.push('Champion prize +1,500');PROFILE.trophies=(PROFILE.trophies||0)+1;tourMsg='🏆 Tournament champion! The trophy is on your profile.';}
    else {if(G.tour===3){coins+=300;coinNotes.push('Finalist prize +300');} tourMsg=`Knocked out in the ${TOUR_ROUNDS[G.tour-1]}. Enter again from the lobby.`;}
  }
  PROFILE.coins+=coins;
  /* rank badge (game results only) */
  let rankMsg='', rpDelta=0, gradeHtml='';
  if(over){
    const oldI=rankOf(PROFILE.rp), floor=RANKS[oldI].rp;
    if(won) rpDelta=30+(G.scores[0]-Math.max(...G.scores.slice(1))>=100?10:0)+Math.min(PROFILE.streak-1,3)*5+(G.tour?10:0);
    else rpDelta=(!P&&place===2)?-10:-25;
    let nrp=Math.max(0,PROFILE.rp+rpDelta);
    if(!won&&nrp<floor&&oldI>0&&PROFILE.shield){nrp=floor;PROFILE.shield=false;rankMsg=`Your badge shield saved your ${RANKS[oldI].n} badge. Lose again below ${floor} RP and you drop.`;}
    rpDelta=nrp-PROFILE.rp; PROFILE.rp=nrp;
    const newI=rankOf(nrp);
    if(newI>oldI){PROFILE.shield=true;rankMsg=`Promoted to ${RANKS[newI].n}! Your shield is recharged.`;}
    else if(newI<oldI) rankMsg=`You dropped to ${RANKS[newI].n}. Win games to earn your ${RANKS[oldI].n} badge back.`;
    PROFILE.lastPlayed=todayKey(); PROFILE.decayRef=null;
    if(!ONL.on) gradeHtml=botGrade(won);
    const mk=G.tour?'cup':opts.mode, ms=PROFILE.modeStats||(PROFILE.modeStats={}); ms[mk]=ms[mk]||{w:0,l:0}; ms[mk][won?'w':'l']++;
  }
  /* daily missions */
  if(G.tricks[0]) track('books',G.tricks[0]);
  if(me.contract>0&&!me.set) track('bidMade');
  if(setThem) track('setThem');
  if(nilMade) track('nil');
  if(wonHand) track('handWin');
  if(over){track('games'); if(won) track('gameWin');}
  saveProfile();
  if(keepP){PROFILE=JSON.parse(keepP);saveProfile();} else if(ONL.on) onlCredit();
  const after=lvlInfo(PROFILE.xp), leveled=after.L>before.L, unlocked=THEMES.filter(t=>!t.vip&&!t.season&&t.lvl>before.L&&t.lvl<=after.L).concat(DECKS.filter(d=>d.lvl>1&&d.lvl>before.L&&d.lvl<=after.L).map(d=>({id:'deck-'+d.id,name:d.name+' cards'})));
  if(gain) later(()=>floatXP(gain),reduce?0:500);
  renderMe();
  const xpHtml=`<div class="xp"><div class="xph"><span>Lv ${after.L} · ${titleFor(after.L)}</span><b>+${gain} XP</b></div>
    <div class="bar"><i id="xpBar" style="width:${leveled?0:Math.round(before.into/before.need*100)}%"></i></div>
    <div class="xpl">${items.map(([l,v])=>`<span>${l} <em>+${v}</em></span>`).join('')}${mult>1?`<span>Streak boost <em>×${mult}</em></span>`:''}<span>${after.into}/${after.need} to Lv ${after.L+1}</span></div>
    ${leveled?`<div class="lvup">Level up! You're now <b>level ${after.L}</b>${unlocked.length?` and unlocked the <b>${unlocked.map(t=>t.name).join(' and ')}</b> table${unlocked.length>1?'s':''}`:''}${after.L>=10&&before.L<10?'. <b>Voice chat</b> is unlocked for online games':''}.</div>`:''}
    ${streakMsg?`<div class="xpl" style="margin-top:8px">${streakMsg}</div>`:''}
    <div class="earn"><span class="coin-pill">${coinIcon()}+${fmt(coins)}</span>${over?`<span class="rp-pill ${rpDelta>=0?'up':'down'}">${rankEmblem(rankOf(PROFILE.rp),16)}${rpDelta>=0?'+':''}${rpDelta} RP · ${RANKS[rankOf(PROFILE.rp)].n}</span>`:''}</div>
    ${coinNotes.length?`<div class="xpl" style="margin-top:6px">${coinNotes.join(' · ')}</div>`:''}
    ${rankMsg?`<div class="xpl" style="margin-top:6px">${rankMsg}</div>`:''}</div>`;
  const sign=v=>v>0?`<span class="pos">+${v}</span>`:(v<0?`<span class="neg">${v}</span>`:'0');
  const cols=P?['Us','Them']:NAMES.map((x,i)=>i===0?'You':x.replace(' 🤖','').split(' ').pop());
  const bidCell=t=>G.teamBid&&G.teamBid[t]!=null?['Team '+G.teamBid[t]].concat(members(t).filter(q=>G.bids[q]===0).map(q=>bidTxt(q))).join(' + '):members(t).map(q=>bidTxt(q)).join(' + ');
  const row=(label,f)=>`<tr><td>${label}</td>${R.map((x,t)=>`<td>${f(x,t)}</td>`).join('')}</tr>`;
  const notes=[];
  if(P){
    if(R[0].set) notes.push(`We got set: bid ${R[0].contract}, took ${R[0].books}.`);
    if(R[1].set) notes.push(`We set them: they bid ${R[1].contract}, took ${R[1].books}.`);
  } else R.forEach((x,t)=>{if(x.set) notes.push(`${t===0?'You':NAMES[t]} got set: bid ${x.contract}, took ${x.books}.`);});
  R.forEach((x,t)=>x.notes.forEach(nn=>notes.push((P?(t?'Them':'Us'):(t?NAMES[t]:'You'))+' · '+nn)));
  R.forEach((x,t)=>{if(x.penalty) notes.push((P?(t?'Them':'Us'):(t?NAMES[t]:'You'))+' · hit 10 bags  −100');});
  const winName=go.winner===0?'You':(P?'They':NAMES[go.winner]);
  const title=over?(G.tour?(won?(G.tour===3?'Champion!':`${TOUR_ROUNDS[G.tour-1]} won`):'Knocked out'):(won?'You win the game':`${winName} take${P?'':'s'} the game`)):`Hand ${G.handNo}`;
  const body=`
    <h2>${title}</h2>
    <p class="lede">${over?`Final score ${G.scores.join(' · ')}.${!P?` You finished ${['1st','2nd','3rd','4th'][place-1]}.`:''}`:`${MODES[opts.mode].name} to ${tgt}${G.tour?` · ${TOUR_ROUNDS[G.tour-1]}`:''}.`}</p>
    ${tourMsg?`<div class="lvup" style="animation:none;margin:0 0 6px">${tourMsg}</div>`:''}
    <div style="overflow-x:auto"><table class="res"><thead><tr><th></th>${cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>
      ${row('Bids',(x,t)=>bidCell(t))}
      ${row('Books taken',x=>x.books)}
      ${row('Bags this hand',x=>x.bagsAdd)}
      ${row('Points this hand',x=>sign(x.pts))}
      ${row('Bags carried',x=>x.bags)}
      <tr class="tot"><td>Score</td>${G.scores.map(v=>`<td>${v}</td>`).join('')}</tr>
    </tbody></table></div>
    ${notes.length?`<ul class="notes">${notes.map(nn=>`<li>${esc(nn)}</li>`).join('')}</ul>`:''}
    ${recapHtml()}
    ${gradeHtml}
    ${noCredit?(ONL.spec?'<p class="fine">You’re watching, so no XP or coins this time.</p>':''):xpHtml}
    <button class="btn" id="goNext">${over?(tourNext?`Play the ${TOUR_ROUNDS[G.tour]}`:(G.tour?'Back to lobby':'Play again')):'Deal next hand'}</button>
    ${unlocked.length?`<button class="btn ghost" id="goTheme">Switch to the ${unlocked[unlocked.length-1].name} table</button>`:''}
    ${over&&!(G.tour&&!tourNext)?'<button class="btn ghost" id="goRules">Back to lobby</button>':''}`;
  later(()=>{
    const v=sheet(body,{mid:true,noClose:true});
    later(()=>{const bar=v.querySelector('#xpBar'); if(bar) bar.style.width=Math.round(after.into/after.need*100)+'%';},120);
    if(leveled){later(()=>{chime(true);toast(`Level ${after.L}: ${titleFor(after.L)}`);},700);}
    const sh=v.querySelector('#seeHands'); if(sh) sh.onclick=()=>handsSheet();
    const gt=v.querySelector('#goTheme'); if(gt) gt.onclick=()=>{applyTheme(unlocked[unlocked.length-1].id);saveProfile();gt.textContent='New table is set';gt.disabled=true;};
    if(ONL.on) return onlineResults(v,over);
    v.querySelector('#goNext').onclick=()=>{v.remove();
      if(!over){G.dealer=(G.dealer+1)%4; startHand(); return;}
      if(tourNext){newGame({tour:G.tour+1}); return;}
      if(G.tour){G.phase='idle';openLobby();return;}
      if(G.stake){G.phase='idle';openLobby();openTable(opts.mode);return;}
      newGame();};
    const gr=v.querySelector('#goRules'); if(gr) gr.onclick=()=>{v.remove();G.phase='idle';openLobby();};
  }, reduce?100:(blindWins.length?2700:1300));
}

function recapHtml(){
  const rc=(G.recap||[]).slice();
  const top=[0,1,2,3].reduce((a,b)=>G.tricks[b]>G.tricks[a]?b:a,0);
  const fair=G.start&&!ONL.on?`<button class="btn ghost" id="seeHands" style="margin-top:8px">🔍 See all 4 starting hands</button>`:'';
  return `<div class="recap"><h4>Hand recap${G.dealNo?` <span class="dealno">🔒 Fair deal #${G.dealNo}</span>`:''}</h4><div class="rbooks">${[0,1,2,3].map(q=>`<span class="${q===top?'top':''}">${esc(nmOf(q))} <b>${G.tricks[q]}</b></span>`).join('')}</div>
    ${rc.length?`<ul class="notes">${rc.slice(0,6).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${fair}</div>`;
}
function handsSheet(){
  const start=G.start; if(!start) return;
  const row=q=>{const by={S:[],H:[],C:[],D:[]}; start[q].forEach(c=>by[c.s].push(c));
    return `<div class="hrow"><b>${esc(nmOf(q))}${q===0?'':(isPartner(q)?' · partner':'')}</b><span>${G.bids[q]===null?'':'Bid '+bidTxt(q)+' · took '+G.tricks[q]}</span>
      <div class="hcards">${['S','H','D','C'].map(s=>by[s].length?`<i class="${s==='H'||s==='D'?'red':''}">${SYM[s]} ${by[s].sort((a,b)=>power(b)-power(a)).map(c=>c.joker?(c.joker==='big'?'BJ':'LJ'):rankLabel(c)).join(' ')}</i>`:'').join('')}</div></div>`;};
  sheet(`<h2>Every starting hand</h2><p class="lede">Deal #${G.dealNo}. Cards are shuffled with your phone’s secure random generator, the same kind used for encryption. Nobody, including us, decides who gets what.</p>
    ${[0,1,2,3].map(row).join('')}`,{mid:true});
}
