/* Scripted visual theatre: no real agents, source edits or visitor tracking. */
(()=>{'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover: hover) and (pointer: fine)');
const scenes=$$('.scene'),overlay=$('#agents'),status=$('#build-status'),toggle=$('#motion');
const title=$('[data-title]'),titleWrap=$('.hero-title-wrap'),titleLines=$$('.type-line'),caret=$('.type-caret'),titleSelect=$('.title-selection');
const studio=$('.build-studio'),canvas=$('.canvas-content'),canvasTitle=$('#canvas-title'),canvasPortrait=$('.canvas-portrait'),canvasProof=$('.canvas-proof');
const market=document.querySelector('#marketplaces'),marketCards=[...document.querySelectorAll('[data-market]')];let marketProgress=0,lastMarket=-1;
const copyCursor=$('.cursor-copy'),layoutCursor=$('.cursor-layout'),arrow=$('.annotation-arrow path');
let paused=reduced.matches,activeScene=0,lastTime=0,endAt=0,heroStart=performance.now(),until=performance.now()+5000;
let pointer={x:innerWidth*.6,y:innerHeight*.55,seen:false},timers=[],lastTyped=null,lastStage=-1,studioProgress=0;
const visited=new Set();
let swarmOn=null; // the swarm layer replaces these five cursors; skip their per-frame work when it is active
const roles=[['COPY','#a4c9ff'],['CATALOG','#ff9f80'],['GROWTH','#d5dc81'],['SYSTEMS','#88d9ba'],['QA','#c9b3f5']];
const agents=roles.map(([name,color],i)=>{const el=document.createElement('div');el.className='agent';el.style.setProperty('--c',color);el.innerHTML=`<svg viewBox="0 0 20 25" fill="none"><path d="M2 2L17 12L10 14L7 22L2 2Z" fill="${color}" stroke="#101510" stroke-width="1.2" stroke-linejoin="round"/></svg><span>${name}</span>`;overlay.append(el);return{el,name,color,x:innerWidth*(.15+i*.16),y:innerHeight*.6,target:null,phase:i*1.7};});
const clearTimers=()=>{timers.forEach(clearTimeout);timers=[];};
const clearSelections=()=>$$('.build-selected,.build-waiting').forEach(el=>el.classList.remove('build-selected','build-waiting'));
function stage(index){activeScene=index;if(paused)return;const scene=scenes[index];if(!scene)return;clearTimers();clearSelections();const alreadySeen=visited.has(index);visited.add(index);const targets=[...scene.querySelectorAll('[data-build]')];if(!alreadySeen)targets.forEach(el=>el.classList.add('build-waiting'));status.querySelector('span').textContent=scene.dataset.scene;status.querySelector('b').textContent=`${String(index+1).padStart(2,'0')} / ${String(scenes.length).padStart(2,'0')}`;until=performance.now()+Math.max(4600,targets.length*750);agents.forEach((a,i)=>a.target=targets[i%targets.length]||scene);targets.forEach((el,i)=>timers.push(setTimeout(()=>{if(paused)return;const a=agents[i%agents.length];a.target=el;el.style.setProperty('--agent-color',a.color);el.dataset.agent=a.name+' / BUILDING';el.classList.remove('build-waiting');el.classList.add('build-selected');timers.push(setTimeout(()=>el.classList.remove('build-selected'),1500));},i*620+220)));}
function setMotion(value){paused=value||reduced.matches;document.body.classList.toggle('effects-paused',paused);toggle.setAttribute('aria-pressed',String(paused));toggle.textContent=reduced.matches?'Reduced motion enabled':paused?'Play effects':'Pause effects';toggle.disabled=reduced.matches;if(paused){clearTimers();clearSelections();updateTitle(1);updateStudio(1,true);updateMarket(1,true);}else{heroStart=performance.now();endAt=0;stage(activeScene);}}
function updateTitle(progress){let caretPos=null;titleLines.forEach((line,i)=>{const p=clamp(progress*3-i);const text=line.firstElementChild;line.style.setProperty('--typed',p.toFixed(4));if(p>0&&p<1){const r=text.getBoundingClientRect(),box=title.getBoundingClientRect();caret.style.left=`${r.left-box.left+r.width*p}px`;caret.style.top=`${r.top-box.top+4}px`;caretPos={x:r.left+r.width*p,y:r.top+r.height*.7};}});caret.style.display=progress<1&&progress>0?'block':'none';return caretPos;}
function updateStudio(p,settled=false){
// Read stable layout geometry before writes; transforms and cursor share the same values.
const width=canvas.clientWidth,pw=canvasPortrait.offsetWidth,ph=canvasPortrait.offsetHeight,px=canvasPortrait.offsetLeft,py=canvasPortrait.offsetTop;
const proofX=canvasProof.offsetLeft,proofY=canvasProof.offsetTop,proofW=canvasProof.offsetWidth;
const titleX=canvasTitle.offsetLeft,titleY=canvasTitle.offsetTop,titleWidth=canvasTitle.offsetWidth,titleStyle=getComputedStyle(canvasTitle),fontSize=parseFloat(titleStyle.fontSize),lineHeight=parseFloat(titleStyle.lineHeight);
const full='Nearly 3× sales.\nSame season.',typed=settled?full:full.slice(0,Math.round(full.length*clamp(p/.23)));
if(typed!==lastTyped){canvasTitle.textContent=typed||' ';lastTyped=typed;}
const place=smooth((p-.25)/.18),resize=smooth((p-.46)/.20),proof=smooth((p-.73)/.19),handoff=smooth((p-.66)/.07);
const scale=lerp(.69,1,resize),dx=lerp(18,0,place)+drag.x,dy=lerp(-18,0,place)+drag.y;
canvasPortrait.style.transform=`translate(${dx}px,${dy}px) scale(${scale})`;canvasPortrait.style.opacity=String(settled?1:place);
canvasProof.style.transform=`translate(${lerp(-12,0,proof)}px,${lerp(30,0,proof)}px) scale(${lerp(.9,1,proof)})`;canvasProof.style.opacity=String(settled?1:proof);
$('#resize-size').textContent=`${Math.round(pw*scale)} × ${Math.round(ph*scale)}`;
$('.resize-frame').style.opacity=p>=.25&&p<.73&&!settled?'1':'0';
$$('.snap-guide').forEach(el=>el.style.opacity=String(!settled&&p>=.46&&p<.73?.6:0));
arrow.style.strokeDashoffset=String(1-proof);$('.annotation-arrow').style.opacity=String(proof);
const step=p<.25?0:p<.46?1:p<.73?2:3;
if(step!==lastStage){$$('.build-steps li').forEach((el,i)=>el.classList.toggle('is-active',i===step));lastStage=step;}
copyCursor.style.opacity=p<.25&&!settled?'1':'0';
const split=full.indexOf('\n'),count=typed.length,row=count>split?1:0,lineCount=row?count-split-1:count;
copyCursor.style.transform=`translate(${titleX+Math.min(titleWidth-8,lineCount*(fontSize*.49))}px,${titleY+(row+1)*lineHeight-6}px)`;
layoutCursor.style.opacity=p>=.25&&p<.96&&!settled?'1':'0';
const x=lerp(px+pw+dx,proofX+proofW*proof,handoff),y=lerp(py+ph*scale+dy,proofY+25+30*(1-proof),handoff);
layoutCursor.style.transform=`translate(${clamp(x,15,width-20)}px,${y}px)`;
layoutCursor.querySelector('span').textContent=p<.46?'LAYOUT / PLACING':p<.73?'LAYOUT / RESIZING':'PROOF / ALIGNING';
$('#canvas-state').textContent=settled||p>.96?'CONNECTED. READY FOR WHAT’S NEXT.':['WRITING THE STORY','PLACING THE PORTRAIT','REFINING THE DETAILS','CONNECTING THE EVIDENCE'][step];
$('.studio-scroll-track i').style.transform=`scaleX(${p})`;
updateChrome(p,settled,step,{pw,ph,px,py,scale,dx,dy,proofX,proofY,proofW,proof,titleX,titleY,titleWidth,fontSize,lineHeight});
}

// Workspace chrome around the studio canvas: layers, rulers, inspector, measurements and stepper.
const chrome={app:$('.studio-canvas'),tools:$$('.tool'),layers:$$('[data-layer]'),rx:$('.ruler-x i'),ry:$('.ruler-y i'),ix:$('#insp-x'),iy:$('#insp-y'),iw:$('#insp-w'),ih:$('#insp-h'),il:$('#insp-layer'),kl:$('#insp-kind-label'),k1:$('#insp-kind'),k2:$('#insp-kind-2'),con:$('#insp-con'),ct:$('#insp-con-text'),ad:$('#insp-agent-dot'),an:$('#insp-agent'),mv:$('.measure-v'),mh:$('.measure-h'),size:$('#artboard-size'),copy:$('.canvas-copy'),steps:$$('.build-steps li')};
const setText=(el,v)=>{if(el&&el.textContent!==v)el.textContent=v;};
const AGENT={title:['Copy agent','#ff9f80'],portrait:['Layout agent','#4f8cff'],proof:['Layout agent','#4f8cff']};
const CON={title:['Left · Top','left:5px;top:5px;width:12px;height:2px'],portrait:['Right · Top','right:5px;top:5px;width:12px;height:2px'],proof:['Left · Bottom','left:5px;bottom:5px;width:12px;height:2px'],frame:['Scale · Scale','left:50%;top:50%;width:16px;height:16px;margin:-8px 0 0 -8px;background:transparent;outline:1.5px solid #4f8cff']};
let lastActive='';
// Interactive canvas: jump to a step from the layers or stepper, and drag the portrait once it is built.
const drag={x:0,y:0,on:false,sx:0,sy:0,ox:0,oy:0};
const JUMP={frame:1,kicker:.12,title:.12,rule:.12,copy:.12,portrait:.36,measure:.6,proof:.86},STEP_AT=[.12,.36,.6,.86];
function jumpTo(f){const stickyTop=innerWidth<=700?75:94,top=studio.getBoundingClientRect().top+scrollY;scrollTo({top:top-stickyTop+f*(studio.offsetHeight-innerHeight+stickyTop),behavior:reduced.matches?'instant':'smooth'});}
$$('[data-jump]').forEach(b=>b.addEventListener('click',()=>jumpTo(JUMP[b.dataset.jump]??0)));
$$('.build-steps li').forEach((li,i)=>li.addEventListener('click',()=>jumpTo(STEP_AT[i])));
const redraw=()=>{if(paused)updateStudio(1,true);};
canvasPortrait.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||!(paused||studioProgress>.96))return;e.preventDefault();drag.on=true;drag.sx=e.clientX;drag.sy=e.clientY;drag.ox=drag.x;drag.oy=drag.y;canvasPortrait.setPointerCapture(e.pointerId);canvasPortrait.classList.add('is-dragging');redraw();});
canvasPortrait.addEventListener('pointermove',e=>{if(!drag.on)return;drag.x=clamp(drag.ox+e.clientX-drag.sx,-canvasPortrait.offsetLeft+10,10);drag.y=clamp(drag.oy+e.clientY-drag.sy,-canvasPortrait.offsetTop+10,canvas.clientHeight-canvasPortrait.offsetTop-canvasPortrait.offsetHeight-10);redraw();});
const release=()=>{if(!drag.on)return;drag.on=false;canvasPortrait.classList.remove('is-dragging');const fx=drag.x,fy=drag.y,t0=performance.now();(function back(now){const k=smooth((now-t0)/450);drag.x=fx*(1-k);drag.y=fy*(1-k);redraw();if(k<1)requestAnimationFrame(back);})(t0);};
canvasPortrait.addEventListener('pointerup',release);canvasPortrait.addEventListener('pointercancel',release);
function updateChrome(p,settled,step,g){
if(!chrome.ix)return;
const W=canvas.clientWidth,H=canvas.clientHeight,S=1280/Math.max(1,W),u=v=>String(Math.round(v*S));
const done=settled||p>.96,active=drag.on?'portrait':done?'frame':step===0?'title':step===3?'proof':'portrait';
let box;
if(active==='title')box={x:g.titleX,y:g.titleY,w:g.titleWidth,h:canvasTitle.offsetHeight};
else if(active==='portrait')box={x:g.px+g.pw*(1-g.scale)+g.dx,y:g.py+g.dy,w:g.pw*g.scale,h:g.ph*g.scale};
else if(active==='proof')box={x:g.proofX,y:g.proofY+(1-g.proof)*30,w:g.proofW,h:canvasProof.offsetHeight};
else box={x:0,y:0,w:W,h:H};
setText(chrome.ix,u(box.x));setText(chrome.iy,u(box.y));setText(chrome.iw,u(box.w));setText(chrome.ih,u(box.h));setText(chrome.size,`1280 × ${u(H)}`);
const ox=canvas.offsetLeft-18,oy=canvas.offsetTop-18,band=active!=='frame';
chrome.rx.style.cssText=band?`left:${ox+box.x}px;width:${box.w}px`:'width:0';chrome.ry.style.cssText=band?`top:${oy+box.y}px;height:${box.h}px`:'height:0';
if(active==='title')setText(chrome.k2,`${u(g.fontSize)} / ${u(g.lineHeight)} · −1.8`);
else if(active==='portrait')setText(chrome.k2,`Scale ${Math.round(g.scale*100)}% · Radius 6`);
chrome.app.classList.toggle('is-done',done);
if(active!==lastActive){lastActive=active;
setText(chrome.il,{title:'Title',portrait:'Product visual',proof:'Proof / Sales dashboard',frame:'Case / Sales growth'}[active]);
setText(chrome.kl,{title:'Typography',portrait:'Fill',proof:'Dashboard figures',frame:'Layout'}[active]);
setText(chrome.k1,{title:'Space Grotesk · Medium',portrait:'Glass scene · 5 layers',proof:'$5,457 in 5 weeks · 269 orders',frame:'Auto layout · 12 cols'}[active]);
if(active==='proof')setText(chrome.k2,'≈3× the same dates last year');if(active==='frame')setText(chrome.k2,'Margin 32 · Gutter 24');
const[ct,css]=CON[active];setText(chrome.ct,ct);chrome.con.style.cssText=css;
const ag=AGENT[active]||['All agents','#88d9ba'];setText(chrome.an,ag[0]);chrome.ad.style.background=ag[1];
chrome.tools.forEach(t=>t.classList.toggle('is-on',t.dataset.tool===(done?'move':['text','image','scale','move'][step])));
}
const pending={title:p<.01&&!settled,portrait:p<.25&&!settled,proof:p<.73&&!settled,measure:p<.46&&!settled};
chrome.layers.forEach(li=>{const k=li.dataset.layer;li.classList.toggle('is-pending',!!pending[k]);li.classList.toggle('is-active',k===active||(k==='measure'&&!done&&p>=.46&&p<.73));li.style.setProperty('--lc',(AGENT[k]||AGENT.portrait)[1]);});
// Redlines: portrait to artboard edge while refining, copy to proof while connecting
const showH=drag.on||!settled&&p>=.46&&p<.73,showV=!settled&&p>=.76&&p<.97&&(g.proofY+(1-g.proof)*30)-(chrome.copy.offsetTop+chrome.copy.offsetHeight)>6;
if(showH){const right=g.px+g.pw+g.dx,y=g.py+g.dy+g.ph*g.scale*.5;chrome.mh.style.cssText=`left:${right}px;top:${y}px;width:${Math.max(0,W-right)}px;opacity:1`;setText(chrome.mh.firstChild,u(W-right));}else chrome.mh.style.opacity='0';
if(showV){const top=chrome.copy.offsetTop+chrome.copy.offsetHeight,bot=g.proofY+(1-g.proof)*30;chrome.mv.style.cssText=`left:${g.proofX+28}px;top:${top}px;height:${Math.max(0,bot-top)}px;opacity:1`;setText(chrome.mv.firstChild,u(bot-top));}else chrome.mv.style.opacity='0';
const b=[0,.25,.46,.73,1];chrome.steps.forEach((li,i)=>li.style.setProperty('--fill',settled?1:clamp((p-b[i])/(b[i+1]-b[i])).toFixed(3)));
}
// Marketplaces: deal into a deck, fan out, arrange one by one, then connect to the brand.
const mk={scene:$('.market-scene'),cursor:$('.market-cursor'),label:$('.market-cursor span'),hub:$('.market-hub'),svg:$('.market-lines'),lines:$$('.market-lines path'),cx:0,cy:0,state:-1};
const DECK_ROT=[-4,3,-2,5,-3,2,-5,4];
function updateMarket(p,settled=false){
const N=marketCards.length,W=mk.scene.clientWidth,H=mk.scene.clientHeight,w=marketCards[0].offsetWidth,h=marketCards[0].offsetHeight;
const gap=W<500?10:14,cols=N*w+(N-1)*gap<=W?N:Math.ceil(N/2),rows=Math.ceil(N/cols),shift=-28,gridH=rows*h+(rows-1)*gap,hubY=gridH/2+shift+(W<500?30:38);
const R=W<500?230:420,step=W<500?8:N>6?7:9,mid=(N-1)/2,dS=Math.min(.032,.16/N),aS=Math.min(.052,.25/N);
let active=-1,phase;
if(settled||p>=.86)phase=3;else if(p>=.5)phase=2;else if(p>=.27)phase=1;else phase=0;
const poses=marketCards.map((card,i)=>{
const deal=settled?1:smooth((p-i*dS)/.1),fan=settled?1:smooth((p-.27)/.2),arr=settled?1:smooth((p-.5-i*aS)/.1);
const ang=(i-mid)*step,rad=ang*Math.PI/180;
const dX=(i-mid)*2,dY=-i*2.5+shift,fX=R*Math.sin(rad),fY=R*(1-Math.cos(rad))-24+shift;
const col=i%cols,row=Math.floor(i/cols),sX=(col-(cols-1)/2)*(w+gap),sY=(row-(rows-1)/2)*(h+gap)+shift;
let x=lerp(lerp(dX,fX,fan),sX,arr),y=lerp(lerp(dY,fY,fan),sY,arr),r=lerp(lerp(DECK_ROT[i%8],ang,fan),0,arr);
x+=(1-deal)*Math.min(W*.4,420);y-=(1-deal)*36;r+=(1-deal)*14;
const lift=Math.sin(Math.PI*arr),scale=1+lift*.06;
if(phase===0&&deal>0&&deal<1)active=i;if(phase===2&&arr>0&&arr<1)active=i;
card.style.transform=`translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${r.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
card.style.opacity=String(settled?1:clamp(deal*3));card.style.setProperty('--lift',lift.toFixed(3));
card.style.zIndex=String(arr>0&&arr<1?40:phase>=2?10+i:i+1);
return{x,y,r,scale,sX,sY};});
if(phase===0&&active<0)active=Math.min(N-1,Math.max(0,Math.floor(p/dS)));
if(phase===1)active=N-1;
if(phase===2&&active<0)active=Math.min(N-1,Math.max(0,Math.floor((p-.5)/aS)));
// Selection on the card being handled
marketCards.forEach((card,i)=>{const on=!settled&&phase<3&&i===active&&p>.01;card.querySelector('.market-selection').style.opacity=on?'1':'0';
if(on){const ps=poses[i];card.querySelector('.market-size').textContent=`${Math.round(w*ps.scale)} × ${Math.round(h*ps.scale)} · ${Math.round(ps.r)}°`;}});
// One cursor does the work
let tx=0,ty=hubY;
if(phase<3&&active>=0){const ps=poses[active],rr=ps.r*Math.PI/180,ox=w*.42*ps.scale,oy=h*.42*ps.scale;tx=ps.x+ox*Math.cos(rr)-oy*Math.sin(rr);ty=ps.y+ox*Math.sin(rr)+oy*Math.cos(rr);}
else{tx=mk.hub.offsetWidth*.42;ty=hubY+6;}
if(!mk.ready){mk.cx=tx;mk.cy=ty;mk.ready=true;}
mk.cx+=(tx-mk.cx)*.28;mk.cy+=(ty-mk.cy)*.28;
mk.cursor.style.transform=`translate(${(W/2+mk.cx).toFixed(1)}px,${(H/2+mk.cy).toFixed(1)}px)`;
mk.cursor.style.opacity=!settled&&p>.01&&p<.97?'1':'0';mk.cursor.classList.toggle('flip',W/2+mk.cx>W-120);
const lbl=phase===0?'LAYOUT / DEAL':phase===1?'LAYOUT / FAN':phase===2?`LAYOUT / ARRANGE ${active+1}/${N}`:'CONNECT / BRAND';if(mk.label.textContent!==lbl)mk.label.textContent=lbl;
// Connect every channel to the brand
const c=settled?1:smooth((p-.86)/.1);mk.svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
poses.forEach((ps,i)=>{const sx=W/2+ps.sX,sy=H/2+ps.sY+h/2,hx=W/2,hy=H/2+hubY,my=(sy+hy)/2;mk.lines[i].setAttribute('d',`M${sx.toFixed(1)} ${sy.toFixed(1)}C${sx.toFixed(1)} ${my.toFixed(1)} ${hx} ${my.toFixed(1)} ${hx} ${hy.toFixed(1)}`);mk.lines[i].style.strokeDashoffset=String(1-c);});
mk.hub.style.transform=`translate(-50%,-50%) translate(0,${hubY.toFixed(1)}px) scale(${(.9+.1*c).toFixed(3)})`;mk.hub.style.opacity=String(c);
const st=settled||p>.96?4:phase;if(st!==mk.state){mk.state=st;document.querySelector('#market-state').textContent=['DEALING THE CHANNELS','FANNING THEM OUT','ARRANGING EACH ONE','CONNECTING TO YOUR BRAND','EIGHT CHANNELS. ONE CONNECTED APPROACH.'][st];}
document.querySelector('.market-track i').style.transform=`scaleX(${settled?1:p})`;
}
const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting&&entry.intersectionRatio>=.15){const idx=scenes.indexOf(entry.target);if(idx!==activeScene)stage(idx);}},{threshold:[.15,.3,.5],rootMargin:'-8% 0px -15% 0px'});scenes.forEach(s=>observer.observe(s));
addEventListener('pointermove',e=>{if(e.pointerType==='mouse')pointer={x:e.clientX,y:e.clientY,seen:true};},{passive:true});addEventListener('scroll',()=>{until=Math.max(until,performance.now()+1100);},{passive:true});
function animate(now){const dt=Math.min(32,now-lastTime||16);lastTime=now;const maxScroll=Math.max(1,document.documentElement.scrollHeight-innerHeight),progress=clamp(scrollY/maxScroll);$('.progress').style.transform=`scaleX(${progress})`;
if(!paused&&!document.hidden){const titleP=clamp((now-heroStart-100)/3000);const caretPos=updateTitle(scrollY>innerHeight*.5?1:titleP);const scalePhase=clamp((now-heroStart-3200)/1100);const showResize=titleP===1&&scalePhase<1&&scrollY<innerHeight*.55;const scrollScale=1-clamp(scrollY/innerHeight)*.055;titleWrap.style.transform=`scale(${(showResize?lerp(.95,1,scalePhase):1)*scrollScale})`;titleSelect.style.opacity=showResize?'1':'0';
const mr=market.getBoundingClientRect(),mt=innerWidth<=700?75:94,mp=clamp((mt-mr.top)/Math.max(1,market.offsetHeight-innerHeight+mt)),marketActive=mr.top<innerHeight*.5&&mr.bottom>innerHeight*.5;marketProgress+=(mp-marketProgress)*(1-Math.exp(-dt/70));if(Math.abs(mp-marketProgress)<.0001)marketProgress=mp;if(mr.top<innerHeight&&mr.bottom>0)updateMarket(marketProgress);
const sr=studio.getBoundingClientRect(),stickyTop=innerWidth<=700?75:94,sp=clamp((stickyTop-sr.top)/Math.max(1,studio.offsetHeight-innerHeight+stickyTop)),studioActive=sr.top<innerHeight*.3&&sr.bottom>innerHeight*.7;studioProgress+= (sp-studioProgress)*(1-Math.exp(-dt/70));if(Math.abs(sp-studioProgress)<.0001)studioProgress=sp;if(sr.top<innerHeight&&sr.bottom>0)updateStudio(studioProgress);
if(progress>.94&&!endAt)endAt=now;if(progress<.84)endAt=0;const age=endAt?now-endAt:0,gather=!!endAt;const visible=now<until||gather;const fade=gather?clamp(1-Math.max(0,age-2000)/1000):visible?1:0;status.style.opacity=studioActive||marketActive?'0':String(fade);if(gather){status.querySelector('span').textContent='All the moving parts. Together.';status.querySelector('b').textContent=`${String(scenes.length).padStart(2,'0')} / ${String(scenes.length).padStart(2,'0')}`;}
if(swarmOn===null&&now-heroStart>400)swarmOn=document.documentElement.classList.contains('swarm-on');
if(!swarmOn)agents.forEach((a,i)=>{let alpha=studioActive||marketActive?0:fade,tx=a.x,ty=a.y;const r=a.target?.getBoundingClientRect();if(gather){const anchor=fine.matches&&pointer.seen?pointer:{x:innerWidth*.62,y:innerHeight*.58};const radius=Math.max(8,65-age*.025);tx=anchor.x+Math.cos(i*1.4+now*.0015)*radius;ty=anchor.y+Math.sin(i*1.4+now*.0015)*radius+14;}else if(i===0&&caretPos){tx=caretPos.x;ty=caretPos.y;alpha=1;}else if(i===3&&showResize){const b=title.getBoundingClientRect();tx=b.right+10;ty=b.bottom+10;alpha=1;}else if(r){tx=r.left+r.width*(.12+(i*.193)%.8)+Math.sin(now*.001+a.phase)*20;ty=r.top+Math.min(r.height*.5,110)+Math.cos(now*.0013+a.phase)*15;if(r.bottom<95||r.top>innerHeight-30)alpha=0;}else alpha=0;
tx=clamp(tx,12,innerWidth-75);ty=clamp(ty,100,innerHeight-45);const ease=1-Math.pow(.90,dt/16);a.x+=(tx-a.x)*ease;a.y+=(ty-a.y)*ease;a.el.style.transform=`translate3d(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px,0)`;a.el.style.opacity=String(alpha);a.el.querySelector('span').style.opacity=gather?'0':'1';});}
if(!document.hidden)requestAnimationFrame(animate);}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){lastTime=performance.now();requestAnimationFrame(animate);}});
toggle.addEventListener('click',()=>setMotion(!paused));$('#replay').addEventListener('click',()=>{clearTimers();clearSelections();visited.clear();studioProgress=0;marketProgress=0;endAt=0;heroStart=performance.now()+550;until=heroStart+6000;activeScene=0;if(!reduced.matches)setMotion(false);heroStart=performance.now()+550;scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});stage(0);});reduced.addEventListener('change',()=>setMotion(reduced.matches));
const dialog=$('#evidence-dialog');let trigger=null;$$('[data-view]').forEach(button=>button.addEventListener('click',()=>{trigger=document.activeElement instanceof HTMLElement ? document.activeElement : button;$('#viewer-image').src=button.dataset.view;$('#viewer-image').alt=button.querySelector('img').alt;$('#viewer-caption').textContent=button.dataset.caption;dialog.showModal();$('#close-viewer').focus();}));$('#close-viewer').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{const r=dialog.getBoundingClientRect();if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();});dialog.addEventListener('close',()=>trigger?.focus());
$('#year').textContent=new Date().getFullYear();document.documentElement.classList.add('js');setMotion(paused);if(!paused)stage(0);requestAnimationFrame(animate);
})();

// Interactive exploration: content remains available independently of audience mode.
(()=>{
const q=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const workflows={
catalog:['01 / CATALOG','Make every listing work harder.','Review catalog health → resolve variations and listing issues → monitor product visibility.',0],
orders:['02 / ORDERS','Keep the promise after checkout.','Review order flow → coordinate Order Desk, ShipStation and fulfillment → monitor delivery performance.',3],
ads:['03 / ADS','Give spend a clear direction.','Review spend and search terms → refine bids and keywords → monitor ACoS and conversion.',1],
automation:['04 / AUTOMATION','Give the team time back.','Map repetitive work → connect reporting with n8n → review exceptions and keep a human in the loop.',null]
};
const samples=all('[data-view]');
function alignConnectors(){const vis=q('.system-visual'),svg=q('.operation-lines'),box=vis.getBoundingClientRect(),core=q('.system-core').getBoundingClientRect();if(!box.width||!box.height)return;svg.setAttribute('viewBox',`0 0 ${box.width.toFixed(1)} ${box.height.toFixed(1)}`);const cx=core.left+core.width/2-box.left,cy=core.top+core.height/2-box.top,cr=core.width/2+4;all('[data-operation]').forEach((b,i)=>{const r=b.getBoundingClientRect(),x=r.left+r.width/2-box.left,y=r.top+r.height/2-box.top,dx=cx-x,dy=cy-y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,bend=(i%2?1:-1)*len*.16,mx=(x+cx)/2-uy*bend,my=(y+cy)/2+ux*bend,ex=cx-ux*cr,ey=cy-uy*cr,d=`M${x.toFixed(1)} ${y.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,on=b.getAttribute('aria-pressed')==='true';all('[data-connector="'+b.dataset.operation+'"]').forEach(p=>{p.setAttribute('d',d);p.classList.toggle('is-active',on);});});}
// The quiet work: a live readout pings one system at a time and sends a burst of data to the core.
(()=>{const ticks=[['automation','Account health posted · US + CA'],['ads','Adjusting bids'],['orders','Vendor files delivered 4/4'],['catalog','Buy Box check · 17/17 held'],['automation','Escalation tracker updated'],['ads','Pruning search terms'],['orders','Reimbursement proof submitted'],['catalog','Fixing a variation']],names={catalog:'Catalog',orders:'Orders',ads:'Ads',automation:'Automation'},rm=matchMedia('(prefers-reduced-motion: reduce)');let n=0;
setInterval(()=>{const vis=q('.system-visual'),text=q('#sv-ticker-text');if(!vis||!text||document.hidden||rm.matches||document.body.classList.contains('effects-paused'))return;const r=vis.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;const[op,msg]=ticks[n++%ticks.length];text.classList.remove('in');void text.offsetWidth;text.textContent=`${msg} · ${names[op]}`;text.classList.add('in');const node=q(`[data-operation="${op}"]`);node.classList.add('is-pinged');setTimeout(()=>node.classList.remove('is-pinged'),1500);all(`.packets[data-connector="${op}"]`).forEach(p=>{p.classList.add('burst');setTimeout(()=>p.classList.remove('burst'),1500);});},2400);})();
new ResizeObserver(alignConnectors).observe(q('.system-visual'));alignConnectors();

all('[data-operation]').forEach(button=>button.addEventListener('click',()=>{
const key=button.dataset.operation,d=workflows[key];
all('[data-operation]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
q('#operation-detail').innerHTML=`<span class="mini-label">${d[0]}</span><h3>${d[1]}</h3><p>${d[2]}</p><a id="operation-proof" href="${d[3]===null?'#impact':'#work'}">${d[3]===null?'See reported automation impact':'Inspect related work sample'} <svg class="arrow-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 19L19 5M5 5H19V19" stroke="currentColor" stroke-width="1.5"/></svg></a>`;
if(d[3]!==null)q('#operation-proof').addEventListener('click',e=>{e.preventDefault();samples[d[3]].click();});
alignConnectors();const visual=q('.system-visual');visual.classList.remove('flow-active');void visual.offsetWidth;visual.classList.add('flow-active');
}));
q('#operation-proof').addEventListener('click',e=>{e.preventDefault();samples[0].click();});
const enquiry={
catalog:['Let’s strengthen your catalog.','I’d like help reviewing listing quality, variation structures, and catalog health.'],
orders:['Let’s connect your order flow.','I’d like help with multichannel orders, inventory coordination, and fulfillment monitoring.'],
ads:['Let’s understand your advertising performance.','I’d like help reviewing advertising performance, search terms, and campaign optimization.'],
automation:['Let’s reduce repetitive work.','I’d like help mapping manual work and improving reporting or automation workflows.'],
hiring:['Let’s discuss your operations role.','I’d like to discuss an ecommerce operations opportunity, including responsibilities, tools, and working hours.']
};
// Contact form. Set FORM_KEY to a Web3Forms access key to send messages directly;
// while it is empty the form opens a prefilled email draft instead.
const FORM_KEY='',FORM_URL='https://api.web3forms.com/submit';
let mailto='mailto:harrisbinabid2152@gmail.com';
function updateEnquiry(){const d=enquiry[q('#project-problem').value],context=q('#project-context').value.trim(),link=q('#project-link').value.trim();q('#enquiry-summary').textContent=d[1];
mailto='mailto:harrisbinabid2152@gmail.com?subject='+encodeURIComponent(d[0])+'&body='+encodeURIComponent('Hi Harris,\n\n'+d[1]+(link?'\n\nLink: '+link:'')+(context?'\n\nContext: '+context:'')+'\n\nBest,\n');}
['change','input'].forEach(t=>q('#enquiry-form').addEventListener(t,updateEnquiry));updateEnquiry();
if(FORM_KEY){q('.direct-fields').hidden=false;q('#enquiry-send-label').textContent='Send message';q('#enquiry-note').textContent='Goes straight to my inbox. I reply by email.';}
q('#enquiry-form').addEventListener('submit',async e=>{e.preventDefault();const status=q('#enquiry-status'),f=e.target;
if(!FORM_KEY){location.href=mailto;return;}
if(f.botcheck.value)return;
const email=f.email.value.trim();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){status.textContent='Please add an email address I can reply to.';f.email.focus();return;}
const btn=q('#enquiry-send');btn.disabled=true;status.textContent='Sending…';
try{const d=enquiry[f.topic.value],res=await fetch(FORM_URL,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({access_key:FORM_KEY,subject:d[0],from_name:f.name.value.trim()||'Website visitor',name:f.name.value.trim(),email,topic:f.topic.value,link:f.link.value.trim(),message:d[1]+(f.context.value.trim()?'\n\n'+f.context.value.trim():'')})});
if(!res.ok)throw new Error(String(res.status));status.textContent='Sent. Thank you, I’ll reply by email.';f.context.value='';f.link.value='';}
catch(err){status.innerHTML='That didn’t send. <a href="'+mailto.replace(/"/g,'&quot;')+'">Open an email draft instead</a>.';}
btn.disabled=false;});
// Each audience gets the page in the order that answers its questions first.
const ORDER={founder:['#home','#build','#marketplaces','.platform-band','#approach','#work','#impact','#systems','#capabilities','#experience','#faq','#contact'],
recruiter:['#home','#experience','#systems','#impact','#work','#capabilities','#approach','#build','#marketplaces','.platform-band','#faq','#contact']};
const NAV={founder:['approach','work','impact','systems','experience'],recruiter:['experience','systems','impact','work','approach']};
let audience='founder';
function arrange(kind,instant){if(kind===audience)return;audience=kind;const main=q('#main'),nav=q('.header nav'),bar=q('#cta-bar-link');
const apply=()=>{ORDER[kind].forEach(sel=>{const el=main.querySelector(':scope > '+sel);if(el)main.append(el);});NAV[kind].forEach(id=>{const a=nav.querySelector('a[href="#'+id+'"]');if(a)nav.append(a);});main.classList.remove('is-swapping');dispatchEvent(new Event('resize'));};
if(bar)bar.textContent=kind==='recruiter'?'Discuss a role':'Let’s talk';
try{sessionStorage.setItem('ha-audience',kind);}catch(e){}
if(instant||matchMedia('(prefers-reduced-motion: reduce)').matches)apply();else{main.classList.add('is-swapping');setTimeout(apply,220);}}
all('[data-audience]').forEach(button=>button.addEventListener('click',()=>{
const recruiter=button.dataset.audience==='recruiter';all('[data-audience]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
q('#audience-path').innerHTML=recruiter?'<span>For hiring teams / experience, tools, and delivery.</span><a href="#experience">Experience & credentials <svg class="arrow-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 19L19 5M5 5H19V19" stroke="currentColor" stroke-width="1.5"/></svg></a><a href="#capabilities">Tools & capabilities <svg class="arrow-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 19L19 5M5 5H19V19" stroke="currentColor" stroke-width="1.5"/></svg></a>':'<span>For founders / connect the moving parts.</span><a href="#capabilities">Explore services <svg class="arrow-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 19L19 5M5 5H19V19" stroke="currentColor" stroke-width="1.5"/></svg></a><a href="#work">Inspect the work <svg class="arrow-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 19L19 5M5 5H19V19" stroke="currentColor" stroke-width="1.5"/></svg></a>';
q('.intro p').textContent=recruiter?'I’m Harris Abid, an ecommerce operations specialist with 7+ years across catalog management, fulfillment, advertising, and reporting. Based in Jhelum, Pakistan, working remotely across time zones. Amazon Ads Foundations and Sponsored Ads Advanced certified.':'I’m Harris Abid. I connect the details that turn an ecommerce business into a brand that runs better.';
const cta=q('.intro .button');cta.firstChild.textContent=recruiter?'Discuss an operations role ':'Get 3 fixes for your storefront ';arrange(recruiter?'recruiter':'founder');cta.href='#contact';q('#project-problem').value=recruiter?'hiring':'catalog';updateEnquiry();
}));
// Interpretive notes explain what to review; they do not assert unrecorded historical actions.
const notes=[
[[22,24,'Catalog visibility','The inventory view puts listing status in one place. Review active and suppressed items before prioritizing fixes.'],[63,57,'Product-level review','Use listing and inventory details to investigate variations, availability, or backend issues. Original product redactions remain intact.']],
[[24,22,'Spend and orders','Read cost alongside order volume when reviewing campaign efficiency. These are historical account totals, not results attributable solely to Harris.'],[72,22,'ACoS and ROAS','Compare efficiency measures with campaign goals before changing bids. This lifetime dashboard alone does not establish a before-and-after result.']],
[[26,33,'Query demand','Search volume helps identify demand worth investigating. Masked query names are kept private.'],[69,53,'Coverage and impressions','Compare demand with impression coverage to identify terms for closer relevance and campaign review.']],
[[23,34,'Daily performance','Monitor sales and advertising spend together to spot changes that merit investigation.'],[74,60,'Account health','Review health, compliance, and delivery indicators so exceptions can be escalated and tracked.']],
[[30,40,'Five-week snapshot','1 November to 7 December 2023: 269 orders and $5,457 in ordered product sales.'],[72,72,'Year-on-year comparison','Blue is the selected period and red the same dates a year earlier, with units and sales running at roughly three times the prior level.']],
[[22,30,'Case-by-case tracking','Each lost or damaged FBA unit is logged with its amount, so claims can be followed through. IDs and ASINs are masked.'],[45,92,'Recovered total','Cash reimbursed to the account for August 2023: $623.27.']]
];
samples.forEach((sample,i)=>sample.addEventListener('click',()=>{
const host=q('#evidence-hotspots'),detail=q('#hotspot-detail');host.replaceChildren();detail.textContent='Select a numbered marker for review context.';
(notes[i]||[]).forEach(([x,y,title,copy],n)=>{const b=document.createElement('button');b.type='button';b.className='hotspot';b.textContent=n+1;b.style.left=x+'%';b.style.top=y+'%';b.setAttribute('aria-label',`${n+1}: ${title}`);b.setAttribute('aria-pressed','false');b.setAttribute('aria-controls','hotspot-detail');b.addEventListener('click',()=>{host.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));detail.replaceChildren();const heading=document.createElement('strong');heading.textContent=title;const text=document.createElement('p');text.textContent=copy;detail.append(heading,text);});host.append(b);});
}));
const cue=q('#cursor-cue'),motion=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(pointer:fine)');
const reset=()=>{cue.style.opacity='0';all('.button').forEach(b=>b.style.removeProperty('translate'));};
addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||!fine.matches||motion.matches||document.body.classList.contains('effects-paused')){reset();return;}const target=e.target.closest('[data-view],[data-operation],.button');cue.textContent=target?.matches('[data-view]')?'Inspect':target?.matches('[data-operation]')?'Explore':target?'Connect':'';cue.style.opacity=target?'1':'0';cue.style.transform=`translate(${Math.min(e.clientX+18,innerWidth-85)}px,${Math.min(e.clientY+20,innerHeight-35)}px)`;});
all('.button').forEach(button=>{button.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||motion.matches||document.body.classList.contains('effects-paused'))return;const r=button.getBoundingClientRect();button.style.translate=`${Math.max(-3,Math.min(3,(e.clientX-r.left-r.width/2)*.025))}px ${Math.max(-3,Math.min(3,(e.clientY-r.top-r.height/2)*.07))}px`;});button.addEventListener('pointerleave',()=>button.style.removeProperty('translate'));});
addEventListener('blur',reset);document.addEventListener('pointerleave',reset);q('#motion').addEventListener('click',reset);motion.addEventListener('change',reset);
})();

