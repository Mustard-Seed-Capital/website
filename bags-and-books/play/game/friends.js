/* ---------- friends + invites ---------- */
function friendsList(){return PROFILE.friends||(PROFILE.friends=[]);}
function addFriendSeat(s){ if(!s||!s.uid) return; const fr=friendsList(); if(fr.some(f=>f.uid===s.uid)) return;
  fr.push({n:s.h||s.name,uid:s.uid}); saveProfile(); toast(`${s.h||s.name} added to your friends`); }
async function addFriendByName(n){
  n=String(n||'').trim().replace(/^@/,''); if(!NAME_RX.test(n)){toast('That doesn’t look like a username.');return false;}
  if(!await connect()) return false;
  try{ const s=await FB.F.getDoc(FB.F.doc(FB.db,'names',n.toLowerCase()));
    if(!s.exists()){toast(`Nobody goes by @${n} yet.`,2600);return false;}
    const d=s.data(); if(d.uid===FB.uid){toast('That’s you 😄');return false;}
    const fr=friendsList(); if(fr.some(f=>f.uid===d.uid)){toast(`@${d.n||n} is already your friend.`);return false;}
    fr.push({n:d.n||n,uid:d.uid}); saveProfile(); toast(`@${d.n||n} added`); return true;
  }catch(e){console.warn(e); toast('Couldn’t look that up. Try again.');return false;}
}
function friendsSheet(inviting){
  const v=sheet('<div id="frs"></div>',{mid:true});
  const sent=new Set(); let on={};
  friendOnline(friendsList().map(f=>f.uid)).then(o=>{on=o; if(v.isConnected) draw();});
  const draw=()=>{const fr=friendsList().slice().sort((a,b)=>(on[b.uid]?1:0)-(on[a.uid]?1:0));
    v.querySelector('#frs').innerHTML=`
      <h2>${inviting?'Invite friends':'Friends'}</h2>
      <p class="lede">${inviting?'They get a pop-up to join this table if the app is open. You can also text them the code.':`You’re <b>@${esc(PROFILE.handle||PROFILE.name)}</b>. Share your username so friends can add you.`}</p>
      <div class="joinrow"><input id="fAdd" maxlength="15" placeholder="Add by username" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Friend's username"><button class="btn" id="fGo">Add</button></div>
      <div class="frl">${fr.length?fr.map((f,i)=>`<div class="fr"><div class="frn"><b>${on[f.uid]?'<i class="dot"></i>':''}@${esc(f.n)}</b><small>${on[f.uid]?'<span class="onl">online now</span> ':''}${rtTag(f.uid)}</small></div>
        ${inviting?`<button class="btn sm" data-inv="${i}" ${sent.has(f.uid)?'disabled':''}>${sent.has(f.uid)?'Sent ✓':'Invite'}</button>`:`<button class="linkb" data-rm="${i}">Remove</button>`}</div>`).join('')
        :'<p class="fine">No friends yet. Add someone by their username, or tap ＋ Friend after a game.</p>'}</div>
      ${inviting||!PROFILE.handle?'':`<button class="btn ghost" id="fShare">Share my username</button>`}`;
    const inp=v.querySelector('#fAdd'), go=v.querySelector('#fGo');
    go.onclick=async()=>{go.disabled=true; if(await addFriendByName(inp.value)) draw(); else go.disabled=false;};
    inp.onkeydown=e=>{if(e.key==='Enter') go.click();};
    v.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{const u=fr[+b.dataset.rm].uid; PROFILE.friends=friendsList().filter(f=>f.uid!==u); saveProfile(); draw();});
    v.querySelectorAll('[data-inv]').forEach(b=>b.onclick=async()=>{const f=fr[+b.dataset.inv]; b.disabled=true; b.textContent='Sending…';
      if(await sendInvite(f)){sent.add(f.uid); b.textContent='Sent ✓';} else {b.disabled=false; b.textContent='Invite';}});
    const sh=v.querySelector('#fShare'); if(sh) sh.onclick=async()=>{const t=`Add me on Bags & Books: @${PROFILE.handle}`;
      try{if(navigator.share){await navigator.share({title:'Bags & Books',text:t});return;}}catch(e){return;} copyText(t);};
  };
  draw();
}
async function sendInvite(f){
  if(!FB||!ONL.code) return false;
  try{ await FB.F.addDoc(FB.F.collection(FB.db,'users',f.uid,'inv'),{from:FB.uid,n:PROFILE.handle||PROFILE.name,code:ONL.code,at:FB.F.serverTimestamp()}); return true; }
  catch(e){console.warn(e); toast('Couldn’t send that invite.'); return false;}
}
function listenInvites(){
  if(SOC.inv||!FB) return; const {F,db}=FB;
  try{
    SOC.inv=F.onSnapshot(F.query(F.collection(db,'users',FB.uid,'inv'),F.where('at','>',F.Timestamp.fromMillis(Date.now()-15*60e3))),snap=>{
      snap.docChanges().forEach(ch=>{ if(ch.type!=='added'||SOC.seen.has(ch.doc.id)) return; SOC.seen.add(ch.doc.id);
        const d=ch.doc.data(); if(!d||typeof d.code!=='string'||(PROFILE.blocked||[]).includes(d.n)) return;
        F.deleteDoc(ch.doc.ref).catch(()=>{});
        if(ONL.on||ONL.code) return; invBanner(d); });
    },e=>console.warn(e));
  }catch(e){console.warn(e);}
}
function invBanner(d){
  document.querySelectorAll('.invban').forEach(x=>x.remove());
  const b=document.createElement('div'); b.className='invban'; b.setAttribute('role','alert');
  b.innerHTML=`<span>🃏</span><div><b>@${esc(String(d.n||'A friend').slice(0,14))}</b> invited you to their table</div><button class="btn sm" id="ibJoin">Join</button><button class="ibx" aria-label="Dismiss">×</button>`;
  document.body.appendChild(b); chime(true);
  const kill=()=>b.remove(); setTimeout(kill,45000);
  b.querySelector('.ibx').onclick=kill;
  b.querySelector('#ibJoin').onclick=async()=>{kill(); document.querySelectorAll('.veil').forEach(x=>x.remove()); await joinTable(String(d.code).toUpperCase().slice(0,5));};
}

