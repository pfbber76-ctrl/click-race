const path=require("path"), express=require("express"), http=require("http"), {Server}=require("socket.io"), QRCode=require("qrcode");
const app=express(), server=http.createServer(app), io=new Server(server), PORT=process.env.PORT||3000;
app.use(express.static(path.join(__dirname,"public")));
app.get("/qr",async(req,res)=>{try{res.type("png").send(await QRCode.toBuffer(String(req.query.text||""),{width:360,margin:1}))}catch(e){res.status(500).send("QR error")}});
const rooms=new Map(), colors=["#ff595e","#ff924c","#ffca3a","#8ac926","#52b788","#1982c4","#4267ac","#6a4c93","#b56576","#00a6a6","#f72585","#7209b7","#4361ee","#2a9d8f","#e76f51"];
const clean=s=>String(s||"").trim().replace(/[<>]/g,"").slice(0,12)||"참가자";
function code(){let c;do c=Math.random().toString(36).slice(2,7).toUpperCase();while(rooms.has(c));return c}
function pub(r){return{code:r.code,status:r.status,countdown:r.countdown,winner:r.winner,players:[...r.players.values()].map(p=>({id:p.id,name:p.name,color:p.color,progress:p.progress,rank:p.rank,finished:p.finished}))}}
function emit(r){io.to(r.code).emit("room:update",pub(r))}
function start(r){r.status="countdown";r.countdown=3;r.winner=null;r.nextRank=1;r.players.forEach(p=>{p.progress=0;p.rank=null;p.finished=false;p.last=0});emit(r);let n=3;let t=setInterval(()=>{n--;r.countdown=n;if(n<=0){clearInterval(t);r.status="running";r.countdown=0;r.started=Date.now()}emit(r)},1000)}
io.on("connection",s=>{
s.on("room:create",({name})=>{let c=code(),r={code:c,host:s.id,status:"lobby",countdown:0,winner:null,nextRank:1,players:new Map};rooms.set(c,r);r.players.set(s.id,{id:s.id,name:clean(name),color:colors[0],progress:0,rank:null,finished:false,last:0});s.join(c);s.data.room=c;s.data.host=true;s.emit("room:created",{code:c,host:true});emit(r)});
s.on("room:join",({code,name})=>{let r=rooms.get(String(code||"").trim().toUpperCase());if(!r)return s.emit("room:error","존재하지 않는 게임방입니다.");if(r.players.size>=15)return s.emit("room:error","참가 인원이 15명으로 가득 찼습니다.");if(r.status!=="lobby")return s.emit("room:error","이미 게임이 시작된 방입니다.");let i=r.players.size;r.players.set(s.id,{id:s.id,name:clean(name),color:colors[i],progress:0,rank:null,finished:false,last:0});s.join(r.code);s.data.room=r.code;s.data.host=false;s.emit("room:joined",{code:r.code,host:false});emit(r)});
s.on("game:start",()=>{let r=rooms.get(s.data.room);if(r&&r.host===s.id&&r.status==="lobby")start(r)});
s.on("player:click",()=>{let r=rooms.get(s.data.room),p=r?.players.get(s.id);if(!r||r.status!=="running"||!p||p.finished)return;let now=Date.now();if(now-p.last<55)return;p.last=now;p.progress=Math.min(100,p.progress+.75+Math.random()*.35);if(p.progress>=100){p.progress=100;p.finished=true;p.rank=r.nextRank++;if(p.rank===1)r.winner=p.name}if([...r.players.values()].every(x=>x.finished))r.status="finished";emit(r)});
s.on("game:reset",()=>{let r=rooms.get(s.data.room);if(!r||r.host!==s.id)return;r.status="lobby";r.winner=null;r.nextRank=1;r.players.forEach(p=>{p.progress=0;p.rank=null;p.finished=false});emit(r)});
s.on("disconnect",()=>{let r=rooms.get(s.data.room);if(!r)return;r.players.delete(s.id);if(r.host===s.id){let n=r.players.values().next().value;if(n){r.host=n.id;io.to(n.id).emit("room:promoted")}else{rooms.delete(r.code);return}}if(r.players.size)emit(r);else rooms.delete(r.code)})
});
server.listen(PORT,"0.0.0.0",()=>console.log(`Click Race 15: http://localhost:${PORT}`));