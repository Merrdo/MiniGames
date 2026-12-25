import { createSapan } from './sapan.js';
import { createMap } from './map.js';
import { devOn, setDev } from './dev.js';
function openSapan(host,exit){var view,box,busy=false,dead=false,root=document.documentElement;
 function mount(make){var b=document.createElement('div');b.className='view';host.appendChild(b);return{box:b,view:make(b)}}
 function game(n){return function(b){return createSapan(b,function(){go(map)},n,exit)}}
 function map(b){return createMap(b,function(n){go(game(n))},function(){go(game())})}
 // yeni ekran hazırlanıp üstte belirir, eskisi ancak sonra kaldırılır
 function go(make){if(busy||dead)return;busy=true;var old={box:box,view:view},next=mount(make);box=next.box;view=next.view;
  var ease='cubic-bezier(.22,1,.36,1)';
  old.box.animate([{transform:'none'},{transform:'scale(.95)'}],{duration:380,easing:ease,fill:'forwards'});
  box.animate([{opacity:0,transform:'translateY(36px) scale(.98)'},{opacity:1,transform:'none'}],{duration:380,easing:ease,fill:'backwards'}).onfinish=function(){
   if(dead)return;var bg=root.style.background;old.view.destroy();old.box.remove();root.style.background=document.body.style.background=bg;busy=false}}
 var first=mount(game());box=first.box;view=first.view;
 return{destroy:function(){dead=true;view.destroy();host.innerHTML=''}}}
var GAMES=[{id:'sapan',n:'Sapan',c:'#1780D0',bg:'#0F62A6'},{id:'soon',n:'Yakında',c:'#2A2F45',bg:'#151929'}];
var $=function(i){return document.getElementById(i)},rail=$('rail'),layer=$('layer'),cover=$('cover');
var cards=[].slice.call(rail.children);function scores(){var b=0,l=1;try{b=+localStorage.getItem('sapan-best')||0;var s=JSON.parse(localStorage.getItem('sapan-save'));l=Math.max(+localStorage.getItem('sapan-max')||1,s?s.l:1)}catch(e){}$('best').textContent=b;$('lvl').textContent=l}
function buzz(n){try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}}
var dragged=false,pos=0,vel=0,target=0,drag=null,press=0,pressV=0,cur=-1,open=false,busy=false,last=0,N=GAMES.length;
try{pos=target=Math.min(N-1,+sessionStorage.getItem('dd-i')||0)}catch(e){}
function clamp(v){return Math.max(0,Math.min(N-1,v))}
function frame(t){
 var dt=Math.min(.032,(t-last)/1000||.016);last=t;
 if(!drag){vel+=((target-pos)*190-vel*21)*dt;pos+=vel*dt}
 pressV+=(((drag&&!drag.moved?1:0)-press)*420-pressV*24)*dt;press+=pressV*dt;
 var w=cards[0].offsetWidth+18,tilt=Math.max(-1,Math.min(1,vel/6));
 cards.forEach(function(c,i){var d=i-pos,a=Math.min(1,Math.abs(d)),s=1-a*.14-(i===cur?press*.045:0);
  c.style.transform='translate3d('+d*w+'px,'+a*16+'px,0) rotate('+(d*3-tilt*1.5)+'deg) scale('+s+')';
  c.style.opacity=1});
 var n=Math.round(clamp(pos));
 if(n!==cur){if(cur>=0)buzz(6);cur=n;document.documentElement.style.background=document.body.style.background=GAMES[n].bg;[].forEach.call($('dots').children,function(e,i){e.className=i===n?'on':''})}
 if(!open)requestAnimationFrame(frame)}
rail.onpointerdown=function(e){if(busy||drag)return;dragged=false;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,p:pos,lx:e.clientX,lt:e.timeStamp,v:0,moved:false};vel=0};
rail.onpointermove=function(e){if(!drag||e.pointerId!==drag.id)return;var w=cards[0].offsetWidth+18,dx=e.clientX-drag.x;
 if(Math.abs(dx)>8||Math.abs(e.clientY-drag.y)>8){if(!drag.moved)rail.setPointerCapture(e.pointerId);drag.moved=true}
 var p=drag.p-dx/w;if(p<0)p*=.3;if(p>N-1)p=N-1+(p-N+1)*.3;pos=p;
 var dt=(e.timeStamp-drag.lt)/1000;if(dt>0){drag.v=drag.v*.4+(-(e.clientX-drag.lx)/w/dt)*.6;drag.lx=e.clientX;drag.lt=e.timeStamp}};