// Hero image: paint a light still first, swap in the animation once the page has loaded,
// and show the finished frame whenever effects are paused.
(()=>{const img=document.getElementById('hero-image');if(!img)return;const first=img.getAttribute('src'),anim=img.dataset.anim,still=img.dataset.still;let ready=false;
const sync=()=>{const want=document.body.classList.contains('effects-paused')?still:ready?anim:first;if(img.getAttribute('src')!==want)img.setAttribute('src',want);};
new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});sync();
const load=()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const pre=new Image();pre.onload=()=>{ready=true;sync();};pre.src=anim;};
if(document.readyState==='complete')load();else addEventListener('load',load,{once:true});})();

// Header navigation shows which section is in view.
(()=>{const links=[...document.querySelectorAll('.header nav a[href^="#"]')],map=new Map(links.map(a=>[document.querySelector(a.getAttribute('href')),a]));map.delete(null);if(!map.size||!('IntersectionObserver' in window))return;
const seen=new Set(),order=[...map.keys()];
const io=new IntersectionObserver(es=>{es.forEach(e=>e.isIntersecting?seen.add(e.target):seen.delete(e.target));const cur=order.filter(s=>seen.has(s)).pop();links.forEach(a=>a.toggleAttribute('aria-current',false));if(cur)map.get(cur).setAttribute('aria-current','true');},{rootMargin:'-45% 0px -50% 0px'});
order.forEach(s=>io.observe(s));})();


