const socket=io();
const $=id=>document.getElementById(id);
const canvas=$("game"),ctx=canvas.getContext("2d");
let code=null,connected=false,game=null,running=false,score=0,timeLeft=60,last=0,raf=0,entities=[],player={x:450,y:420,v:0,jump:0,slide:0},target=null,expected=null,whackOptions=[],dontForbidden=null,roundStart=0,canReact=false,pressedEarly=false;
const names={catcher:"Number Catcher",whack:"Math Whack",elements:"Element Shooter",dino:"Dino Discovery",dont:"Don't Press It!",reaction:"Reaction Trap"};
const cats={catcher:"MATHEMATICS",whack:"MATHEMATICS",elements:"SCIENCE · CHEMISTRY",dino:"SCIENCE · BIOLOGY",dont:"TRICKY · ATTENTION",reaction:"TRICKY · REFLEX"};
const hints={catcher:"Move left/right to catch only multiples of the target number.",whack:"Tap the phone button matching the correct answer.",elements:"Move and shoot the requested element symbol.",dino:"Jump or slide to avoid obstacles and collect science items.",dont:"Follow the instruction. Some instructions are traps!",reaction:"Wait for GO, then tap. Early taps lose points."};
function say(t){$("gameMessage").textContent=t}
function drawText(text,x,y,size=30,color="#fff"){ctx.fillStyle=color;ctx.font=`bold ${size}px Arial`;ctx.textAlign="center";ctx.fillText(text,x,y)}
function background(){ctx.fillStyle="#080f20";ctx.fillRect(0,0,900,500);ctx.strokeStyle="#172b4c";for(let x=0;x<900;x+=45){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,500);ctx.stroke()}for(let y=0;y<500;y+=45){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(900,y);ctx.stroke()}}
function hud(){ $("score").textContent=score; $("timer").textContent=Math.max(0,Math.ceil(timeLeft)); }
function start(){
 if(!code||!connected)return;
 game=$("gameSelect").value;running=true;score=0;timeLeft=60;last=performance.now();entities=[];player={x:450,y:420,v:0,jump:0,slide:0};target=null;expected=null;pressedEarly=false;
 $("gameTitle").textContent=names[game];$("category").textContent=cats[game];$("hint").textContent=hints[game];$("startGame").disabled=true;$("endGame").disabled=false;
 say("GET READY!");socket.emit("host:game",{code,game,active:true});
 if(game==="reaction") nextReaction();
 cancelAnimationFrame(raf);loop(last);
}
function finish(msg="TIME UP!"){
 running=false;cancelAnimationFrame(raf);socket.emit("host:game",{code,game,active:false});say(`${msg} FINAL SCORE: ${score}`);$("startGame").disabled=!connected;$("endGame").disabled=false;
 draw();drawText("GAME OVER",450,220,48,"#ffd65a");drawText(`FINAL SCORE: ${score}`,450,280,30);
}
function spawn(){if(game==="catcher"){entities.push({x:40+Math.random()*820,y:-25,n:[3,4,5,6,7,8,9,10,12,15][Math.floor(Math.random()*10)]})}
if(game==="elements"){const symbols=["Na","O","H","C","Fe","Au","He","N"];entities.push({x:40+Math.random()*820,y:-25,s:symbols[Math.floor(Math.random()*symbols.length)]})}
if(game==="dino"){entities.push({x:920,y:420,type:Math.random()<.7?"rock":"star"})}}
function input(a,down){
 if(!running||!down)return;
 if(game==="catcher"){if(a==="left")player.x=Math.max(35,player.x-65);if(a==="right")player.x=Math.min(865,player.x+65)}
 if(game==="elements"){if(a==="left")player.x=Math.max(35,player.x-55);if(a==="right")player.x=Math.min(865,player.x+55);if(a==="shoot")entities.push({x:player.x,y:player.y-25,bullet:true})}
 if(game==="whack"&&a.startsWith("tap")){const n=Number(a.slice(3));if(n===expected){score+=10;say("NICE! +10");}else{score=Math.max(0,score-5);say("NOT QUITE! -5")}newWhack()}
 if(game==="dino"){if(a==="jump"&&player.jump===0)player.jump=1;if(a==="slide")player.slide=25}
 if(game==="dont"){const correct=dontForbidden ? a!==dontForbidden : a===expected;if(correct){score+=10;say("GOOD! +10")}else{score=Math.max(0,score-5);say("TRICKED! -5")}newInstruction()}
 if(game==="reaction"&&a==="tap"){if(!canReact){score=Math.max(0,score-10);say("FALSE START! -10");pressedEarly=true}else{const ms=Math.round(performance.now()-roundStart);score+=Math.max(1,Math.round(100-ms/5));say(`${ms} ms reaction!`);canReact=false;setTimeout(nextReaction,900)}}
}
function newWhack(){const q=[[6,7,42],[8,4,32],[9,3,27],[5,6,30],[7,8,56],[8,8,64],[12,3,36]][Math.floor(Math.random()*7)];expected=q[2];whackOptions=[expected];while(whackOptions.length<4){const n=expected+([-12,-6,8,14,20][Math.floor(Math.random()*5)]);if(n>0&&!whackOptions.includes(n))whackOptions.push(n)}whackOptions.sort(()=>Math.random()-.5);$("hint").textContent=`Solve: ${q[0]} × ${q[1]} · Tap the matching answer`;draw()}
function newInstruction(){const colors=["red","blue","green","yellow"];const c=colors[Math.floor(Math.random()*4)];const trap=Math.random()<.25;dontForbidden=trap?c:null;expected=c;$("hint").textContent=trap?`DON'T PRESS ${c.toUpperCase()}!`:`PRESS ${c.toUpperCase()}!`;draw()}
function nextReaction(){canReact=false;pressedEarly=false;say("WAIT FOR GREEN…");$("hint").textContent="Do not tap until the signal turns green.";setTimeout(()=>{if(!running||game!=="reaction")return;canReact=true;roundStart=performance.now();say("GO! TAP NOW!");},1000+Math.random()*2500)}
function draw(){
 background();
 if(!game){drawText("ROLL THE DICE!",450,220,48,"#35e0a1");drawText("THEN CONNECT YOUR PHONE",450,275,24);return}
 if(game==="catcher"){drawText("CATCH MULTIPLES OF 3",450,55,27,"#ffd65a");ctx.fillStyle="#35e0a1";ctx.fillRect(player.x-48,435,96,22);entities.forEach(e=>{drawText(e.n,e.x,e.y,27,e.n%3===0?"#35e0a1":"#ff6b6b")})}
 if(game==="whack"){drawText("MATH WHACK",450,70,40);drawText("TAP THE CORRECT ANSWER",450,120,22,"#ffd65a");whackOptions.forEach((n,i)=>{ctx.fillStyle=["#d64f45","#397ee0","#35b982","#e5b934"][i];ctx.beginPath();ctx.arc(170+i*185,290,65,0,Math.PI*2);ctx.fill();drawText(n,170+i*185,300,35,"#07131a")})}
 if(game==="elements"){drawText("TARGET: Na (SODIUM)",450,55,30,"#ffd65a");ctx.fillStyle="#35e0a1";ctx.fillRect(player.x-25,420,50,40);entities.forEach(e=>{if(e.bullet){ctx.fillStyle="#ffd65a";ctx.fillRect(e.x-4,e.y,8,18)}else drawText(e.s,e.x,e.y,26,"#7dd3fc")})}
 if(game==="dino"){ctx.fillStyle="#35e0a1";ctx.fillRect(100,player.y-(player.jump?player.jump*5:0),50,player.slide?20:55);ctx.fillStyle="#e5b934";ctx.fillRect(0,475,900,5);entities.forEach(e=>drawText(e.type==="rock"?"🪨":"⭐",e.x,e.y,30));drawText("JUMP OVER ROCKS · COLLECT STARS",450,55,23,"#ffd65a")}
 if(game==="dont"){drawText("FOLLOW THE INSTRUCTION!",450,100,34);["red","blue","green","yellow"].forEach((c,i)=>{ctx.fillStyle=c==="red"?"#d64f45":c==="blue"?"#397ee0":c==="green"?"#35b982":"#e5b934";ctx.fillRect(85+i*190,220,140,100);drawText(c.toUpperCase(),155+i*190,280,20,"#07131a")})}
 if(game==="reaction"){ctx.fillStyle=canReact?"#35e0a1":"#d64f45";ctx.beginPath();ctx.arc(450,250,95,0,Math.PI*2);ctx.fill();drawText(canReact?"GO!":"WAIT",450,265,42,"#07131a")}
 hud();
}
function loop(now){if(!running)return;const dt=Math.min(.05,(now-last)/1000);last=now;timeLeft-=dt;
 if(game==="catcher"||game==="elements"||game==="dino"){if(Math.random()<dt*1.8)spawn();entities.forEach(e=>e.y+= (game==="dino"?0:110)*dt);entities=entities.filter(e=>e.y<510);
 if(game==="catcher"){entities=entities.filter(e=>{if(e.y>410&&Math.abs(e.x-player.x)<55){if(e.n%3===0)score+=5;else score=Math.max(0,score-3);return false}return true})}
 if(game==="elements"){entities=entities.filter(e=>{if(e.bullet){const hit=entities.find(t=>!t.bullet&&Math.abs(t.x-e.x)<25&&Math.abs(t.y-e.y)<30);if(hit){score+=hit.s==="Na"?10:0;entities=entities.filter(t=>t!==hit);return false}}return e.y<490})}
 if(game==="dino"){entities.forEach(e=>e.x-=230*dt);entities=entities.filter(e=>{if(e.x<145&&e.x>85&&e.type==="rock"&&!player.jump){score=Math.max(0,score-5);say("OOPS! A ROCK!")}if(e.x<145&&e.type==="star"){score+=5;return false}return e.x>-30});player.jump=Math.max(0,player.jump-dt*2);player.slide=Math.max(0,player.slide-dt*30)}
 }
 if(game==="whack"&&!expected)newWhack();if(game==="dont"&&!expected)newInstruction();
 if(timeLeft<=0){timeLeft=0;hud();finish();return}
 draw();raf=requestAnimationFrame(loop)}
