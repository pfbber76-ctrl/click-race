const socket=io(),$=id=>document.getElementById(id);let me=null,host=false,state=null;
$("create").onclick=()=>{let n=$("name").value.trim();if(n)socket.emit("room:create",{name:n});else alert("닉네임을 입력해주세요.")};
$("join").onclick=()=>{let n=$("name").value.trim(),c=$("code").value.trim().toUpperCase();if(!n||!c)return alert("닉네임과 방 코드를 입력해주세요.");socket.emit("room:join",{name:n,code:c})};
socket.on("connect",()=>me=socket.id);
socket.on("room:error",m=>alert(m));
socket.on("room:created",x=>enter(x.code,x.host));socket.on("room:joined",x=>enter(x.code,x.host));socket.on("room:promoted",()=>{host=true;controls()});
function enter(c,h){
  host=h;$("home").classList.add("hidden");$("game").classList.remove("hidden");$("roomCode").textContent=c;
  const url=location.origin+"/?room="+c;
  $("share").classList.remove("hidden");$("joinUrl").textContent=url;
  $("copyLink").onclick=async()=>{try{await navigator.clipboard.writeText(url);alert("참가 링크를 복사했습니다.")}catch(e){alert(url)}};
  $("qrbox").classList.remove("hidden");$("qr").src="/qr?text="+encodeURIComponent(url);
  controls()
}
socket.on("room:update",s=>{state=s;$("count").textContent=s.players.length+" / 15";render(s);controls();let p=s.players.find(x=>x.id===me);if(p)$("status").textContent=s.status==="running"?(p.finished?p.rank+"위!":Math.round(p.progress)+"%"):(s.status==="countdown"?"잠시 후 시작!":"준비!");$("cd").classList.toggle("hidden",s.status!=="countdown");if(s.status==="countdown")$("cd").textContent=s.countdown;});
function render(s){$("race").innerHTML=[...s.players].sort((a,b)=>(a.rank||999)-(b.rank||999)).map(p=>`<div class="track"><div class="th"><span>● ${esc(p.name)}</span><span>${p.finished?p.rank+"위":Math.round(p.progress)+"%"}</span></div><div class="bar"><div class="runner" style="background:${p.color};left:calc(${p.progress}% - 30px)">🏃</div><div class="finish"></div></div></div>`).join("");if(s.status==="finished"){$("result").classList.remove("hidden");$("result").innerHTML="<h2>🏆 최종 결과</h2>"+[...s.players].sort((a,b)=>a.rank-b.rank).map(p=>`<div class=rank><span>${p.rank}위 ${esc(p.name)}</span><b>${p.rank<=3?["🥇","🥈","🥉"][p.rank-1]:""}</b></div>`).join("")}else $("result").classList.add("hidden")}
function controls(){let st=state?.status||"lobby";$("start").classList.toggle("hidden",!host||st!=="lobby");$("reset").classList.toggle("hidden",!host||st!=="finished");$("controls").classList.toggle("hidden",st==="finished")}
$("tap").addEventListener("pointerdown",e=>{e.preventDefault();socket.emit("player:click")});$("start").onclick=()=>socket.emit("game:start");$("reset").onclick=()=>socket.emit("game:reset");
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]))}
let q=new URLSearchParams(location.search);if(q.get("room"))$("code").value=q.get("room").toUpperCase();