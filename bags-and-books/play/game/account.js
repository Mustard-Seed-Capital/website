/* ===== Usernames, sign-in, friends, invites, randoms, player ratings ===== */
/* Flip these on once each sign-in is set up in the Firebase console (Authentication → Sign-in method). */
const SOCIAL={apple:false,facebook:false};
const NAME_RX=/^[A-Za-z0-9_]{3,14}$/;
const NAME_BAD=/fuck|shit|bitch|cunt|nigg|fag|dick|pussy|whore|slut|rape|nazi|hitler|retard|cock|porn|admin|moderator|bagsandbooks/i;
const RND_RULES={jokers:false,deuce:false,nil:true,bags:true,timer:true,blind:false,teamBid:false};
const RND_WAIT=18000;
const RND={t:null,n:0,made:0,starting:false,merging:false};
const SOC={inv:null,seen:new Set(),started:false};
const RCACHE={};
let namedQ=[];

function needsName(){return !PROFILE.handle;}
function previewNote(){ /* the Claude app's preview can't reach the online server */
  const v=sheet(`<h2>Online play</h2><p class="lede">Online games, usernames and friends don’t work inside this preview. Open the real game to play online:</p>
    <p style="text-align:center;font-weight:800;font-size:17px;margin:10px 0">mcombizz.com/bags-and-books/play</p>
    <button class="btn" id="pvCopy">Copy link</button><button class="btn ghost" id="pvOk">Keep playing offline</button>`,{mid:true});
  v.querySelector('#pvCopy').onclick=()=>copyText('https://mcombizz.com/bags-and-books/play/');
  v.querySelector('#pvOk').onclick=()=>v.remove();
}
function whenNamed(f){ if(PREVIEW){ previewNote(); return; } if(!needsName()) return f(); namedQ.push(f); if(!document.getElementById('onb')) onboard(); }
function runNamedQ(){const q=namedQ; namedQ=[]; q.forEach(f=>{try{f();}catch(e){console.warn(e);}});}

