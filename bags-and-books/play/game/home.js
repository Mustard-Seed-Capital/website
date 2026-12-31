/* ===== Home screen, game modes, tables, tournament, daily loop, shop, safety ===== */
const MODES={
  classic:{name:'Classic Spades',short:'Classic',sub:'Partners · Ace of spades high',desc:'The game you know. You and Nae against Dre and Big Ray.'},
  jjdd:{name:'Joker Joker Deuce Deuce',short:'Joker Joker Deuce Deuce',sub:'Partners · Jokers and deuces on top',desc:'Big Joker, Little Joker, 2♦ and 2♠ are the four highest spades. The 2♥ and 2♣ come out.'},
  ffa:{name:'Free-for-All',short:'Free-for-All',sub:'No partners · First to 100',desc:'Four players, no partners. Every book is yours alone. First to 100 wins.'}
};
const TOUR_ROUNDS=['Opening round','Semifinal','Final'];
const TOUR_FEE=200;
const OPP_SETS=[
  [{n:'Dre',av:{skin:3,hair:'fade',hc:0,facial:'goatee',acc:'chain',shirt:6}},{n:'Big Ray',av:{skin:2,hair:'cap',hc:3,facial:'beard',acc:'shades',shirt:0}}],
  [{n:'Tasha',av:{skin:1,hair:'braids',hc:1,facial:'none',acc:'earrings',shirt:2}},{n:'Moe',av:{skin:5,hair:'bald',hc:0,facial:'beard',acc:'glasses',shirt:5}}],
  [{n:'Unc',av:{skin:4,hair:'fade',hc:3,facial:'stache',acc:'chain',shirt:7}},{n:'Pops',av:{skin:2,hair:'cap',hc:3,facial:'beard',acc:'none',shirt:3}}]
];
const BOT_INFO={Dre:[12,'Gold'],Nae:[15,'Platinum'],'Big Ray':[9,'Silver'],Tasha:[18,'Platinum'],Moe:[14,'Gold'],Unc:[24,'Diamond'],Pops:[21,'Diamond']};
function setOpps(i){
  const set=OPP_SETS[i]||OPP_SETS[0];
  NAMES[1]=set[0].n; NAMES[3]=set[1].n;
  $('#pic1').innerHTML=avatarSVG(set[0].av); $('#pic3').innerHTML=avatarSVG(set[1].av);
  if(G) renderSeats();
}
const LOGIN=[100,150,200,250,300,400,750];
const MISSIONS=[
  {id:'win1',t:'Win a game',k:'gameWin',g:1,r:150},
  {id:'books20',t:'Take 20 books',k:'books',g:20,r:100},
  {id:'bid4',t:"Make your bid 4 times",k:'bidMade',g:4,r:100},
  {id:'set2',t:'Set the other side twice',k:'setThem',g:2,r:120},
  {id:'cut3',t:'Cut 3 books with a spade',k:'cut',g:3,r:80},
  {id:'nil1',t:'Make a nil bid',k:'nil',g:1,r:150},
  {id:'hand5',t:'Win 5 hands',k:'handWin',g:5,r:100},
  {id:'games2',t:'Finish 2 games',k:'games',g:2,r:80}
];
const SHOP_THEMES={cookout:1500,royal:2500};
const SHOP=[
  {id:'acc:headphones',name:'Studio headphones',price:800,kind:'Avatar'},
  {id:'acc:crown',name:'Gold crown',price:2000,kind:'Avatar'},
  {id:'talk:cookout',name:'Cookout Talk pack',price:600,kind:'Trash talk'},
  {id:'theme:cookout',name:'Cookout table',price:1500,kind:'Table'},
  {id:'theme:royal',name:'Royal Purple table',price:2500,kind:'Table'}
];
const THROWS=[{k:'tomato',e:'🍅',n:'Tomato',c:10},{k:'egg',e:'🥚',n:'Egg',c:10},{k:'salt',e:'🧂',n:'Salty',c:10},{k:'ice',e:'🧊',n:'Ice cold',c:10},{k:'wing',e:'🍗',n:'Wing',c:10},
  {k:'turkey',e:'🦃',n:'Turkey',c:15,sea:'harvest'},{k:'yams',e:'🍠',n:'Sweet potato',c:10,sea:'harvest'},{k:'snow',e:'❄️',n:'Snowball',c:10,sea:'holiday'},{k:'present',e:'🎁',n:'Present',c:20,sea:'holiday'},
  {k:'pie',e:'🥧',n:'Pie',c:15},{k:'fire',e:'🔥',n:'On fire',c:15},{k:'rose',e:'🌹',n:'Rose',c:20},{k:'rain',e:'💸',n:'Make it rain',c:25},{k:'bubbly',e:'🍾',n:'Bubbly',c:30},{k:'crown',e:'👑',n:'Crown',c:40},{k:'trophy',e:'🏆',n:'Trophy',c:50}];
/* quick reactions pop up over a player: hype your partner up or let them know */
const REACTS=[{k:'r_clap',e:'👏',n:'Nice',c:5,g:1},{k:'r_100',e:'💯',n:'100',c:5,g:1},{k:'r_goat',e:'🐐',n:'GOAT',c:5,g:1},{k:'r_flex',e:'💪',n:'Strong',c:5,g:1},{k:'r_pray',e:'🙏',n:'Thank you',c:5,g:1},{k:'r_cool',e:'😎',n:'Cool',c:5,g:1},
  {k:'r_facepalm',e:'🤦',n:'Really?',c:5,g:0},{k:'r_mad',e:'😤',n:'Mad',c:5,g:0},{k:'r_clown',e:'🤡',n:'Clown',c:5,g:0},{k:'r_cap',e:'🧢',n:'Cap',c:5,g:0},{k:'r_sleep',e:'😴',n:'Wake up',c:5,g:0},{k:'r_eyes',e:'👀',n:'I see you',c:5,g:0}];