function release(e){if(!drag||e.pointerId!==drag.id)return;var d=drag;drag=null;dragged=d.moved;
 if(d.moved){vel=e.timeStamp-d.lt>90?0:d.v;var s=Math.round(d.p);target=clamp(Math.max(s-1,Math.min(s+1,Math.round(pos+vel*.18))));return}
 if(e.type==='pointercancel')return;
 var hit=cards.findIndex(function(c){var r=c.getBoundingClientRect();return e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom});
 if(hit===0)return; // Sapan kartını gerçek tıklama açar (titreşim)
 if(hit===cur)launch();else if(hit>=0)target=hit}
rail.onpointerup=rail.onpointercancel=release;
var wheelAt=0;addEventListener('wheel',function(e){if(open||Date.now()-wheelAt<350)return;var d=e.deltaX||e.deltaY;if(Math.abs(d)>10){wheelAt=Date.now();target=clamp(target+Math.sign(d))}});
addEventListener('keydown',function(e){if(e.key==='Escape'&&open&&!busy)history.back();if(open)return;
 if(e.key==='ArrowRight')target=clamp(target+1);if(e.key==='ArrowLeft')target=clamp(target-1);if(e.key==='Enter')launch()});
var from,game;
function inset(r){return 'inset('+r.top+'px '+(innerWidth-r.right)+'px '+Math.max(0,layer.offsetHeight-r.bottom)+'px '+r.left+'px round 34px)'}
var FULL='inset(0px 0px 0px 0px round 0px)';
function anim(a,b,done){var d=matchMedia('(prefers-reduced-motion: reduce)').matches?1:440;
 layer.animate([{clipPath:a},{clipPath:b}],{duration:d,easing:'cubic-bezier(.22,1,.3,1)',fill:'both'}).onfinish=done}
function launch(){if(busy||open||GAMES[cur].id==='soon'){buzz(30);return}busy=open=true;buzz(14);var g=GAMES[cur];
 from=inset(cards[cur].getBoundingClientRect());cover.textContent='';cover.style.background=g.c;cover.style.opacity=1;
 layer.style.visibility='visible';game=openSapan($('host'),function(){history.back()});
 history.pushState({g:1},'');try{sessionStorage.setItem('dd-i',cur)}catch(e){}
 cover.style.transition='opacity .28s';requestAnimationFrame(function(){cover.style.opacity=0});
 anim(from,FULL,function(){busy=false})}
addEventListener('popstate',function(){if(!open)return;busy=true;scores();
 document.documentElement.style.background=document.body.style.background=GAMES[cur].bg;
 document.querySelector('meta[name=theme-color]').content=GAMES[cur].bg;
 layer.getAnimations().forEach(function(x){x.cancel()});cover.style.opacity=0;layer.style.pointerEvents='none';
 // kartlar altta hazır: katman yalnızca solup çekilir
 layer.animate([{opacity:1,transform:'none'},{opacity:0,transform:'scale(.92)'}],{duration:340,easing:'cubic-bezier(.22,1,.36,1)',fill:'forwards'}).onfinish=function(){
  game.destroy();layer.style.visibility='hidden';layer.style.pointerEvents='';this.cancel();open=busy=false;last=0;
  document.documentElement.style.background=document.body.style.background=GAMES[cur].bg;scores();refresh();requestAnimationFrame(frame)}});
document.addEventListener('touchmove',function(e){if(!e.target.closest('.map-scroll,.goods,.wiki-list,.wk-tabs'))e.preventDefault()},{passive:false});
// yeni sürüm gelirse kendiliğinden yenilenir; oyun açıksa menüye dönünce
var stale=false;function refresh(){if(stale&&!open)location.reload()}
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0){var sw=navigator.serviceWorker,had=!!sw.controller;
 sw.addEventListener('controllerchange',function(){if(had){stale=true;refresh()}had=true});
 sw.register('sw.js',{updateViaCache:'none'}).then(function(reg){
  document.addEventListener('visibilitychange',function(){if(!document.hidden){reg.update().catch(function(){});refresh()}})}).catch(function(){})}
scores();requestAnimationFrame(frame);
var devBtn=$('dev');function devShow(){devBtn.setAttribute('aria-pressed',devOn())}
devBtn.onclick=function(){setDev(!devOn());if(devOn())try{localStorage.removeItem('sapan-seen')}catch(e){} // tanıtımlar baştan görülsün
 else try{var s=JSON.parse(localStorage.getItem('sapan-save'));if(s&&s.l>(+localStorage.getItem('sapan-max')||1))localStorage.removeItem('sapan-save')}catch(e){} // açılmamış bölümde kalan test kaydı silinir
 devShow();buzz(14)};
devBtn.onkeydown=function(e){e.stopPropagation()};devShow();
addEventListener('scroll',function(){scrollTo(0,0)});
// iOS dokunuş titreşimi yalnızca gerçek dokunuşla çalışır
$('play').onclick=function(e){if(e.target.tagName==='INPUT'||dragged)return;if(cur===0)setTimeout(launch,50);else target=0}; // önce titreşim, sonra açılış
