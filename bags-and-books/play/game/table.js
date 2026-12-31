/* ---------- card element ---------- */
const PIPS={
 2:[[50,18],[50,82]],3:[[50,18],[50,50],[50,82]],4:[[34,18],[66,18],[34,82],[66,82]],
 5:[[34,18],[66,18],[50,50],[34,82],[66,82]],6:[[34,18],[66,18],[34,50],[66,50],[34,82],[66,82]],
 7:[[34,18],[66,18],[50,34],[34,50],[66,50],[34,82],[66,82]],8:[[34,18],[66,18],[50,34],[34,50],[66,50],[50,66],[34,82],[66,82]],
 9:[[34,18],[66,18],[34,39],[66,39],[50,50],[34,61],[66,61],[34,82],[66,82]],
 10:[[34,18],[66,18],[50,29],[34,39],[66,39],[34,61],[66,61],[50,71],[34,82],[66,82]]
};
function cardEl(c){
  const d=document.createElement('div'); d.className='card'+(isRed(c)?' red':''); d.dataset.id=c.id;
  const sym=SYM[dsuit(c)], lab=rankLabel(c);
  if(c.joker){
    d.classList.add('joker');
    d.innerHTML=`<div class="idx"><b>★</b></div><div class="star">★</div><div class="jk"><div>${c.joker==='big'?'BIG JOKER':'JOKER'}</div></div><div class="idx b"><b>★</b></div>`;
    return d;
  }
  let mid='';
  if(c.r===14) mid=`<div class="ace${c.s==='S'?' big':''}">${sym}</div>`;
  else if(c.r>10) mid=`<div class="face"><s>${sym}</s><em>${lab}</em><s>${sym}</s></div>`;
  else mid=PIPS[c.r].map(([x,y])=>`<div class="pp${y>55?' f':''}" style="left:${x}%;top:${y}%">${sym}</div>`).join('');
  d.innerHTML=`<div class="idx"><b>${lab}</b><span>${sym}</span></div>${mid}<div class="idx b"><b>${lab}</b><span>${sym}</span></div>`;
  return d;
}

/* ---------- geometry ---------- */
function rel(el){const r=el.getBoundingClientRect(),s=stage.getBoundingClientRect();return {x:r.left+r.width/2-s.left,y:r.top+r.height/2-s.top};}
function seatPt(p){return rel(document.querySelector(`#seat${p} .av`));}
const LAND=matchMedia('(orientation: landscape) and (max-height: 520px)');
function visFelt(){
  const f=felt.getBoundingClientRect(), s=stage.getBoundingClientRect(), ht=handEl.getBoundingClientRect().top+18;
  const bot=Math.min(f.bottom,ht);
  return {x:f.left+f.width/2-s.left, y:(f.top+bot)/2-s.top, w:f.width, h:bot-f.top};
}
function slotPt(p){
  const c=visFelt(), w=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tcw'))||58, h=w*1.4;
  const land=LAND.matches, dx=w*(land?1.3:0.8), dy=h*(land?0.42:0.48);
  if(land){const f=felt.getBoundingClientRect(), st=stage.getBoundingClientRect(); c.y=f.top-st.top+midY();}
  return [{x:c.x,y:c.y+dy},{x:c.x-dx,y:c.y},{x:c.x,y:c.y-dy},{x:c.x+dx,y:c.y}][p];
}
function place(d,pt,rot,sc){const w=d.offsetWidth,h=d.offsetHeight;d.style.transform=`translate(${pt.x-w/2}px,${pt.y-h/2}px) rotate(${rot}deg) scale(${sc})`;}
function sizeTable(){
  const v=visFelt();
  const tcw=Math.round(Math.max(LAND.matches?30:44,LAND.matches?Math.min(66,v.w/(innerHeight<380?11.5:9),(midGap()-12)/(1.4*1.84)):Math.min(74,v.w/6.2,v.h/5.6)));
  document.documentElement.style.setProperty('--tcw',tcw+'px');
  felt.style.setProperty('--cy',midY()+'px');
}
/* room between the bottom of your partner's seat and the top of yours, so played cards never cover anyone */
function lowEdge(){ /* the lowest point played cards may reach */
  if(LAND.matches){ const f=felt.getBoundingClientRect(), ht=handEl.getBoundingClientRect().top+18, me=document.querySelector('#seat0').getBoundingClientRect().top;
    return Math.min(f.bottom-f.height*0.07,ht,me||1e9)-6; }
  return document.querySelector('#seat0 .av').getBoundingClientRect().top;
}
function midGap(){
  const a=document.querySelector('#seat2').getBoundingClientRect();
  return Math.max(80,lowEdge()-a.bottom);
}
/* halfway between your partner's picture and yours, so all four players sit evenly around the table */
function midY(){
  const f=felt.getBoundingClientRect(), a=document.querySelector('#seat2').getBoundingClientRect();
  if(!a.height) return visFelt().h/2;
  return (a.bottom+lowEdge())/2-f.top;
}