const GIFTS=THROWS.concat(REACTS);
const REACT_BACK={good:['Appreciate you 🙏','I got you','That’s what I do 😎','Say less'],bad:['My bad 😩','Relax, I got a plan','Watch the next one','Don’t start 😂']};
const THROW_BACK={turkey:['Gobble gobble 😂','Save me the drumstick 🦃'],yams:['Them yams was good tho 🍠'],snow:['Cold! ❄️','Oh it’s a snowball fight now'],present:['For me?! 🎁','Aww you shouldn’t have'],tomato:['Oh you got jokes 😂','Keep that energy at the table','Wipe that off and watch your books'],salt:['Salty? I’m just winning 😂','Pass the pepper too'],fire:['I know I’m hot 🔥','Too hot to handle'],rain:['Make it rain! 💸','Big spender over here'],crown:['Bow down 👑','Royalty at the table']};
function doThrow(p,k,v){
  const t=GIFTS.find(x=>x.k===k), now=Date.now();
  if(!G||G.phase==='idle'){toast('Start a game first.');return;}
  if(now-(throwAt.last||0)<3000){toast('Easy, one at a time 😂');return;}
  if(PROFILE.coins<t.c){toast(`You need ${t.c} coins for that. Grab more in the Shop.`,2600);return;}
  PROFILE.coins-=t.c; saveProfile(); refreshMeta(); throwAt.last=now; if(v) v.remove(); audio();
  throwAt(0,p,t.k);
  if(ONL.on) post('t.'+now.toString(36)+Math.random().toString(36).slice(2,6),{s:ONL.me,to:toA(p),k:t.k});
  else later(()=>say(p,pick(t.k.startsWith('r_')?REACT_BACK[t.g?'good':'bad']:(THROW_BACK[t.k]||THROW_BACK.tomato)),2400),900);
}
function giftGrids(){
  const btn=t=>`<button data-k="${t.k}" ${PROFILE.coins<t.c?'class="cant"':''}><span>${t.e}</span><small>${t.n}</small><em>${coinIcon()}${t.c}</em></button>`;
  const st=seasonTheme(), sea=THROWS.filter(t=>t.sea&&st&&t.sea===st.id);
  return `<h4>Reactions</h4><div class="thr rx">${REACTS.map(btn).join('')}</div>${sea.length?`<h4>${st.deco[1]||''} ${st.name.replace(' Table','')} specials</h4><div class="thr">${sea.map(btn).join('')}</div>`:''}<h4>Throw something</h4><div class="thr">${THROWS.filter(t=>!t.sea).map(btn).join('')}</div>`;
}
/* the gift button on the table: pick a player, then what to throw */
function giftSheet(to){
  if(!G||G.phase==='idle'){toast('Start a game first.');return;}
  if(ONL.spec){toast('You’re watching, so you can’t throw.');return;}
  to=to||1;
  const v=sheet('<div id="gift"></div>',{mid:true});
  const draw=()=>{
    v.querySelector('#gift').innerHTML=`<h2>Send something</h2>
      <p class="lede">Pick who it’s for, then send a reaction or throw something. Everyone at the table sees it. You have <span class="coin-pill">${coinIcon()}${fmt(PROFILE.coins)}</span></p>
      <div class="gpick">${[1,2,3].map(p=>`<button data-p="${p}" class="${to===p?'on':''}"><div class="gav">${$('#pic'+p).innerHTML}</div><b>${esc(nmOf(p))}</b><small>${isPartner(p)?'Partner':(partnersOn()?'Opponent':'Rival')}</small></button>`).join('')}</div>
      ${giftGrids()}
      <p class="fine">Tip: tap the 🎁 on anyone’s picture to throw at them fast.</p>`;
    v.querySelectorAll('.gpick button').forEach(b=>b.onclick=()=>{to=+b.dataset.p; draw();});
    v.querySelectorAll('.thr button').forEach(b=>b.onclick=()=>doThrow(to,b.dataset.k,v));
  };
  draw();
}
function throwAt(a,b,k){
  const t=GIFTS.find(x=>x.k===k); if(!t||!G) return;
  if(k.startsWith('r_')){ // reaction: pops up over the player
    const B=seatPt(b), el=document.createElement('div'); el.className='reactfx'; el.innerHTML=`${t.e}<small>${esc(nmOf(a))}</small>`;
    el.style.left=B.x+'px'; el.style.top=B.y+'px'; stage.appendChild(el); cardTap(0.5); chime(!!t.g);
    setTimeout(()=>el.remove(),2200); return;
  }
  const A=seatPt(a), B=seatPt(b), el=document.createElement('div'); el.className='throwfx'; el.textContent=t.e; stage.appendChild(el);
  const put=(pt,sc,r)=>{el.style.transform=`translate(${pt.x-24}px,${pt.y-24}px) scale(${sc}) rotate(${r}deg)`;};
  const dur=reduce?80:700, mid={x:(A.x+B.x)/2,y:Math.min(A.y,B.y)-90};
  put(A,.5,0); el.getBoundingClientRect(); cardSwish(0.5,0,0.25);
  requestAnimationFrame(()=>{el.style.transition=`transform ${dur/2}ms ease-out`; put(mid,1.35,k==='crown'?0:220);
    setTimeout(()=>{el.style.transition=`transform ${dur/2}ms ease-in`; put(B,1.1,k==='crown'?0:420);},dur/2);});
  setTimeout(()=>{cardTap(1); if(soundOn&&AC) burst(AC.currentTime,0.16,{type:'lowpass',f0:k==='rain'?2400:500,vol:0.2});
    el.classList.add(k==='crown'?'land':'splat'); setTimeout(()=>{el.remove(); giftStay(b,t.e);},1100);},dur);
}
/* the gift sits on the player's picture for ~10s so they can show it off */
function giftStay(b,e){
  const p=typeof b==='number'?b:0; const av=document.querySelector(`#seat${p} .av`)||document.querySelector(`#pic${p}`);
  if(!av) return;
  av.querySelectorAll('.giftstay').forEach(x=>x.remove());
  const g=document.createElement('div'); g.className='giftstay'; g.textContent=e; av.appendChild(g);
  setTimeout(()=>g.classList.add('out'),9200); setTimeout(()=>g.remove(),10000);
}
const QUICK_EXTRA=["Pass the hot sauce, this hand is spicy 🌶️","Unc, you reneged!","Go sit at the kids' table","Book. Book. Book. Book.","Y'all done or nah?","Run me my books"];
const fmt=n=>Number(n).toLocaleString('en-US');
const kfmt=n=>n>=1e6?(n/1e6).toFixed(n%1e6?1:0)+'M':n>=1e4?(n/1e3).toFixed(n%1e3?1:0)+'K':fmt(n);
const HIGH_STAKES=[10000,25000,50000,100000,250000,500000,1000000,5000000];
function coinIcon(){return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#e9b949"/><circle cx="12" cy="12" r="8.6" fill="#f6d36b" stroke="#b8862b" stroke-width="1"/><path d="M12 6.6c1.6 2 4 3.2 4 5.2 0 1.4-1.2 2-2.2 1.6-.5-.2-.9-.6-1.2-1 .1 1.2.5 2.2 1.3 3H10c.8-.8 1.2-1.8 1.3-3-.3.4-.7.8-1.2 1-1 .4-2.2-.2-2.2-1.6 0-2 2.4-3.2 4-5.2z" fill="#7a5512"/></svg>`;}
const ICON={
  daily:'<path d="M5 9h14v10H5z"/><path d="M4 6h16v3H4zM12 6v13M12 6c-1.5-3-5-3-4.5-.5.4 1.6 4.5.5 4.5.5zm0 0c1.5-3 5-3 4.5-.5-.4 1.6-4.5.5-4.5.5z"/>',
  missions:'<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
  badge:'<path d="M12 3l7 2.5V11c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V5.5z"/>',
  shop:'<path d="M4 8h16l-1.5 11h-13z"/><path d="M8.5 8a3.5 3.5 0 0 1 7 0"/>',
  free:'<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M10 9l5 2.5-5 2.5z"/>',
  rules:'<path d="M5 4h10l4 4v12H5z"/><path d="M15 4v4h4M8 12h8M8 16h6"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>'
};
const ic=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;

/* ----- daily loop ----- */
function ensureDaily(){
  const d=todayKey();
  if(PROFILE.daily&&PROFILE.daily.date===d) return;
  let h=0; for(const ch of d) h=(h*31+ch.charCodeAt(0))>>>0;
  const pool=MISSIONS.map(m=>m.id), ids=[];
  while(ids.length<3){h=(h*1103515245+12345)>>>0; const i=h%pool.length; ids.push(pool.splice(i,1)[0]);}
  PROFILE.daily={date:d,ids,prog:{},claimed:{}}; saveProfile();
}
function track(k,n=1){
  ensureDaily(); const D=PROFILE.daily;
  D.ids.forEach(id=>{const m=MISSIONS.find(x=>x.id===id); if(m.k!==k) return;
    const b=D.prog[id]||0, a=Math.min(m.g,b+n); D.prog[id]=a;
    if(b<m.g&&a>=m.g) setTimeout(()=>toast(`Mission complete: ${m.t}. Claim it on the home screen.`),900);});
  saveProfile();
}
function loginState(){
  const t=todayKey(), L=PROFILE.login||{};
  if(L.last===t) return {claimed:true,day:L.day};
  const cont=L.last&&dayDiff(L.last,t)===1;
  return {claimed:false,day:cont?(L.day%7)+1:1,broke:!!L.last&&!cont&&L.day>1};
}
function missionsReady(){ensureDaily();const D=PROFILE.daily;return D.ids.filter(id=>{const m=MISSIONS.find(x=>x.id===id);return (D.prog[id]||0)>=m.g&&!D.claimed[id];}).length;}
function applyDecay(){
  const ref=PROFILE.decayRef||PROFILE.lastPlayed; if(!ref) return;
  const d=dayDiff(ref,todayKey());
  if(d>3){
    const before=PROFILE.rp; PROFILE.rp=Math.max(0,PROFILE.rp-15*(d-3)); PROFILE.decayRef=addDays(todayKey(),-3);
    if(before!==PROFILE.rp){const bi=rankOf(before),ai=rankOf(PROFILE.rp);
      PROFILE.notice=`You were away, so your badge slipped ${before-PROFILE.rp} RP${ai<bi?` and dropped to ${RANKS[ai].n}`:''}. Win a game to climb back.`;}
    saveProfile();
  }
}
function badgeSafeDays(){const ref=PROFILE.decayRef||PROFILE.lastPlayed; if(!ref) return null; return 3-dayDiff(ref,todayKey());}
function untilMidnight(){const n=new Date(),m=new Date(n);m.setHours(24,0,0,0);const s=Math.floor((m-n)/1000);return `${Math.floor(s/3600)}h ${Math.floor(s%3600/60)}m`;}
function withMode(m,f){const sv=opts.mode;opts.mode=m;try{return f();}finally{opts.mode=sv;}}

/* ----- home screen ----- */
function lobbyOpen(){const el=document.getElementById('lobby'); return el&&!el.hidden;}
function openLobby(){
  stopClock(); applyDecay(); ensureDaily();
  let el=document.getElementById('lobby');
  if(!el){el=document.createElement('div');el.id='lobby';el.className='lb2';el.setAttribute('role','main');document.body.appendChild(el);}
  el.hidden=false; renderLobby();
  if(PROFILE.notice){const n=PROFILE.notice;PROFILE.notice=null;saveProfile();setTimeout(()=>toast(n,5000),400);}
}
function closeLobby(){const el=document.getElementById('lobby'); if(el) el.hidden=true; userClock();}
function refreshMeta(){renderMe(); if(lobbyOpen()) renderLobby();}

function renderLobby(){ renderLobby0(); try{paintOnline();}catch(e){} seasonFx(); }
const SEASON_FX={harvest:{fall:['🍂','🍁','🍂','🌾'],tint:'rgba(205,110,35,.42)'},holiday:{fall:['❄️','❄️','✨'],tint:'rgba(30,140,80,.34)'},newyear:{fall:['✨','🎉','✨'],tint:'rgba(230,190,90,.3)'},
  valentine:{fall:['💗','🌹'],tint:'rgba(210,60,110,.32)'},halloween:{fall:['🦇','🍂'],tint:'rgba(120,60,170,.36)'},juneteenth:{fall:['⭐'],tint:'rgba(200,40,40,.28)'},july4:{fall:['✨','⭐'],tint:'rgba(40,80,190,.32)'}};
function seasonFx(){
  const st=seasonTheme(), fx=st&&SEASON_FX[st.id];
  Object.keys(SEASON_FX).forEach(k=>document.body.classList.toggle('season-'+k,!!st&&st.id===k));
  document.body.style.setProperty('--season-tint',fx?fx.tint:'transparent');
  const lb=document.getElementById('lobby'); if(!lb) return;
  let layer=lb.querySelector('.seafx'); if(layer) layer.remove();
  const shop=lb.querySelector('#dShop'); if(shop&&fx&&(SEASON_ITEMS[st.id]||[]).length&&!shop.querySelector('.sdot')) shop.insertAdjacentHTML('beforeend',`<span class="sdot">${st.deco[1]||st.deco[0]}</span>`);
  /* each game mode picture gets the holiday's touches too */
  lb.querySelectorAll('.mc-art').forEach((art,i)=>{ art.querySelectorAll('.mcdeco,.mcglow').forEach(x=>x.remove()); if(!fx) return;
    const d=st.deco, spots=[[12,16,-14],[88,18,12],[14,84,10],[86,82,-10]];
    art.insertAdjacentHTML('afterbegin',`<div class="mcglow"></div>`);
    art.insertAdjacentHTML('beforeend',spots.map(([x,y,r],k)=>`<span class="mcdeco" style="left:${x}%;top:${y}%;--r:${r}deg">${d[(i+k)%d.length]}</span>`).join('')); });
  if(!fx||reduce) return;
  layer=document.createElement('div'); layer.className='seafx'; layer.setAttribute('aria-hidden','true');
  layer.innerHTML=Array.from({length:14},(_,i)=>{ const x=(i*73)%100, d=9+(i*37)%9, dl=-(i*1.7)%12, sz=14+(i*29)%14;
    return `<span style="left:${x}%;--d:${d}s;--dl:${dl}s;font-size:${sz}px">${fx.fall[i%fx.fall.length]}</span>`; }).join('');
  lb.prepend(layer);
}
function renderLobby0(){
  const el=document.getElementById('lobby'), li=lvlInfo(PROFILE.xp), ri=rankOf(PROFILE.rp), R=RANKS[ri];
  const inGame=G&&(G.phase==='bid'||G.phase==='play'||G.phase==='between')&&!G.over;
  const ls=loginState(), mr=missionsReady();
  const cards=[];
  if(inGame) cards.push(`<button class="mc mc-resume" data-m="resume"><div class="mc-art" data-art="resume"></div><div><div class="mc-t">Resume game</div><div class="mc-s">${MODES[opts.mode].short} · ${G.scores.join(' to ')}</div></div><div class="mc-cta">Resume</div></button>`);
  const wk=typeof tourWeek==='function'?tourWeek():null; ensureDaily();
  const D=PROFILE.daily, mAll=D.ids.length||3, mDone=D.ids.filter(id=>{const m=MISSIONS.find(x=>x.id===id); return m&&(D.prog[id]||0)>=m.g;}).length;
  const tile=(m,art,title,sub)=>`<button class="ht" data-m="${m}"><div class="ht-art" data-art="${art}"></div><div class="ht-t">${title}</div><div class="ht-s">${sub}</div></button>`;
  el.innerHTML=`
    <header class="lb-bar">
      <button class="lb-me" id="lbMe" aria-label="Your profile">
        <div class="av" style="--tier:${R.c}"><div class="pic">${avatarSVG(PROFILE.av)}</div><span class="lv">${li.L}</span></div>
        <div class="lb-who"><b>${esc(PROFILE.name)}</b><span>Level ${li.L} · ${titleFor(li.L)}${PROFILE.trophies?` · 🏆 ${PROFILE.trophies}`:''}</span><div class="bar sm"><i style="width:${Math.round(li.into/li.need*100)}%"></i></div></div>
      </button>
      <button class="rank-chip" id="lbRank" aria-label="Your badge">${rankEmblem(ri,20)}<span style="color:${R.c}">${R.n}</span></button>
      <button class="coin-pill big" id="lbCoins" aria-label="Coins, open shop">${coinIcon()}${fmt(PROFILE.coins)}<span class="plus">+</span></button>
      <button class="gear" id="lbSet" aria-label="Settings">${ic('gear')}</button>
    </header>
    ${(()=>{const st=seasonTheme(); return st?`<button class="sban${PROFILE.theme===st.id?' on':''}" id="lbSeason"><span class="sb-e">${st.deco[1]||st.deco[0]}</span><span><b>${st.hl}</b><small>${PROFILE.theme===st.id?`You’re at the ${st.name}. Free until ${seasonEnd(st)}.`:`Free ${st.name} until ${seasonEnd(st)}. Tap to set your table.`}</small></span><span class="sb-go">${PROFILE.theme===st.id?'✓':'Use it'}</span></button>`:'';})()}
    <div class="home">
      ${inGame?`<button class="hero resume" id="hResume"><div class="hero-art" data-art="resume"></div><div class="hero-txt"><b>Back to your game</b><small>${MODES[opts.mode].short} · ${G.scores.join(' to ')}</small></div><span class="hero-go">Resume</span></button>`
        :`<button class="hero" id="hPlay"><div class="hero-art" data-art="classic"></div><div class="hero-txt"><b>PLAY</b><small id="hOnl">Classic Spades online · instant match</small></div><span class="hero-go">▶</span></button>`}
      <div class="htiles">
        ${tile('modes','modes','Game modes','7 ways to play online')}
        ${tile('crew','crew','Play with friends','Private table · room code')}
        ${wk?tile('weekly','weekly','Weekend Tournament','Real Spades · ends Sunday'):''}
        ${tile('practice','practice','Practice vs bots','Offline · learn & warm up')}
      </div>
      <button class="mstrip" id="hMiss"><span>🎯 Missions</span><span class="mbar"><i style="width:${Math.round(mDone/mAll*100)}%"></i></span><span>${mDone}/${mAll}${mr?' · reward ready':''}</span></button>
    </div>
    <nav class="dock d4">
      <button id="dDaily">${ic('daily')}Daily${ls.claimed?'':'<i class="dot"></i>'}</button>
      <button id="dMiss">${ic('missions')}Missions${mr?'<i class="dot"></i>':''}</button>
      <button id="dShop">${ic('shop')}Shop</button>
      <button id="dProf">${ic('badge')}Profile</button>
    </nav>`;
  // card art
  el.querySelectorAll('[data-art]').forEach(a=>{
    const k=a.dataset.art, put=(c,x,y,r,cls)=>{const d=c?cardEl(c):document.createElement('div'); if(!c) d.className='card back'; if(cls)d.classList.add(cls);
      d.style.left=x+'%'; d.style.top=y+'%'; d.style.transform=`translate(-50%,-50%) rotate(${r}deg)`; a.appendChild(d); return d;};
    if(k==='classic'){put({s:'S',r:12,id:'a'},34,54,-14);put({s:'S',r:13,id:'b'},50,48,0);put({s:'S',r:14,id:'c'},66,54,14);}
    if(k==='jjdd'){withMode('jjdd',()=>{put({s:'S',r:16,id:'BJ',joker:'big'},26,56,-18);put({s:'S',r:15,id:'LJ',joker:'little'},42,49,-6);put({s:'S',ds:'D',r:2,id:'D2'},58,49,6);put({s:'S',r:2,id:'S2'},74,56,18);});}
    if(k==='ffa'){a.innerHTML=`<div class="mini-tab"></div>`+[[50,14,1],[86,50,3],[50,86,0],[14,50,2]].map(([x,y,i])=>`<div class="mini-av" style="left:${x}%;top:${y}%">${avatarSVG(i===0?PROFILE.av:(BOT_AV[i]))}</div>`).join('');}
    if(k==='tourney'){a.innerHTML=`<svg class="trophy" viewBox="0 0 64 64" aria-hidden="true"><path d="M20 10h24v14c0 8-5 14-12 14s-12-6-12-14z" fill="#f2c94c" stroke="#a87a22" stroke-width="1.5"/><path d="M20 14h-7c0 8 3 12 8 13M44 14h7c0 8-3 12-8 13" fill="none" stroke="#f2c94c" stroke-width="3"/><path d="M28 38h8v8h-8z" fill="#d6a83a"/><path d="M20 46h24v6H20z" fill="#5a3a12" stroke="#a87a22"/><path d="M32 16c2 3 5 4.5 5 7 0 1.8-1.5 2.5-2.8 2-.6-.3-1.1-.8-1.5-1.3.1 1.5.6 2.8 1.6 3.8h-4.6c1-1 1.5-2.3 1.6-3.8-.4.5-.9 1-1.5 1.3-1.3.5-2.8-.2-2.8-2 0-2.5 3-4 5-7z" fill="#7a5512"/></svg>`;}
    if(k==='random'){put(null,32,52,-12);put(null,50,48,0);put(null,68,52,12);a.insertAdjacentHTML('beforeend','<div class="q">?</div>');}
    if(k==='weekly'){a.innerHTML=`<div class="wk-art"><span>🚩</span><b>FRI–SUN</b></div>`;}
    if(k==='randoms'){a.innerHTML=`<div class="crew rnd">${[1,2,3,0].map(i=>i===0?`<div class="mini-av">${avatarSVG(PROFILE.av)}</div>`:'<div class="mini-av q">?</div>').join('')}</div>`;}
    if(k==='crew'){a.innerHTML=`<div class="crew">${[1,2,3,0].map(i=>`<div class="mini-av">${avatarSVG(i===0?PROFILE.av:BOT_AV[i])}</div>`).join('')}</div>`;}
    if(k==='resume'){put({s:'H',r:14,id:'r1'},40,52,-8);put({s:'S',r:14,id:'r2'},60,48,8);}
    if(k==='modes'){withMode('jjdd',()=>{put({s:'S',r:16,id:'BJ',joker:'big'},34,54,-14);put({s:'S',r:14,id:'m2'},50,48,0);put({s:'H',r:13,id:'m3'},66,54,14);});}
    if(k==='practice'){a.innerHTML=`<div class="crew">${[1,2,3].map(i=>`<div class="mini-av">${avatarSVG(BOT_AV[i])}</div>`).join('')}<div class="mini-av">${avatarSVG(PROFILE.av)}</div></div><span class="botbadge">🤖</span>`;}
  });
  const go=fn=>{ audio(); if(ONL.on){ closeLobby(); return; } fn(); };
  {const r=el.querySelector('#hResume'); if(r) r.onclick=()=>{audio(); closeLobby();};}
  {const p=el.querySelector('#hPlay'); if(p) p.onclick=()=>go(()=>quickPlay(p));}
  el.querySelectorAll('.ht').forEach(b=>b.onclick=()=>{const m=b.dataset.m;
    if(m==='modes') return go(()=>modesSheet());
    if(m==='crew') return go(()=>whenNamed(()=>crewSheet()));
    if(m==='weekly') return go(()=>whenNamed(()=>tourSheet()));
    if(m==='practice'){ audio(); return practiceSheet(); } });
  el.querySelector('#hMiss').onclick=missionsSheet;
  el.querySelector('#dProf').onclick=()=>playerSheet(renderLobby);
  el.querySelector('#lbMe').onclick=()=>playerSheet(renderLobby);
  {const sb=el.querySelector('#lbSeason'); if(sb) sb.onclick=()=>{ const st=seasonTheme(); if(!st) return; audio();
    if(PROFILE.theme===st.id){ playerSheet(renderLobby); return; }
    PROFILE.prevTheme=PROFILE.theme; applyTheme(st.id); saveProfile(); chime(true); toast(`${st.name} is set. Happy holidays! ${st.deco[0]}`,2600); renderLobby(); };}
  el.querySelector('#lbRank').onclick=badgeSheet;
  el.querySelector('#lbCoins').onclick=openShop; el.querySelector('#dShop').onclick=openShop;
  el.querySelector('#lbSet').onclick=settingsSheet;
  el.querySelector('#dDaily').onclick=dailySheet; el.querySelector('#dMiss').onclick=missionsSheet;
}

/* ----- table screen: rules, stakes, Join ----- */
function openTable(m){
  const tour=m==='tourney';
  let mode=tour?'classic':m, picked=false;
  if(m==='random'){mode=pick(['classic','jjdd','ffa']);picked=true;}
  const M=MODES[mode];
  let target=tour?100:(opts.mode===mode?okTarget(mode,opts.target):okTarget(mode,0));
  let stake=tour?TOUR_FEE:0, high=false, real=!tour&&!!opts.real;
  const v=sheet('<div id="tbl"></div>',{mid:true});
  const draw=()=>{
    const hier=withMode(mode,()=>hierarchy());
    const rules=withMode(mode,()=>[mode==='jjdd'?null:(opts.jokers?'Jokers in':null),opts.nil?'Nil allowed':'No nil',opts.bags?'10 bags = −100':'No bag penalty',opts.timer?'15-second turns':'No turn clock',opts.blind&&opts.nil?'Blind nil by vote':null].filter(Boolean).join(' · '));
    const P=mode!=='ffa', can=PROFILE.coins>=stake;
    const stBtn=x=>`<button data-st="${x}" class="${x===stake?'on':''}" ${PROFILE.coins<x?'disabled':''}>${x?coinIcon()+kfmt(x):'Free'}<small>${x?(P?'Win '+kfmt(x*2):'1st wins '+kfmt(x*3)):'No entry'}</small></button>`;
    const win=tour?'1,500 + trophy':(stake?(P?fmt(stake*2):`${fmt(stake*3)} for 1st`):'XP & coins');
    v.querySelector('#tbl').innerHTML=`
      ${picked?`<div class="lvup" style="animation:none;margin:0 0 10px">🎲 Random picked <b>${M.name}</b></div>`:''}
      <h2>${tour?'🏆 Weekend Cup':M.name}</h2>
      <p class="lede">${tour?'Three rounds of Classic Spades to 100. Win and move on. Lose once and you’re out.':M.desc}</p>
      <div class="tinfo">
        <div><small>Players</small><b>${P?'4 · two teams':'4 · no partners'}</b></div>
        <div><small>Game</small><b>To ${target}${tour?' · 3 rounds':''}</b></div>
        <div class="w"><small>Card order (highest first)</small><b>${hier}</b></div>
        <div class="w"><small>Table rules</small><b>${rules}</b></div>
      </div>
      ${!tour?`<h4>Rules</h4><div class="seg tseg"><label><input type="radio" name="trl" value="0" ${real?'':'checked'}><span>Standard</span></label><label><input type="radio" name="trl" value="1" ${real?'checked':''}><span>🚩 Real Spades</span></label></div>
        ${real?'<p class="fine" style="margin-top:6px">No coach, no tracker, any card can be played. Reneges are allowed, but get called and your team loses 100 and its books. Wrong calls cost 50.</p>':''}`:''}
      ${!tour?`<h4>Play to</h4><div class="seg tseg">${targetsFor(mode).map(t=>`<label><input type="radio" name="ttg" value="${t}" ${t===target?'checked':''}><span>${t}</span></label>`).join('')}</div>`:''}
      ${tour?`<h4>Prizes</h4><div class="tinfo"><div><small>Champion</small><b>1,500 coins + 🏆</b></div><div><small>Finalist</small><b>300 coins</b></div></div>`
        :`<h4>Table stakes</h4><div class="stakes">${[0,100,500,2500].map(stBtn).join('')}</div>
          ${high||HIGH_STAKES.includes(stake)?`<h4 class="hr">💎 High roller tables</h4><div class="stakes hi">${HIGH_STAKES.map(stBtn).join('')}</div>`
            :`<button class="btn ghost hrbtn" id="tHigh">＋ Higher stakes · up to ${kfmt(HIGH_STAKES[HIGH_STAKES.length-1])}</button>`}`}
      <div class="tsum"><span>Entry <b>${stake?fmt(stake):'Free'}</b></span><span>Win <b>${win}</b></span><span>You have <b>${fmt(PROFILE.coins)}</b></span></div>
      <button class="btn" id="tJoin" ${can?'':'disabled'}>${can?(stake?`Join table · pay ${fmt(stake)}`:'Join table'):'Not enough coins'}</button>
      ${(mode!=='jjdd'&&!tour)?'<button class="btn ghost" id="tRules">House rules</button>':''}
      <p class="fine">Coins are for play only. They can’t be cashed out, traded or sent to other players.</p>`;
    v.querySelectorAll('input[name="ttg"]').forEach(i=>i.onchange=()=>{target=+i.value;draw();});
    v.querySelectorAll('input[name="trl"]').forEach(i=>i.onchange=()=>{real=i.value==='1';draw();});
    v.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{stake=+b.dataset.st;draw();});
    const th=v.querySelector('#tHigh'); if(th) th.onclick=()=>{high=true;draw();};
    const r=v.querySelector('#tRules'); if(r) r.onclick=()=>{v.remove();rulesSheet(()=>openTable(m));};
    v.querySelector('#tJoin').onclick=()=>{
      if(PROFILE.coins<stake) return;
      PROFILE.coins-=stake; saveProfile(); audio(); v.remove();
      startTable({mode,target,stake:tour?0:stake,tour:tour?1:0,real:!tour&&real});
    };
  };
  draw();
}