// Conversion and polish layer: shared links, prefills, count-ups, spotlight, crossfade jumps,
// the mobile contact bar, the summary card and the copy toast.
(()=>{const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),paused=()=>document.body.classList.contains('effects-paused')||reduce.matches;
const store={get(k){try{return localStorage.getItem(k);}catch(e){return null;}},set(k,v){try{localStorage.setItem(k,v);}catch(e){}}};

// A shared link such as ?view=hiring opens the hiring view; the choice also lasts for the visit.
let want=new URLSearchParams(location.search).get('view');
if(!want){try{want=sessionStorage.getItem('ha-audience');}catch(e){}}
if(want==='hiring'||want==='recruiter')q('[data-audience="recruiter"]')?.click();

// Calls to action can preselect the topic in the contact form.
all('[data-prefill]').forEach(a=>a.addEventListener('click',()=>{const sel=q('#project-problem');if(sel){sel.value=a.dataset.prefill;sel.dispatchEvent(new Event('change',{bubbles:true}));}}));

// Toast, and copying the email address when it is clicked.
const toast=q('#toast');let toastTimer=0;
function say(text){if(!toast)return;toast.textContent=text;toast.classList.add('is-on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('is-on'),2200);}
all('a.email-link[href^="mailto:"]').forEach(a=>a.addEventListener('click',()=>{const addr=a.getAttribute('href').slice(7).split('?')[0];if(navigator.clipboard)navigator.clipboard.writeText(addr).then(()=>say('Email address copied'),()=>{});}));

// Numbers count up the first time they scroll into view.
const counters=all('.sys-kpis strong,.result>strong,.support-stats strong,.hero-proof b');
if('IntersectionObserver' in window&&counters.length){const fmt=new Intl.NumberFormat('en-US');
const run=(el,tries=0)=>{if(el.closest('.sw-wait')&&tries<40){setTimeout(()=>run(el,tries+1),250);return;}const node=[...el.childNodes].find(n=>n.nodeType===3&&/\d/.test(n.nodeValue));if(!node)return;const m=node.nodeValue.match(/^(\D*)([\d,]+)(.*)$/s);if(!m)return;
const[,pre,num,post]=m,target=parseInt(num.replace(/,/g,''),10),comma=num.includes(','),final=node.nodeValue;if(!(target>0)||paused())return;
el.style.fontVariantNumeric='tabular-nums';const t0=performance.now(),dur=Math.min(1500,700+target*4);
(function step(now){const k=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-k,3),v=Math.round(target*e);node.nodeValue=k<1?pre+(comma?fmt.format(v):v)+post:final;if(k<1)requestAnimationFrame(step);})(t0);};
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);setTimeout(()=>run(e.target),180);}}),{rootMargin:'0px 0px -12% 0px'});counters.forEach(c=>io.observe(c));}