/* ---------- rendering ---------- */
function renderHand(animate,offset=0){
  if(!G) return;
  handEl.innerHTML='';
  const h=G.hands[0], W=handEl.clientWidth;
  const land=LAND.matches;
  const cw=Math.round(Math.max(44,Math.min(80,W/(land?6.6:5.1),land?innerHeight*(innerHeight<320?0.16:0.19):999)));
  const ov=land?Math.round(cw*0.22):0;
  handEl.style.marginTop=(land?-ov:4)+'px'; stage.style.setProperty('--ov',ov+'px');
  handEl.style.setProperty('--cw',cw+'px'); handEl.style.height=Math.round(cw*1.4+(land?30:28))+'px';
  const n=h.length, step=n>1?Math.min(cw*(land?0.74:0.62),(W-cw)/(n-1)):0, x0=(W-(cw+step*(n-1)))/2;
  const myTurn=G.phase==='play'&&G.turn===0&&!busy;
  const ok=myTurn&&!realOn()?new Set(legal(0).map(c=>c.id)):null;
  h.forEach((c,i)=>{
    const d=G.hideHand?Object.assign(document.createElement('div'),{className:'card back'}):cardEl(c); d.style.left=(x0+i*step)+'px'; d.style.top='18px'; d.style.zIndex=i;
    if(ok){ if(ok.has(c.id)) d.classList.add('playable'); else d.classList.add('dim'); }
    if(sel===c.id) d.classList.add('up');
    if(animate){d.classList.add('deal');d.style.animationDelay=(reduce?0:offset+i*70)+'ms';}
    d.setAttribute('role','button'); d.setAttribute('aria-label',(c.joker?(c.joker+' joker'):rankLabel(c)+' of '+({S:'spades',H:'hearts',C:'clubs',D:'diamonds'})[c.s]));
    if(G.hideHand){handEl.appendChild(d);return;}
    d.tabIndex=0; d.onclick=()=>tapCard(c); d.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tapCard(c);}};
    handEl.appendChild(d);
  });
}
function bidTxt(p){const b=G.bids[p]; if(b!==null&&b!==0&&G.teamBid&&G.teamBid[teamOf(p)]!=null) return 'Team '+G.teamBid[teamOf(p)]; return b===null?'—':(b===0?(G.blind&&G.blind[p]?'Blind nil':'Nil'):b);}
function renderSeats(){
  for(let p=0;p<4;p++){
    const ch=$('#ch'+p), b=G.bids[p];
    ch.classList.toggle('nil',b===0);
    const sg=window.sigFor?sigFor(p):'';
    ch.innerHTML=(partnersOn()?`Bid <b>${bidTxt(p)}</b> · Books <b>${G.tricks[p]}</b>`:`<b>${G.scores[p]}</b> pts · Bid <b>${bidTxt(p)}</b> · <b>${G.tricks[p]}</b>`)+(p===0?sg:'');
    if(p){const nm=document.querySelector(`#seat${p} .nm`); nm.innerHTML=esc(NAMES[p])+sg+(p===2?`<i>${partnersOn()?'Partner':'Rival'}</i>`:'');}
    const seat=$('#seat'+p);
    seat.classList.toggle('active',(G.phase==='play'||G.phase==='bid')&&G.turn===p&&!G.over);
    seat.classList.toggle('dealer',G.dealer===p);
    if(p) $('#cnt'+p).textContent=G.hands[p].length;
  }
  const team=(t)=>{
    const a=G.bids[t],c=G.bids[t+2], bids=[a,c].filter(x=>x!==null&&x!==0);
    const bidStr=(a===null&&c===null)?'':`Bid ${bids.reduce((x,y)=>x+y,0)}${(a===0||c===0)?((G.blind[t]||G.blind[t+2])?'+blind':'+nil'):''} · Took ${G.tricks[t]+G.tricks[t+2]}<br>`;
    return bidStr+`${G.bags[t]} bag${G.bags[t]===1?'':'s'}`;
  };
  if(partnersOn()){
    $('#lbUs').textContent='Us'; $('#lbThem').textContent='Them';
    $('#scUs').textContent=G.scores[0]; $('#scThem').textContent=G.scores[1];
    $('#dtUs').innerHTML=team(0); $('#dtThem').innerHTML=team(1);
  } else {
    const lead=[1,2,3].reduce((a,b)=>G.scores[b]>G.scores[a]?b:a,1);
    $('#lbUs').textContent='You'; $('#lbThem').textContent=NAMES[lead];
    $('#scUs').textContent=G.scores[0]; $('#scThem').textContent=G.scores[lead];
    $('#dtUs').innerHTML=`${G.bags[0]} bag${G.bags[0]===1?'':'s'}<br>To ${opts.target}`; $('#dtThem').innerHTML='Top rival<br>Free-for-all';
  }
}
function status(t){$('#status').textContent=t||'';}
let toastT;
function toast(t,ms=2200){const el=$('#toast');el.textContent=t;el.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('on'),ms);}
const bubT=[];
function say(p,t,ms=2600,force){if(ONL.on&&p!==0&&!force&&oHuman(p))return;if(MUTED.has(p)||(PROFILE.blocked||[]).includes(NAMES[p]))return;const b=$('#bub'+p), st=$('#seat'+p);b.textContent=t;b.classList.add('on');st.classList.add('talk');clearTimeout(bubT[p]);bubT[p]=setTimeout(()=>{b.classList.remove('on');st.classList.remove('talk');},ms);fitBub(b);}
function fitBub(b){ /* keep the whole bubble on the table, away from the rounded rail */
  b.style.marginLeft='0px'; b.style.marginTop='0px';
  const r=b.getBoundingClientRect(), f=felt.getBoundingClientRect(), st=stage.getBoundingClientRect();
  const L=Math.max(st.left,f.left)+(LAND.matches?f.height*0.12:6), R=Math.min(st.right,f.right)-(LAND.matches?f.height*0.12:6);
  const T=Math.max(st.top,LAND.matches?f.top+10:st.top)+4, B=(LAND.matches?f.bottom-12:st.bottom)-4;
  let dx=0, dy=0;
  if(r.right>R) dx=R-r.right; if(r.left+dx<L) dx=L-r.left;
  if(r.bottom>B) dy=B-r.bottom; if(r.top+dy<T) dy=T-r.top;
  b.style.marginLeft=dx+'px'; b.style.marginTop=dy+'px'; }
