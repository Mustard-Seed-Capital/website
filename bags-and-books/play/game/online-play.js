/* ---------- game flow, online ---------- */
function onlineNewGame(){
  clearTimers(); stopClock(); clearTrick(true);
  document.querySelectorAll('.veil').forEach(v=>v.remove());
  G=newGameState(); Object.assign(G,{stake:0,tour:0,blindOK:false}); sel=null; busy=false;
  ONL.tok++; ONL.wait=null; ONL.watch=null; ONL.watchDeal=null; ONL.handWait=null; ONL.dealt=false; ONL.sent=null; clearTimeout(ONL.fbT);
  onlineNames(); G.dealer=toL(3);
  renderSeats(); renderHand(); $('#bidPanel').hidden=true; $('#votePanel').hidden=true;
  if(!ONL.spec&&!FF&&ONL.me>=0) post(`${ONL.g}.r${ONL.me}`,{s:ONL.me}); /* "my phone is loaded" */
  readyGate(()=>{ if(opts.blind&&opts.nil) later(()=>onlineVote(startHand),reduce?50:600); else later(startHand,400); });
}
/* wait (up to 10s) until every real player's phone has the table loaded, so nobody starts behind */
function readyGate(cb){
  const tok=ONL.tok, t0=Date.now();
  const chk=()=>{
    if(tok!==ONL.tok) return;
    const miss=[0,1,2,3].filter(a=>ONL.seats[a]&&!ONL.gone.has(a)&&!ONL.ev[`${ONL.g}.r${a}`]);
    if(!miss.length||Date.now()-t0>10000){ status(''); return cb(); }
    status(`Waiting for ${miss.map(a=>a===ONL.me?'you':ONL.seats[a].name).join(' & ')} to load…`);
    setTimeout(chk,250);
  };
  chk();
}
function onlineNames(){
  const bn=['Dre','Nae','Big Ray'], ba=[BOT_AV[1],BOT_AV[2],BOT_AV[3]];
  const botSeats=(ONL.botOrder&&ONL.botOrder.length?ONL.botOrder:[0,1,2,3].filter(a=>!ONL.seats[a])); // same order on every phone
  for(let p=1;p<4;p++){const a=toA(p), s=ONL.seats[a];
    if(s){NAMES[p]=s.name+(ONL.gone.has(a)?' 🤖':''); $('#pic'+p).innerHTML=avatarSVG(s.av);}
    else {const bi=botSeats.indexOf(a)%3; NAMES[p]=bn[bi]+' 🤖'; $('#pic'+p).innerHTML=avatarSVG(ba[bi]);}}
  if(G) renderSeats();
}
function onlineDeal(){
  const tok=ONL.tok, H=G.handNo+1, did=`${ONL.g}.${H}.deal`;
  status('Shuffling…');
  if(ONL.host&&!ONL.srv&&!ONL.ev[did]){
    dealHand();
    const {F,db}=FB, b=F.writeBatch(db);
    for(let a=0;a<4;a++) b.set(F.doc(db,'tables',ONL.code,'hands',`${ONL.g}-${H}-${a}`),{uid:oBot(a)||a===ONL.me?FB.uid:ONL.seats[a].uid,cards:G.hands[toL(a)].map(c=>c.id)});
    b.commit().then(()=>post(did,{s:ONL.me,d:toA(G.dealer)})).then(ok=>{
      if(tok!==ONL.tok) return; if(!ok){toast('Connection problem. Check your internet.',3000);return;}
      ONL.dealt=true; startHand();
    }).catch(e=>{console.warn(e);toast('Connection problem. Check your internet.',3000);});
    return;
  }
  const go=()=>{
    if(tok!==ONL.tok) return true;
    const ev=ONL.ev[did], key=a=>`${ONL.g}-${H}-${a}`;
    if(!ev) return false;
    (ev.join||[]).forEach(a=>{ if(!ONL.seats[a]&&ONL.seatDocs&&ONL.seatDocs[a]){ ONL.seats[a]=ONL.seatDocs[a]; if(!FF&&a!==ONL.joinSeat) toast(`${ONL.seatDocs[a].name} joined and takes over this seat.`,2600); }
      if(a===ONL.joinSeat){ ONL.spec=false; ONL.joinSeat=-1; specTag(); if(!FF) toast('You’re in. This hand is yours. Good luck!',2600); } });
    if(ev.join&&ev.join.length) onlineNames();
    /* rejoining after taking over a bot's seat: hands before that were the bot's */
    const lateJoin=!ONL.spec&&Object.keys(ONL.ev).some(k=>{const m=k.match(/^(\d+)\.(\d+)\.deal$/); return m&&+m[1]===ONL.g&&+m[2]>H&&(ONL.ev[k].join||[]).includes(ONL.me);});
    const need=ONL.spec||lateJoin?[]:[ONL.me].concat(ONL.host&&!ONL.srv?[0,1,2,3].filter(a=>a!==ONL.me&&oBot(a)):[]);
    if(need.some(a=>!ONL.myHands[key(a)])) return false;
    ONL.handWait=null;
    G.deck=makeDeck(); const byId=Object.fromEntries(G.deck.map(c=>[c.id,c]));
    const ph=()=>Array.from({length:13},(_,i)=>({id:'?'+i,s:'?',r:0}));
    G.hands=[0,1,2,3].map(p=>{const c=ONL.myHands[key(toA(p))]; return c?sortHand(c.map(id=>byId[id]).filter(Boolean)):ph();});
    G.bids=[null,null,null,null]; G.tricks=[0,0,0,0]; G.trick=[]; G.broken=false; G.played=new Set(); G.lastTrick=null;
    G.blind=[false,false,false,false]; G.hideHand=false; G.handNo=H; G.dealer=toL(ev.d); renReset(); realButtons();
    ONL.dealt=true; startHand(); return true;
  };
  if(!go()){ONL.handWait=go; if(!ONL.ev[did]){ ffEnd(); if(ONL.srv) srvAsk(did,0,true); } if(!FF){ pollEv(did); pollHand(`${ONL.g}-${H}-${ONL.me}`,tok); }}
}
function applyBid(p,d){
  G.bids[p]=d.v; if(d.blind) G.blind[p]=true;
  say(p,d.blind?pick(VOTE_LINES.go):(d.v===0?'Nil.':`I got ${d.v}.`),1800,true); snap(0.25,1500);
}
function onlineBidTurn(p){
  const id=evId('b'+toA(p));
  if(p===0&&!ONL.spec){showBid();userClock();} else {status((p===0?NAMES[0]:NAMES[p])+' is bidding…'); startClock(p,null,'',turnMs());}
  drive('b',p,id);
  waitFor(id,d=>{
    stopClock(); if(p===0) $('#bidPanel').hidden=true;
    if(G.bids[p]===null) applyBid(p,d);
    if(teamBidding()) teamCall(p);
    G.turn=(p+1)%4; renderSeats(); later(nextBid,reduce?50:(teamBidding()&&G.bids[partnerOf(p)]!==null?1300:600));
  });
}
function onlineBid(v){
  const id=evId('b'+ONL.me); if(ONL.sent===id) return; ONL.sent=id;
  stopClock(); $('#bidPanel').hidden=true; status('');
  const d={s:ONL.me,v}; mineNow(id,d); relayMine(id,d);
  post(id,Object.assign({ms:LAG.me||0},d)).then(ok=>{ if(ok) srvNext(); else if(ONL.ev[id]&&ONL.ev[id].local){ toast('Couldn’t send your bid. Getting the table back in sync…',3000); resync(); } });
}
function onlineTurn(){
  const p=G.turn, id=evId('p'+G.played.size);
  if(p===0&&!ONL.spec){busy=false; status(G.trick.length?'Your play':'Your lead'); renderHand(); userClock();}
  else {busy=true; status(''); renderHand(); startClock(p,null,'',turnMs());}
  drive('p',p,id);
  waitFor(id,d=>{const c=G.deck.find(x=>x.id===d.c); if(!c){console.warn('unknown card',d);return;} sel=null; playCard(p,c);});
}
function playMine(c){
  if(!ONL.on) return playCard(0,c);
  const id=evId('p'+G.played.size); if(ONL.sent===id) return; ONL.sent=id;
  busy=true; stopClock(); cardSwish(0.3,0,0.05);
  const d={s:ONL.me,c:c.id}; mineNow(id,d); relayMine(id,d); /* the card flies now, not after the round trip */
  post(id,Object.assign({ms:LAG.me||0},d)).then(ok=>{ if(ok) srvNext(); else if(ONL.ev[id]&&ONL.ev[id].local){ toast('Couldn’t send your card. Getting the table back in sync…',3000); resync(); } });
}
function onlineVote(done){
  const vp=$('#votePanel'), votes={}, vid=a=>`${ONL.g}.v${a}`;
  const mini=q=>`<div class="mini">${q===0?avatarSVG(PROFILE.av):$('#pic'+q).innerHTML}</div>`;
  $('#vpTitle').textContent='Blind nil this game?';
  $('#vpSub').innerHTML='If the table allows it, anyone can go <b>blind nil</b> at the start of any hand, before looking: <b>+200</b> or <b>−200</b>. Needs 3 of 4 votes.';
  const draw=()=>{$('#vpVotes').innerHTML=[0,1,2,3].map(q=>`<div class="vp-v ${votes[q]===true?'yes':votes[q]===false?'no':''}" data-q="${q}">${mini(q)}<b>${q===0?'You':esc(NAMES[q])}</b><span>${votes[q]===true?'ALLOW':votes[q]===false?'DENY':'…'}</span></div>`).join('');};
  draw(); vp.hidden=false; status('');
  $('#vpAct').innerHTML='<button class="go" id="vpYes">Allow 🌶️</button><button class="deny" id="vpNo">Deny</button>';
  let finished=false;
  const finish=()=>{
    const yes=Object.values(votes).filter(Boolean).length, ok=yes>=3; G.blindOK=ok;
    $('#vpAct').innerHTML=`<div class="vp-res ${ok?'ok':'no'}" style="flex:1">${ok?`Blind nil is ON · ${yes}–${4-yes} 🔥`:`No blind nil · ${yes}–${4-yes}`}</div>`;
    chime(ok);
    later(()=>{vp.hidden=true; toast(ok?'Blind nil is on this game. Anyone can call it before looking.':'No blind nil this game.',2600); done();},reduce?200:1700);
  };
  const check=()=>{
    for(let a=0;a<4;a++){const e=ONL.ev[vid(a)], q=toL(a);
      if(e&&votes[q]===undefined){votes[q]=!!e.v; draw(); const el=document.querySelector(`.vp-v[data-q="${q}"]`); if(el) el.classList.add('pop'); snap(0.35,e.v?2400:900);}}
    if(!finished&&Object.keys(votes).length===4){finished=true; ONL.watch=null; stopClock(); finish();}
  };
  ONL.watch=id=>{if(id.startsWith(ONL.g+'.v')) check();};
  const cast=y=>{stopClock(); status(''); if(votes[0]===undefined) $('#vpAct').innerHTML='<div class="vp-res" style="flex:1;font-size:14px">Waiting for the table…</div>'; post(vid(ONL.me),{s:ONL.me,v:y});};
  $('#vpYes').onclick=()=>{audio();cast(true);}; $('#vpNo').onclick=()=>{audio();cast(false);};
  if(ONL.spec) $('#vpAct').innerHTML='<div class="vp-res" style="flex:1;font-size:14px">Watching the vote…</div>';
  else startClock(0,()=>cast(false),'Your vote');
  if(ONL.srv) for(let a=0;a<4;a++){ if(a===ONL.me) continue; const bot=oBot(a); srvAsk(vid(a),bot?(reduce?100:900+a*500):TURN_MS+8000,bot); }
  if(ONL.host&&!ONL.srv) for(let a=0;a<4;a++){ if(a===ONL.me) continue; const bot=oBot(a);
    const tk=ONL.tok; (bot?later:setTimeout)(()=>{if(tk===ONL.tok&&!ONL.ev[vid(a)]) post(vid(a),{s:a,v:bot?Math.random()<0.6:false});}, bot?(reduce?100:900+a*700):TURN_MS+8000);}
  check();
  if(!finished){ if(votes[0]!==undefined&&!ONL.spec){stopClock(); $('#vpAct').innerHTML='<div class="vp-res" style="flex:1;font-size:14px">Waiting for the table…</div>';} ffEnd(); }
}
function onlineResults(v,over){
  const nx=v.querySelector('#goNext'), gr=v.querySelector('#goRules'); if(gr) gr.remove();
  const nextH=G.handNo+1, did=`${ONL.g}.${nextH}.deal`;
  const advance=()=>{if(ONL.advanced===`${ONL.g}.${nextH}`) return; ONL.advanced=`${ONL.g}.${nextH}`; v.remove(); G.dealer=(G.dealer+1)%4; startHand();};
  if(over){
    ffEnd(); seriesNote(v,nx); rateBlock(v,nx); quitRatings();
    nx.textContent=ONL.host?'Run it back with this table':'Waiting on the host to run it back…'; nx.disabled=!ONL.host;
    nx.onclick=()=>{if(!ONL.host) return; nx.disabled=true; FB.F.updateDoc(tRef(),{g:ONL.g+1}).catch(e=>{console.warn(e);nx.disabled=false;});};
    const lv=document.createElement('button'); lv.className='btn ghost'; lv.textContent='Leave table';
    lv.onclick=()=>{v.remove(); onlineLeave(true); openLobby();}; nx.after(lv);
    return;
  }
  if(ONL.host&&!ONL.srv){nx.textContent='Deal next hand'; nx.onclick=advance; later(advance,25000);}
  else {nx.textContent=ONL.spec?'Waiting on the next deal…':(ONL.srv?'Deal next hand':'Ready'); nx.onclick=()=>{nx.disabled=true; nx.textContent='Dealing…'; if(ONL.srv) srvAsk(did,0);};
    if(ONL.srv&&!ONL.spec) later(()=>srvAsk(did,0,true),25000);
    ONL.watchDeal=[did,advance]; if(ONL.ev[did]) advance(); else ffEnd();}
}
/* running series record for this table, kept on the table so everyone sees the same thing */
function seriesNote(v,nx){
  if(G.lastWinner==null||G.lastWinner<0) return;
  const P=partnersOn(), key=P?'T'+(toA(G.lastWinner)%2):'S'+toA(G.lastWinner);
  const ser=Object.assign({},(ONL.table&&ONL.table.series)||{},{[ONL.g]:key});
  if(ONL.host&&!(ONL.table&&ONL.table.series&&ONL.table.series[ONL.g])) FB.F.updateDoc(tRef(),{['series.'+ONL.g]:key}).catch(e=>console.warn(e));
  const cnt={}; Object.values(ser).forEach(k=>{cnt[k]=(cnt[k]||0)+1;}); const games=Object.keys(ser).length;
  let txt;
  if(P){const us=cnt['T'+(ONL.me%2)]||0, them=cnt['T'+((ONL.me+1)%2)]||0;
    txt=games<2?`Game 1 goes to ${us?'your team':'them'}. Run it back?`:(us===them?`Series tied ${us}–${them}`:(us>them?`Your team leads the series ${us}–${them}`:`They lead the series ${them}–${us}`));}
  else txt='Series: '+[0,1,2,3].map(a=>`${a===ONL.me?'You':esc(NAMES[toL(a)]).replace(' 🤖','')} ${cnt['S'+a]||0}`).join(' · ');
  const el=document.createElement('div'); el.className='series'; el.innerHTML=`🏆 ${txt}<small>${games} game${games>1?'s':''} at this table</small>`;
  nx.before(el);
}