/* ---------- first launch: pick a username (or sign in) ---------- */
function onboard(change){
  const pre=PROFILE.handle||(PROFILE.name&&PROFILE.name!=='You'?PROFILE.name.replace(/[^A-Za-z0-9_]/g,'').slice(0,14):'');
  const sso=(SOCIAL.apple||SOCIAL.facebook)&&!change;
  const v=sheet(`<div id="onb">
    ${change?'':'<div class="onb-hero"><span>♠</span></div>'}
    <h2>${change?'Change your username':'Welcome to Bags &amp; Books'}</h2>
    <p class="lede">${change?'Friends find and invite you by this name.':'Pick a username. It’s how your friends find you, invite you to tables and see you play.'}</p>
    <div class="onb-in"><span>@</span><input id="oName" class="nameIn" maxlength="14" placeholder="username" autocomplete="nickname" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(pre)}" aria-label="Username"></div>
    <div class="onb-hint" id="oHint">3 to 14 letters, numbers or _</div>
    <button class="btn" id="oGo">${change?'Save':'Let’s play'}</button>
    ${sso?`<div class="onb-or"><span>or save your coins and level on every device</span></div>
      ${SOCIAL.apple?'<button class="btn sso apple" id="oApple"><b></b> Continue with Apple</button>':''}
      ${SOCIAL.facebook?'<button class="btn sso fb" id="oFb"><b>f</b> Continue with Facebook</button>':''}`:''}
    ${change?'':'<button class="btn ghost" id="oLater">Play offline for now</button>'}
    <p class="fine">Keep it friendly. Names that break the rules get changed.</p></div>`,{mid:true,noClose:!change});
  const inp=v.querySelector('#oName'), hint=v.querySelector('#oHint'), go=v.querySelector('#oGo');
  const bad=t=>{hint.textContent=t; hint.classList.add('bad');};
  inp.oninput=()=>{inp.value=inp.value.replace(/[^A-Za-z0-9_]/g,''); hint.classList.remove('bad'); hint.textContent=inp.value.length<3?'3 to 14 letters, numbers or _':'Looks good';};
  inp.onkeydown=e=>{if(e.key==='Enter') go.click();};
  go.onclick=async()=>{audio(); const n=inp.value.trim();
    if(change&&PROFILE.handle&&n===PROFILE.handle){v.remove();return;}
    go.disabled=true; go.textContent='Checking…';
    const err=await claimName(n);
    if(err){ go.disabled=false; go.textContent=change?'Save':'Let’s play';
      if(/is taken/.test(err)&&(await srvPin('has',{n})).has) return recoverBox(v,n);
      bad(err); return;}
    v.remove(); chime(true); toast(`You’re @${n}. Welcome to the table.`,2600); refreshMeta();
    const next=()=>{startSocial(); runNamedQ();}; if(!PROFILE.looked&&!change) lookSheet(next); else next();};
  const lt=v.querySelector('#oLater'); if(lt) lt.onclick=()=>{PROFILE.skipOnb=todayKey(); saveProfile(); namedQ=[]; v.remove();};
  const ap=v.querySelector('#oApple'); if(ap) ap.onclick=()=>ssoStart('apple',v);
  const fbb=v.querySelector('#oFb'); if(fbb) fbb.onclick=()=>ssoStart('facebook',v);
  if(!change) setTimeout(()=>inp.focus(),300);
  return v;
}
async function claimName(n){
  if(!NAME_RX.test(n)) return 'Use 3 to 14 letters, numbers or _ (no spaces).';
  if(NAME_BAD.test(n)) return 'Pick a different name.';
  if(!await connect(true)) return PREVIEW?'Usernames work in the app and at mcombizz.com, not in this preview.':'Couldn’t reach the server. Check your internet.';
  const {F,db}=FB, low=n.toLowerCase(), ref=F.doc(db,'names',low);
  try{
    const s=await F.getDoc(ref);
    if(s.exists()&&s.data().uid!==FB.uid) return `@${n} is taken. Try another.`;
    if(!s.exists()) await F.setDoc(ref,{uid:FB.uid,n,at:F.serverTimestamp()});
    const old=PROFILE.handle; if(old&&old.toLowerCase()!==low) F.deleteDoc(F.doc(db,'names',old.toLowerCase())).catch(()=>{});
    F.setDoc(F.doc(db,'users',FB.uid),{n,av:cleanAv(PROFILE.av),at:F.serverTimestamp()}).catch(e=>console.warn(e));
    PROFILE.handle=n; PROFILE.name=n; saveProfile(); renderMe(); return '';
  }catch(e){console.warn(e); return e&&e.code==='permission-denied'?`@${n} is taken. Try another.`:'Couldn’t save that. Try again.';}
}
/* ---------- username PIN: win your player back on a new phone or browser ---------- */
async function srvPin(op,extra){
  try{ if(!await connect(true)) return {err:'offline'};
    const t=await FB.auth.currentUser.getIdToken();
    return await fetch(SRV_URL,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify(Object.assign({act:'pin',op},extra||{}))}).then(r=>r.json());
  }catch(e){ console.warn(e); return {err:'offline'}; }
}
const pinIn=id=>`<input id="${id}" class="nameIn pinIn" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="••••" autocomplete="one-time-code" aria-label="4-digit PIN">`;
function recoverBox(v,n){
  const box=v.querySelector('#onb'); box.querySelector('#oHint').classList.remove('bad');
  box.innerHTML=`<h2>Is @${esc(n)} yours?</h2>
    <p class="lede">Enter the 4-digit PIN you set for it. Your username, coins and level come right back.</p>
    <div class="onb-in pin">${pinIn('rPin')}</div><div class="onb-hint" id="rHint">&nbsp;</div>
    <button class="btn" id="rGo">Get my player back</button><button class="btn ghost" id="rBack">Pick a different name</button>`;
  const inp=box.querySelector('#rPin'), hint=box.querySelector('#rHint'), go=box.querySelector('#rGo');
  inp.oninput=()=>{inp.value=inp.value.replace(/\D/g,'').slice(0,4); hint.classList.remove('bad'); hint.innerHTML='&nbsp;'; if(inp.value.length===4) go.click();};
  box.querySelector('#rBack').onclick=()=>{v.remove(); onboard();};
  go.onclick=async()=>{ if(inp.value.length!==4){hint.textContent='4 digits'; return;}
    go.disabled=true; go.textContent='Checking…';
    const r=await srvPin('claim',{n,pin:inp.value});
    if(r.ok&&r.token){
      try{ await FB.U.signInWithCustomToken(FB.auth,r.token); FB.uid=FB.auth.currentUser.uid; }
      catch(e){ console.warn(e); go.disabled=false; go.textContent='Get my player back'; hint.textContent='Couldn’t finish. Try again.'; hint.classList.add('bad'); return; }
      await cloudLoad();
      if(!PROFILE.handle||PROFILE.handle.toLowerCase()!==n.toLowerCase()){ PROFILE.handle=n; PROFILE.name=n; }
      PROFILE.pinOn=true; saveProfile();
      v.remove(); chime(true); toast(`Welcome back, @${PROFILE.handle}.`,2800); refreshMeta(); SOC.started=false; startSocial(); runNamedQ(); return; }
    go.disabled=false; go.textContent='Get my player back'; inp.value=''; hint.classList.add('bad');
    hint.textContent=r.err==='wrong'?`Wrong PIN. ${r.left} ${r.left===1?'try':'tries'} left before a short lock.`
      :r.err==='locked'?`Too many tries. Try again in ${fmtDur(r.wait||900e3)}.`:'Couldn’t check that. Try again.';
  };
  setTimeout(()=>inp.focus(),250);
}
function pinSheet(forced){
  if(document.getElementById('pinS')) return;
  const v=sheet(`<div id="pinS"><h2>${PROFILE.pinOn?'Change your PIN':'Protect @'+esc(PROFILE.handle)}</h2>
    <p class="lede">Set a 4-digit PIN. If you switch phones or browsers, or clear Safari, your username, coins and level come back with it.</p>
    <div class="onb-in pin">${pinIn('sPin')}</div><div class="onb-in pin">${pinIn('sPin2')}</div>
    <div class="onb-hint" id="sHint">Type it twice. Don’t use 1234.</div>
    <button class="btn" id="sGo">Save PIN</button>${forced?'':'<button class="btn ghost" id="sLater">Later</button>'}</div>`,{mid:true,noClose:!!forced});
  const a=v.querySelector('#sPin'), b=v.querySelector('#sPin2'), hint=v.querySelector('#sHint'), go=v.querySelector('#sGo');
  [a,b].forEach(x=>x.oninput=()=>{x.value=x.value.replace(/\D/g,'').slice(0,4); hint.classList.remove('bad'); if(x===a&&a.value.length===4) b.focus();});
  const lt=v.querySelector('#sLater'); if(lt) lt.onclick=()=>{PROFILE.pinAsk=Date.now(); saveProfile(); v.remove();};
  go.onclick=async()=>{
    const bad=t=>{hint.textContent=t; hint.classList.add('bad');};
    if(a.value.length!==4) return bad('Use 4 digits.');
    if(a.value!==b.value) return bad('Those don’t match.');
    if(/^(\d)\1{3}$/.test(a.value)||['1234','4321','0123','2580'].includes(a.value)) return bad('Too easy to guess. Pick another.');
    go.disabled=true; go.textContent='Saving…';
    const r=await srvPin('set',{pin:a.value});
    if(!r.ok){ go.disabled=false; go.textContent='Save PIN'; return bad('Couldn’t save. Check your internet.'); }
    PROFILE.pinOn=true; saveProfile(); cloudSave(true); v.remove(); chime(true); toast('PIN saved. Your player is protected.',2600);
  };
  setTimeout(()=>a.focus(),250);
}
/* on start: make sure this phone still owns the username, then listen for invites */
async function startSocial(){
  if(SOC.started||!PROFILE.handle) return; SOC.started=true;
  if(!await connect()){SOC.started=false; return;}
  try{
    const s=await FB.F.getDoc(FB.F.doc(FB.db,'names',PROFILE.handle.toLowerCase()));
    if(!s.exists()){ await claimName(PROFILE.handle); }
    else if(s.data().uid!==FB.uid){ const old=PROFILE.handle; PROFILE.handle=null; saveProfile(); SOC.started=false;
      toast(`@${old} is linked to another phone. Pick a username for this one.`,4200); onboard(); return; }
  }catch(e){console.warn(e);}
  listenInvites(); presence(); collectInbox();
  if(!PROFILE.looked){ const askL=()=>{ if(PROFILE.looked) return; if(ONL.on||document.querySelector('.veil')) return setTimeout(askL,8000); lookSheet(); }; setTimeout(askL,1200); }
  if(!PROFILE.pinOn) srvPin('has').then(r=>{
    if(r.has){ PROFILE.pinOn=true; saveProfile(); cloudSave(true); return; }
    if(r.err||Date.now()-(PROFILE.pinAsk||0)<20*3600e3) return;
    const ask=()=>{ if(ONL.on||document.querySelector('.veil')||!PROFILE.looked) return setTimeout(ask,8000); pinSheet(false); };
    setTimeout(ask,1500);
  });
}
/* ---------- who's online: each open app checks in once a minute ---------- */
function presence(){
  if(SOC.pres||!FB) return;
  const beat=async()=>{ if(document.hidden) return; const {F,db}=FB;
    try{ await F.setDoc(F.doc(db,'presence',FB.uid),{at:F.serverTimestamp(),n:PROFILE.handle||''});
      const q=F.query(F.collection(db,'presence'),F.where('at','>',F.Timestamp.fromMillis(Date.now()-150e3)));
      SOC.online=Math.max(1,(await F.getCountFromServer(q)).data().count); paintOnline();
    }catch(e){console.warn('presence',e);} };
  SOC.pres=setInterval(beat,60e3); beat();
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) beat(); });
}
function paintOnline(){
  if(SOC.online==null) return;
  const t=`${SOC.online} player${SOC.online===1?'':'s'} online now`;
  const c=document.getElementById('hOnl'); if(c) c.innerHTML=`Classic online · <span class="onl"><i></i>${t}</span>`;
  const r=document.getElementById('rOnl'); if(r) r.innerHTML=`<i></i>${t}`;
}
async function friendOnline(uids){
  if(!FB||!uids.length) return {};
  const {F,db}=FB, out={};
  await Promise.all(uids.map(async u=>{ try{ const d=await F.getDoc(F.doc(db,'presence',u)); const at=d.exists()&&d.data().at; out[u]=!!(at&&at.toMillis&&Date.now()-at.toMillis()<150e3); }catch(e){} }));
  return out;
}