const pick=a=>a[Math.floor(Math.random()*a.length)];
const MUTED=new Set();
const isPartner=p=>partnersOn()&&p===2;
const oppSeat=()=>pick(partnersOn()?[1,3]:[1,2,3]);
/* ---------- 15-second turn clock ---------- */
const TURN_MS=15000;
const clock={t:null,tick:null,p:-1,label:'',last:0,paused:false};
function stopClock(){
  clearTimeout(clock.t);clearInterval(clock.tick);clock.p=-1;
  document.querySelectorAll('.ring').forEach(r=>{r.classList.remove('run','low');const c=r.firstElementChild;c.style.transition='none';c.style.strokeDashoffset='0';});
  const bs=$('#bidSec'); if(bs){bs.textContent='';bs.classList.remove('low');}
}
function startClock(p,onTimeout,label,ms){
  ms=ms||TURN_MS;
  stopClock(); if(!opts.timer) return;
  clock.p=p; clock.label=label||''; clock.last=0;
  const ring=$('#ring'+p), c=ring.firstElementChild;
  ring.classList.add('run'); c.getBoundingClientRect();
  c.style.transition=`stroke-dashoffset ${ms}ms linear, stroke .3s`; c.style.strokeDashoffset='100';
  const end=Date.now()+ms;
  const upd=()=>{
    const s=Math.max(0,Math.ceil((end-Date.now())/1000));
    if(s<=3) ring.classList.add('low');
    if(p===0){
      if(clock.label) status(`${clock.label} · ${s}`);
      const bs=$('#bidSec'); if(!$('#bidPanel').hidden){bs.textContent=`· ${s}`;bs.classList.toggle('low',s<=3);}
      if(s<=3&&s>0&&s!==clock.last) tick(s===1);
    }
    clock.last=s;
  };
  upd(); clock.tick=setInterval(upd,200);
  if(onTimeout) clock.t=setTimeout(()=>{stopClock();onTimeout();},ms);
}
function userClock(){
  if(!G||G.turn!==0||busy) return;
  const lb=document.getElementById('lobby'); if(lb&&!lb.hidden&&!ONL.on) return;
  /* one clock per turn: opening menus, chatting or sending gifts never buys extra time */
  const key=`${G.handNo}.${G.phase}.${G.phase==='play'?G.played.size:0}`;
  let ms=ONL.on?turnMs():TURN_MS;
  if(G.myDl&&G.myDl.key===key) ms=Math.min(ms,Math.max(800,G.myDl.end-Date.now())); else G.myDl={key,end:Date.now()+ms};
  if(G.phase==='bid'&&!$('#bidPanel').hidden) startClock(0,()=>{toast("Time's up. Coach bid for you.");submitBid(Math.max(1,suggestBid(0)));},undefined,ms); /* never auto-nil */
  else if(G.phase==='play') startClock(0,()=>{toast("Time's up. Played a card for you.");sel=null;playMine(botChoose(0));},G.trick.length?'Your play':'Your lead',ms);
}
const loseAt=()=>opts.target===100?-100:-200;
/* how far a game goes: partner games 100/250/300/500, free-for-all 100/250 */
const targetsFor=m=>m==='ffa'?[100,250]:[100,250,300,500];
const okTarget=(m,t)=>targetsFor(m).includes(t)?t:(m==='ffa'?100:300);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);

