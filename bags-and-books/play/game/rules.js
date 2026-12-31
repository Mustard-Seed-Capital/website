/* ===== Pure game logic (no DOM) ===== */
const SUITS=['S','H','C','D'];
const SYM={S:'♠',H:'♥',C:'♣',D:'♦'};
const RL={11:'J',12:'Q',13:'K',14:'A'};
const NAMES=['You','Dre','Nae','Big Ray'];
let opts={target:500,jokers:false,deuce:false,bags:true,nil:true,timer:true,mode:'classic',blind:true,teamBid:true};
let G=null;

/* modes: classic & jjdd are partnerships; ffa is every player for themself */
const partnersOn=()=>opts.mode!=='ffa';
const jjdd=()=>opts.mode==='jjdd';
const teamCount=()=>partnersOn()?2:4;
const teamOf=p=>partnersOn()?p%2:p;
const members=t=>partnersOn()?[t,t+2]:[t];
const partnerOf=p=>partnersOn()?(p+2)%4:-1;
const jokersOn=()=>jjdd()||opts.jokers;

const dsuit=c=>c.ds||c.s;               // the suit printed on the card
function isRed(c){return c.joker? c.joker==='big' : (dsuit(c)==='H'||dsuit(c)==='D');}
function rankLabel(c){return c.joker? '★' : (RL[c.r]||String(c.r));}
function power(c){
  if(c.s!=='S') return c.r;
  if(c.joker) return c.joker==='big'?116:115;
  if(c.ds==='D') return 114.7;          // JJDD: 2♦ plays as a spade, under the jokers
  if((jjdd()||opts.deuce) && c.r===2) return 114.5;
  return 100+c.r;
}
function makeDeck(){
  const d=[];
  for(const s of SUITS) for(let r=2;r<=14;r++){
    if(jjdd()){
      if(r===2&&(s==='H'||s==='C')) continue;
      if(r===2&&s==='D'){d.push({s:'S',ds:'D',r:2,id:'D2'});continue;}
    } else if(opts.jokers && r===2 && (s==='H'||s==='D')) continue;
    d.push({s,r,id:s+r});
  }
  if(jokersOn()){d.push({s:'S',r:16,id:'BJ',joker:'big'});d.push({s:'S',r:15,id:'LJ',joker:'little'});}
  return d;
}
function hierarchy(){
  const top=[];
  if(jokersOn()) top.push('Big Joker','Little Joker');
  if(jjdd()) top.push('2♦','2♠');
  else if(opts.deuce) top.push('2♠');
  top.push('A♠','K♠','Q♠');
  return top.join(' › ')+' …';
}
/* fair shuffle: the phone's secure random generator (the kind used for encryption), no bias, no "house" logic */
function rndInt(n){try{const u=new Uint32Array(1), lim=Math.floor(4294967296/n)*n; let x; do{crypto.getRandomValues(u); x=u[0];}while(x>=lim); return x%n;}catch(e){return Math.floor(Math.random()*n);}}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=rndInt(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function dealCode(order){let h=2166136261; for(const ch of order.join(',')){h^=ch.charCodeAt(0); h=Math.imul(h,16777619)>>>0;} const x=h.toString(16).toUpperCase().padStart(8,'0'); return x.slice(0,4)+'-'+x.slice(4);}
const SORT_ORDER={D:0,C:1,H:2,S:3};
function sortHand(h){return h.sort((a,b)=>SORT_ORDER[a.s]-SORT_ORDER[b.s]||power(a)-power(b));}

function newGameState(){
  const n=teamCount();
  return {scores:Array(n).fill(0),bags:Array(n).fill(0),dealer:3,handNo:0,deck:[],hands:[[],[],[],[]],bids:[null,null,null,null],
    tricks:[0,0,0,0],trick:[],leader:0,turn:0,phase:'idle',broken:false,played:new Set(),lastTrick:null,over:false};
}
function dealHand(){
  G.deck=makeDeck(); const d=shuffle(G.deck.slice());
  G.hands=[[],[],[],[]];
  d.forEach((c,i)=>G.hands[(G.dealer+1+i)%4].push(c));
  G.hands.forEach(sortHand);
  G.dealNo=dealCode(d.map(c=>c.id)); G.start=G.hands.map(h=>h.slice());
  G.bids=[null,null,null,null]; G.tricks=[0,0,0,0]; G.trick=[]; G.broken=false; G.played=new Set(); G.lastTrick=null;
  G.blind=[false,false,false,false]; G.hideHand=false; G.teamBid=null;
  G.handNo++; renReset(); realButtons();
}