/* ---------- Sign in with Apple / Facebook (keeps the same player id, so name, friends and ratings carry over) ---------- */
async function ssoStart(kind,v){
  if(!await connect()) return;
  const {U,auth}=FB, P=kind==='apple'?U.OAuthProvider:U.FacebookAuthProvider, prov=kind==='apple'?new U.OAuthProvider('apple.com'):new U.FacebookAuthProvider();
  try{ await U.linkWithPopup(auth.currentUser,prov); }
  catch(e){
    if(e&&e.code==='auth/credential-already-in-use'){ /* this Apple/Facebook account already has a player: switch to it */
      try{ await U.signInWithCredential(auth,P.credentialFromError(e)); FB.uid=auth.currentUser.uid; await cloudLoad(); }
      catch(e2){console.warn(e2); toast('Sign-in didn’t finish. Try again.',2600); return;}
    } else { console.warn(e); toast('Sign-in didn’t finish. Try again.',2600); return; }
  }
  PROFILE.linked=kind; saveProfile(); cloudSave();
  if(v) v.remove();
  if(needsName()) onboard(); else {refreshMeta(); startSocial(); runNamedQ();}
}
let cloudT=null;
function cloudSave(now){ if(!FB||!(PROFILE.linked||PROFILE.pinOn)) return; clearTimeout(cloudT);
  cloudT=setTimeout(()=>FB.F.setDoc(FB.F.doc(FB.db,'users',FB.uid,'priv','save'),{p:JSON.stringify(PROFILE),at:FB.F.serverTimestamp()}).catch(e=>console.warn(e)),now?0:1500); }
async function cloudLoad(){
  try{ const s=await FB.F.getDoc(FB.F.doc(FB.db,'users',FB.uid,'priv','save'));
    if(s.exists()){ const d=JSON.parse(s.data().p||'{}'); PROFILE=Object.assign(JSON.parse(JSON.stringify(DEFAULT_PROFILE)),d); saveProfile(); refreshMeta(); toast('Welcome back. Your coins and level are loaded.',3000);} }
  catch(e){console.warn(e);}
}
{const sp=saveProfile; saveProfile=function(){sp(); if(PROFILE.linked||PROFILE.pinOn) cloudSave();};}

