(function(){
"use strict";
var KEY="life2048_agent";
function todayUTC(){return new Date().toISOString().slice(0,10)}
function load(){try{return JSON.parse(localStorage.getItem(KEY)||"null")}catch(e){return null}}
function store(a){localStorage.setItem(KEY,JSON.stringify(a))}
function missionFor(dateStr,wallet){
 var seed=0,s=dateStr+(wallet||"guest");
 for(var i=0;i<s.length;i++)seed=(seed*31+s.charCodeAt(i))>>>0;
 var targets=[256,512,512,1024,1024,2048];
 return{target:targets[seed%targets.length],points:20,date:dateStr};
}
function levelOf(points){return Math.floor(Math.sqrt(points/40))+1}
function levelProgress(points){var l=levelOf(points);var cur=40*(l-1)*(l-1),next=40*l*l;
 return{pct:Math.min(100,Math.round((points-cur)/(next-cur)*100)),next:l+1}}
function toast(msg){var t=document.getElementById("toast");if(!t)return;
 t.textContent=msg;t.classList.add("show");clearTimeout(t._h);
 t._h=setTimeout(function(){t.classList.remove("show")},2600)}
function shortWallet(w){return w?w.slice(0,6)+"…"+w.slice(-4):""}
function renderAgent(){
 var a=load();
 document.querySelectorAll("[data-agent-name]").forEach(function(el){el.textContent=a?a.name:"Guest agent"});
 document.querySelectorAll("[data-agent-wallet]").forEach(function(el){el.textContent=a?shortWallet(a.wallet):"Login to save runs"});
 document.querySelectorAll("[data-agent-level]").forEach(function(el){el.textContent=a?"LVL "+levelOf(a.points):"LVL 1"});
 document.querySelectorAll("[data-agent-streak]").forEach(function(el){el.textContent=a?a.streak:0});
 document.querySelectorAll("[data-agent-points]").forEach(function(el){el.textContent=a?a.points.toLocaleString("en-US"):"0"});
 var lp=a?levelProgress(a.points):{pct:0,next:2};
 document.querySelectorAll("[data-level-bar]").forEach(function(el){el.style.width=lp.pct+"%"});
 document.querySelectorAll("[data-level-note]").forEach(function(el){el.textContent=lp.pct+"% TO LVL "+lp.next});
 var m=missionFor(todayUTC(),a?a.wallet:"");
 var bestToday=a&&a.missionDate===m.date?a.missionBest:0;
 var pct=Math.min(100,Math.round(bestToday/m.target*100));
 document.querySelectorAll("[data-mission-title]").forEach(function(el){el.textContent="Reach "+m.target+" today"});
 document.querySelectorAll("[data-mission-bar]").forEach(function(el){el.style.width=pct+"%"});
 document.querySelectorAll("[data-mission-note]").forEach(function(el){
  el.textContent=(a&&a.missionClaimed===m.date)?"Claimed +20 PTS":pct+"% · "+bestToday+" / "+m.target});
 var claim=document.getElementById("claimMission");
 if(claim){var ready=a&&bestToday>=m.target&&a.missionClaimed!==m.date;
  claim.disabled=!ready;
  claim.textContent=!a?"Login first":(a.missionClaimed===m.date?"Claimed":(ready?"Claim +20 PTS":"Reach "+m.target+" first"));}
 var rankScore=document.getElementById("rankScore");
 if(rankScore)rankScore.textContent=(a?a.points:0).toLocaleString("en-US")+" PTS";
 var rankName=document.getElementById("rankName");if(rankName)rankName.textContent=a?a.name:"Guest agent";
 var bestTile=+(localStorage.getItem("life2048_besttile")||0);
 document.querySelectorAll("[data-best-tile]").forEach(function(el){el.textContent=bestTile||"-"});
 document.querySelectorAll("[data-rank-title]").forEach(function(el){el.textContent=rankTitle(bestTile)});
}
function rankTitle(tile){
 if(tile>=2048)return"King Tile";
 if(tile>=1024)return"Crown Chaser";
 if(tile>=512)return"Merge Master";
 if(tile>=256)return"Slide Runner";
 if(tile>=128)return"Tile Climber";
 if(tile>=64)return"Board Walker";
 return"Fresh Spawn";
}
function onGame(score,bestTile,moves){
 var prevBest=+(localStorage.getItem("life2048_besttile")||0);
 if(bestTile>prevBest)localStorage.setItem("life2048_besttile",bestTile);
 var a=load();if(!a){renderAgent();return}
 var m=missionFor(todayUTC(),a.wallet);
 if(a.missionDate!==m.date){a.missionDate=m.date;a.missionBest=0}
 if(bestTile>a.missionBest)a.missionBest=bestTile;
 a.bestScore=Math.max(a.bestScore||0,score);
 a.bestTile=Math.max(a.bestTile||0,bestTile);
 a.moves=(a.moves||0)+1;
 var gained=Math.floor(score/500);
 if(gained>(a.runPoints||0)){a.points+=gained-(a.runPoints||0);a.runPoints=gained}
 if(score===0)a.runPoints=0;
 store(a);renderAgent();
}
var form=document.getElementById("agentForm");
if(form)form.addEventListener("submit",function(e){
 e.preventDefault();
 var name=document.getElementById("agentName").value.trim().slice(0,24);
 var wallet=document.getElementById("agentWallet").value.trim();
 var out=document.getElementById("loginVerdict");
 function fail(msg){out.className="verdict show bad";out.textContent=msg}
 if(name.length<2)return fail("Agent name needs 2+ characters.");
 if(!/^0x[0-9a-fA-F]{40}$/.test(wallet))return fail("Wallet must read 0x plus 40 hex characters. No seed phrase, ever.");
 var prev=load(),today=todayUTC();
 var streak=1;
 if(prev&&prev.wallet.toLowerCase()===wallet.toLowerCase()){
  var y=new Date(Date.now()-864e5).toISOString().slice(0,10);
  streak=prev.lastDay===today?prev.streak:(prev.lastDay===y?prev.streak+1:1);
 }
 var a=prev&&prev.wallet.toLowerCase()===wallet.toLowerCase()?prev:{points:0,bestScore:0,bestTile:0,moves:0,runPoints:0};
 a.name=name;a.wallet=wallet;a.streak=streak;a.lastDay=today;
 store(a);renderAgent();
 out.className="verdict show";out.textContent="Agent "+name+" logged in on this device. Checking Robinhood Chain wallet…";
 checkWallet(wallet,out,name);
 toast("Welcome, "+name);
});
function rpc(method,params){
 return fetch("https://rpc.mainnet.chain.robinhood.com",{method:"POST",headers:{"Content-Type":"application/json"},
 body:JSON.stringify({jsonrpc:"2.0",id:1,method:method,params:params})}).then(function(r){return r.json()});
}
function checkWallet(wallet,out,name){
 Promise.all([rpc("eth_getBalance",[wallet,"latest"]),rpc("eth_getTransactionCount",[wallet,"latest"])])
 .then(function(res){
  var wei=BigInt(res[0].result||"0x0"),nonce=parseInt(res[1].result||"0x0",16);
  var eth=Number(wei)/1e18;
  out.textContent="Agent "+name+" logged in. Robinhood Chain balance "+eth.toFixed(6)+" ETH · "+nonce+" transactions sent. Profile saved on this device only.";
 }).catch(function(){
  out.textContent="Agent "+name+" logged in. Chain check unreachable right now, profile still saved on this device.";
 });
}
var claim=document.getElementById("claimMission");
if(claim)claim.addEventListener("click",function(){
 var a=load();if(!a)return;
 var m=missionFor(todayUTC(),a.wallet);
 if(a.missionClaimed===m.date||(a.missionBest||0)<m.target)return;
 a.missionClaimed=m.date;a.points+=20;store(a);renderAgent();toast("+20 PTS claimed");
});
document.querySelectorAll("[data-checker]").forEach(function(box){
 var input=box.querySelector("input"),btn=box.querySelector("button"),out=box.querySelector(".verdict");
 btn.addEventListener("click",function(){
  var v=input.value.trim();out.className="verdict show bad";
  if(!v){out.textContent="Paste an address first.";return}
  if(!/^0x[0-9a-fA-F]{40}$/.test(v)){out.textContent="Not a valid EVM address format.";return}
  out.textContent="Imitation warning: $2048 has not launched via Orynth yet, so no official contract exists. Address "+v.slice(0,6)+"…"+v.slice(-4)+" is not official. Do not buy.";
 });
});
var burger=document.getElementById("burger"),panel=document.getElementById("panel");
if(burger)burger.addEventListener("click",function(){panel.classList.toggle("open")});
var cd=document.getElementById("countdown");
if(cd){var tick=function(){var now=new Date();var end=Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()+1);
 var s=Math.max(0,Math.floor((end-now.getTime())/1000));
 var h=String(Math.floor(s/3600)).padStart(2,"0"),mi=String(Math.floor(s%3600/60)).padStart(2,"0"),se=String(s%60).padStart(2,"0");
 cd.textContent=h+":"+mi+":"+se+" UTC"};tick();setInterval(tick,1000)}
renderAgent();
window.LifeAgent={toast:toast,onGame:onGame,render:renderAgent,load:load};
})();