/* ---------- randoms: matchmaking with real players ---------- */
function randomsSheet(){ whenNamed(()=>{
  let mode=PROFILE.rndMode||'classic', pts=PROFILE.rndPts||0;
  const v=sheet('<div id="rnd"></div>',{mid:true});
  const draw=()=>{
    v.querySelector('#rnd').innerHTML=`
      <h2>Play online</h2>
      <p class="lede">Get matched with real players. You’ll be playing in under ${RND_WAIT/1000} seconds: open seats start as bots, and real players who search later take a bot’s seat at the next hand.</p>
      <div class="onl" id="rOnl">${SOC.online!=null?`<i></i>${SOC.online} player${SOC.online===1?'':'s'} online now`:''}</div>
      <div class="seg tseg">${[['classic','Classic'],['jjdd','JJDD'],['ffa','Free-for-All']].map(([m,l])=>`<label><input type="radio" name="rm" value="${m}" ${m===mode?'checked':''}><span>${l}</span></label>`).join('')}</div>
      <div class="seg tseg" style="margin-top:8px">${[mode==='ffa'?100:300,250].map(t=>`<label><input type="radio" name="rp" value="${t}" ${t===okRnd(mode,pts)?'checked':''}><span>${t===250?'Quick · to 250':'To '+t}</span></label>`).join('')}</div>
      <ul class="notes"><li>Standard rules: nil on, 10-bag penalty, 15-second turns</li><li>${mode==='ffa'?'Everyone for themselves':'Partners'} · first to ${okRnd(mode,pts)}</li><li>Rate your table after the game. Good play keeps your stars up.</li></ul>
      <div class="myrt" id="rMine"></div>
      <button class="btn" id="rFind">Find a table</button>`;
    v.querySelectorAll('input[name="rm"]').forEach(i=>i.onchange=()=>{mode=i.value;PROFILE.rndMode=mode;saveProfile();draw();});
    v.querySelectorAll('input[name="rp"]').forEach(i=>i.onchange=()=>{pts=+i.value;PROFILE.rndPts=pts;saveProfile();draw();});
    myRatingLine(v.querySelector('#rMine'));
    const b=v.querySelector('#rFind');
    const gate=r=>{const w=quitWait(r); clearInterval(v._qt); if(!w) {b.disabled=false; b.textContent='Find a table'; return;}
      b.disabled=true; const upd=()=>{const ms=quitWait(r); if(ms<=0){clearInterval(v._qt); b.disabled=false; b.textContent='Find a table'; return;}
        const m=Math.floor(ms/60e3), sec=Math.floor(ms%60e3/1000); b.textContent=`Timeout for quitting · ${m}:${String(sec).padStart(2,'0')}`;};
      upd(); v._qt=setInterval(()=>{if(!v.isConnected){clearInterval(v._qt);return;} upd();},1000);};
    gate(null); if(FB) ratingOf(FB.uid).then(gate);
    b.onclick=async()=>{audio(); b.disabled=true; b.textContent='Looking for players…';
      const ok=await findMatch(mode,okRnd(mode,pts)); if(ok) v.remove(); else {b.disabled=false; b.textContent='Find a table';}};
  };
  draw();
});}
const okRnd=(m,p)=>p===250?250:(m==='ffa'?100:300);
/* ---------- the home screen's three ways in ---------- */
/* PLAY: straight into online Classic; no internet, no problem: a game against bots instead */
function quickPlay(btn){
  whenNamed(async()=>{
    if(quitWait()>0){ toast(`Timeout for quitting. Online opens again in ${fmtDur(quitWait())}.`,3000); return; }
    const sm=btn&&btn.querySelector('small'); if(sm) sm.textContent='Finding players…';
    const ok=await findMatch('classic',300);
    if(!ok){ if(sm) sm.textContent='Classic Spades online · instant match';
      toast('Couldn’t reach online play, so here’s a game against bots.',3000); startTable({mode:'classic',target:300,stake:0,tour:0}); }
  });
}
const ONLINE_MODES=[
  {k:'classic',e:'♠️',n:'Classic',d:'Partners · first to 300',go:()=>findMatch('classic',300)},
  {k:'ffa',e:'👤',n:'Solo',d:'Every player for themselves · first to 100',go:()=>findMatch('ffa',100)},
  {k:'jjdd',e:'🃏',n:'Jokers & Deuces',d:'Big Joker, Little Joker, 2♦, 2♠ on top',go:()=>findMatch('jjdd',300)},
  {k:'real',e:'🚩',n:'Real Spades',d:'No coach, no tracker. Reneges allowed, call them out',go:()=>findMatch('classic',300,'real')},
  {k:'q250',e:'⚡',n:'Quick 250',d:'Classic partners, shorter game',go:()=>findMatch('classic',250)},
  {k:'weekly',e:'🏆',n:'Weekend Tournament',d:'High-roller tiers · Friday to Sunday',go:null},
  {k:'crew',e:'👥',n:'Private table',d:'Play your friends with a room code',go:null}];
