(function(){
"use strict";
var COLORS={2:["#fffaf0","#161410"],4:["#c6f135","#161410"],8:["#ff6a1a","#ffffff"],16:["#2456e6","#ffffff"],32:["#a9cdf2","#161410"],64:["#ff6a1a","#ffffff"],128:["#c6f135","#161410"],256:["#a8dc1e","#161410"],512:["#8d9bf0","#ffffff"],1024:["#ff6a1a","#ffffff"],2048:["#161410","#c6f135"],4096:["#2456e6","#c6f135"],8192:["#161410","#ff6a1a"]};
var FACES={2:"•‿•",64:"•‿•",2048:"✦‿✦",1024:"•o•"};
var boardEl=document.getElementById("board"); if(!boardEl) return;
var tilesEl=document.getElementById("tiles");
var scoreEl=document.getElementById("score"),bestEl=document.getElementById("best"),movesEl=document.getElementById("moves");
var veil=document.getElementById("veil"),veilTitle=document.getElementById("veilTitle"),veilText=document.getElementById("veilText"),veilBtn=document.getElementById("veilBtn");
var grid,score,moves,best=+(localStorage.getItem("life2048_best")||0),history=[],over=false,won=false,keepGoing=false,tileSeq=0;
var saved=null; try{saved=JSON.parse(localStorage.getItem("life2048_game")||"null")}catch(e){}
function emptyCells(){var c=[];for(var i=0;i<16;i++)if(!grid[i])c.push(i);return c}
function spawn(){var c=emptyCells();if(!c.length)return -1;var i=c[Math.floor(Math.random()*c.length)];grid[i]=Math.random()<0.9?2:4;return i}
function fresh(){grid=new Array(16).fill(0);score=0;moves=0;history=[];over=false;won=false;keepGoing=false;spawn();spawn();save();render([])}
function save(){localStorage.setItem("life2048_game",JSON.stringify({grid:grid,score:score,moves:moves,won:won,keepGoing:keepGoing}));
 if(score>best){best=score;localStorage.setItem("life2048_best",best)}
 if(window.LifeAgent)LifeAgent.onGame(score,Math.max.apply(null,grid),moves)}
function cellSize(){var r=boardEl.getBoundingClientRect();var inner=r.width-20;var gap=10;var s=(inner-gap*3)/4;return{w:s,h:s/1.18,gap:gap}}
function render(freshIdx,mergedIdx){
 var cs=cellSize();tilesEl.innerHTML="";
 scoreEl.textContent=score.toLocaleString("en-US");bestEl.textContent=Math.max(best,score).toLocaleString("en-US");movesEl.textContent=moves;
 grid.forEach(function(v,i){if(!v)return;
  var x=i%4,y=Math.floor(i/4);
  var d=document.createElement("div");d.className="tile"+(v>=2048?" king":"");
  if(freshIdx&&freshIdx.indexOf(i)>=0)d.className+=" spawn";
  if(mergedIdx&&mergedIdx.indexOf(i)>=0)d.className+=" pop";
  var c=COLORS[v]||COLORS[8192];d.style.background=c[0];d.style.color=c[1];
  d.style.width=cs.w+"px";d.style.height=cs.h+"px";
  d.style.left="0";d.style.top="0";
  d.style.transform="translate("+(x*(cs.w+cs.gap))+"px,"+(y*(cs.h+cs.gap))+"px)";
  d.style.fontSize=Math.min(cs.w*(v>=1024?0.30:v>=128?0.36:0.44),44)+"px";
  d.innerHTML="<span>"+v+"</span>"+(FACES[v]?"<em class=face>"+FACES[v]+"</em>":"");
  tilesEl.appendChild(d);
  if(mergedIdx&&mergedIdx.indexOf(i)>=0)burst(x*(cs.w+cs.gap)+cs.w/2,y*(cs.h+cs.gap)+cs.h/2,c[0]);
 });
}
function burst(cx,cy,color){
 for(var k=0;k<10;k++){var s=document.createElement("i");s.className="burst";
  s.style.background=k%3?color:"#ff6a1a";s.style.left=cx+"px";s.style.top=cy+"px";
  var a=Math.random()*Math.PI*2,dist=34+Math.random()*46;
  s.style.setProperty("--dx",Math.cos(a)*dist+"px");s.style.setProperty("--dy",Math.sin(a)*dist+"px");
  tilesEl.appendChild(s);(function(el){setTimeout(function(){el.remove()},600)})(s)}
}
function slideLine(line){
 var vals=line.filter(function(v){return v}),out=[],gained=0,mergedAt=[];
 for(var i=0;i<vals.length;i++){
  if(vals[i]===vals[i+1]){var m=vals[i]*2;out.push(m);gained+=m;mergedAt.push(out.length-1);i++}
  else out.push(vals[i]);
 }
 while(out.length<4)out.push(0);
 return{line:out,gained:gained,mergedAt:mergedAt};
}
function move(dir){
 if(over)return;
 var before=grid.slice(),beforeScore=score,mergedCells=[],gained=0;
 for(var k=0;k<4;k++){
  var idx=[];
  for(var j=0;j<4;j++){
   if(dir==="left")idx.push(k*4+j);
   if(dir==="right")idx.push(k*4+(3-j));
   if(dir==="up")idx.push(j*4+k);
   if(dir==="down")idx.push((3-j)*4+k);
  }
  var res=slideLine(idx.map(function(i){return grid[i]}));
  gained+=res.gained;
  idx.forEach(function(cell,pos){grid[cell]=res.line[pos]});
  res.mergedAt.forEach(function(pos){mergedCells.push(idx[pos])});
 }
 if(before.join()===grid.join()){grid=before;return}
 history.push({grid:before,score:beforeScore,moves:moves});if(history.length>60)history.shift();
 score+=gained;moves++;
 var spawned=spawn();
 var max=Math.max.apply(null,grid);
 if(max>=2048&&!won&&!keepGoing){won=true;showVeil("2048 LIFE!","King tile reached. Score "+score.toLocaleString("en-US")+". Keep sliding or start a fresh run.","Keep going",function(){keepGoing=true;hideVeil()})}
 else if(!emptyCells().length&&!canMove()){over=true;showVeil("Board full","Run ended at "+score.toLocaleString("en-US")+" points. Best tile "+max+".","Play again",function(){hideVeil();fresh()})}
 save();render(spawned>=0?[spawned]:[],mergedCells);
}
function canMove(){
 for(var i=0;i<16;i++){var v=grid[i];if(!v)return true;
  if(i%4<3&&grid[i+1]===v)return true;
  if(i<12&&grid[i+4]===v)return true}
 return false;
}
function showVeil(t,p,b,fn){veilTitle.textContent=t;veilText.textContent=p;veilBtn.textContent=b;veil.classList.add("show");veilBtn.onclick=fn}
function hideVeil(){veil.classList.remove("show")}
document.getElementById("newGame").addEventListener("click",function(){hideVeil();fresh();toast("Fresh board. Slide!")});
var playNow=document.getElementById("playNow");
if(playNow)playNow.addEventListener("click",function(){boardEl.scrollIntoView({behavior:"smooth",block:"center"});toast("Swipe or use arrow keys")});
document.getElementById("undo").addEventListener("click",function(){
 var h=history.pop();if(!h){toast("Nothing to undo");return}
 grid=h.grid;score=h.score;moves=h.moves;over=false;hideVeil();save();render([])});
document.querySelectorAll("[data-dir]").forEach(function(b){b.addEventListener("click",function(){move(b.dataset.dir)})});
window.addEventListener("keydown",function(e){
 var map={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down",a:"left",d:"right",w:"up",s:"down"};
 var d=map[e.key];if(!d)return;
 var tag=(e.target.tagName||"").toLowerCase();if(tag==="input"||tag==="textarea")return;
 e.preventDefault();move(d)});
var tx=0,ty=0;
boardEl.addEventListener("touchstart",function(e){tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
boardEl.addEventListener("touchend",function(e){
 var dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;
 if(Math.max(Math.abs(dx),Math.abs(dy))<24)return;
 move(Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up"))},{passive:true});
window.addEventListener("resize",function(){render([])});
function toast(msg){if(window.LifeAgent)LifeAgent.toast(msg)}
if(saved&&saved.grid&&saved.grid.length===16&&saved.grid.some(function(v){return v})){
 grid=saved.grid;score=saved.score||0;moves=saved.moves||0;won=!!saved.won;keepGoing=!!saved.keepGoing;render([]);
}else fresh();
window.LifeGame={move:move,fresh:fresh,state:function(){return{grid:grid.slice(),score:score,moves:moves,best:best}}};
})();