socket.on("game:input",({action,pressed})=>input(action,pressed));
$("newSession").onclick=()=>socket.emit("host:create",{},data=>{code=data.code;$("sessionCode").textContent=code;$("qr").src=data.qr;$("qr").style.display="block";$("urlText").textContent=data.controllerUrl;$("connection").textContent=`HOST: ${data.ip}:${data.port}`;$("controllerStatus").textContent="Scan the QR code with the player's phone.";$("startGame").disabled=true});
socket.on("controller:status",s=>{connected=s.connected;$("controllerStatus").textContent=connected?"PHONE CONNECTED ✓":"Waiting for controller…";$("startGame").disabled=!connected||running});
socket.on("connect",()=>{if(code)socket.emit("host:rejoin",{code},r=>{if(r.ok){connected=r.connected;$("controllerStatus").textContent=connected?"PHONE CONNECTED ✓":"Waiting for controller…";$("startGame").disabled=!connected||running}else{connected=false;$("controllerStatus").textContent="Session lost. Generate a new QR.";$("startGame").disabled=true}})});
$("startGame").onclick=start;
$("endGame").onclick=()=>{if(code)socket.emit("host:reset",{code});running=false;cancelAnimationFrame(raf);game=null;$("gameTitle").textContent="Roll the dice!";$("category").textContent="READY TO PLAY";$("hint").textContent="Select the game matching the dice.";say("Ready for the next player.");$("startGame").disabled=!connected;$("endGame").disabled=true;draw()};
$("gameSelect").onchange=()=>{if(!running){game=$("gameSelect").value;$("gameTitle").textContent=names[game];$("category").textContent=cats[game];$("hint").textContent=hints[game];draw();game=null}};
draw();