function modesSheet(){
  const wk=tourWeek();
  const v=sheet(`<h2>Game modes</h2><p class="lede">All online with real players. Bots fill empty seats so games start fast.</p>
    <div class="mlist">${ONLINE_MODES.map((m,i)=>`<button class="mrow" data-i="${i}" ${m.k==='weekly'&&!wk?'disabled':''}><span class="me">${m.e}</span><span><b>${m.n}</b><small>${m.k==='weekly'&&!wk?'Opens Friday':m.d}</small></span><span class="mgo">${m.k==='weekly'&&!wk?'🔒':'▶'}</span></button>`).join('')}</div>`,{mid:true});
  v.querySelectorAll('.mrow').forEach(b=>b.onclick=()=>{ const m=ONLINE_MODES[+b.dataset.i]; audio();
    if(m.k==='weekly'){ v.remove(); return whenNamed(()=>tourSheet()); }
    if(m.k==='crew'){ v.remove(); return whenNamed(()=>crewSheet()); }
    whenNamed(async()=>{ if(quitWait()>0){ toast(`Timeout for quitting. Online opens again in ${fmtDur(quitWait())}.`,3000); return; }
      b.disabled=true; b.querySelector('.mgo').textContent='…'; const ok=await m.go(); if(ok) v.remove(); else { b.disabled=false; b.querySelector('.mgo').textContent='▶'; } }); });
}
function practiceSheet(){
  const rows=[['classic','♠️','Classic','Partners · you pick the length'],['jjdd','🃏','Jokers & Deuces','Jokers and deuces on top'],['ffa','👤','Solo','No partners'],['real','🚩','Real Spades practice','Learn to spot reneges'],['tourney','🏆','Weekend Cup','3 rounds vs bots · win 1,500']];
  const v=sheet(`<h2>Practice vs bots</h2><p class="lede">Offline, at your own pace. Stats here count as practice, not your online record.</p>
    <div class="mlist">${rows.map(([k,e,n,d])=>`<button class="mrow" data-k="${k}"><span class="me">${e}</span><span><b>${n}</b><small>${d}</small></span><span class="mgo">▶</span></button>`).join('')}</div>`,{mid:true});
  v.querySelectorAll('.mrow').forEach(b=>b.onclick=()=>{ audio(); v.remove(); const k=b.dataset.k;
    if(k==='real'){ opts.real=true; openTable('classic'); return; } if(k==='classic'||k==='jjdd'||k==='ffa') opts.real=false; openTable(k); });
}
