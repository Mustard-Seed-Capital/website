/* ----- coins: free video and shop ----- */
function watchAd(){
  const t=todayKey(); if(!PROFILE.ads||PROFILE.ads.date!==t) PROFILE.ads={date:t,n:0};
  if(PROFILE.ads.n>=3){toast('That’s all the free videos for today. Come back tomorrow.');return;}
  audio();
  const v=sheet(`<div class="adbox"><div class="adt">Sponsored video</div><div class="adc" id="adc">5</div><p class="lede" style="margin:0">In the App Store version, a short ad plays here. Watch it to the end for 100 coins.</p></div>`,{mid:true,noClose:true});
  let n=5; const iv=setInterval(()=>{n--; const c=v.querySelector('#adc'); if(c) c.textContent=n;
    if(n<=0){clearInterval(iv); v.remove(); PROFILE.ads.n++; PROFILE.coins+=100; saveProfile(); chime(true); toast('+100 coins'); refreshMeta(); const s=document.getElementById('shopSheet'); if(s){s.closest('.veil').remove();openShop();}}},1000);
}
function openShop(){
  const old=document.getElementById('shopSheet'); if(old) old.closest('.veil').remove();
  const L=lvlInfo(PROFILE.xp).L, t=todayKey(), adsLeft=3-((PROFILE.ads&&PROFILE.ads.date===t)?PROFILE.ads.n:0);
  const items=SHOP.map(it=>{
    const [kind,key]=it.id.split(':'); let pv='', have=owns(it.id), state='';
    if(kind==='acc') pv=`<div class="av"><div class="pic">${avatarSVG(Object.assign({},PROFILE.av,{acc:key}))}</div></div>`;
    if(kind==='talk') pv=`<div class="talk">Unc, you reneged!</div>`;
    if(kind==='theme'){const th=THEMES.find(x=>x.id===key); pv=`<div class="mini" style="background:${th.v['--rail-bg']}"><i style="background:${th.v['--felt-bg']}"></i></div>`; if(th.lvl<=L&&!have){have=true;state='Unlocked by level';}}
    const can=PROFILE.coins>=it.price;
    const btn=have?`<button class="buy" data-use="${it.id}">${kind==='talk'?'Owned':(state||'Use it')}</button>`:`<button class="buy${can?' can':''}" data-buy="${it.id}" ${can?'':'disabled'}>${coinIcon()}${fmt(it.price)}</button>`;
    return `<div class="item"><div class="pv">${pv}</div><small>${it.kind}</small><b>${it.name}</b>${btn}</div>`;}).join('');
  const st=seasonTheme(), sItems=st?(SEASON_ITEMS[st.id]||[]):[];
  const sGrid=sItems.map(id=>{ const [kind,key]=id.split(':'), have=owns(id)||(kind==='acc'&&ownsAv('acc',key));
    const price=kind==='acc'?avCost('acc',key):(DECKS.find(d=>d.id===key)||{}).cost, name=kind==='acc'?(ACC.find(a=>a[0]===key)||[0,key])[1]:(DECKS.find(d=>d.id===key)||{}).name+' cards';
    const pv=kind==='acc'?`<div class="av"><div class="pic">${avatarSVG(Object.assign({},PROFILE.av,{acc:key}))}</div></div>`
      :`<div class="dmini sdeck" style="background:${DECKS.find(d=>d.id===key).v['--card']};color:${DECKS.find(d=>d.id===key).v['--card-black']}"><span style="color:${DECKS.find(d=>d.id===key).v['--card-red']}">A♥</span><span>K♠</span><i style="background:repeating-linear-gradient(45deg,${DECKS.find(d=>d.id===key).v['--back-a']} 0 4px,${DECKS.find(d=>d.id===key).v['--back-b']} 4px 8px)"></i></div>`;
    const can=PROFILE.coins>=price;
    return `<div class="item sea"><div class="pv">${pv}</div><small>Limited</small><b>${name}</b>${have?`<button class="buy" data-suse="${id}">Use it</button>`:`<button class="buy${can?' can':''}" data-sbuy="${id}" ${can?'':'disabled'}>${coinIcon()}${fmt(price)}</button>`}</div>`; }).join('');
  const v=sheet(`<div id="shopSheet"></div>
    <h2>Shop</h2>
    ${st&&sGrid?`<div class="seashop"><h4>${st.deco[1]||st.deco[0]} ${st.name.replace(' Table','')} shop <small>· only until ${seasonEnd(st)}</small></h4>
      <p class="fine" style="margin:0 0 8px">Get them while the holiday’s on. Yours to keep after it ends. ${THROWS.filter(t=>t.sea===st.id).map(t=>t.e).join(' ')} throws are on the table this month too.</p>
      <div class="sgrid">${sGrid}</div></div>`:''}
    <p class="lede" style="display:flex;align-items:center;gap:8px">You have <span class="coin-pill">${coinIcon()}${fmt(PROFILE.coins)}</span></p>
    <h4>Spend your coins</h4>
    <div class="sgrid">${items}</div>
    <h4>Free coins</h4>
    <div class="adrow"><div>Watch a short video<small>+100 coins · ${adsLeft} left today</small></div><button id="shAd" ${adsLeft>0?'':'disabled'}>Watch</button></div>
    <h4>VIP Club</h4>
    <div class="vip"><h3>♠ VIP Club</h3><div class="price">$4.99 a month</div>
      <ul><li>No ads, ever</li><li>Double daily bonus coins</li><li>Exclusive Gold Room table and gold name</li><li>A fourth daily mission</li><li>2 badge shields per season</li></ul>
      <button class="btn" disabled style="opacity:.6">Coming in the App Store version</button></div>
    <h4>Coin packs</h4>
    <div class="packs"><div class="pack"><b>1,000</b><span>$0.99</span></div><div class="pack"><b>6,500</b><span>$4.99</span></div><div class="pack"><em>Best value</em><b>15,000</b><span>$9.99</span></div></div>
    <p class="fine">Test version: nothing here charges real money. Coins can’t be cashed out, traded or sent to other players.</p>`);
  v.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{
    const it=SHOP.find(x=>x.id===b.dataset.buy); if(PROFILE.coins<it.price) return;
    PROFILE.coins-=it.price; PROFILE.owned.push(it.id);
    const [kind,key]=it.id.split(':');
    if(kind==='acc') PROFILE.av.acc=key;
    if(kind==='theme') applyTheme(key);
    saveProfile(); audio(); chime(true); toast(`Bought ${it.name}`); refreshMeta(); openShop();
  });
  v.querySelectorAll('[data-use]').forEach(b=>b.onclick=()=>{const [kind,key]=b.dataset.use.split(':');
    if(kind==='acc'){PROFILE.av.acc=key;toast('Equipped');}
    if(kind==='theme'){applyTheme(key);toast('Table set');}
    saveProfile(); refreshMeta();});
  v.querySelector('#shAd').onclick=()=>{v.remove();watchAd();};
  const wearS=id=>{ const [kind,key]=id.split(':'); if(kind==='acc'){PROFILE.av.acc=key; if(!PROFILE.owned.includes('av:acc:'+key)) PROFILE.owned.push('av:acc:'+key);} if(kind==='deck'){PROFILE.deck=key; applyTheme(PROFILE.theme);} };
  v.querySelectorAll('[data-sbuy]').forEach(b=>b.onclick=()=>{ const id=b.dataset.sbuy, [kind,key]=id.split(':');
    const price=kind==='acc'?avCost('acc',key):(DECKS.find(d=>d.id===key)||{}).cost; if(!price||PROFILE.coins<price) return;
    PROFILE.coins-=price; PROFILE.owned.push(id); wearS(id); saveProfile(); audio(); chime(true); toast(`Got it! ${b.closest('.item').querySelector('b').textContent} is yours.`,2400); refreshMeta(); renderMe(); openShop(); });
  v.querySelectorAll('[data-suse]').forEach(b=>b.onclick=()=>{ wearS(b.dataset.suse); saveProfile(); refreshMeta(); renderMe(); toast('Equipped'); });
}

[1,2,3].forEach(p=>{const a=document.querySelector(`#seat${p} .av`); a.setAttribute('role','button'); a.tabIndex=0; a.setAttribute('aria-label','Player options');
  a.onclick=()=>playerActions(p); a.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();playerActions(p);}};});
setOpps(0);
openLobby();
