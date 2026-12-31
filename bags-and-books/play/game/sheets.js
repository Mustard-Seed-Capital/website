/* ---------- sheets ---------- */
function sheet(html,o={}){
  const v=document.createElement('div'); v.className='veil'+(o.mid?' mid':'');
  v.innerHTML=`<div class="sheet" role="dialog" aria-modal="true">${o.noClose?'':'<button class="close" aria-label="Close">×</button>'}${html}</div>`;
  /* your turn clock keeps running while a menu is open */
  {const rm=v.remove.bind(v); v.remove=()=>{rm(); if(clock.p!==0||!clock.t) userClock();};}
  if(!o.noClose){v.querySelector('.close').onclick=()=>v.remove(); v.addEventListener('click',e=>{if(e.target===v)v.remove();});}
  document.body.appendChild(v); return v;
}
function optRow(id,t,d,on){return `<div class="opt"><div><div class="t">${t}</div><div class="d">${d}</div></div><label class="sw"><input type="checkbox" id="${id}" ${on?'checked':''}><span></span></label></div>`;}
function rulesSheet(after){
  const v=sheet(`
    <h2>House rules</h2>
    <p class="lede">Play it the way your table plays. These apply to your next game.</p>
    <div class="opts">
    ${optRow('oJ','Big & Little Joker','Jokers are the top two spades. 2♥ and 2♦ come out.',opts.jokers)}
    ${optRow('oD','Deuce of spades high','2♠ ranks right under the jokers (or the ace).',opts.deuce)}
    ${optRow('oN','Nil bids','Bid zero books for +100, or lose 100.',opts.nil)}
    ${optRow('oB','10-bag penalty','Every 10 overtricks costs 100 points.',opts.bags)}
    ${optRow('oT','15-second turn clock','Run out of time and the game plays for you.',opts.timer)}
    ${optRow('oTB','Team bidding','The team that didn’t deal calls first: you call your books, your partner calls theirs, and they add up. Then the dealing team does the same. Online tables use the host’s setting.',opts.teamBid)}
    ${optRow('oBN','Blind nil (table votes)','The table votes at the start of each game. If 3 of 4 allow it, anyone can bid nil before seeing their cards. +200 or −200.',opts.blind)}
    </div>
    <button class="btn" id="go">Save rules</button>`,{noClose:true});
  v.querySelector('#go').onclick=()=>{
    opts.jokers=v.querySelector('#oJ').checked; opts.deuce=v.querySelector('#oD').checked;
    opts.nil=v.querySelector('#oN').checked; opts.bags=v.querySelector('#oB').checked; opts.timer=v.querySelector('#oT').checked; opts.blind=v.querySelector('#oBN').checked; opts.teamBid=v.querySelector('#oTB').checked;
    try{localStorage.setItem('bb-opts',JSON.stringify(opts));}catch(e){}
    v.remove(); if(after) after();
  };
}
const TRACK_COST=20;
function trackerSheet(){
  if(!G) return;
  if(realOn()){ sheet(`<h2>Card tracker</h2><p class="lede">Real Spades: no tracker and no last-book peek. Count the cards yourself.</p>`,{mid:true}); return; }
  if(G.tour){ sheet(`<h2>Card tracker</h2><p class="lede">The tracker is off in the Weekend Cup. Everybody counts cards for themselves, so it’s a fair fight.</p>`,{mid:true}); return; }
  G.trackers=G.trackers||new Set();
  if(!G.trackers.has(0)){
    const v=sheet(`<h2>Card tracker</h2><p class="lede">See every card that’s still out this hand, plus the last book. Real ones count in their head… so the whole table will see a 🤓 on your seat while you use it.</p>
      <button class="btn" id="tkBuy">Use it this hand · ${coinIcon()} ${TRACK_COST}</button>
      <p class="fine">You have ${fmt(PROFILE.coins)} coins. Resets every hand. Not allowed in the Weekend Cup.</p>`,{mid:true});
    v.querySelector('#tkBuy').onclick=()=>{
      if(PROFILE.coins<TRACK_COST){toast(`You need ${TRACK_COST} coins. Grab more in the Shop.`,2400);return;}
      PROFILE.coins-=TRACK_COST; saveProfile(); refreshMeta(); v.remove();
      markTracker(0);
      if(ONL.on) post(evId('k'+ONL.me),{s:ONL.me}); else later(()=>say(pick([1,3]),pick(TRACK_TEASE)),700);
      trackerSheet();
    };
    return;
  }
  const mine=new Set(G.hands[0].map(c=>c.id));
  const rows=['S','H','C','D'].map(s=>{
    const cards=G.deck.filter(c=>c.s===s).sort((a,b)=>power(b)-power(a));
    const outN=cards.filter(c=>!G.played.has(c.id)&&!mine.has(c.id)).length;
    const chips=cards.map(c=>{const cls=G.played.has(c.id)?'out':(mine.has(c.id)?'mine':'')+(isRed(c)&&!G.played.has(c.id)?' red':'');
      return `<i class="${cls}">${c.joker?(c.joker==='big'?'BJ':'LJ'):rankLabel(c)+(c.ds?SYM[c.ds]:'')}</i>`;}).join('');
    return `<div class="trow"><div class="s ${s==='H'||s==='D'?'red':''}">${SYM[s]}</div><div class="chips">${chips}</div><div class="n">${outN} out</div></div>`;
  }).join('');
  const v=sheet(`<h2>Card tracker 🤓</h2><p class="lede">What’s still out this hand. The table can see you’re using it.</p>
    <div class="trk">${rows}</div>
    <div class="legend"><span><i style="background:var(--card)"></i>Still out</span><span><i style="background:#c9b88f"></i>In your hand</span><span><i style="border:1px dashed #33503f"></i>Played</span></div>
    <h4>Last book</h4><div class="last" id="lastBook">${G.lastTrick?'':'<p class="lede">No books taken yet.</p>'}</div>`);
  if(G.lastTrick){
    const box=v.querySelector('#lastBook'); const w=box.clientWidth;
    G.lastTrick.forEach((t,i)=>{const d=cardEl(t.c);d.style.left=(w/2-118+i*60)+'px';d.style.top='14px';box.appendChild(d);
      const n=document.createElement('div');n.textContent=NAMES[t.p];n.style.cssText=`position:absolute;top:0;left:${w/2-118+i*60}px;width:52px;text-align:center;font-size:11px;color:var(--muted)`;box.appendChild(n);});
    box.style.height='104px';
  }
}
const TRACK_TEASE=['Newbie alert 🤓','Can’t count? 😂','Training wheels on 🚲','Use your brain, not the app','OG’s count in they head'];
function markTracker(p){
  if(!G) return; G.trackers=G.trackers||new Set(); G.trackers.add(p);
  const av=document.querySelector(`#seat${p} .av`); if(av&&!av.querySelector('.nerd')){const t=document.createElement('span'); t.className='nerd'; t.textContent='🤓'; t.title='Using the card tracker'; av.appendChild(t);}
}
function clearTrackers(){ document.querySelectorAll('.av .nerd').forEach(x=>x.remove()); if(G) G.trackers=new Set(); }
