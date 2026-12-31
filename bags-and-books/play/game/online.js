/* ===== Online private tables (Firebase) =====
   Every move is an event with a fixed id (like "0.3.p17" = game 0, hand 3, 18th card).
   An event is written once (first writer wins) and every phone applies the same events in
   the same order, so all four tables stay in sync. The host's phone deals, writes each
   player's private hand, and plays the bots and anyone who runs out of time. */
const FB_CFG={apiKey:"AIzaSyA7O2ZOJsyA12aHqJ2ku359_ZMnF13mpAA",authDomain:"bags-and-books.firebaseapp.com",projectId:"bags-and-books",storageBucket:"bags-and-books.firebasestorage.app",messagingSenderId:"486701198947",appId:"1:486701198947:web:998b7c86629cc4dcd51256"};
const FBV='11.0.2', CODE_AB='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
let FB=null;
async function fb(){
  if(FB) return FB;
  const base=`https://www.gstatic.com/firebasejs/${FBV}/`;
  const [A,U,F]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
  const app=A.initializeApp(FB_CFG), ua=navigator.userAgent||'', webkit=/[?&]lp=1/.test(location.search)||/iP(hone|ad|od)/.test(ua)||(/Safari/.test(ua)&&!/Chrome|Chromium|CriOS|Android/.test(ua));
  /* iPhone Safari's live stream can freeze for ~20s at a time; long polling doesn't */
  const db=F.initializeFirestore(app,webkit?{experimentalForceLongPolling:true}:{experimentalAutoDetectLongPolling:true});
  const auth=/[?&#]fresh/.test(location.href)?U.initializeAuth(app,{persistence:U.inMemoryPersistence}):U.getAuth(app); // ?fresh = a separate test player in the same browser
  await auth.authStateReady();
  if(!auth.currentUser) await U.signInAnonymously(auth);
  FB={F,db,U,auth,uid:auth.currentUser.uid};
  return FB;
}
const toL=a=>(a-ONL.me+4)%4, toA=l=>(l+ONL.me)%4;
const evId=k=>`${ONL.g}.${G.handNo}.${k}`;
function oBot(a){return !ONL.seats[a]||ONL.gone.has(a);}
function oHuman(p){const a=toA(p);return a!==ONL.me&&!oBot(a);}
const tRef=(...p)=>FB.F.doc(FB.db,'tables',ONL.code,...p);
const cleanAv=a=>{a=a||{};const ok=(v,l,d)=>l.includes(v)?v:d, n=(v,m)=>Number.isInteger(v)&&v>=0&&v<m?v:0;
  return {skin:n(a.skin,SKIN.length),hc:n(a.hc,HAIRC.length),shirt:n(a.shirt,SHIRT.length),hair:ok(a.hair,HAIR.map(x=>x[0]),'fade'),facial:ok(a.facial,FACIAL.map(x=>x[0]),'none'),acc:ok(a.acc,ACC.map(x=>x[0]),'none'),look:a.look==='f'?'f':'m'};};
const mySeatInfo=()=>({uid:FB.uid,name:String(PROFILE.name||'Player').slice(0,14),av:cleanAv(PROFILE.av),lvl:lvlInfo(PROFILE.xp).L,rk:rankOf(PROFILE.rp),h:PROFILE.handle||''});

/* write an event once; if it already exists, someone beat us to it and theirs stands */
async function post(id,data){
  if(!FB||!ONL.code||ONL.spec) return false;
  const {F,db}=FB, ref=F.doc(db,'tables',ONL.code,'ev',id);
  const t0=Date.now(); ONL.sentAt=ONL.sentAt||{}; ONL.sentAt[id]=t0;
  try{ await F.setDoc(ref,Object.assign({by:FB.uid,at:F.serverTimestamp()},data)); return true; }
  catch(e){ if(e&&e.code==='permission-denied'){ const mine=!!(ONL.ev[id]&&ONL.ev[id].local);
      for(let i=0;i<8&&(!ONL.ev[id]||ONL.ev[id].local);i++) await new Promise(r=>setTimeout(r,250));
      if(ONL.ev[id]&&!ONL.ev[id].local&&ONL.ev[id].by!==FB.uid){ if(!mine&&/\.[bp]\d+$/.test(id)) toast('Time ran out, so the table moved for you.',2400); return true; } } /* the table already moved for this seat; that move stands */
    console.warn('post',id,e); return false; }
}
