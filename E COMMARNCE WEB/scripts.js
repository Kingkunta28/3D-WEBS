(()=>{
const ITEMS=[
  {n:"Basic T-shirt", p:45,  g:[1.14,3.06],  m:.37,   c:[["White","#f4f2ee"],["Ash","#c9c7c2"],["Charcoal","#3b3c3f"],["Navy","#27324d"]]},
  {n:"Basic Sweater", p:105, g:[49.7,1.39],  m:25.0,  c:[["White","#f6f4ef"],["Oat","#ddd3c2"],["Sage","#b9c2ae"],["Black","#1f1f21"]]},
  {n:"Linen Shirt",   p:95,  g:[98.2,3.33],  m:49.86, c:[["White","#f7f6f1"],["Sand","#d9ccb4"],["Sky","#bcd0e2"],["Olive","#717556"]]},
  {n:"Grey Hoodie",   p:110, g:[1.14,93.3],  m:74.77, c:[["Heather","#a9a9a8"],["Bone","#e6e1d6"],["Forest","#33463a"],["Black","#1f1f21"]]},
  {n:"Ringer Tee",    p:55,  g:[49.7,95.3],  m:99.35, c:[["White / Black","#f4f2ee"],["Cream / Navy","#efe6d3"],["Grey / Red","#c9c7c2"],["White / Green","#e9efe8"]]},
];
const MODEL_URL="https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261104_080717_e02cb856-b812-4c9b-9b86-8a741c7f65eb.png&w=2688&q=85";
const N=10, HALF=5;
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const $=id=>document.getElementById(id);
const mod=(a,n)=>((a%n)+n)%n;

const room=$("room"), ghost=$("ghost"), letters=[...ghost.children];
const stage=$("stage"), arc=$("arc");
const mCur=$("mCur"), mNext=$("mNext"), grid=$("grid"), scan=$("scan");
const tabs=$("tabs"), pill=$("pill");
const cur=$("cur");

/* ---------- layout ---------- */
let W,H,CW,XS;
const isPhone=()=>innerWidth<=767;
function movePill(){
  const b=tabs.querySelector("button.on");
  pill.style.width=b.offsetWidth+"px";
  pill.style.transform=`translateX(${b.offsetLeft}px)`;
}
function layout(){
  W=innerWidth;H=innerHeight;
  const ph=isPhone();
  CW=ph?Math.min(W*.30,170):Math.min(W*.148,H*.33);
  document.documentElement.style.setProperty("--CW",CW+"px");
  XS=(ph?[0,.36,.5,.56,.6,.62]:[0,.215,.345,.432,.49,.52]).map(v=>v*W);
  movePill();
}
function xAt(a){
  if(a>=5)return XS[5];
  const i=Math.floor(a),f=a-i;
  return XS[i]+(XS[i+1]-XS[i])*f;
}

/* ---------- cards ---------- */
const cards=[];
for(let i=0;i<N;i++){
  const it=ITEMS[i%HALF];
  const el=document.createElement("div");
  el.className="card glass";
  el.dataset.i=i;
  el.innerHTML=`<div class="g" style="background-position:${it.g[0]}% ${it.g[1]}%"></div>
    <div class="nm">${it.n}</div><div class="pr">$${it.p}</div><div class="sheen"></div>`;
  if(!RM)el.addEventListener("pointerenter",()=>{
    el.classList.remove("sh");void el.offsetWidth;el.classList.add("sh");
  });
  el.addEventListener("animationend",()=>el.classList.remove("sh"));
  arc.appendChild(el);
  cards.push({el,seed:i*1.37+.4,vis:null,z:null,blur:null});
}

/* ---------- state ---------- */
let pos=0,target=0,intro=RM?1:0;
let sx=0,sy=0,tx=0,ty=0;
let dragging=false,drag=null,vel=0,lastX=0,lastT=0;
let shown=-1,anims=[];
let modelReady=false;
{const im=new Image();im.onload=im.onerror=()=>modelReady=true;im.src=MODEL_URL;setTimeout(()=>modelReady=true,3500);}

/* ---------- buy card ---------- */
const bName=$("bName"),bPrice=$("bPrice"),bColor=$("bColor"),bThumb=$("bThumb"),dots=$("dots");
const ROLL={duration:620,easing:"cubic-bezier(.2,.8,.2,1)"};
function roll(ln,text){
  const curSpan=ln.querySelector("span:not(.out)");
  if(curSpan&&curSpan.textContent===text)return;
  ln.querySelectorAll("span.out").forEach(s=>s.remove());
  const nw=document.createElement("span");nw.textContent=text;
  if(RM||!curSpan){ln.innerHTML="";ln.appendChild(nw);return;}
  curSpan.classList.add("out");
  ln.appendChild(nw);
  curSpan.animate([{transform:"translateY(0)"},{transform:"translateY(-110%)"}],{...ROLL,fill:"forwards"})
    .onfinish=()=>curSpan.remove();
  nw.animate([{transform:"translateY(110%)"},{transform:"translateY(0)"}],ROLL);
}
function buildDots(it){
  dots.innerHTML="";
  it.c.forEach(([name,hex],k)=>{
    const d=document.createElement("button");
    d.className="dot"+(k?"":" on");
    d.style.background=hex;
    d.setAttribute("aria-label",name);
    d.addEventListener("click",()=>{
      dots.querySelectorAll(".dot").forEach(x=>x.classList.toggle("on",x===d));
      roll(bColor,"Color · "+name);
    });
    dots.appendChild(d);
  });
}
function updateBuy(idx){
  const it=ITEMS[idx];
  roll(bName,it.n);
  roll(bPrice,"$"+it.p);
  roll(bColor,"Color · "+it.c[0][0]);
  bThumb.style.backgroundPosition=`${it.g[0]}% ${it.g[1]}%`;
  if(!RM)bThumb.animate([{transform:"translateY(70%) scale(.8)",opacity:0},{transform:"none",opacity:1}],{duration:650,easing:"cubic-bezier(.2,.8,.2,1)"});
  buildDots(it);
}
$("chips").addEventListener("click",e=>{
  const c=e.target.closest(".chip");if(!c)return;
  document.querySelectorAll(".chip").forEach(x=>x.classList.toggle("on",x===c));
});
bThumb.style.backgroundPosition=`${ITEMS[0].g[0]}% ${ITEMS[0].g[1]}%`;
buildDots(ITEMS[0]);

/* ---------- try-on scan ---------- */
function showCur(idx){
  mCur.style.backgroundPositionX=ITEMS[idx].m+"%";
  mCur.style.visibility="visible";
}
function tryOn(idx){
  shown=idx;
  updateBuy(idx);
  anims.forEach(a=>a.cancel());anims=[];
  const m=ITEMS[idx].m;
  mNext.style.backgroundPositionX=m+"%";
  grid.style.webkitMaskPosition=grid.style.maskPosition=`${m}% 100%`;
  if(RM){showCur(idx);return;}
  const E="cubic-bezier(.65,0,.35,1)";
  const clip=mNext.animate([{clipPath:"inset(0 0 100% 0)"},{clipPath:"inset(0 0 0% 0)"}],{duration:950,easing:E,fill:"forwards"});
  const g=grid.animate([{clipPath:"inset(0 0 100% 0)"},{clipPath:"inset(0 0 0 0)",offset:.5},{clipPath:"inset(100% 0 0 0)"}],{duration:1092,easing:E});
  const s=scan.animate([
    {top:"0%",transform:"scaleX(.2)",opacity:0},
    {top:"6%",transform:"scaleX(1)",opacity:1,offset:.08},
    {top:"94%",transform:"scaleX(1)",opacity:1,offset:.92},
    {top:"100%",transform:"scaleX(.2)",opacity:0}
  ],{duration:950,easing:E});
  const settle=mNext.animate([{transform:"scale(1.012)"},{transform:"scale(1)"}],{duration:1250,easing:"ease-out"});
  anims=[clip,g,s,settle];
  clip.onfinish=()=>{showCur(idx);anims.forEach(a=>a.cancel());anims=[];};
}

/* ---------- frame loop ---------- */
let cx=-100,cy=-100,mx=-100,my=-100;
function frame(now){
  const t=now/1000;
  if(!dragging)pos=RM?target:pos+(target-pos)*.11;
  if(intro<1)intro=Math.min(1,intro+.012);
  const ie=1-Math.pow(1-intro,3);
  sx+=(tx-sx)*.06;sy+=(ty-sy)*.06;

  for(let i=0;i<N;i++){
    const c=cards[i];
    const u=mod(i-pos+HALF,N)-HALF,a=Math.abs(u),sg=Math.sign(u);
    let s,z,op,ry,blur=0;
    if(a<1){s=.55+.45*a;z=-260*(1-a);op=a;ry=-sg*16*a;}
    else{
      s=1/(1+.3*Math.pow(a-1,1.15));z=-110*(a-1);op=1;
      ry=-sg*(16+9*Math.min(2,a-1));
      blur=Math.max(0,a-1.6)*2.4;
    }
    if(a>3.4)op=Math.max(0,1-(a-3.4)/.8);
    const bob=RM?0:Math.sin(t*1.1+c.seed)*H*.006*Math.min(1,a);
    const y=bob-(1-s)*H*.04;
    ry+=sx*10;
    const x=sg*xAt(a)*ie;
    op*=ie;
    const el=c.el;
    const vis=op>=.01;
    if(vis!==c.vis){el.style.visibility=vis?"visible":"hidden";c.vis=vis;}
    if(!vis)continue;
    el.style.opacity=op.toFixed(3);
    el.style.transform=`translate(${x.toFixed(2)}px,${y.toFixed(2)}px) perspective(1300px) translateZ(${z.toFixed(2)}px) rotateY(${ry.toFixed(2)}deg) rotateX(${(-sy*6).toFixed(2)}deg) scale(${(s*(.6+.4*ie)).toFixed(4)})`;
    const zi=a<1?1:Math.round(100-10*a);
    if(zi!==c.z){el.style.zIndex=zi;c.z=zi;}
    const bl=Math.round(blur*10)/10;
    if(bl!==c.blur){el.style.filter=bl>0?`blur(${bl}px)`:"none";c.blur=bl;}
  }

  room.style.transform=`translate3d(${(-sx*22).toFixed(2)}px,${(-sy*14).toFixed(2)}px,0) scale(${(1.08-.03*ie).toFixed(4)})`;
  ghost.style.transform=`translate(calc(-50% - ${(sx*40).toFixed(2)}px),${(-sy*16).toFixed(2)}px)`;
  letters.forEach((l,i)=>{l.style.transform=`translateY(${((1-ie)*(60+30*i)).toFixed(2)}px)`;});

  if(modelReady&&!dragging&&Math.abs(target-pos)<.02){
    const idx=mod(Math.round(target),HALF);
    if(idx!==shown)tryOn(idx);
  }

  cx+=(mx-cx)*.22;cy+=(my-cy)*.22;
  cur.style.transform=`translate3d(${(cx-29).toFixed(2)}px,${(cy-29).toFixed(2)}px,0)`;

  requestAnimationFrame(frame);
}

/* ---------- cursor state ---------- */
function setCursor(el){
  let st="";
  if(dragging)st="drag";
  else if(el&&el.closest(".card"))st="try";
  else if(el&&el.closest("button"))st="btn";
  else if(el&&el.closest(".stage"))st="drag";
  cur.classList.toggle("try",st==="try");
  cur.classList.toggle("drag",st==="drag");
  cur.classList.toggle("btn",st==="btn");
}
addEventListener("pointermove",e=>{
  mx=e.clientX;my=e.clientY;
  if(!cur.classList.contains("vis")){cx=mx;cy=my;cur.classList.add("vis");}
  tx=e.clientX/W-.5;ty=e.clientY/H-.5;
  setCursor(dragging?null:document.elementFromPoint(e.clientX,e.clientY));
});
document.addEventListener("pointerleave",()=>cur.classList.remove("vis"));
document.documentElement.addEventListener("mouseleave",()=>cur.classList.remove("vis"));
addEventListener("pointerdown",()=>cur.classList.add("down"));
addEventListener("pointerup",()=>cur.classList.remove("down"));

/* ---------- drag / flick / click ---------- */
stage.addEventListener("pointerdown",e=>{
  if(e.button!==0)return;
  dragging=true;
  drag={x:e.clientX,y:e.clientY,p0:pos,moved:false,card:e.target.closest(".card")};
  lastX=e.clientX;lastT=performance.now();vel=0;
  try{stage.setPointerCapture(e.pointerId);}catch(_){}
  setCursor(null);
});
stage.addEventListener("pointermove",e=>{
  if(!dragging)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)>=6)drag.moved=true;
  pos=drag.p0-dx/XS[1];
  const now=performance.now(),dt=now-lastT;
  if(dt>0){const v=(e.clientX-lastX)/dt;vel=vel*.5+v*.5;}
  lastX=e.clientX;lastT=now;
});
function endDrag(e){
  if(!dragging)return;
  dragging=false;
  if(!drag.moved&&drag.card){
    const i=+drag.card.dataset.i;
    const u=mod(i-pos+HALF,N)-HALF;
    target=Math.round(pos+u);
  }else{
    if(performance.now()-lastT>90)vel=0;
    target=Math.round(pos-vel*3.2);
  }
  drag=null;
  setCursor(e&&document.elementFromPoint(e.clientX,e.clientY));
}
stage.addEventListener("pointerup",endDrag);
stage.addEventListener("pointercancel",endDrag);

/* ---------- wheel ---------- */
let wAcc=0,wLast=0;
addEventListener("wheel",e=>{
  e.preventDefault();
  const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
  wAcc+=d;
  const now=performance.now();
  if(Math.abs(wAcc)>60){
    if(now-wLast>=260){target+=Math.sign(wAcc);wLast=now;}
    wAcc=0;
  }
},{passive:false});

/* ---------- keys & buttons ---------- */
const step=d=>{target=Math.round(target)+d;};
addEventListener("keydown",e=>{
  if(e.key==="ArrowRight"){e.preventDefault();step(1);}
  else if(e.key==="ArrowLeft"){e.preventDefault();step(-1);}
});
$("prev").addEventListener("click",()=>step(-1));
$("next").addEventListener("click",()=>step(1));

/* ---------- tabs ---------- */
tabs.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b||b.classList.contains("on"))return;
  tabs.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));
  movePill();
  b.scrollIntoView({behavior:RM?"auto":"smooth",inline:"nearest",block:"nearest"});
  target=Math.round(target)+5;
});

/* ---------- init ---------- */
layout();
requestAnimationFrame(()=>pill.classList.remove("noanim"));
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(movePill);
addEventListener("resize",layout);
requestAnimationFrame(frame);
})();