import { createSapan } from './sapan.js';


var GAMES=[
 {id:'sapan',n:'Sapan',d:'Çek, nişan al, hedefleri patlat.',c:'#2B46D9',bg:'#1F34AC',best:'En iyi ',
  art:[[12,58,70,'#FFC93C'],[46,18,52,'#FF6B57'],[68,48,40,'#FFC93C'],[38,74,28,'#FFF6E4']].map(function(a){return '<i style="left:'+a[0]+'%;top:'+a[1]+'%;width:'+a[2]+'px;height:'+a[2]+'px;border-radius:50%;background:'+a[3]+'"></i>'}).join('')},
 {id:'soon',n:'Yakında',d:'Yeni oyun hazırlanıyor.',c:'#2A2F45',bg:'#151929',art:'<i style="left:38%;top:20%;font:800 150px system-ui;opacity:.25">?</i>'}
];
function full(){var p=innerHeight>=innerWidth,s=p?Math.max(screen.width,screen.height):Math.min(screen.width,screen.height);
 var alone=navigator.standalone||matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches;
 document.documentElement.style.setProperty('--full-h',(alone?Math.max(innerHeight,s):innerHeight)+'px')}
full();addEventListener('resize',full);
var $=function(i){return document.getElementById(i)},rail=$('rail'),layer=$('layer'),cover=$('cover');
var cards=GAMES.map(function(g){var e=document.createElement('div');e.className='card';e.style.setProperty('--c',g.c);
 e.innerHTML='<div class="art">'+g.art+'</div><h2>'+g.n+'</h2><p>'+g.d+'</p><div class="go"><span></span>'+(g.id==='soon'?'':'<b>Oyna</b>')+'</div>';rail.appendChild(e);$('dots').appendChild(document.createElement('i'));return e});
function scores(){GAMES.forEach(function(g,i){var v=null;try{v=localStorage.getItem(g.id+'-best')}catch(e){}cards[i].querySelector('span').textContent=+v?g.best+v:g.id==='soon'?'':'Henüz skor yok'})}
function buzz(n){try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}}
var pos=0,vel=0,target=0,drag=null,press=0,pressV=0,cur=-1,open=false,busy=false,last=0,N=GAMES.length;
try{pos=target=Math.min(N-1,+sessionStorage.getItem('dd-i')||0)}catch(e){}
function clamp(v){return Math.max(0,Math.min(N-1,v))}
function frame(t){
 var dt=Math.min(.032,(t-last)/1000||.016);last=t;
 if(!drag){vel+=((target-pos)*190-vel*21)*dt;pos+=vel*dt}
 pressV+=(((drag&&!drag.moved?1:0)-press)*420-pressV*24)*dt;press+=pressV*dt;
 var w=cards[0].offsetWidth+18,tilt=Math.max(-1,Math.min(1,vel/6));
 cards.forEach(function(c,i){var d=i-pos,a=Math.min(1,Math.abs(d)),s=1-a*.14-(i===cur?press*.045:0);
  c.style.transform='translate3d('+d*w+'px,'+a*18+'px,'+(-a*60)+'px) rotateY('+(-d*16-tilt*6)+'deg) rotate('+d*2+'deg) scale('+s+')';
  c.style.opacity=1-a*.3;c.firstChild.style.transform='translateX('+(d*-60-tilt*12)+'px)'});
 var n=Math.round(clamp(pos));
 if(n!==cur){if(cur>=0)buzz(6);cur=n;document.body.style.background=GAMES[n].bg;[].forEach.call($('dots').children,function(e,i){e.className=i===n?'on':''})}
 if(!open)requestAnimationFrame(frame)}
rail.onpointerdown=function(e){if(busy||drag)return;rail.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,p:pos,lx:e.clientX,lt:e.timeStamp,v:0,moved:false};vel=0};
rail.onpointermove=function(e){if(!drag||e.pointerId!==drag.id)return;var w=cards[0].offsetWidth+18,dx=e.clientX-drag.x;
 if(Math.abs(dx)>8||Math.abs(e.clientY-drag.y)>8)drag.moved=true;
 var p=drag.p-dx/w;if(p<0)p*=.3;if(p>N-1)p=N-1+(p-N+1)*.3;pos=p;
 var dt=(e.timeStamp-drag.lt)/1000;if(dt>0){drag.v=drag.v*.4+(-(e.clientX-drag.lx)/w/dt)*.6;drag.lx=e.clientX;drag.lt=e.timeStamp}};
function release(e){if(!drag||e.pointerId!==drag.id)return;var d=drag;drag=null;
 if(d.moved){vel=e.timeStamp-d.lt>90?0:d.v;var s=Math.round(d.p);target=clamp(Math.max(s-1,Math.min(s+1,Math.round(pos+vel*.18))));return}
 if(e.type==='pointercancel')return;
 var hit=cards.findIndex(function(c){var r=c.getBoundingClientRect();return e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom});
 if(hit===cur)launch();else if(hit>=0)target=hit}
rail.onpointerup=rail.onpointercancel=release;
var wheelAt=0;addEventListener('wheel',function(e){if(open||Date.now()-wheelAt<350)return;var d=e.deltaX||e.deltaY;if(Math.abs(d)>10){wheelAt=Date.now();target=clamp(target+Math.sign(d))}});
addEventListener('keydown',function(e){if(e.key==='Escape'&&open&&!busy)history.back();if(open)return;
 if(e.key==='ArrowRight')target=clamp(target+1);if(e.key==='ArrowLeft')target=clamp(target-1);if(e.key==='Enter')launch()});
var from,game;
function inset(r){return 'inset('+r.top+'px '+(innerWidth-r.right)+'px '+Math.max(0,layer.offsetHeight-r.bottom)+'px '+r.left+'px round 34px)'}
var FULL='inset(0px 0px 0px 0px round 0px)';
function anim(a,b,done){var d=matchMedia('(prefers-reduced-motion: reduce)').matches?1:520;
 layer.animate([{clipPath:a},{clipPath:b}],{duration:d,easing:'cubic-bezier(.22,1,.3,1)',fill:'both'}).onfinish=done}
function launch(){if(busy||open||GAMES[cur].id==='soon'){buzz(30);vel+=2.5;return}busy=open=true;buzz(14);var g=GAMES[cur];
 from=inset(cards[cur].getBoundingClientRect());cover.textContent=g.n;cover.style.background=g.c;cover.style.opacity=1;
 layer.style.visibility='visible';game=createSapan($('host'),function(){history.back()});
 history.pushState({g:1},'');try{sessionStorage.setItem('dd-i',cur)}catch(e){}
 cover.style.transition='opacity .45s .15s';requestAnimationFrame(function(){cover.style.opacity=0});
 anim(from,FULL,function(){busy=false})}
addEventListener('popstate',function(){if(!open)return;busy=true;cover.style.transition='opacity .25s';cover.style.opacity=1;
 anim(FULL,from,function(){game.destroy();scores();document.body.style.background=GAMES[cur].bg;layer.style.visibility='hidden';open=busy=false;last=0;requestAnimationFrame(frame);
  document.querySelector('meta[name=theme-color]').content=GAMES[cur].bg})});
document.addEventListener('touchmove',function(e){e.preventDefault()},{passive:false});
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0)navigator.serviceWorker.register('sw.js').catch(function(){});
scores();requestAnimationFrame(frame);
