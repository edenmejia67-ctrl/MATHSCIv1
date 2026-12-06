const socket = io();
const code = new URLSearchParams(location.search).get("code");
const statusEl = document.getElementById("phoneStatus");
const waiting = document.getElementById("waiting");
const controls = document.getElementById("controls");
let activeGame = null;
if (!code) statusEl.textContent = "Missing session code. Scan the booth QR again.";
else socket.on("connect", () => socket.emit("controller:join", {code}, result => {
  statusEl.textContent = result.ok ? "CONNECTED · PLAYER 1" : result.message;
  if (!result.ok) waiting.innerHTML = `<h2>CONNECTION FAILED</h2><p>${result.message}</p>`;
}));
function send(action, pressed=true) { socket.emit("controller:input", {action, pressed}); }
function button(label, action, cls="") {
  const b=document.createElement("button"); b.textContent=label; if(cls)b.className=cls;
  const down=e=>{e.preventDefault();b.classList.add("pressed");send(action,true)};
  const up=e=>{e.preventDefault();b.classList.remove("pressed");send(action,false)};
  b.addEventListener("pointerdown",down); ["pointerup","pointercancel","pointerleave"].forEach(ev=>b.addEventListener(ev,up));
  controls.appendChild(b);
}
function render(game) {
  activeGame=game; controls.innerHTML="";
  if (!game) { controls.classList.add("hidden"); waiting.classList.remove("hidden"); waiting.innerHTML="<h2>CONNECTED</h2><p>Waiting for the facilitator to start your game.</p>"; return; }
  waiting.classList.add("hidden"); controls.classList.remove("hidden");
  const add=(label,action,cls)=>button(label,action,cls);
  if (game==="catcher" || game==="elements") {
    add("◀","left"); add(game==="elements"?"🔥 SHOOT":"●",game==="elements"?"shoot":"drop","action"); add("▶","right");
  } else if (game==="whack") {
    ["1","2","3","4"].forEach((n,i)=>add(n,"tap"+n,["red","blue","green","yellow"][i]));
  } else if (game==="dino") {
    add("⬆ JUMP","jump","green"); add("⬇ SLIDE","slide","yellow");
  } else if (game==="dont") {
    add("RED","red","red"); add("BLUE","blue","blue"); add("GREEN","green","green"); add("YELLOW","yellow","yellow");
  } else if (game==="reaction") {
    add("TAP!","tap","action");
  }
}
socket.on("game:state", ({game,active}) => render(active ? game : null));
