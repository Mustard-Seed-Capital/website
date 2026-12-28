/* Bags & Books: playing with a screen reader (VoiceOver), a keyboard or switch control.
   Adds words and focus only; nothing here changes how the game looks or plays.
   - Reads out the deal, bids, cards played, who won each book, your turn, and pop-up messages.
   - Every card says its full name, and whether it can be played or is already picked up.
   - Sheets have names, take focus when they open, close with Escape, and give focus back.
   - Switches and tile buttons work and are named. */
(()=>{
const safe=fn=>{ try{ return fn(); }catch(e){ console.warn('a11y',e); } };
const st=document.createElement('style');
st.textContent='.srlive{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}[tabindex="-1"]:focus{outline:none}#hand .card:focus-visible,[role="button"]:focus-visible,a:focus-visible{outline:3px solid #f3d27a;outline-offset:2px}';
document.head.appendChild(st);

/* ---------- reading things out ---------- */
const live=document.createElement('div'); live.className='srlive'; live.setAttribute('aria-live','polite'); live.setAttribute('role','log'); live.setAttribute('aria-label','What’s happening at the table'); document.body.appendChild(live);
let q=[], qT=null;
function tell(t){ t=String(t||'').replace(/\p{Extended_Pictographic}|\uFE0F/gu,'').replace(/\s+/g,' ').trim(); if(!t||(typeof FF!=='undefined'&&FF)||q[q.length-1]===t) return;
  q.push(t); clearTimeout(qT); qT=setTimeout(()=>{ const p=document.createElement('p'); p.textContent=q.join(' '); q=[]; live.appendChild(p); while(live.children.length>12) live.firstChild.remove(); },180); }
window.a11yTell=tell;
const RANK={11:'jack',12:'queen',13:'king',14:'ace'}, SUIT={S:'spades',H:'hearts',C:'clubs',D:'diamonds'};
const cardName=c=>c.joker?`${c.joker==='big'?'big':'little'} joker`:`${RANK[c.r]||c.r} of ${SUIT[dsuit(c)]}`;
const who=p=>nmOf(p), bidWords=b=>b===0?'nil':String(b);
{ const orig=playCard; playCard=function(p,c){ const r=orig.apply(this,arguments); safe(()=>{ tell(`${who(p)} played ${cardName(c)}.`);
    const d=trickEls[trickEls.length-1]; if(d){ d.setAttribute('role','img'); d.setAttribute('aria-label',`${who(p)} played ${cardName(c)}`); } }); return r; }; }
{ const orig=resolveTrick; resolveTrick=function(){ const r=orig.apply(this,arguments); safe(()=>{ const w=G.leader;
    tell(`${who(w)} won the book. `+(partnersOn()?`Your team has ${G.tricks[0]+G.tricks[2]}, theirs has ${G.tricks[1]+G.tricks[3]}.`:`You have ${G.tricks[0]}.`)); }); return r; }; }
{ const orig=nextTurn; nextTurn=function(){ const r=orig.apply(this,arguments); safe(()=>{ if(G&&G.phase==='play'&&G.turn===0&&!busy) tell(G.trick.length?`Your turn. ${SUIT[G.trick[0].c.s].replace(/^./,x=>x.toUpperCase())} were led.`:'Your lead.'); }); return r; }; }
{ const orig=showBid; showBid=function(){ const r=orig.apply(this,arguments); safe(()=>tell(`Your bid. ${document.querySelector('#bidSub').textContent} ${document.querySelector('#coach').textContent}`)); return r; }; }
{ const orig=gameVote; gameVote=function(){ const r=orig.apply(this,arguments); safe(()=>tell('Blind nil vote. '+document.querySelector('#vpSub').textContent)); return r; }; }
{ const orig=toast; toast=function(t){ const r=orig.apply(this,arguments); safe(()=>tell(t)); return r; }; }
safe(()=>{ document.querySelector('#toast').setAttribute('aria-hidden','true'); document.querySelector('#bidPanel').setAttribute('role','group'); document.querySelector('#bidPanel').setAttribute('aria-label','Your bid');
  document.querySelector('#votePanel').setAttribute('role','group'); document.querySelector('#votePanel').setAttribute('aria-label','Blind nil vote'); handEl.setAttribute('role','group'); });

/* ---------- your cards: full names, and focus stays put when the hand is drawn again ---------- */
{ const orig=renderHand; renderHand=function(){
    const at=document.activeElement, had=at&&handEl.contains(at)?{id:at.dataset.id,i:[...handEl.children].indexOf(at)}:null;
    const r=orig.apply(this,arguments);
    safe(()=>{ if(!G) return; handEl.setAttribute('aria-label',`Your hand, ${G.hands[0].length} cards`);
      if(G.hideHand) return; const els=[...handEl.children];
      G.hands[0].forEach((c,i)=>{ const d=els[i]; if(!d) return; const up=d.classList.contains('up'), dim=d.classList.contains('dim');
        d.setAttribute('aria-label',cardName(c)+(up?', picked up. Tap again to play it':dim?', can’t be played now':'')); if(dim) d.setAttribute('aria-disabled','true'); });
      if(had){ const d=els.find(e=>e.dataset.id===had.id)||els[Math.min(had.i,els.length-1)]; if(d) d.focus({preventScroll:true}); } });
    return r; }; }

/* ---------- players around the table ---------- */
let seenB={};
{ const orig=renderSeats; renderSeats=function(){ const r=orig.apply(this,arguments); safe(()=>{ if(!G) return;
    /* read each bid once, as it goes up */
    if(seenB.G!==G||seenB.h!==G.handNo) seenB={G,h:G.handNo,b:[null,null,null,null]};
    for(let p=0;p<4;p++) if(G.bids[p]!==null&&seenB.b[p]===null){ seenB.b[p]=G.bids[p]; tell(`${who(p)} bid ${bidWords(G.bids[p])}${G.blind&&G.blind[p]?', blind':''}.`); }
    for(let p=0;p<4;p++){ const av=document.querySelector(`#seat${p} .av`); if(!av) continue;
    const l=`${p?who(p):'You'}${p&&/🤖/.test(NAMES[p])?', computer player':''}${p===2&&partnersOn()?', your partner':''}, ${G.bids[p]===null?'no bid yet':'bid '+bidWords(G.bids[p])}, ${G.tricks[p]} books. Player options`; if(av.getAttribute('aria-label')!==l) av.setAttribute('aria-label',l); } }); return r; }; }

/* ---------- sheets ---------- */
let n=0;
function dress(v){ const sh=v.querySelector('.sheet'); if(!sh) return;
  const h=sh.querySelector('h2,.wtl'); if(h){ if(!h.id) h.id='shT'+(++n); if(sh.getAttribute('aria-labelledby')!==h.id) sh.setAttribute('aria-labelledby',h.id); }
  sh.querySelectorAll('.opt input[type="checkbox"]:not([aria-label])').forEach(i=>{ const o=i.closest('.opt'), t=o.querySelector('.t'); if(t){ i.setAttribute('role','switch'); i.setAttribute('aria-label',t.textContent.trim()); } });
  sh.querySelectorAll('h4:not([aria-level])').forEach(x=>{ x.setAttribute('role','heading'); x.setAttribute('aria-level','3'); }); }
const back=new WeakMap(), top=()=>[...document.querySelectorAll('.veil')].pop();
new MutationObserver(ms=>ms.forEach(m=>{
  m.addedNodes.forEach(v=>{ if(!(v.classList&&v.classList.contains('veil'))) return; const from=document.activeElement; back.set(v,from&&from!==document.body?from:null); safe(()=>dress(v));
    new MutationObserver(()=>safe(()=>dress(v))).observe(v,{childList:true,subtree:true});
    setTimeout(()=>safe(()=>{ if(!v.isConnected||v.contains(document.activeElement)||top()!==v) return; const h=v.querySelector('h2,.wtl'); if(h){ h.tabIndex=-1; h.focus({preventScroll:true}); } }),80); });
  m.removedNodes.forEach(v=>{ if(!(v.classList&&v.classList.contains('veil'))) return; const f=back.get(v); setTimeout(()=>safe(()=>{ const a=document.activeElement; if(f&&f.isConnected&&(!a||a===document.body)) f.focus({preventScroll:true}); }),60); });
})).observe(document.body,{childList:true});
document.addEventListener('keydown',e=>{ safe(()=>{
  const v=top();
  if(e.key==='Escape'&&v){ const c=v.querySelector('.close'); if(c&&!v.classList.contains('tabpg')){ e.preventDefault(); c.click(); } return; }
  if(e.key==='Tab'&&v&&!v.classList.contains('tabpg')){ const f=[...v.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select,textarea,[tabindex="0"]')].filter(x=>x.getClientRects().length); if(!f.length) return;
    const a=document.activeElement, first=f[0], last=f[f.length-1];
    if(e.shiftKey&&(a===first||!v.contains(a)||a.tabIndex<0)){ e.preventDefault(); last.focus(); } else if(!e.shiftKey&&(a===last||!v.contains(a))){ e.preventDefault(); first.focus(); } return; }
  if((e.key==='Enter'||e.key===' ')&&!e.defaultPrevented){ const t=e.target; if(t&&t.getAttribute&&t.getAttribute('role')==='button'&&t.tagName!=='BUTTON'&&!t.onkeydown){ e.preventDefault(); t.click(); } }
}); });
document.querySelectorAll('.veil').forEach(v=>safe(()=>dress(v)));
})();
