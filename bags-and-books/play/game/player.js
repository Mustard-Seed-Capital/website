/* ===== Player profile, avatars, levels, themes ===== */
const SKIN=['#f6d7bf','#e8b894','#c98d5f','#a8693f','#7c4a2a','#55301b'];
const HAIRC=['#1a1414','#4a2c1a','#c79a4a','#9a9a9a','#9c3e1d','#7a5230','#e6d3a3'];
const SHIRT=['#c0392b','#2e86de','#27ae60','#f1c40f','#8e44ad','#1d1d22','#e67e22','#ecf0f1'];
const HAIR=[['side','Side part'],['spiky','Spiky'],['buzz','Buzz cut'],['fade','Fade'],['waves','Waves'],['afro','Afro'],['locs','Locs'],['long','Long'],['bob','Bob'],['pony','Ponytail'],['curls','Curls'],['bun','Bun'],['braids','Braids'],['hijab','Hijab'],['cap','Cap'],['bald','Bald']];
const FACIAL=[['none','Clean'],['beard','Beard'],['goatee','Goatee'],['stache','Mustache']];
const ACC=[['none','None'],['shades','Shades'],['glasses','Glasses'],['chain','Chain'],['earrings','Earrings'],['headphones','Headphones'],['crown','Crown'],['pilgrim','Pilgrim hat'],['santa','Santa hat']];
/* holiday items: sold only while their holiday is on, yours forever once bought */
const SEASON_ITEMS={harvest:['acc:pilgrim','deck:autumn'],holiday:['acc:santa','deck:candy']};
const SEASON_ACC={pilgrim:'harvest',santa:'holiday'};
const PREMIUM={headphones:800,crown:2000};
/* restyling: each style unlocks once with coins, then it's yours to switch back to for free.
   Him/her and skin tone are always free. */
const AV_COST={hair:300,hc:150,facial:150,shirt:100,acc:{shades:250,glasses:150,chain:400,earrings:200,headphones:800,crown:2000,pilgrim:600,santa:600}};
const STARTERS={m:[{hair:'side',hc:1},{hair:'fade',facial:'beard'},{hair:'spiky',hc:2},{hair:'waves'},{hair:'buzz',hc:5,facial:'stache'},{hair:'locs',facial:'goatee'}],
  f:[{hair:'long',hc:1},{hair:'bob',hc:6},{hair:'curls'},{hair:'pony',hc:4},{hair:'braids'},{hair:'hijab'}]};
/* rank badge: earned by winning, lost by losing or sitting out */
const RANKS=[{n:'Bronze',rp:0,c:'#c58550'},{n:'Silver',rp:300,c:'#d3dae2'},{n:'Gold',rp:700,c:'#f0c75e'},{n:'Platinum',rp:1200,c:'#a6eadb'},{n:'Diamond',rp:1800,c:'#86d4ff'},{n:'Ace of Spades',rp:2600,c:'#ff7a97'}];
function rankOf(rp){let i=0;RANKS.forEach((r,j)=>{if(rp>=r.rp)i=j;});return i;}
function rankColor(){return RANKS[rankOf(PROFILE.rp)].c;}
let _emb=0;
function rankEmblem(i,size=44){const r=RANKS[i], gid='rg'+(++_emb);return `<svg viewBox="0 0 40 46" width="${size}" height="${Math.round(size*1.15)}" aria-hidden="true"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".42" stop-color="${r.c}"/><stop offset="1" stop-color="${r.c}" stop-opacity=".7"/></linearGradient></defs><path d="M20 2 L37 8 V22 C37 33 29 41 20 44 C11 41 3 33 3 22 V8Z" fill="url(#${gid})" stroke="rgba(0,0,0,.5)" stroke-width="1.5"/><path d="M20 12 C24 17 30 20 30 25 C30 28.5 27 30 24.5 29 C23 28.5 22 27.5 21.3 26.5 C21.6 29.5 22.5 32 24.5 34 H15.5 C17.5 32 18.4 29.5 18.7 26.5 C18 27.5 17 28.5 15.5 29 C13 30 10 28.5 10 25 C10 20 16 17 20 12Z" fill="#1b1410" opacity=".85"/>${i>=1?'<circle cx="20" cy="7.5" r="1.6" fill="#1b1410" opacity=".7"/>':''}</svg>`;}
const todayKey=(d=new Date())=>d.toLocaleDateString('en-CA');
const dayDiff=(a,b)=>Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5);
const addDays=(k,n)=>{const d=new Date(k+'T12:00:00');d.setDate(d.getDate()+n);return todayKey(d);};
const BOT_AV={1:{skin:3,hair:'fade',hc:0,facial:'goatee',acc:'chain',shirt:6},2:{skin:4,hair:'bun',hc:0,facial:'none',acc:'earrings',shirt:4},3:{skin:2,hair:'cap',hc:3,facial:'beard',acc:'shades',shirt:0}};

