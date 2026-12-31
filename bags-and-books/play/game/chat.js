/* ---------- typed chat: short, friendly, filtered ---------- */
const CHAT_W=new Set(atob('YXNzIGFyc2UgYXNzZXMgYml0Y2ggYml0Y2hlcyBiYXN0YXJkIGJvbGxvY2tzIGJ1bGxzaGl0IGNvY2sgY29ja3MgY3VtIGN1bnQgZGFtbiBkaWNrIGRpY2tzIGRpbGRvIGRvdWNoZSBmYWcgZmFncyBmdWNrIGZ1Y2tlciBmdWNraW5nIGhvZSBob2VzIGppenogcGlzcyBwb3JuIHB1c3N5IHByaWNrIHNoaXQgc2hpdHMgc2x1dCBzbHV0cyB0aXQgdGl0cyB0aXR0aWVzIHR3YXQgd2FuayB3aG9yZSB3YW5rZXIgcmV0YXJkIHJldGFyZGVkIHNwaWMgc3BpY2sgY2hpbmsgZ29vayBraWtlIGNvb24gamFwIHdvcCBkYWdvIGd5cCBneXBzeSBwYWtpIHJhZ2hlYWQgdG93ZWxoZWFkIHdldGJhY2sgYmVhbmVyIGNyYWNrYSBob25reSB0cmFubnkgZHlrZSBob21vIG5hemkga3lzIG51ZGUgbnVkZXMgc2V4IHNleHkgaG9ybnkgcmFwZSByYXBpc3QgbW9sZXN0IHBlZG8=').split(' ')), CHAT_S=atob('ZnVjayBmdWsgcGh1Y2sgY3VudCBzaGl0IGFzc2hvbGUgbW90aGVyZiBmYWdnb3QgZmFnZyBiaXRjaCB3aG9yZSBzbHV0IHJldGFyZCB3ZXRiYWNrIHRvd2VsaGVhZCByYWdoZWFkIHBlZG9waGlsIGJsb3dqb2IgaGFuZGpvYiBkaWxkbyBwb3JuIGtrayBoaXRsZXIgbmlnZw==').split(' ');
const LEET={'0':'o','1':'i','!':'i','|':'i','3':'e','4':'a','@':'a','5':'s','$':'s','7':'t','+':'t','8':'b','9':'g','€':'e'};
function chatNorm(t){ return String(t).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[0-9!|@$+€]/g,c=>LEET[c]||c); }
/* '' if the message is fine to show, otherwise the reason it isn't */
function chatBad(t){
  t=String(t||'').trim();
  if(!t) return 'empty';
  if(t.length>60) return 'Keep it under 60 characters.';
  if(/https?:|www\.|\.(com|net|org|io|gg|ly|co)\b|@\w+\.|\d{3}[\s.-]?\d{3}[\s.-]?\d{4}/i.test(t)) return 'No links, emails or phone numbers.';
  const n=chatNorm(t);
  if(/kil+\s*(your|ur|yo)\s*sel(f|ves)/.test(n)) return 'Keep it friendly.';
  /* whole words, including spaced-out letters like "f u c k" */
  const words=n.replace(/[^a-z\s]/g,' ').split(/\s+/).filter(Boolean), joined=[]; let run='';
  words.forEach(w=>{ if(w.length===1) run+=w; else { if(run.length>2) joined.push(run); run=''; joined.push(w); } }); if(run.length>2) joined.push(run);
  const root=w=>[w,w.replace(/(.)\1+/g,'$1'),w.replace(/(es|s|er|ers|ing|ed|z)$/,''),w.replace(/(.)\1+/g,'$1').replace(/(es|s|er|ers|ing|ed|z)$/,'')];
  const nword=w=>/^n+i+g+(e+r+|a+h?|u+h+|az)s?$/.test(w);
  if(joined.some(w=>nword(w)||CHAT_S.some(x=>{ const xc=x.replace(/(.)\1+/g,'$1'); return w.includes(x)||(xc.length>=4&&w.replace(/(.)\1+/g,'$1').includes(xc)); })||root(w).some(r=>CHAT_W.has(r))))
    return 'Keep it friendly. That word isn’t allowed.';
  return '';
}
const CHAT_RATE=[];
function chatTooFast(){ const now=Date.now(); while(CHAT_RATE.length&&now-CHAT_RATE[0]>30e3) CHAT_RATE.shift();
  return CHAT_RATE.length>=5||(CHAT_RATE.length&&now-CHAT_RATE[CHAT_RATE.length-1]<2500); }