/* ---------- your player ---------- */
function renderMe(){
  NAMES[0]=PROFILE.name||'You';
  const li=lvlInfo(PROFILE.xp), seat=$('#seat0');
  $('#pic0').innerHTML=avatarSVG(PROFILE.av);
  $('#meName').textContent=NAMES[0];
  $('#meLv').textContent=li.L;
  seat.style.setProperty('--tier',rankColor());
  $('#meAv').setAttribute('aria-label',`Your player, ${RANKS[rankOf(PROFILE.rp)].n} badge`);
  const b=$('#meBoost'), hot=PROFILE.streak>0;
  b.hidden=!hot; b.textContent=hot?`🔥 ×${boostMult()} XP`:'';
  seat.classList.toggle('hot',hot);
}
function floatXP(n){
  const p=seatPt(0), el=document.createElement('div'); el.className='xpf'; el.textContent=`+${n} XP`;
  el.style.left=p.x+'px'; el.style.top=(p.y-20)+'px'; stage.appendChild(el); setTimeout(()=>el.remove(),1700);
}
function meRow(){
  const li=lvlInfo(PROFILE.xp);
  return `<div class="me-row"><div class="av" style="--tier:${rankColor()}"><div class="pic">${avatarSVG(PROFILE.av)}</div><span class="lv">${li.L}</span></div>
    <div><div class="t">${esc(NAMES[0])}</div><div class="d">Level ${li.L} · ${titleFor(li.L)}${PROFILE.streak?` · 🔥 ${PROFILE.streak} win streak`:''}</div></div>
    <button data-edit>Edit</button></div>`;
}
function ownsAv(k,v){
  if(k==='look'||k==='skin'||((k==='facial'||k==='acc')&&v==='none')) return true;
  const o=PROFILE.owned||[]; return o.includes(`av:${k}:${v}`)||(k==='acc'&&o.includes('acc:'+v));
}
const avCost=(k,v)=>k==='acc'?(AV_COST.acc[v]||0):(AV_COST[k]||0);
function grantAv(a){ const o=PROFILE.owned||(PROFILE.owned=[]);
  ['hair','hc','facial','shirt','acc'].forEach(k=>{ if(a[k]!==undefined&&!ownsAv(k,a[k])) o.push(`av:${k}:${a[k]}`); }); }