function avatarSVG(a){
  const sk=SKIN[a.skin]||SKIN[2], hc=HAIRC[a.hc]||HAIRC[0], sh=SHIRT[a.shirt]||SHIRT[1];
  const cap=(a.shirt===7||a.shirt===3)?'#1d1d22':sh;
  const capTop='M19.5 27 C19 15 26 12.5 32 12.5 C38 12.5 45 15 44.5 27 C43 21 39 18.5 32 18.5 C25 18.5 21 21 19.5 27Z';
  let back='',top='',fac='',acc='';
  switch(a.hair){
    case 'afro': back=`<circle cx="32" cy="22" r="18" fill="${hc}"/>`; top=`<path d="${capTop}" fill="${hc}"/>`; break;
    case 'locs': back=`<path d="M16.5 22 C15 34 16 46 19 53 L24.5 53 C22 45 21.5 34 22 25Z M47.5 22 C49 34 48 46 45 53 L39.5 53 C42 45 42.5 34 42 25Z" fill="${hc}"/><path d="M18.5 30v20M21 31v20M43 31v20M45.5 30v20" stroke="rgba(0,0,0,.25)" stroke-width="1"/>`; top=`<path d="${capTop}" fill="${hc}"/><path d="M24 15v6M28 13.5v6M32 13v6M36 13.5v6M40 15v6" stroke="rgba(0,0,0,.25)" stroke-width="1"/>`; break;
    case 'bun': back=`<circle cx="32" cy="9.5" r="6.5" fill="${hc}"/>`; top=`<path d="${capTop}" fill="${hc}"/>`; break;
    case 'side': top=`<path d="M19.5 27 C19 15 26 12.5 32 12.5 C38 12.5 45 15 44.5 27 C43.5 22 41 19.6 37 19 C31 18.3 24 20 19.5 27Z" fill="${hc}"/><path d="M26 13.9 C29 17.2 33 18.9 38.5 19.3" stroke="rgba(255,255,255,.2)" stroke-width="1" fill="none"/>`; break;
    case 'spiky': top=`<path d="M19.5 27 C19 19.5 20.5 15.5 23 14 L23.5 8.5 L27 12.6 L29 7 L32 11.8 L35 7 L37 12.6 L40.5 8.5 L41 14 C43.5 15.5 45 19.5 44.5 27 C43 22 39 19.5 32 19.5 C25 19.5 21 22 19.5 27Z" fill="${hc}"/>`; break;
    case 'buzz': top=`<path d="M19.8 26 C19.5 16 26 13.6 32 13.6 C38 13.6 44.5 16 44.2 26 C42.5 21 38.5 19 32 19 C25.5 19 21.5 21 19.8 26Z" fill="${hc}" opacity=".8"/>`; break;
    case 'bob': back=`<path d="M17 24 C15.8 33 16.6 40 19 45 L45 45 C47.4 40 48.2 33 47 24 C44.5 13 19.5 13 17 24Z" fill="${hc}"/>`;
      top=`<path d="M19 28 C19 15 26 12.5 32 12.5 C38 12.5 45 15 45 28 C43 22.5 39.5 20.6 32 20.6 C24.5 20.6 21 22.5 19 28Z" fill="${hc}"/>`; break;
    case 'hijab': { const wrap='M15 28 C15 12 24 8 32 8 C40 8 49 12 49 28 C49 38 47 44.5 44 48.5 L20 48.5 C17 44.5 15 38 15 28Z';
      back=`<path d="${wrap}" fill="${sh}"/><path d="${wrap}" fill="rgba(0,0,0,.12)"/><path d="M14.5 52 C17 47 24 45.5 32 45.5 C40 45.5 47 47 49.5 52 L49.5 58 L14.5 58Z" fill="${sh}"/>`;
      top=`<path fill-rule="evenodd" d="${wrap} M32 16.8 C25.3 16.8 21.6 22.2 21.6 29 C21.6 36.8 26 42.4 32 42.4 C38 42.4 42.4 36.8 42.4 29 C42.4 22.2 38.7 16.8 32 16.8Z" fill="${sh}"/><path fill-rule="evenodd" d="${wrap} M32 16.8 C25.3 16.8 21.6 22.2 21.6 29 C21.6 36.8 26 42.4 32 42.4 C38 42.4 42.4 36.8 42.4 29 C42.4 22.2 38.7 16.8 32 16.8Z" fill="rgba(0,0,0,.1)"/><path d="M22 20.5 C26 15.5 38 15.5 42 20.5" stroke="rgba(255,255,255,.18)" stroke-width="1.1" fill="none"/>`; break; }
    case 'long': back=`<path d="M17.5 24 C15.5 38 16.5 50 20.5 57 L43.5 57 C47.5 50 48.5 38 46.5 24 C44 13 20 13 17.5 24Z" fill="${hc}"/>`;
      top=`<path d="M19.5 28 C19 15 26 12.5 32 12.5 C38 12.5 45 15 44.5 28 C42.5 21 37 17.5 30.5 18.8 C26 19.8 22 23 19.5 28Z" fill="${hc}"/>`; break;
    case 'pony': back=`<path d="M41 15.5 C53 17 54.5 33 47.5 45 C49 34 47.5 25 40.5 21Z" fill="${hc}"/>`;
      top=`<path d="${capTop}" fill="${hc}"/><circle cx="43" cy="17" r="2" fill="${sh}"/>`; break;
    case 'curls': back=[[18,21],[22,13.5],[30,9.5],[38,10],[45.5,15],[47.5,24],[47,34],[17,31],[18.5,41],[45.5,43],[21,49],[43,51]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6.6" fill="${hc}"/>`).join('');
      top=`<path d="${capTop}" fill="${hc}"/>`+[[24,15.5],[30,13],[36,13.2],[41.5,16]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.4" fill="${hc}"/>`).join(''); break;
    case 'waves': top=`<path d="${capTop}" fill="${hc}"/><path d="M23 18 q3 -2 6 0 t6 0 t6 0M25 15 q2.5 -1.6 5 0 t5 0 t4 0" stroke="rgba(255,255,255,.2)" fill="none" stroke-width="1"/>`; break;
    case 'braids': top=`<path d="${capTop}" fill="${hc}"/><path d="M25.5 13.8 L23.5 22 M29 12.9 L28.4 19 M32 12.6 V18.6 M35 12.9 L35.6 19 M38.5 13.8 L40.5 22" stroke="rgba(255,255,255,.22)" stroke-width="1.1"/>`; break;
    case 'cap': top=`<path d="M19 25.5 C19 14 26 11 32 11 C38 11 45 14 45 25.5Z" fill="${cap}"/><path d="M19 24.5 L49 24 C52.5 24 52.5 28.5 49 28.5 L19 27.5Z" fill="${cap}"/><path d="M19 24.5 L49 24" stroke="rgba(0,0,0,.3)"/><circle cx="32" cy="11.5" r="1.4" fill="rgba(0,0,0,.3)"/>`; break;
    case 'bald': top=`<ellipse cx="26.5" cy="18.5" rx="4" ry="2" fill="rgba(255,255,255,.18)"/>`; break;
    default: top=`<path d="${capTop}" fill="${hc}"/>`;
  }
  const her=a.look==='f';
  if(her) a=Object.assign({},a,{facial:'none'});
  const stache=`<path d="M27 36.3 C29 34.8 35 34.8 37 36.3 C35 37.4 29 37.4 27 36.3Z" fill="${hc}"/>`;
  if(a.facial==='beard') fac=`<path d="M19.6 30 C20 42 26 45.5 32 45.5 C38 45.5 44 42 44.4 30 C42 37 38.5 39.8 32 39.8 C25.5 39.8 22 37 19.6 30Z" fill="${hc}"/>`+stache;
  else if(a.facial==='goatee') fac=`<path d="M28 40 C29 44.5 35 44.5 36 40 C34 41.2 30 41.2 28 40Z" fill="${hc}"/>`+stache;
  else if(a.facial==='stache') fac=stache;
  const lens='M22.5 26.5 h8 v3.5 a2.5 2.5 0 0 1 -2.5 2.5 h-3 a2.5 2.5 0 0 1 -2.5 -2.5z M33.5 26.5 h8 v3.5 a2.5 2.5 0 0 1 -2.5 2.5 h-3 a2.5 2.5 0 0 1 -2.5 -2.5z';
  if(a.acc==='shades') acc=`<path d="${lens}" fill="#111"/><path d="M30.5 27.5h3M24 27.6h3" stroke="#111" stroke-width="1.2"/><path d="M24 27.8h3" stroke="rgba(255,255,255,.35)" stroke-width="1"/>`;
  else if(a.acc==='glasses') acc=`<path d="${lens}" fill="rgba(255,255,255,.12)" stroke="#222" stroke-width="1.2"/><path d="M30.5 27.5h3" stroke="#222" stroke-width="1.2"/>`;
  else if(a.acc==='chain') acc=`<path d="M23 48.6 Q32 57.5 41 48.6" stroke="#e8c252" stroke-width="2" fill="none" stroke-dasharray="2 .8"/><circle cx="32" cy="54.6" r="2" fill="#e8c252"/>`;
  else if(a.acc==='earrings') acc=`<circle cx="19.5" cy="34" r="1.7" fill="#e8c252"/><circle cx="44.5" cy="34" r="1.7" fill="#e8c252"/>`;
  else if(a.acc==='headphones') acc=`<path d="M17 30 C15.5 10 48.5 10 47 30" stroke="#1d1d22" stroke-width="3.2" fill="none"/><rect x="13.5" y="24.5" width="7.5" height="12" rx="3.2" fill="#1d1d22"/><rect x="43" y="24.5" width="7.5" height="12" rx="3.2" fill="#1d1d22"/><rect x="15" y="27" width="2" height="7" rx="1" fill="${sh}"/><rect x="47" y="27" width="2" height="7" rx="1" fill="${sh}"/>`;
  else if(a.acc==='pilgrim') acc=`<path d="M21.5 17 L23.8 3.5 H40.2 L42.5 17Z" fill="#1d1d22"/><rect x="15.5" y="15.6" width="33" height="3.8" rx="1.8" fill="#1d1d22"/><rect x="23.2" y="11.2" width="17.6" height="3.4" fill="#5a3a22"/><rect x="29" y="10.4" width="6" height="5" rx=".8" fill="none" stroke="#f2c94c" stroke-width="1.3"/>`;
  else if(a.acc==='santa') acc=`<path d="M19 18.5 C20.5 8.5 30 3.5 40 5.5 C46.5 7 50.5 12.5 51.5 20 L46.5 17.5 C44.5 12.5 40.5 10.2 35.5 10.4 C28 10.6 24.2 14.2 23.2 18.5Z" fill="#d6302f"/><rect x="16.5" y="16.2" width="31" height="5.2" rx="2.6" fill="#f4f4f4"/><circle cx="51" cy="20.5" r="3.3" fill="#f4f4f4"/>`;
  else if(a.acc==='crown') acc=`<path d="M20.5 14 L22.5 4.5 L27.5 9.5 L32 2.5 L36.5 9.5 L41.5 4.5 L43.5 14Z" fill="#f2c94c" stroke="#a87a22" stroke-width="1" stroke-linejoin="round"/><circle cx="32" cy="9.5" r="1.5" fill="#d6304a"/><circle cx="25.5" cy="11" r="1" fill="#3aa0ff"/><circle cx="38.5" cy="11" r="1" fill="#3aa0ff"/><path d="M21 13.6 H43" stroke="#a87a22" stroke-width="1"/>`;
  return `<svg viewBox="0 0 64 64" aria-hidden="true">${back}
    <path d="M8 64 C10 52 20 47.5 32 47.5 C44 47.5 54 52 56 64Z" fill="${sh}"/>${her?'':'<path d="M27 48 L32 53.5 L37 48" stroke="rgba(0,0,0,.22)" stroke-width="1.4" fill="none"/>'}
    <rect x="27" y="39" width="10" height="10" fill="${sk}"/><rect x="27" y="39" width="10" height="4" fill="rgba(0,0,0,.15)"/>${her&&a.hair!=='hijab'?`<path d="M25 47.6 Q32 56 39 47.6Z" fill="${sk}"/>`:''}
    <circle cx="19.5" cy="30" r="3" fill="${sk}"/><circle cx="44.5" cy="30" r="3" fill="${sk}"/>
    <ellipse cx="32" cy="29" rx="12.5" ry="14.5" fill="${sk}"/>
    <ellipse cx="32" cy="36" rx="10" ry="6" fill="rgba(0,0,0,.05)"/>
    ${fac}
    <circle cx="27" cy="29" r="1.7" fill="#1b1414"/><circle cx="37" cy="29" r="1.7" fill="#1b1414"/>
    ${her?'<path d="M25.4 28.2 l-1.6 -1 M26 27.5 l-1 -1.5 M38.6 28.2 l1.6 -1 M38 27.5 l1 -1.5" stroke="#1b1414" stroke-width=".9" stroke-linecap="round"/>':''}
    <path d="M24 25.3 q3 -1.6 6 0 M34 25.3 q3 -1.6 6 0" stroke="${a.hair==='bald'||a.hair==='cap'||a.hair==='hijab'?'#3a2a22':hc}" stroke-width="${her?1.1:1.6}" fill="none" stroke-linecap="round"/>
    <path d="M32 30.5 q-1.6 3.8 .4 4.3" stroke="rgba(0,0,0,.25)" stroke-width="1.2" fill="none" stroke-linecap="round"/>
    ${her?'<path d="M28.3 37.4 q3.7 3.2 7.4 0 q-3.7 1 -7.4 0z" fill="#b4475a"/>':'<path d="M28.5 37.8 q3.5 2.6 7 0" stroke="#6a2d22" stroke-width="1.6" fill="none" stroke-linecap="round"/>'}
    ${top}${acc}</svg>`;
}

/* levels */
function lvlInfo(xp){let L=1,need=100,rem=xp;while(rem>=need){rem-=need;L++;need=100+(L-1)*50;}return {L,into:rem,need};}
const TITLES=[[1,'Rookie'],[3,'Table Regular'],[5,'Book Collector'],[7,'Bag Dodger'],[10,'Set Specialist'],[13,'Boston Boss'],[17,'Spades Legend']];
function titleFor(L){let t=TITLES[0][1];TITLES.forEach(([l,n])=>{if(L>=l)t=n;});return t;}
function tierColor(L){return L>=15?'#7fe3ff':L>=10?'#f0c75e':L>=5?'#cfd6de':'#b9773f';}
function boostMult(){return 1+0.25*Math.min(PROFILE.streak,4);}

/* table themes */
const THEMES=[
 {id:'classic',name:'Card Room',lvl:1,v:{'--felt-bg':'radial-gradient(ellipse at 50% 40%, #2a8a5b 0%, #17603f 45%, #0c3a26 100%)','--rail-bg':'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.12), transparent 60%), linear-gradient(180deg,#3a2117,#1f110b)','--stitch':'rgba(232,206,160,.28)','--wood':'#8a5a2e','--line':'rgba(214,176,98,.30)','--brass':'#d6b062','--brass-dim':'#8f7442','--page':'#0b2c1f','--page-hi':'#123b2a','--panel':'#0e271d','--panel-line':'#2a4a3b','--chip':'#16352a','--back-a':'#7c1c27','--back-b':'#94283a','--muted':'#a8c0b2'}},
 {id:'midnight',name:'Midnight',lvl:2,v:{'--felt-bg':'radial-gradient(ellipse at 50% 40%, #2d6aa8 0%, #1a4677 45%, #0b2340 100%)','--rail-bg':'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.14), transparent 60%), linear-gradient(180deg,#262b33,#0f1115)','--stitch':'rgba(200,215,235,.25)','--wood':'#9aa3ad','--line':'rgba(201,211,223,.28)','--brass':'#cdd6e2','--brass-dim':'#6f7c8c','--page':'#08121f','--page-hi':'#10213a','--panel':'#0d1a2b','--panel-line':'#22364f','--chip':'#132840','--back-a':'#1d3157','--back-b':'#284172','--muted':'#a9b8cc'}},
 {id:'burgundy',name:'Burgundy Lounge',lvl:3,v:{'--felt-bg':'radial-gradient(ellipse at 50% 40%, #8d2a3c 0%, #64192a 45%, #33090f 100%)','--rail-bg':'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.1), transparent 60%), linear-gradient(180deg,#22140f,#0b0605)','--stitch':'rgba(235,200,150,.28)','--wood':'#6b3b1f','--line':'rgba(224,184,102,.32)','--brass':'#e0b866','--brass-dim':'#8c6c38','--page':'#1c070c','--page-hi':'#2c0d15','--panel':'#22090f','--panel-line':'#4a2029','--chip':'#331018','--back-a':'#1c1c1c','--back-b':'#2e2a24','--muted':'#d1b2b6'}},
 {id:'cookout',name:'Cookout',lvl:5,v:{'--felt-bg':'repeating-linear-gradient(0deg, rgba(0,0,0,.38) 0 2px, transparent 2px 46px), repeating-linear-gradient(90deg, rgba(255,255,255,.035) 0 1px, transparent 1px 9px), radial-gradient(ellipse at 50% 40%, #c08a52 0%, #9a6634 55%, #6e4421 100%)','--rail-bg':'repeating-conic-gradient(#c62a2a 0 25%, #f3ece0 0 50%) 0 0 / 22px 22px','--stitch':'rgba(110,20,20,.0)','--wood':'#5a3416','--line':'rgba(255,255,255,.0)','--brass':'#f2c14e','--brass-dim':'#9a7a2c','--page':'#1f150d','--page-hi':'#33241a','--panel':'#21170f','--panel-line':'#4a3626','--chip':'#33241a','--back-a':'#b5262b','--back-b':'#d23a3f','--muted':'#d9c3a8'}},
 {id:'royal',name:'Royal Purple',lvl:7,v:{'--felt-bg':'radial-gradient(ellipse at 50% 40%, #6b3fa3 0%, #4a2878 45%, #22103d 100%)','--rail-bg':'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.12), transparent 60%), linear-gradient(180deg,#1f1726,#09060c)','--stitch':'rgba(230,196,106,.3)','--wood':'#b08a3a','--line':'rgba(230,196,106,.32)','--brass':'#e6c46a','--brass-dim':'#8e7638','--page':'#140a22','--page-hi':'#221338','--panel':'#170c27','--panel-line':'#3a2a52','--chip':'#24163a','--back-a':'#3d1f63','--back-b':'#56308a','--muted':'#c3b3d9'}},
 {id:'gold',name:'Gold Room',lvl:99,vip:true,v:{'--felt-bg':'radial-gradient(ellipse at 50% 40%, #2c2a26 0%, #171614 50%, #070707 100%)','--rail-bg':'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.35), transparent 55%), linear-gradient(180deg,#e8c35c,#8a6420)','--stitch':'rgba(0,0,0,.35)','--wood':'#1a1a1a','--line':'rgba(232,195,92,.42)','--brass':'#f0cd6a','--brass-dim':'#9a7a30','--page':'#0a0a0a','--page-hi':'#1c1912','--panel':'#121110','--panel-line':'#36322a','--chip':'#1f1d18','--back-a':'#111','--back-b':'#2a2414','--muted':'#cbc2aa'}}
];
function holidayTheme(id,name,from,to,c){return {id,name,lvl:1,season:{from,to},deco:c.deco,hl:c.hl,v:{
  '--felt-bg':(c.pattern?c.pattern+', ':'')+`radial-gradient(ellipse at 50% 40%, ${c.felt[0]} 0%, ${c.felt[1]} 45%, ${c.felt[2]} 100%)`,
  '--rail-bg':`radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.14), transparent 60%), linear-gradient(180deg,${c.rail[0]},${c.rail[1]})`,
  '--stitch':c.stitch||'rgba(255,230,190,.3)','--wood':c.wood,'--line':c.line||'rgba(255,220,150,.3)','--brass':c.brass,'--brass-dim':c.brassDim||c.brass,
  '--page':c.page,'--page-hi':c.pageHi,'--panel':c.panel,'--panel-line':c.panelLine,'--chip':c.chip,'--back-a':c.back[0],'--back-b':c.back[1],'--muted':c.muted||'#c9c1b0'}};}
THEMES.push(
  holidayTheme('harvest','Thanksgiving Table','11-01','11-30',{deco:['🍂','🦃','🥧','🌽'],hl:'Thanksgiving is at the table 🦃',felt:['#b5652a','#7f3f17','#3d1c09'],rail:['#4a2a14','#24130a'],wood:'#9a6a33',brass:'#f0b25e',page:'#2a170b',pageHi:'#3a2112',panel:'#24150b',panelLine:'#5a3a22',chip:'#3a2414',back:['#8a3b12','#a64e1c'],
    pattern:'radial-gradient(circle at 20% 30%, rgba(255,190,90,.08) 0 18px, transparent 19px), radial-gradient(circle at 75% 65%, rgba(255,140,60,.07) 0 22px, transparent 23px)'}),
  holidayTheme('holiday','Holiday Lights','12-01','12-25',{deco:['🎄','❄️','🎁','✨'],hl:'Holiday Lights are on 🎄',felt:['#1f7a4a','#135533','#072815'],rail:['#7a1420','#3e0910'],wood:'#b3262f',brass:'#f3d27a',page:'#0a2416',pageHi:'#113422',panel:'#0c2618',panelLine:'#2c5440',chip:'#173a28',back:['#a3152a','#c22036'],
    pattern:'radial-gradient(circle, rgba(255,255,255,.22) 1.2px, transparent 1.6px) 0 0/34px 34px'}),
  holidayTheme('newyear','New Year Gold','12-26','01-07',{deco:['🎆','🥂','✨','🎉'],hl:'Ring in the new year 🎆',felt:['#2b2b30','#17171b','#060607'],rail:['#e3c068','#8c6b25'],wood:'#d9b45a',brass:'#f5d77e',page:'#0c0c0e',pageHi:'#18181c',panel:'#121214',panelLine:'#3a3528',chip:'#22201a',back:['#1c1c22','#2e2a20'],
    pattern:'radial-gradient(circle, rgba(245,215,126,.35) 1px, transparent 1.5px) 0 0/26px 26px'}),
  holidayTheme('valentine','Sweetheart','02-01','02-14',{deco:['💘','🌹','💌','❤️'],hl:'Sweetheart table is here 💘',felt:['#c43a64','#8f1f45','#4a0b22'],rail:['#5a1028','#2a0612'],wood:'#d65a82',brass:'#ffc2d4',page:'#2a0a17',pageHi:'#3a1020',panel:'#260915',panelLine:'#5a2238',chip:'#3a1222',back:['#b0204c','#d13a66']}),
  holidayTheme('juneteenth','Juneteenth','06-12','06-21',{deco:['✊🏾','🟥','🟩','⭐'],hl:'Celebrate Juneteenth ✊🏾',felt:['#1e7a3e','#12522a','#062612'],rail:['#a3131f','#3d070c'],wood:'#c9262f',brass:'#f2c94c',page:'#0a1f12',pageHi:'#12301c',panel:'#0b2214',panelLine:'#2c4a33',chip:'#163220',back:['#141414','#2a2a2a'],
    pattern:'linear-gradient(90deg, rgba(200,30,40,.10) 0 33%, rgba(0,0,0,.12) 33% 66%, rgba(30,140,70,.08) 66%)'}),
  holidayTheme('july4','Fourth of July','06-28','07-07',{deco:['🎆','🇺🇸','🌭','⭐'],hl:'Fourth of July cookout 🎆',felt:['#244f9e','#163374','#08163a'],rail:['#a3182a','#4a0a12'],wood:'#c8283a',brass:'#f4f4f4',brassDim:'#c9c9c9',page:'#0a1430',pageHi:'#122046',panel:'#0c1734',panelLine:'#2a3a66',chip:'#16244a',back:['#b0182c','#1e3a8a'],
    pattern:'radial-gradient(circle, rgba(255,255,255,.25) 1.2px, transparent 1.6px) 0 0/30px 30px'}),
  holidayTheme('halloween','Haunted House','10-01','10-31',{deco:['🎃','👻','🦇','🕸️'],hl:'Haunted House is open 🎃',felt:['#5b2a86','#3a1760','#160628'],rail:['#e0721f','#6b300a'],wood:'#e0721f',brass:'#ffa646',page:'#120720',pageHi:'#1d0d30',panel:'#140822',panelLine:'#3a2452',chip:'#24123a',back:['#1a1a1a','#e0721f']}));
function inSeason(t,d){ if(!t.season) return true; d=d||new Date(); const md=String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const {from,to}=t.season; return from<=to?(md>=from&&md<=to):(md>=from||md<=to); }
const seasonEnd=t=>{const [m,d]=t.season.to.split('-').map(Number); return new Date(2000,m-1,d).toLocaleDateString(undefined,{month:'short',day:'numeric'});};
/* card decks: earn them by leveling up or buy them with coins */
const DECKS=[
  {id:'classic',name:'Classic',lvl:1,v:{'--card-hi':'#fffdf8','--card':'#fbf8f1','--card-edge':'#d9d2c3','--card-red':'#b3202d','--card-black':'#16161b'}},
  {id:'easy',name:'Easy Read',lvl:3,cls:'deck-easy',v:{'--card-hi':'#ffffff','--card':'#ffffff','--card-black':'#000000','--card-red':'#d0101e'}},
  {id:'ivory',name:'Ivory & Gold',lvl:6,cost:800,v:{'--card-hi':'#fcf5e3','--card':'#f6ecd2','--card-edge':'#c9a752','--card-red':'#9a1b22','--card-black':'#2a1f0e','--back-a':'#6b5418','--back-b':'#a8842c'}},
  {id:'midnight',name:'Midnight',lvl:12,cost:1200,cls:'deck-dark',v:{'--card-hi':'#273049','--card':'#1c2233','--card-edge':'#3b4766','--card-red':'#ff6b7a','--card-black':'#e9edf7','--back-a':'#0e1426','--back-b':'#24315a'}},
  {id:'autumn',name:'Autumn Harvest',lvl:999,cost:900,season:'harvest',v:{'--card-hi':'#fff8ea','--card':'#fbf1df','--card-edge':'#d4a26a','--card-red':'#b4471b','--card-black':'#3a2412','--back-a':'#a8461a','--back-b':'#d98a2b'}},
  {id:'candy',name:'Candy Cane',lvl:999,cost:900,season:'holiday',v:{'--card-hi':'#ffffff','--card':'#fffafa','--card-edge':'#e6b8b8','--card-red':'#c8102e','--card-black':'#14532d','--back-a':'#c8102e','--back-b':'#fbfbfb'}},
  {id:'neon',name:'Neon Nights',lvl:20,cost:2000,cls:'deck-dark deck-neon',v:{'--card-hi':'#1e1830','--card':'#14101f','--card-edge':'#7a3cff','--card-red':'#ff4fd8','--card-black':'#4fe3ff','--back-a':'#2a0f4a','--back-b':'#7a3cff'}},
];
const deckOpen=(d,L)=>d.lvl<=L||owns('deck:'+d.id);
function applyDeck(id){
  const L=lvlInfo(PROFILE.xp).L; let d=DECKS.find(x=>x.id===id)||DECKS[0]; if(!deckOpen(d,L)) d=DECKS[0];
  const r=document.documentElement.style; Object.entries(d.v).forEach(([k,v])=>r.setProperty(k,v));
  document.body&&DECKS.forEach(x=>(x.cls||'').split(' ').filter(Boolean).forEach(c=>document.body.classList.remove(c)));
  document.body&&(d.cls||'').split(' ').filter(Boolean).forEach(c=>document.body.classList.add(c));
  PROFILE.deck=d.id;
}
const DEFAULT_PROFILE={name:'You',av:{skin:3,hair:'waves',hc:0,facial:'none',acc:'none',shirt:1},xp:0,wins:0,losses:0,streak:0,best:0,hands:0,nils:0,sets:0,bostons:0,theme:'classic',
  coins:250,rp:0,shield:true,lastPlayed:null,decayRef:null,daily:null,login:{last:null,day:0},owned:[],ads:{date:null,n:0},notice:null,trophies:0,blocked:[],voice:false,voicePartner:false,tut:false,modeStats:{}};
const owns=id=>PROFILE.owned.includes(id);
const themeOpen=(t,L)=>t.season?inSeason(t):(t.lvl<=L||owns('theme:'+t.id));
let PROFILE=JSON.parse(JSON.stringify(DEFAULT_PROFILE));
try{const s=JSON.parse(localStorage.getItem('bb-profile')||'null'); if(s){PROFILE=Object.assign(PROFILE,s);PROFILE.av=Object.assign({},DEFAULT_PROFILE.av,s.av||{});}}catch(e){}
function saveProfile(){try{localStorage.setItem('bb-profile',JSON.stringify(PROFILE));}catch(e){}}
function applyTheme(id){
  const L=lvlInfo(PROFILE.xp).L;
  let t=THEMES.find(x=>x.id===id)||THEMES[0];
  if(!themeOpen(t,L)){ const p=THEMES.find(x=>x.id===PROFILE.prevTheme); t=p&&themeOpen(p,L)?p:THEMES[0]; } /* a holiday ended: back to the table you had before */
  const r=document.documentElement.style; Object.entries(t.v).forEach(([k,v])=>r.setProperty(k,v));
  PROFILE.theme=t.id; applyDeck(PROFILE.deck||'classic');
  /* holiday tables get a few faint decorations around the felt */
  const f=document.getElementById('felt'); if(f){ let d=document.getElementById('feltDeco');
    if(!t.deco){ if(d) d.remove(); }
    else { if(!d){ d=document.createElement('div'); d.id='feltDeco'; f.prepend(d); }
      d.innerHTML=[[9,14],[91,14],[9,86],[91,86],[50,8],[50,92]].map(([x,y],i)=>`<span style="left:${x}%;top:${y}%">${t.deco[i%t.deco.length]}</span>`).join(''); } }
}
/* the holiday table that's in season right now, if any */
const seasonTheme=()=>THEMES.find(t=>t.season&&inSeason(t));
applyTheme(PROFILE.theme);
document.addEventListener('DOMContentLoaded',()=>{applyDeck(PROFILE.deck||'classic'); applyTheme(PROFILE.theme);});
