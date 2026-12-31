/* ===== UI ===== */
const $=s=>document.querySelector(s);
const stage=$('#stage'), felt=$('#felt'), handEl=$('#hand');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const FLY=reduce?60:340;
let sel=null, busy=false, soundOn=true, AC=null, trickEls=[], timers=[];
let FF=false; // fast-forward while catching up on a table (rejoin / watching)
const later=(fn,ms)=>{const t=setTimeout(fn,FF?0:ms);timers.push(t);return t;};
const ONL={on:false,code:null,me:0,host:false,seats:[null,null,null,null],gone:new Set(),bye:new Set(),leftN:{},backN:{},goneG:{},g:0,ev:{},myHands:{},wait:null,watch:null,watchDeal:null,handWait:null,unsubs:[],fbT:null,spec:false,snd:true,drv:null,saved:null,sent:null,tok:0,dealt:false,miss:{},table:null,room:null,advanced:null};
function clearTimers(){timers.forEach(clearTimeout);timers=[];}

/* felt noise texture */
(function(){try{const c=document.createElement('canvas');c.width=c.height=140;const x=c.getContext('2d');const im=x.createImageData(140,140);
  for(let i=0;i<im.data.length;i+=4){const v=Math.random()*255;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=Math.random()*22;}
  x.putImageData(im,0,0);document.documentElement.style.setProperty('--noise',`url(${c.toDataURL()})`);}catch(e){}})();

