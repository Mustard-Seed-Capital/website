/* ===== Real Spades: no coach, no tracker, any card can be played. Reneges are allowed;
   get caught and your team loses 100 and its books for the hand. A wrong call costs the caller's team 50. ===== */
const realOn=()=>!!opts.real;
function realButtons(){ const r=realOn(); $('#bRen').hidden=!r; $('#bHint').hidden=r; $('#bTrack').hidden=r; document.body.classList.toggle('realsp',r); }
const SUIT_N={S:'spades',H:'hearts',C:'clubs',D:'diamonds'}, SUIT_I={S:'♠',H:'♥',C:'♣',D:'♦'};
/* penalties per hand, kept by hand number so a replay can't mix hands up; team indexes are this phone's view */
function renOf(H){ G.renH=G.renH||{}; return G.renH[H]||(G.renH[H]={ok:[],bad:[]}); }
function renReset(){ G.ren=[]; G.showOut=[{},{},{},{}]; G.renCalls=0; G.renCalled=new Set(); }
/* note who didn't follow suit, and whether it was a renege (they still had that suit) */
function renTrack(p,c){
  if(!realOn()||!G.trick.length) return null;
  if(!G.ren) renReset();
  const led=G.trick[0].c.s, book=G.tricks.reduce((a,b)=>a+b,0)+1, so=G.showOut[p];
  let evident=null;
  if(so[c.s]!==undefined&&c.s!==led) evident={p,b:so[c.s],u:c.s};      /* played a suit they showed out of before */
  else if(c.s===led&&so[led]!==undefined) evident={p,b:so[led],u:led};
  if(c.s!==led){ if(so[led]===undefined) so[led]=book;
    const had=G.hands[p].some(x=>x.id!==c.id&&x.s===led&&x.s!=='?');
    if(had) G.ren.push({p,b:book,u:led,called:false}); }
  return evident;
}
function legal(p){
  const h=G.hands[p];
  if(!G.trick.length){
    if(!G.broken && h.some(c=>c.s!=='S')) return h.filter(c=>c.s!=='S');
    return h.slice();
  }
  const led=G.trick[0].c.s, f=h.filter(c=>c.s===led);
  return f.length? f : h.slice();
}
function eff(c,led){return c.s==='S'? power(c) : (c.s===led? c.r : 0);}
function curWin(){
  const led=G.trick[0].c.s; let bi=0,be=-1;
  G.trick.forEach((t,i)=>{const e=eff(t.c,led); if(e>be){be=e;bi=i;}});
  return {i:bi,p:G.trick[bi].p,e:be,led};
}
function unseen(p){const mine=new Set(G.hands[p].map(c=>c.id));return G.deck.filter(c=>!G.played.has(c.id)&&!mine.has(c.id));}
function isBoss(c,p){const u=unseen(p);return !u.some(x=>x.s===c.s&&power(x)>power(c));}
function teamNeed(t){
  let contract=0,books=0;
  members(t).forEach(p=>{books+=G.tricks[p]; if(G.bids[p]) contract+=G.bids[p];});
  return contract-books;
}
function evalHand(h){
  const sp=h.filter(c=>c.s==='S'), n=sp.length; let t=0;
  const allSp=makeDeck().filter(c=>c.s==='S');
  sp.forEach(c=>{
    const above=allSp.filter(x=>power(x)>power(c)&&!sp.some(y=>y.id===x.id)).length; // higher spades held by others
    if(above===0) t+=1;
    else if(above===1) t+= n>=2?0.8:0.25;
    else if(above===2) t+= n>=3?0.5:0.1;
    else if(above===3) t+= n>=4?0.25:0;
  });
  if(n>4) t+=(n-4)*0.75;
  for(const s of ['H','C','D']){
    const cs=h.filter(c=>c.s===s), L=cs.length, has=r=>cs.some(c=>c.r===r);
    if(has(14)) t+= L<=5?0.95:0.6;
    if(has(13)) t+= (L>=2&&L<=5)?(has(14)?0.8:0.55):(L===1?0.15:0.3);
    if(has(12)&&L>=3&&L<=4&&(has(14)||has(13))) t+=0.25;
    if(L===0&&n>=2) t+=Math.min(n-1,2)*0.6;
    else if(L===1&&n>=3) t+=0.45;
    else if(L===2&&n>=4) t+=0.2;
  }
  return t;
}
function suggestBid(p){
  const h=G.hands[p], t=evalHand(h);
  const hiSp=h.some(c=>c.s==='S'&&power(c)>=112), nSp=h.filter(c=>c.s==='S').length;
  const aces=h.filter(c=>c.r===14).length;
  const partner=partnerOf(p), pNil=partner>=0&&G.bids[partner]===0;
  if(opts.nil && !pNil && t<1.3 && !hiSp && nSp<=3 && aces===0) return 0;
  let b=Math.max(1,Math.round(t*1.1));
  if(pNil) b=Math.min(13,b+1);
  return Math.min(13,b);
}
function botChoose(p){
  const L=legal(p), partner=partnerOf(p), t=teamOf(p);
  const nilMe=G.bids[p]===0&&G.tricks[p]===0;
  const pNil=partner>=0&&G.bids[partner]===0&&G.tricks[partner]===0;
  const opps=[0,1,2,3].filter(o=>o!==p&&o!==partner);
  const oNil=opps.filter(o=>G.bids[o]===0&&G.tricks[o]===0);
  let need=teamNeed(t);
  const oppNeed=partnersOn()?teamNeed(1-t):Math.max(...opps.map(o=>teamNeed(o))), left=G.hands[p].length;
  if(need<=0 && oppNeed>0 && left<=oppNeed+1) need=1; // go for the set
  const byPow=(a,b)=>power(a)-power(b);
  const low=arr=>arr.slice().sort(byPow)[0];
  const high=arr=>arr.slice().sort(byPow).pop();
  const nonSp=arr=>arr.filter(c=>c.s!=='S');
  if(!G.trick.length){
    if(nilMe) return low(L);
    const bosses=L.filter(c=>isBoss(c,p));
    if(pNil) return bosses.length? high(bosses) : high(nonSp(L).length?nonSp(L):L);
    if(oNil.length) return low(L);
    if(need>0){
      const nb=nonSp(bosses); if(nb.length) return high(nb);
      const sb=bosses.filter(c=>c.s==='S'), mySp=G.hands[p].filter(c=>c.s==='S').length;
      if(sb.length&&mySp>=3) return high(sb);
      const side=nonSp(L);
      if(side.length){const cnt=s=>G.hands[p].filter(c=>c.s===s).length; side.sort((a,b)=>cnt(a.s)-cnt(b.s)||a.r-b.r); return side[0];}
      return low(L);
    }
    return low(L);
  }
  const cw=curWin(), led=cw.led;
  const winners=L.filter(c=>eff(c,led)>cw.e), losers=L.filter(c=>eff(c,led)<=cw.e);
  const byEff=(a,b)=>eff(a,led)-eff(b,led);
  const lowW=()=>winners.slice().sort(byEff)[0];
  const highL=()=>losers.slice().sort(byPow).pop();
  const last=G.trick.length===3;
  const partnerPlayed=partner>=0&&G.trick.some(x=>x.p===partner), partnerWinning=partner>=0&&cw.p===partner;
  if(nilMe) return losers.length? highL() : high(winners);
  if(pNil){
    if(partnerPlayed){ if(partnerWinning) return winners.length? lowW() : low(L); return losers.length? low(losers) : lowW(); }
    return winners.length? winners.slice().sort(byEff).pop() : low(L);
  }
  if(oNil.includes(cw.p)) return losers.length? highL() : lowW();
  if(partnerWinning){
    const safe=last||isBoss(G.trick[cw.i].c,p);
    if(safe||need<=0) return losers.length? low(losers) : lowW();
    const bw=winners.filter(c=>isBoss(c,p)); if(bw.length) return bw.sort(byEff)[0];
    return losers.length? low(losers) : lowW();
  }
  if(need<=0) return losers.length? highL() : lowW();
  if(winners.length){
    if(last) return lowW();
    const bw=winners.filter(c=>isBoss(c,p)); if(bw.length) return bw.sort(byEff)[0];
    if(winners.some(c=>c.s==='S'&&led!=='S')) return lowW();
    if(G.trick.length===1&&losers.length) return low(losers);
    return lowW();
  }
  return low(losers.length?losers:L);
}
function scoreTeam(t){
  const ps=members(t); let pts=0,contract=0,books=0; const notes=[];
  const rp=renOf(G.handNo), caught=rp.ok.filter(x=>x===t).length, wrong=rp.bad.filter(x=>x===t).length;
  const tb=G.teamBid&&G.teamBid[t]!=null?G.teamBid[t]:null;
  ps.forEach(p=>{books+=G.tricks[p];
    if(G.bids[p]===0){ const bl=G.blind&&G.blind[p], v=bl?200:100, kind=bl?'blind nil':'nil';
      if(G.tricks[p]===0){pts+=v;notes.push(`${NAMES[p]} made ${kind}  +${v}`);} else {pts-=v;notes.push(`${NAMES[p]}'s ${kind} got busted  −${v}`);} }
    else contract+=G.bids[p];
  });
  if(tb!=null) contract=tb;
  if(caught){ books=0; pts-=100*caught; notes.push(`Renege caught  −${100*caught} and the books`); }
  if(wrong){ pts-=50*wrong; notes.push(`Wrong renege call  −${50*wrong}`); }
  let bagsAdd=0, set=false;
  if(contract>0){
    if(books>=contract){pts+=contract*10; bagsAdd=books-contract; pts+=bagsAdd;}
    else {pts-=contract*10; set=true;}
  } else {bagsAdd=books; pts+=books;}
  let bags=G.bags[t]+bagsAdd, penalty=false;
  if(opts.bags&&bags>=10){pts-=100;bags-=10;penalty=true;}
  if(books===13) notes.push('Boston — all 13 books');
  return {contract,books,pts,bagsAdd,bags,set,penalty,notes};
}
/* blind nil: allowed when your side trails the leader by 100+ */
function blindEligible(p){
  return !!(opts.blind&&opts.nil&&G.blindOK);
}
function behindBy(p){const t=teamOf(p);return Math.max(...G.scores.filter((_,i)=>i!==t))-G.scores[t];}
/* game over: someone hits the target or falls to the floor, with a clear leader */
function gameOverCheck(target,floor){
  const s=G.scores, mx=Math.max(...s), lead=s.filter(x=>x===mx).length===1;
  if((s.some(x=>x>=target)||s.some(x=>x<=floor))&&lead) return {over:true,winner:s.indexOf(mx)};
  return {over:false,winner:-1};
}