// Soft spotlight that follows the pointer across the dark cards.
if(matchMedia('(hover: hover) and (pointer: fine)').matches)all('.sys-card,.result,.mid-cta').forEach(card=>{card.classList.add('spot');card.addEventListener('pointermove',e=>{const r=card.getBoundingClientRect();card.style.setProperty('--mx',(e.clientX-r.left)+'px');card.style.setProperty('--my',(e.clientY-r.top)+'px');});});

// Long in-page jumps crossfade instead of flying past every section.
const main=q('#main');
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href^="#"]');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;const id=a.getAttribute('href');if(id.length<2)return;const target=document.getElementById(id.slice(1));if(!target||!main)return;
const dist=Math.abs(target.getBoundingClientRect().top);if(dist<innerHeight*1.5||paused())return;e.preventDefault();
main.classList.add('is-jumping');setTimeout(()=>{target.scrollIntoView({behavior:'instant',block:'start'});history.pushState(null,'',id);if(!target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1');target.focus({preventScroll:true});requestAnimationFrame(()=>main.classList.remove('is-jumping'));},190);});

// Mobile contact bar: appears after the hero, steps aside at the contact section.
const bar=q('#cta-bar'),hero=q('#home'),contact=q('#contact');
if(bar&&hero&&contact&&'IntersectionObserver' in window){let pastHero=false,atContact=false;bar.hidden=false;
const sync=()=>{const on=pastHero&&!atContact;bar.classList.toggle('is-on',on);document.body.classList.toggle('cta-on',on);};
new IntersectionObserver(([e])=>{pastHero=!e.isIntersecting&&e.boundingClientRect.top<0;sync();}).observe(hero);
new IntersectionObserver(([e])=>{atContact=e.isIntersecting;sync();},{rootMargin:'0px 0px -20% 0px'}).observe(contact);}

// Summary card: once per visitor, after real engagement, never over the contact section.
const card=q('#summary-card');
if(card&&!store.get('ha-summary-seen')){let opened=0,shown=false;
const close=()=>{card.classList.remove('is-on');store.set('ha-summary-seen','1');setTimeout(()=>{card.hidden=true;},400);};
const show=()=>{if(shown||q('#evidence-dialog')?.open)return;const c=contact?.getBoundingClientRect();if(c&&c.top<innerHeight)return;shown=true;card.hidden=false;requestAnimationFrame(()=>card.classList.add('is-on'));store.set('ha-summary-seen','1');};
addEventListener('scroll',()=>{if(shown)return;const max=document.documentElement.scrollHeight-innerHeight;if(max>0&&scrollY/max>.6)show();},{passive:true});
all('[data-view]').forEach(b=>b.addEventListener('click',()=>{if(++opened>=2)q('#evidence-dialog')?.addEventListener('close',()=>setTimeout(show,500),{once:true});}));
q('#summary-close').addEventListener('click',close);q('#summary-contact').addEventListener('click',close);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&shown&&card.classList.contains('is-on')&&!q('#evidence-dialog')?.open)close();});}
})();

// Studio product visual: the scene tilts gently toward the pointer.
(()=>{const board=document.querySelector('.canvas-content'),art=document.querySelector('.canvas-art');if(!board||!art||!matchMedia('(hover: hover) and (pointer: fine)').matches)return;
board.addEventListener('pointermove',e=>{if(document.body.classList.contains('effects-paused'))return;const r=board.getBoundingClientRect(),nx=(e.clientX-r.left)/r.width-.5,ny=(e.clientY-r.top)/r.height-.5;art.style.setProperty('--rx',(nx*14).toFixed(1)+'deg');art.style.setProperty('--ry',(-ny*10).toFixed(1)+'deg');});
board.addEventListener('pointerleave',()=>{art.style.removeProperty('--rx');art.style.removeProperty('--ry');});})();
