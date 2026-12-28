/* Bags & Books: terms, privacy and reports. Works in the iPhone app and in the web game.
   - Settings and the shop link to the Terms of Use and the Privacy Policy.
   - The first screen says that tapping a button means you agree (app-nav.js prints legalLine()).
   - Before the first online game, one short sheet asks the player to agree. It comes back only if
     TERMS_V changes, so raise TERMS_V when the terms change in a way players should see.
   - The Weekend Tournament shows its full rules, which Apple asks for (App Review Guideline 5.3.2).
   - Report opens an email with the details filled in, so a report really reaches a person.
   Loads before app-nav.js. The two pages must be live on mcombizz.com before this ships. */
(()=>{
const APP=!!window.IS_APP;
const TERMS='https://mcombizz.com/terms/', PRIVACY='https://mcombizz.com/privacy/', MAIL='info@mcombizz.com', TERMS_V=1;
const safe=fn=>{ try{ return fn(); }catch(e){ console.warn('legal',e); } }, newest=()=>[...document.querySelectorAll('.veil')].pop();
const link=(u,t)=>`<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const st=document.createElement('style');
st.textContent=`.lgl{font-size:14px;line-height:1.45;color:#e4dcc6;text-align:center;margin:0 0 12px}.lgl a,.lglinks a,.lglinks button{color:#f3d27a;text-decoration:underline;text-underline-offset:3px}
.lglinks{display:grid;grid-template-columns:1fr 1fr;gap:0 12px;margin:2px 0 6px}.lglinks a,.lglinks button{min-height:44px;display:flex;align-items:center;background:none;border:0;padding:0;font:600 15px var(--f-ui,system-ui);cursor:pointer}
.lgagree{margin:0 0 14px;padding:0;list-style:none}.lgagree li{padding:9px 0;border-bottom:1px solid rgba(255,255,255,.1);font-size:16px;line-height:1.4}.lgagree li:last-child{border-bottom:0}.lgagree b{display:block}
@media (max-height:430px){.lgagree{margin:0 0 8px}.lgagree li{padding:5px 0;font-size:15px}.lgbt{display:grid;grid-template-columns:1.4fr 1fr;gap:10px;align-items:center}.lgbt .btn{margin:0}}
.lgrules dt{font-weight:700;margin:12px 0 2px}.lgrules dd{margin:0;font-size:15px;line-height:1.45;color:var(--muted)}`;
document.head.appendChild(st);

window.legalLine=()=>`<p class="lgl">Tapping a button below means you agree to our ${link(TERMS,'Terms of Use')}. Here’s our ${link(PRIVACY,'Privacy Policy')}.</p>`;

/* ---------- agree once before playing online ---------- */
const agreed=()=>!!(PROFILE.terms&&PROFILE.terms.v>=TERMS_V);
function keepAgreement(){
  PROFILE.terms={v:TERMS_V,at:Date.now()}; saveProfile();
  /* a dated copy in the player's own private folder on the game server, erased with the account */
  connect(true).then(ok=>{ if(ok) return FB.F.setDoc(FB.F.doc(FB.db,'users',FB.uid,'priv','terms'),{v:TERMS_V,at:FB.F.serverTimestamp()}); }).catch(e=>console.warn('terms save',e));
}
let asking=null;
function askAgree(){
  if(agreed()) return Promise.resolve(true);
  if(asking) return asking;
  asking=new Promise(done=>{
    const again=!!PROFILE.terms;
    const v=sheet(`<div id="lgAsk"><h2>${again?'Our terms have changed':'Before you play online'}</h2>
      <ul class="lgagree"><li><b>You’re 13 or older.</b>If you’re under 18, a parent or guardian says it’s OK.</li>
        <li><b>Keep it friendly.</b>Other players see your name, chat and stats. Breaking the rules can cost you your account.</li>
        <li><b>Coins are for fun.</b>They’re never worth real money, even the ones you buy.</li></ul>
      <p class="lgl">Tapping “I agree” means you agree to our ${link(TERMS,'Terms of Use')}. Here’s our ${link(PRIVACY,'Privacy Policy')}.</p>
      <div class="lgbt"><button class="btn" id="lgYes">I agree</button><button class="btn ghost" id="lgNo">Not now</button></div></div>`,{mid:true,noClose:true});
    const end=ok=>{ asking=null; v.remove(); done(ok); };
    v.querySelector('#lgYes').onclick=()=>{ safe(audio); keepAgreement(); end(true); };
    v.querySelector('#lgNo').onclick=()=>end(false);
  });
  return asking;
}
/* every way into online play goes through one of these two */
{ const orig=whenNamed; whenNamed=function(f){ if(PREVIEW||agreed()) return orig(f); askAgree().then(ok=>{ if(ok) orig(f); }); }; }
{ const orig=joinTable; joinTable=async function(){ if(!agreed()&&!await askAgree()) return false; return orig.apply(this,arguments); }; }

/* ---------- say who sees a name before someone types one ---------- */
{ const orig=onboard; onboard=function(){ const v=orig.apply(this,arguments); safe(()=>{ const l=v&&v.querySelector('.lede'); if(l) l.append(' Other players see it, so don’t use your full name.');
    if(!APP&&v&&!arguments[0]){ const go=v.querySelector('#oGo'); if(go) go.insertAdjacentHTML('beforebegin',legalLine()); } }); return v; }; }

/* ---------- Settings ---------- */
{ const orig=settingsSheet; settingsSheet=function(){ const r=orig.apply(this,arguments);
    safe(()=>{ const h=[...document.querySelectorAll('#sHelp')].pop(); if(!h) return;
      h.insertAdjacentHTML('afterend',`<h4>Legal and contact</h4><div class="lglinks">${link(TERMS,'Terms of Use')}${link(PRIVACY,'Privacy Policy')}<button type="button" id="lgTour">Tournament rules</button><a href="mailto:${MAIL}">Email us</a></div>`);
      document.querySelectorAll('#lgTour').forEach(b=>b.onclick=tourRules); });
    return r; }; }

/* ---------- Weekend Tournament rules (same numbers as server/index.js and tourSheet) ---------- */
function tourRules(){
  const d=(t,x)=>`<dt>${t}</dt><dd>${x}</dd>`;
  sheet(`<h2>Weekend Tournament rules</h2><p class="lede">For fun only. Prizes are game coins with no cash value.</p><dl class="lgrules">
    ${d('Who runs it','Mustard Seed Capital LLC, the maker of Bags &amp; Books. Apple is not a sponsor and is not involved in any way.')}
    ${d('Who can enter','Any player who may play online under our Terms of Use and has reached the level shown for that tournament.')}
    ${d('When','Friday 12:00 AM to Sunday 11:59 PM, Eastern time.')}
    ${d('How to enter','Pay the buy-in in coins, once per tournament. You never have to buy coins: the game gives free coins every day.')}
    ${d('Points','200 for a win and 75 for a loss, plus 25 for each nil you make, renege you catch or renege you get away with, up to 100 extra a game. Your best 10 games count. If you’ve left when a game ends, it earns no points.')}
    ${d('Ties','The player with fewer games ranks higher.')}
    ${d('Prizes','The pot is every buy-in added up. The game keeps 10%. With 10 or more players, the top 10 get 30%, 18%, 12%, 6%, 6% and then 3.6% each. With 3 to 9 players, the top three get 45%, 27% and 18%. With two, they get 56.25% and 33.75%. If you’re the only player, you get your buy-in back.')}
    ${d('When prizes arrive','From Monday, after the last games finish. Coins are added the next time you open the game online.')}
    ${d('Fair play','No teaming up across seats, extra accounts, or changed apps. We can remove a player or a score for it.')}
    ${d('Changes','If we have to cancel a weekend, we return its buy-ins. Not open where the law doesn’t allow it.')}</dl>
    <p class="fine">Questions: <a href="mailto:${MAIL}" style="color:#f3d27a">${MAIL}</a>. ${link(TERMS,'Terms of Use').replace('<a ','<a style="color:#f3d27a" ')}</p>`,{mid:true});
}
{ const orig=tourSheet; tourSheet=function(){ const r=orig.apply(this,arguments);
    safe(()=>{ const box=[...document.querySelectorAll('#tourS')].pop(); if(!box) return;
      const add=()=>{ if(box.querySelector('.lgtour')||!box.querySelector('.tier')) return;
        box.insertAdjacentHTML('beforeend','<div class="lgtour"><p class="fine">Apple is not a sponsor of this tournament and is not involved in it.</p><button class="btn ghost" type="button">Tournament rules</button></div>');
        box.querySelector('.lgtour button').onclick=tourRules; };
      new MutationObserver(add).observe(box,{childList:true}); add(); });
    return r; }; }

/* ---------- Report a player: an email with the details filled in ---------- */
function sendReport(who,why){
  const t=[`Player: ${who.name}${who.h&&who.h!==who.name?` (@${who.h})`:''}`,`What happened: ${why}`,`Table: ${ONL.code||'not at a table'}, game ${(ONL.g||0)+1}, hand ${G?G.handNo:0}`,`When: ${new Date().toISOString()}`,
    `Reported by: ${PROFILE.handle?'@'+PROFILE.handle:'a player'}`,`Player ID: ${who.uid||'unknown'}`].join('\n')+'\n\nAnything else we should know?\n';
  const v=sheet(`<h2>Send your report</h2><p class="lede">Your mail app opens with the details filled in. Press send there and we’ll read it. If it didn’t open, copy the report and email it to <b>${MAIL}</b>.</p>
    <button class="btn" id="rpMail">Open the email</button><button class="btn ghost" id="rpCopy">Copy the report</button>`,{mid:true});
  const open=()=>{ location.href=`mailto:${MAIL}?subject=${encodeURIComponent('Report a player: '+who.name)}&body=${encodeURIComponent(t)}`; };
  v.querySelector('#rpMail').onclick=open; v.querySelector('#rpCopy').onclick=()=>copyText(t);
  open();
}
{ const orig=playerActions; playerActions=function(p){ const r=orig.apply(this,arguments);
    safe(()=>{ const v=newest(), b=v&&v.querySelector('#pSend'); if(!b) return; const s=ONL.on?ONL.seats[toA(p)]:null;
      if(!s){ const rep=v.querySelector('#pReport'); if(rep) rep.remove(); return; } /* computer players can't be reported */
      b.textContent='Write the report';
      b.onclick=()=>{ const on=v.querySelector('input[name="rr"]:checked'), why=on?on.parentNode.textContent.trim():'Something else'; v.remove(); sendReport({name:s.name,h:s.h,uid:s.uid},why); }; });
    return r; }; }
})();