function startTable(t){
  if(ONL.on){ const q=quitCounts(); if(q) noteQuit(); onlineLeave(true,q); }
  const go=()=>{
    opts.mode=t.mode; opts.target=t.target; opts.real=!!t.real; try{localStorage.setItem('bb-opts',JSON.stringify(opts));}catch(e){}
    const lb=document.getElementById('lobby'); if(lb) lb.hidden=true; $('#bidPanel').hidden=true;
    newGame({stake:t.stake,tour:t.tour});
    if(t.tour) setTimeout(()=>toast(`${TOUR_ROUNDS[0]}: you and Nae vs ${NAMES[1]} and ${NAMES[3]}`,3000),300);
    renderMe();
  };
  if(!PROFILE.tut) tutorialSheet(t.mode,go); else go();
}
/* first-time tutorial: four quick screens, skippable */
function tutorialSheet(mode,done){
  const ffa=mode==='ffa';
  const steps=[
    ['♠','Spades are always trump',ffa?'Four players, no partners. Every book you take is yours alone.':'You and Nae are partners, sitting across from each other. Your books count together.'],
    ['🎯','Bid your books','Before play, guess how many tricks (books) you’ll take. The coach suggests a number, glowing gold. Bid Nil if you think you’ll take none.'],
    ['🃏','Follow suit','Play the suit that was led if you can. If you can’t, cut with a spade to win it or throw off a low card. You can’t lead spades until one has been played.'],
    ['💼','Make your bid, dodge bags','Make it and score 10 per book bid. Miss and lose 10 per book. Extra books are bags, and 10 bags costs 100. Tap a card to lift it, tap again to play.']
  ];
  let i=0;
  const v=sheet('<div id="tut"></div>',{mid:true,noClose:true});
  const draw=()=>{const [icon,t,d]=steps[i];
    v.querySelector('#tut').innerHTML=`<div class="tut"><div class="ti">${icon}</div><h2>${t}</h2><p class="lede">${d}</p>
      <div class="tdots">${steps.map((_,j)=>`<i class="${j===i?'on':''}"></i>`).join('')}</div>
      <button class="btn" id="tNext">${i<steps.length-1?'Next':'Deal the cards'}</button>
      <button class="btn ghost" id="tSkip">Skip</button></div>`;
    v.querySelector('#tNext').onclick=()=>{if(i<steps.length-1){i++;draw();}else finish();};
    v.querySelector('#tSkip').onclick=finish;};
  const finish=()=>{PROFILE.tut=true;saveProfile();v.remove();done();};
  draw();
}
function hasClip(){try{return !!localStorage.getItem('bb-snd');}catch(e){return false;}}
/* ----- home sheets ----- */
function dailySheet(){
  const ls=loginState();
  const pips=LOGIN.map((c,i)=>{const n=i+1, done=ls.claimed?n<=ls.day:n<ls.day, today=!ls.claimed&&n===ls.day;
    return `<div class="pipd${done?' done':''}${today?' today':''}${n===7?' big':''}"><b>D${n}</b><span>${c>=1000?(c/1000)+'k':c}</span></div>`;}).join('');
  const v=sheet(`<h2>Daily bonus</h2><p class="lede">${ls.claimed?`Come back in ${untilMidnight()} for day ${ls.day%7+1}.`:(ls.broke?'Your streak reset. Claim today to start again.':'Come back every day. Day 7 pays 750.')}</p>
    <div class="days">${pips}</div>
    <button class="claim" id="dc" ${ls.claimed?'disabled':''}>${ls.claimed?`Tomorrow: ${LOGIN[ls.day%7]} coins`:`Claim ${LOGIN[ls.day-1]} coins`}</button>`,{mid:true});
  v.querySelector('#dc').onclick=()=>{const s=loginState(); if(s.claimed) return; audio();
    PROFILE.login={last:todayKey(),day:s.day}; PROFILE.coins+=LOGIN[s.day-1]; saveProfile(); chime(true); toast(`+${LOGIN[s.day-1]} coins · Day ${s.day} streak`); v.remove(); refreshMeta();};
}
function missionsSheet(){
  ensureDaily(); const D=PROFILE.daily;
  const ms=D.ids.map(id=>{const m=MISSIONS.find(x=>x.id===id), p=D.prog[id]||0, done=p>=m.g, cl=D.claimed[id];
    return `<div class="m${cl?' done':''}"><div class="mt">${m.t}</div><div class="mr">${cl?'<small>Claimed</small>':(done?`<button data-claim="${id}">Claim ${fmt(m.r)}</button>`:`<span class="coin-pill">${coinIcon()}${fmt(m.r)}</span>`)}<small>${p}/${m.g}</small></div><div class="bar"><i style="width:${Math.round(p/m.g*100)}%;transition:none"></i></div></div>`;}).join('');
  const v=sheet(`<h2>Today’s missions</h2><p class="lede">New missions in ${untilMidnight()}.</p><div class="ms">${ms}</div>`,{mid:true});
  v.querySelectorAll('[data-claim]').forEach(b=>b.onclick=()=>{const id=b.dataset.claim, m=MISSIONS.find(x=>x.id===id);
    if(PROFILE.daily.claimed[id]) return; PROFILE.daily.claimed[id]=true; PROFILE.coins+=m.r; saveProfile(); audio(); chime(true); toast(`+${m.r} coins`); v.remove(); refreshMeta(); missionsSheet();});
}
function badgeSheet(){
  const ri=rankOf(PROFILE.rp), R=RANKS[ri], N=RANKS[ri+1], safe=badgeSafeDays();
  const span=N?N.rp-R.rp:1, into=N?PROFILE.rp-R.rp:1;
  const safeChip=safe===null?'<span class="chip2">Play a game to start your badge</span>':(safe>0?`<span class="chip2 ok">Badge safe for ${safe} more day${safe===1?'':'s'}</span>`:'<span class="chip2 bad">Slipping 15 RP a day. Play to stop it</span>');
  sheet(`<h2>Your badge</h2>
    <div class="rk" style="margin-top:8px">${rankEmblem(ri,56)}<div style="flex:1;min-width:0">
      <div class="rn" style="color:${R.c}">${R.n}</div>
      <div class="rp">${fmt(PROFILE.rp)} RP${N?` · ${fmt(N.rp-PROFILE.rp)} to ${N.n}`:' · Top rank'}</div>
      <div class="bar"><i style="width:${Math.round(into/span*100)}%;transition:none;background:linear-gradient(90deg,${R.c}88,${R.c})"></i></div></div></div>
    <div class="chips2">${safeChip}<span class="chip2 ${PROFILE.shield?'ok':'warn'}">${PROFILE.shield?'🛡 Shield ready':'🛡 Shield used'}</span>${PROFILE.streak?`<span class="chip2 warn">🔥 ${PROFILE.streak} win streak</span>`:''}</div>
    <p class="rule">Win a game for +30 RP or more, with extra for blowouts, streaks and tournaments. A loss costs 25. Your shield saves your badge from one drop. Skip more than 3 days and your badge slips 15 RP a day.</p>
    <h4>All badges</h4><div class="ladder">${RANKS.map((r,i)=>`<div class="${i===ri?'on':''}">${rankEmblem(i,26)}<b style="color:${r.c}">${r.n}</b><small>${fmt(r.rp)} RP</small></div>`).join('')}</div>`,{mid:true});
}
function helpSheet(){
  const h=m=>withMode(m,()=>hierarchy());
  const v=sheet(`<h2>Rules &amp; help</h2>
    <button class="btn ghost" id="hTut" style="margin-top:4px">Replay the quick tutorial</button>
    <h4>Classic Spades</h4><ul class="notes"><li>Partners sit across from each other. Spades are always trump.</li><li>Card order: ${h('classic')}</li><li>You must follow the suit that was led. The game blocks reneges for you.</li><li>You can’t lead spades until a spade has been played, unless you only have spades.</li></ul>
    <h4>Joker Joker Deuce Deuce</h4><ul class="notes"><li>Card order: ${h('jjdd')}</li><li>The 2♦ counts as a spade. The 2♥ and 2♣ are removed so there are still 52 cards.</li></ul>
    <h4>Free-for-All</h4><ul class="notes"><li>No partners. Your bid and your books are yours alone. First to 100 wins.</li><li>Teaming up with another player is cheating and can be reported.</li></ul>
    <h4>Scoring</h4><ul class="notes"><li>Make your bid: 10 points per book bid, plus 1 per extra book (a bag).</li><li>Miss it and you’re set: lose 10 per book bid.</li><li>Nil: take zero books for +100, or lose 100.</li><li>Blind nil: at the start of each game, all four players vote on allowing it. If 3 of 4 say yes, anyone can bid nil before looking at their cards at the start of any hand. Make it for +200, bust it for −200.</li><li>Every 10 bags costs 100 points (if the house rule is on).</li><li>Fall to −200 (−100 in a game to 100) and you lose.</li></ul>
    <h4>Community rules</h4><ul class="notes"><li>Trash talk is part of Spades. Hate speech, slurs, threats and sexual content are not.</li><li>No cheating, sharing hands or teaming up.</li><li>Tap any player to mute, block or report them. A person reviews every report.</li><li>Repeat offenders lose chat and voice, or their account.</li></ul>`,{mid:true});
  v.querySelector('#hTut').onclick=()=>{v.remove();tutorialSheet(opts.mode,()=>{});};
}
function settingsSheet(){
  const L=lvlInfo(PROFILE.xp).L, blocked=PROFILE.blocked||[];
  const v=sheet(`<h2>Settings</h2>
    <button class="btn ghost" id="sRules" style="margin:0 0 6px">📖 How to play Spades</button>
    ${optRow('sS','Sound','Card snaps, shuffles and chimes.',soundOn)}
    ${optRow('sT','15-second turn clock','Run out of time and the game plays for you.',opts.timer)}
    <h4>Music</h4>
    ${optRow('sM','Table music','An original lounge track made for Bags & Books.',MUS.on)}
    <div class="vol"><span>Volume</span><input type="range" id="sMV" min="0" max="100" value="${Math.round(MUS.vol*100)}" aria-label="Music volume"></div>
    <h4>Spades-broken sound</h4>
    <div class="opt"><div><div class="t">${hasClip()?'Your own clip':'Built-in fire sound'}</div><div class="d">${hasClip()?'Plays when spades break and on a blind nil.':'A whoosh, a low boom and crackling fire. Or add your own clip.'}</div></div>
      <button class="sbtn" id="sPlay">▶ Play</button></div>
    <div class="sndrow"><label class="sbtn wide" for="sFile">${hasClip()?'Replace clip':'Add your own clip'}</label><input type="file" id="sFile" accept="audio/*" hidden>${hasClip()?'<button class="sbtn wide" id="sClear">Use built-in</button>':''}</div>
    <p class="rule">Your clip stays on this phone. For the App Store version, use a sound you recorded or licensed.</p>
    <h4>Voice chat</h4>
    ${L<10?`<div class="opt"><div><div class="t">🔒 Voice chat</div><div class="d">Unlocks at level 10. You’re level ${L}.</div></div></div>`
      :`${optRow('sV','Voice chat','Off by default. Your phone asks for the microphone only when you turn this on.',!!PROFILE.voice)}${optRow('sVP','Partner-only voice','Only your partner hears you.',!!PROFILE.voicePartner)}`}
    <p class="rule">Voice runs at online tables. Every player can be muted, blocked or reported with one tap, and you can leave the voice channel any time.</p>
    <h4>Blocked players</h4>
    <div class="blk">${blocked.length?blocked.map(n=>`<div><span>${esc(n)}</span><button data-ub="${esc(n)}">Unblock</button></div>`).join(''):'<p class="rule" style="margin:0">No one is blocked.</p>'}</div>
    <button class="btn ghost" id="sHelp">Rules &amp; community rules</button>`,{mid:true});
  v.querySelector('#sRules').onclick=()=>{v.remove(); helpSheet();};
  v.querySelector('#sS').onchange=e=>{soundOn=e.target.checked;audio();};
  v.querySelector('#sM').onchange=e=>{MUS.on=e.target.checked;saveMusic();audio();if(MUS.on)startMusic();else stopMusic();};
  v.querySelector('#sMV').oninput=e=>{audio();setMusicVol(e.target.value/100);};
  v.querySelector('#sPlay').onclick=()=>{audio();setTimeout(fireSound,customTried&&!customBuf&&hasClip()?400:0);};
  v.querySelector('#sFile').onchange=e=>{const f=e.target.files[0]; if(!f) return;
    if(f.size>2500000){toast('That clip is too big. Keep it under 2.5 MB (a few seconds).');return;}
    const rd=new FileReader(); rd.onload=()=>{try{localStorage.setItem('bb-snd',rd.result);}catch(x){toast('Couldn’t save that clip on this device.');return;}
      audio(); loadCustomSound(); toast('Clip saved. Tap Play to hear it.'); v.remove(); settingsSheet();}; rd.readAsDataURL(f);};
  const sc=v.querySelector('#sClear'); if(sc) sc.onclick=()=>{try{localStorage.removeItem('bb-snd');}catch(x){} customBuf=null; toast('Back to the built-in sound'); v.remove(); settingsSheet();};
  v.querySelector('#sT').onchange=e=>{opts.timer=e.target.checked;try{localStorage.setItem('bb-opts',JSON.stringify(opts));}catch(x){}};
  const sv=v.querySelector('#sV'); if(sv) sv.onchange=e=>{PROFILE.voice=e.target.checked;saveProfile();toast(e.target.checked?'Voice chat on. Your phone will ask for the microphone at your first online table.':'Voice chat off.');};
  const sp=v.querySelector('#sVP'); if(sp) sp.onchange=e=>{PROFILE.voicePartner=e.target.checked;saveProfile();};
  v.querySelectorAll('[data-ub]').forEach(b=>b.onclick=()=>{PROFILE.blocked=(PROFILE.blocked||[]).filter(n=>n!==b.dataset.ub);saveProfile();v.remove();settingsSheet();});
  v.querySelector('#sHelp').onclick=()=>{v.remove();helpSheet();};
}
/* tap a player: mute, block, report */