function sendTyped(t){
  t=String(t||'').replace(/\s+/g,' ').trim();
  const why=chatBad(t); if(why) return why==='empty'?'Type something first.':why;
  if(chatTooFast()) return 'Slow down a little.';
  CHAT_RATE.push(Date.now());
  if(ONL.on){ if(ONL.spec) return 'Spectators can’t chat.'; post('c.'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),{s:ONL.me,t}); return ''; }
  say(0,t,2800); botBanter('l'+Date.now(),0,t); return '';
}

/* ---------- the bots talk back (same reply on every phone: it's picked from the message id) ---------- */
const BANTER={
  tauntBack:["Set? Nah, we got this 😤","Count your own books first.","Not today.","We'll see who's set.","Keep talking, I'm counting books.","Big talk from the team with no books.","Y'all are the ones in trouble.","Relax, the hand ain't over."],
  agree:["Facts! 🔥","Tell 'em!","That's what I'm saying.","Run it up, partner."],
  thanks:["Appreciate it 🙏","Good game for real.","You too!","Respect."],
  hello:["What's good! 👋","Yo! Let's run it.","Hey hey. Shuffle up.","Welcome to the table."],
  partner:["My bad, I got you next hand.","I'm locked in now.","Trust me, partner.","Okay okay, I see you."],
  laugh:["😂😂","Stop it 😂","Nah that's crazy 😂"],
  hurry:["I'm thinking! 🤔","Good things take time.","Patience, patience."],
  misc:["Facts.","Hmm 🤔","Say less.","Okay okay.","We'll see 👀"]
};
function hashStr(t){ let h=2166136261; for(let i=0;i<t.length;i++){ h^=t.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
let lastBanter=0;
function botBanter(id,fromA,t){
  if(FF||!G) return;
  const L=a=>ONL.on?toL(a):a, isBot=a=>ONL.on?oBot(a):a!==0, team=a=>partnersOn()?a%2:a;
  const bots=[0,1,2,3].filter(a=>a!==fromA&&isBot(a)); if(!bots.length) return;
  const h=hashStr(id+'|'+t), r=k=>BANTER[k][h%BANTER[k].length], n=chatNorm(t);
  const foes=bots.filter(a=>team(a)!==team(fromA)), pals=bots.filter(a=>team(a)===team(fromA));
  let who=null, line=null;
  if(/\b(set|losing|lose|lost|trash|wash|washed|easy|ez|beat|cooked|done|weak|bum|scared|boston|bags|running|whoop|smoke|cut)\b/.test(n)){
    if(foes.length){ who=foes[h%foes.length]; line=r('tauntBack'); } else if(pals.length){ who=pals[0]; line=r('agree'); } }
  else if(/\b(gg|good game|nice|good (play|job|bid|cut)|great|wow|clean|respect)\b/.test(n)){ who=bots[h%bots.length]; line=r('thanks'); }
  else if(/^(hi|hey|hello|yo|sup|wassup|whats up|what's up|wsg)\b/.test(n)){ who=bots[h%bots.length]; line=r('hello'); }
  else if(/\b(partner|pard|focus|pay attention|come on|help|wake up)\b/.test(n)&&pals.length){ who=pals[0]; line=r('partner'); }
  else if(/\b(lol|lmao|haha|hahaha|dead|crying)\b|😂|🤣/.test(n)){ who=bots[h%bots.length]; line=r('laugh'); }
  else if(/\b(hurry|slow|come on|today|waiting)\b/.test(n)){ who=bots[h%bots.length]; line=r('hurry'); }
  else if(h%4===0){ who=bots[h%bots.length]; line=r('misc'); }
  if(who===null||Date.now()-lastBanter<5000) return;
  lastBanter=Date.now();
  setTimeout(()=>{ if(G&&!FF) say(L(who),line,2400,true); },1100+h%900);
}

function chatSheet(){
  const list=seasonLines().concat(realOn()?QUICK_REAL:[],QUICK,owns('talk:cookout')?QUICK_EXTRA:[]);
  const v=sheet(`<h2>Talk your talk</h2><p class="lede">Type your own or tap a quick line. The whole table sees it.</p>
    <div class="chatin"><input id="chT" maxlength="60" placeholder="Say something…" autocomplete="off" enterkeyhint="send" aria-label="Chat message"><button class="btn sm" id="chGo">Send</button></div>
    <div class="chhint" id="chH">Everyone at the table sees this, so keep private details out. Cussing, slurs and links are blocked.</div>
    <div class="phr">${list.map((q,i)=>`<button data-i="${i}">${esc(q)}</button>`).join('')}${owns('talk:cookout')?'':'<button data-shop>🔒 Cookout Talk pack · 600 coins</button>'}</div>
    <div class="voice"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>
      <p><b>Live voice chat</b> is coming to online tables: push-to-talk to the whole table or partner-only, plus one-tap mute and report on every player.</p></div>`);
  const sb=v.querySelector('[data-shop]'); if(sb) sb.onclick=()=>{v.remove();openShop();};
  const ti=v.querySelector('#chT'), th=v.querySelector('#chH');
  const goT=()=>{ audio(); const why=sendTyped(ti.value); if(why){ th.textContent=why; th.classList.add('bad'); return; } v.remove(); };
  v.querySelector('#chGo').onclick=goT; ti.onkeydown=e=>{ if(e.key==='Enter') goT(); }; ti.oninput=()=>th.classList.remove('bad');
  v.querySelectorAll('.phr button[data-i]').forEach(b=>b.onclick=()=>{
    audio(); v.remove();
    if(ONL.on){post('c.'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),{s:ONL.me,t:list[+b.dataset.i]});return;}
    say(0,list[+b.dataset.i]);
    later(()=>say(oppSeat(),pick(LINES.reply)),1100);
    if(partnersOn()&&Math.random()<0.5) later(()=>say(2,pick(LINES.partReply)),2000);
  });
}
function menuSheet(){
  const v=sheet(`<h2>Menu</h2>
    ${optRow('mS','Sound effects','Cards, shuffles and chimes. Music is in Settings.',soundOn)}
    <h4>How scoring works</h4>
    <ul class="notes">
      <li>Make your team's bid: 10 points per book bid, +1 per extra book (a bag).</li>
      <li>Miss it and you're set: lose 10 points per book bid.</li>
      <li>Nil: take zero books for +100, or lose 100.</li>
      <li>${opts.bags?'Every 10 bags costs 100 points.':'Bag penalty is off.'}</li>
      <li>${MODES[opts.mode].name}. Card order: ${hierarchy()}</li>
      <li>First to ${opts.target} wins. Drop to ${loseAt()} and you lose.</li>
    </ul>
    <button class="btn" id="mNew">${ONL.on?'Leave table':'Home screen'}</button>
    <button class="btn ghost" id="mSet">Settings</button>
    <button class="btn ghost" id="mHelp">Rules &amp; help</button>
    <button class="btn ghost" id="mMe">Your player &amp; tables</button>`);
  v.querySelector('#mMe').onclick=()=>{v.remove();playerSheet();};
  v.querySelector('#mS').onchange=e=>{soundOn=e.target.checked;audio();};
  v.querySelector('#mNew').onclick=()=>{v.remove(); if(ONL.on) return leaveGame(); if(ONL.joining) cancelRejoin(); openLobby();};
  v.querySelector('#mSet').onclick=()=>{v.remove();settingsSheet();};
  v.querySelector('#mHelp').onclick=()=>{v.remove();helpSheet();};
}

[1,2,3].forEach(p=>$('#pic'+p).innerHTML=avatarSVG(BOT_AV[p]));
[0,1,2,3].forEach(p=>document.querySelector(`#seat${p} .av`).insertAdjacentHTML('beforeend',`<svg class="ring" id="ring${p}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" pathLength="100"/></svg>`));
$('#meAv').onclick=()=>playerSheet(); $('#meAv').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();playerSheet();}};
renderMe();
$('#bGift').onclick=()=>giftSheet(); $('#bHint').onclick=()=>coachHint(); $('#bRen').onclick=()=>renegeSheet();