/* players from before styles cost coins keep what they're wearing */
if(!PROFILE.avInit){ if(PROFILE.handle||PROFILE.hands>0) grantAv(PROFILE.av); PROFILE.avInit=true; }
function buyStyle(k,x,done){
  const price=avCost(k,x), label=k==='hc'?'hair color':k==='shirt'?'shirt color':((k==='hair'?HAIR:k==='facial'?FACIAL:ACC).find(r=>r[0]===x)||[0,'style'])[1];
  const prev=Object.assign({},PROFILE.av,{[k]:x}); if(k==='facial'&&x!=='none') prev.look='m';
  const v=sheet(`<h2>Unlock ${esc(label)}?</h2><div class="buyav"><div class="lkpic">${avatarSVG(prev)}</div></div>
    <p class="lede" style="text-align:center">🪙 <b>${price.toLocaleString()}</b> coins · you have ${PROFILE.coins.toLocaleString()}<br>Once it’s unlocked you can switch back to it any time for free.</p>
    <button class="btn" id="bGo">${PROFILE.coins>=price?'Unlock it':'Get more coins'}</button><button class="btn ghost" id="bNo">Not now</button>`,{mid:true});
  v.querySelector('#bNo').onclick=()=>v.remove();
  v.querySelector('#bGo').onclick=()=>{ v.remove();
    if(PROFILE.coins<price) return done(false);
    PROFILE.coins-=price; (PROFILE.owned||(PROFILE.owned=[])).push(`av:${k}:${x}`); refreshMeta(); chime(true); toast(`${label} unlocked!`,2000); done(true); };
}
/* first time: him or her, skin tone, and a free starter look */
function lookSheet(done){
  if(document.getElementById('lookS')) return;
  let look=PROFILE.av.look==='f'?'f':'m', skin=PROFILE.av.skin, pick=0;
  const full=s=>Object.assign({look,skin,hc:0,facial:'none',acc:'none',shirt:look==='f'?4:1},s);
  const v=sheet(`<div id="lookS"><h2>Make your player</h2>
    <p class="lede">Pick a starting look. It’s free. Later you can restyle with coins.</p>
    <div class="pk lkg" id="lkG"><button data-g="m">Him</button><button data-g="f">Her</button></div>
    <div class="pk" id="lkS">${SKIN.map((c,i)=>`<button class="sw8" data-s="${i}" style="background:${c}" aria-label="Skin tone ${i+1}"></button>`).join('')}</div>
    <div class="lkGrid" id="lkP"></div>
    <button class="btn" id="lkGo">This is me</button></div>`,{mid:true,noClose:true});
  const draw=()=>{
    v.querySelectorAll('#lkG button').forEach(b=>b.classList.toggle('on',b.dataset.g===look));
    v.querySelectorAll('#lkS button').forEach(b=>b.classList.toggle('on',+b.dataset.s===skin));
    v.querySelector('#lkP').innerHTML=STARTERS[look].map((st,i)=>`<button class="lkC${i===pick?' on':''}" data-i="${i}" aria-label="Look ${i+1}"><div class="lkpic">${avatarSVG(full(st))}</div></button>`).join('');
    v.querySelectorAll('.lkC').forEach(b=>b.onclick=()=>{pick=+b.dataset.i; cardTap&&cardTap(0.2); draw();});
  };
  v.querySelectorAll('#lkG button').forEach(b=>b.onclick=()=>{look=b.dataset.g; pick=0; draw();});
  v.querySelectorAll('#lkS button').forEach(b=>b.onclick=()=>{skin=+b.dataset.s; draw();});
  v.querySelector('#lkGo').onclick=()=>{ audio(); PROFILE.av=full(STARTERS[look][pick]); grantAv(PROFILE.av); PROFILE.looked=true; saveProfile(); renderMe();
    if(ONL.on===false&&FB&&PROFILE.handle) FB.F.setDoc(FB.F.doc(FB.db,'users',FB.uid),{n:PROFILE.handle,av:cleanAv(PROFILE.av),at:FB.F.serverTimestamp()}).catch(()=>{});
    v.remove(); chime(true); if(done) done(); };
  draw();
}
function playerSheet(after){
  const sw=(k,arr)=>arr.map((c,i)=>`<button class="sw8${ownsAv(k,i)?'':' lockd'}" data-v="${i}" style="background:${c}" aria-label="${k} ${i+1}${ownsAv(k,i)?'':', locked'}"></button>`).join('');
  const ch=(k,arr)=>arr.map(([v,l])=>`<button data-v="${v}">${ownsAv(k,v)?l:`🔒 ${l} · ${avCost(k,v).toLocaleString()}`}</button>`).join('');
  const v=sheet(`
    <div class="prof"><div class="big" id="pBig"><div class="pic" id="pPic"></div><span class="lv" id="pLv"></span></div>
      <div class="who"><div class="hdl">${PROFILE.handle?`<b>@${esc(PROFILE.handle)}</b>`:`<b>${esc(PROFILE.name)}</b>`}<button class="linkb" id="pChg">${PROFILE.handle?'Change':'Pick a username'}</button>${PROFILE.handle?`<button class="linkb" id="pPin">${PROFILE.pinOn?'PIN':'Set PIN'}</button>`:''}</div>${PROFILE.wkBadge&&PROFILE.wkBadge.until>Date.now()?`<div class="wkb">🏆 #${PROFILE.wkBadge.place} in ${esc((TOUR_TIERS.find(t=>t.k===PROFILE.wkBadge.tier)||{n:'the Weekend Tournament'}).n)}</div>`:''}<div class="ttl" id="pTtl"></div><div class="myrt" id="pRt"></div></div></div>
    <div class="bar"><i id="pBar"></i></div><div class="xpl" id="pXp"></div>
    <button class="btn" id="pStats" style="margin:10px 0 4px">📊 My stats</button>
    <div class="recs">${[['classic','Classic'],['jjdd','JJDD'],['ffa','Free-for-All'],['cup','Weekend Cup']].map(([k,l])=>{const r=(PROFILE.modeStats||{})[k]||{w:0,l:0};return `<span>${l} <b>${r.w}–${r.l}</b></span>`;}).join('')}${PROFILE.trophies?`<span>🏆 <b>${PROFILE.trophies}</b></span>`:''}</div>
    <p class="avnote">Him/her and skin tone are free. Styles unlock once with coins, then they’re yours. You have <b id="pCoins">${PROFILE.coins.toLocaleString()}</b> coins.</p>
    <h4>Look</h4><div class="pk" data-k="look"><button data-v="m">Him</button><button data-v="f">Her</button></div>
    <h4>Skin</h4><div class="pk" data-k="skin">${sw('skin',SKIN)}</div>
    <h4>Hair</h4><div class="pk" data-k="hair">${ch('hair',HAIR)}</div>
    <h4>Hair color</h4><div class="pk" data-k="hc">${sw('hc',HAIRC)}</div>
    <div id="pFace"><h4>Face</h4><div class="pk" data-k="facial">${ch('facial',FACIAL)}</div></div>
    <h4>Extras</h4><div class="pk" data-k="acc">${ch('acc',ACC.filter(([k])=>!SEASON_ACC[k]||ownsAv('acc',k)||(seasonTheme()&&seasonTheme().id===SEASON_ACC[k])))}</div>
    <h4>Shirt</h4><div class="pk" data-k="shirt">${sw('shirt',SHIRT)}</div>
    <h4>Table</h4><div class="themes" id="pThemes"></div>
    <h4>Cards</h4><div class="themes decks" id="pDecks"></div>
    <button class="btn" id="pDone">Done</button>`,{noClose:!!after});
  const sync=()=>{
    const li=lvlInfo(PROFILE.xp);
    v.querySelector('#pPic').innerHTML=avatarSVG(PROFILE.av);
    v.querySelector('#pBig').style.setProperty('--tier',rankColor());
    v.querySelector('#pLv').textContent=li.L;
    v.querySelector('#pTtl').textContent=`Level ${li.L} · ${titleFor(li.L)}`;
    v.querySelector('#pBar').style.width=Math.round(li.into/li.need*100)+'%';
    v.querySelector('#pXp').innerHTML=`<span><em>${li.into}</em> / ${li.need} XP to level ${li.L+1}</span>${PROFILE.streak?`<span>🔥 Win streak boost <em>×${boostMult()}</em></span>`:'<span>Win a game to start an XP boost</span>'}`;
    v.querySelectorAll('.pk').forEach(g=>{const k=g.dataset.k;g.querySelectorAll('button').forEach(b=>b.classList.toggle('on',String(k==='look'?(PROFILE.av.look||'m'):PROFILE.av[k])===b.dataset.v));});
    v.querySelector('#pFace').hidden=PROFILE.av.look==='f'; {const c=v.querySelector('#pCoins'); if(c) c.textContent=PROFILE.coins.toLocaleString();}
    v.querySelector('#pThemes').innerHTML=THEMES.filter(t=>!t.season||inSeason(t)).map(t=>{const lock=!themeOpen(t,li.L);
      const why=t.vip?'VIP Club table':`Level ${t.lvl}${SHOP_THEMES[t.id]?` or ${SHOP_THEMES[t.id].toLocaleString()} coins`:''}`;
      if(t.season) return `<button class="th hol${PROFILE.theme===t.id?' on':''}" data-t="${t.id}"><div class="mini" style="background:${t.v['--rail-bg']}"><i style="background:${t.v['--felt-bg']}"></i></div>
        <span class="nm2">🎉 ${t.name}</span><span class="lk">${PROFILE.theme===t.id?'At the table':'Free until '+seasonEnd(t)}</span></button>`;
      return `<button class="th${PROFILE.theme===t.id?' on':''}" data-t="${t.id}" ${lock?'disabled':''} style="--twood:${t.v['--wood']}">
        <div class="mini" style="background:${t.v['--rail-bg']}"><i style="background:${t.v['--felt-bg']}"></i></div>
        <span class="nm2">${t.name}</span><span class="lk">${lock?why:(PROFILE.theme===t.id?'At the table':'Unlocked')}</span></button>`;}).join('');
    v.querySelectorAll('#pThemes .th').forEach(b=>b.onclick=()=>{applyTheme(b.dataset.t);saveProfile();sync();});
    v.querySelector('#pDecks').innerHTML=DECKS.filter(d=>!d.season||owns('deck:'+d.id)||(seasonTheme()&&seasonTheme().id===d.season)).map(d=>{const open=deckOpen(d,li.L), on=(PROFILE.deck||'classic')===d.id;
      const why=`Level ${d.lvl}${d.cost?` or ${d.cost.toLocaleString()} coins`:''}`;
      return `<button class="th dk${on?' on':''}${open?'':' locked'}" data-d="${d.id}" style="${Object.entries(d.v).map(([k,x])=>k+':'+x).join(';')}">
        <div class="dmini ${d.cls||''}"><span class="red">A♥</span><span>K♠</span><i></i></div>
        <span class="nm2">${d.name}</span><span class="lk">${on?'In your hand':(open?'Unlocked':why)}</span></button>`;}).join('');
    v.querySelectorAll('#pDecks .th').forEach(b=>b.onclick=()=>{const d=DECKS.find(x=>x.id===b.dataset.d);
      if(!deckOpen(d,li.L)){ if(!d.cost){toast(`Reach level ${d.lvl} to earn this deck.`);return;}
        if(PROFILE.coins<d.cost){toast(`You need ${d.cost.toLocaleString()} coins, or reach level ${d.lvl}.`,2600);return;}
        PROFILE.coins-=d.cost; PROFILE.owned.push('deck:'+d.id); refreshMeta(); toast(`${d.name} deck unlocked!`); }
      PROFILE.deck=d.id; applyTheme(PROFILE.theme); saveProfile(); sync(); if(G) renderHand();});
    renderMe();
  };
  v.querySelectorAll('.pk').forEach(g=>g.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    const k=g.dataset.k, val=b.dataset.v;
    const x=(k==='skin'||k==='hc'||k==='shirt')?+val:val;
    const wear=()=>{ PROFILE.av[k]=x; if(k==='look'&&x==='f') PROFILE.av.facial='none'; saveProfile(); renderMe(); sync(); };
    if(ownsAv(k,x)) return wear();
    buyStyle(k,x,l=>{ if(l) wear(); else {v.remove(); openShop();} });}));
  v.querySelector('#pChg').onclick=()=>{v.remove(); onboard(true);};
  v.querySelector('#pStats').onclick=()=>{ v.remove(); statsSheet(FB&&FB.uid,PROFILE.handle||PROFILE.name,PROFILE.av,true); };
  {const pp=v.querySelector('#pPin'); if(pp) pp.onclick=()=>{v.remove(); pinSheet(false);};}
  myRatingLine(v.querySelector('#pRt'));
  v.querySelector('#pDone').onclick=()=>{v.remove(); if(after) after();};
  sync();
  return v;
}

/* trash talk */
const LINES={
  oppWin:["That's ours. Count it.","Keep feeding me books.","Too easy.","Y'all see that?","Write that down.","Mine. Thank you."],
  oppCut:["Cut! ✂️","Snip snip.","Didn't see that coming, huh?","Trump card, baby."],
  partWin:["That's my partner!","Book!","We cooking now.","Run it!","I got you."],
  partCut:["Cut! Watch me work.","I was out of that, partner."],
  oppLose:["Lucky.","Okay… I see you.","Shuffle better next time.","Don't get comfortable."],
  oppSet:["Set! Pay up 😂","Y'all bid with your eyes closed?","That's a set. Next!","Bags AND a set? Rough."],
  oppGotSet:["Run it back.","That deal was rigged.","Whatever. Next hand.","Don't celebrate yet."],
  partSet:["We set 'em! 🔥","Told you we had 'em.","That's how we do it."],
  partGotSet:["My fault, partner.","We'll get it back.","Shake it off."],
  nilBid:["Nil? Bold.","We coming for that nil.","Nil… okay, we'll see."],
  reply:["Talk is cheap. Play a card.","Big words from the losing side.","Keep talking, I'm keeping books.","Who taught you to bid?","Say less."],
  partReply:["Facts.","Tell 'em, partner!","Let's work."]
};
const QUICK=["Y'all getting set 😤","Bags on bags!","That's a cut!","Pay attention, partner","Run a Boston","Lucky card","Who taught you to bid?","Good game"];

