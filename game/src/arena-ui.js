function renderArenaLiveDuel() {
  const {log,index} = match;
  const tracks = log.legs.map((leg,i) => `<b class="label">Leg ${i+1}</b>`+
    leg.steps.map((step,j) => {
      const n = i*30+j;
      return `<i title="Order ${j+1}" class="dot ${n<=index ? step.winner || "none" : ""} ${n===index?"now":""}"></i>`;
    }).join("")).join("");
  const step = currentStep();
  const name = step.winner && seatName(step.winner);
  const outcome = index === 59 ? (log.winner ? escapeHtml(log.winner)+" wins the duel" : "Duel drawn")+
    " &nbsp; · &nbsp; "+Object.values(log.totals).join(" — ") :
    !name ? "No valid bid · Order unclaimed" :
    `<b class="${step.winner==="A"?"cyan":"gold"}">${escapeHtml(name)} wins ${step.bids.A===step.bids.B?"the tie":"the order"}</b>
    <span>${step.bids[step.winner]} − ${step.cost} = <b class="green">+${step.profit} pts</b></span>`;
  $("live").innerHTML = stage()+`<div class="outcome">${outcome}</div>
    <div class="card"><div class="tracks">${tracks}</div>
    <div class="spread playback"><div class="row">
    <button onclick="restart()">↺ Restart</button>${stepButtons()}
    <button class="primary" onclick="togglePlay()">${timer?"Ⅱ Pause":"▶ Play"}</button>
    <select aria-label="Speed" onchange="setSpeed(this.value)">${options([.5,1,2,4,8],speed,"×")}</select></div>
    <b class="mono">Step ${index+1} / 60</b><span class="label">Tie -> Seat A</span></div></div>`;
}
function renderReplayStep() {
  $("review").innerHTML = stage()+`<div class="card explain"><small>Order breakdown &nbsp; / &nbsp; Tie -> Seat A</small>${escapeHtml(explainOrderOutcome(currentStep()))}</div>`;
  $("position").textContent = "Step "+(match.index+1)+" / 60";
  $("scrub").value = match.index+1;
}
function renderLeaderboardTable() {
  const strategy = {
    Sprint:"Low bids for volume", Marge:"Near-ceiling bids for margin",
    Taktik:"Adapts bids to remaining capacity", "Zufall-fix":"Seeded random margins",
    Sniper:"Saves capacity for late bids", Guardian:"Targets high profit per unit"
  };
  const rows = roundRobinLeaderboard(roster,seeds);
  $("Leaderboard").innerHTML = `<div class="spread"><div><h1>Leaderboard</h1>
    <p>Round robin · ${rows.length*(rows.length-1)/2*seeds.length} duels · ${seeds.length} seeds · Both seats per duel</p></div>
    <button class="primary" onclick="renderLeaderboardTable()">↻ Recompute</button></div>
    <div class="card league">${table(["Rank","Bot","W","D","L","League pts","Avg score"],rows.map((r,i) =>
      [String(i+1).padStart(2,"0"),`<div class="row">${avatar(r.name,i%2?"gold":"cyan")}<div>${r.name}
        <div class="strategy">${strategy[r.name] || ""}</div></div></div>`,r.w,r.d,r.l,r.points,r.average.toFixed(1)]))}</div>
    <p>Win +3 &nbsp; · &nbsp; Draw +1 &nbsp; · &nbsp; Loss +0 &nbsp; · &nbsp; Average duel score breaks league ties.</p>`;
}
function renderVersionComparison() {
  const {rows,total,changes} = compareBotVersions(xBot,yBot,opponents,seeds);
  const record = r => [r.w,r.d,r.l].join(" / ");
  const sign = n => (n>0?"+":"")+n;
  const metrics = [["Average score Δ",sign(total.delta.toFixed(1))],["Wins Δ",sign(total.y.w-total.x.w)],["Changed orders",changes.length]];
  $("Compare").innerHTML = `<div class="spread"><div><h1>Version comparison</h1>
    <p>3 opponents · ${seeds.length} shared seeds · Y minus X · Averages per duel (both legs)</p></div>
    <div class="row">${selector("X",xBot,versions)}${selector("Y",yBot,versions)}</div></div>
    <div class="columns">${metrics.map(([label,value],i)=>`<div class="card"><small>${label}</small><b class="${i===2?"gold":"cyan"}">${value}</b></div>`).join("")}</div>
    <div class="card compact">${table(["Opponent","X · W / D / L","Y · W / D / L","X avg","Y avg","Avg Δ"],
    [...rows,total].map(r=>[r.opponent,record(r.x),record(r.y),r.x.average.toFixed(1),r.y.average.toFixed(1),sign(r.delta.toFixed(1))]),true)}</div>
    <h2>Changed orders</h2><div id="changes" class="card compact"></div>`;
  function showChanges(start) {
    const page = changes.slice(start,start+3);
    const remaining = changes.length-start-page.length;
    $("changes").innerHTML = table(["Seed","Opponent","Leg","Order","X · "+xBot,"Y · "+yBot],
      page.map(c=>[c.seed,c.opponent,c.leg,"#"+c.order,c.x,c.y]))+
      `<div class="spread changes-footer"><span>${remaining ? "+"+remaining+" more changed orders" :
        changes.length ? "All changes shown" : "No changed orders"}</span>
        <div class="row"><button id="prevChanges" ${start===0?"disabled":""}>‹ Previous</button>
        <button id="nextChanges" ${remaining?"":"disabled"}>Next ›</button></div></div>`;
    $("prevChanges").onclick = () => showChanges(start-3);
    $("nextChanges").onclick = () => showChanges(start+3);
  }
  showChanges(0);
}
function renderDeveloperPage() {
  const fields = [
    ["order","index (1–30), size (1–5), ceiling (8–28)"],["cost","3 points per unit"],["capacityLeft","Units available, initially 24 per leg"],
    ["ordersLeft","Orders after this one in the leg"],["myScore","Profit so far this leg"],["seat","A or B. A wins ties."],
    ["seed","Duel seed string"],["history","Revealed steps in this leg"]
  ];
  $("Developer").innerHTML = `<div class="split"><div class="card"><h2>Bot interface</h2>
    <p>Submit a hidden integer above cost and within the ceiling, or return null. The lowest valid bid wins and spends capacity. Both bots play the same 30 orders again with seats swapped. Highest combined profit wins. Equal totals draw.</p>
    <pre><code>function bid(state) {
  return botInterfaceBidOrPass(state, 4)
}</code></pre>
    ${table(["State field","Meaning"],fields)}</div>
    <div style="display:grid;gap:15px"><div class="card"><h2>Build your own bot</h2>
    <p>Aggression cuts the margin by up to 100%. Reserved units unlock for the last ten orders.</p>
    ${[["Margin",25,8],["Aggression %",100,30],["Reserve capacity",24,6]].map(([label,max,value],i)=>
    `<label class="row">${label}<input type="range" id="param${i}" max="${max}" min="${i?0:1}" value="${value}" oninput="this.nextElementSibling.value=this.value"><output>${value}</output></label>`).join("")}
    <button class="primary" onclick="registerBot()">Register Custom in Arena</button></div>
    <div class="card"><h2>Duel log JSON</h2><textarea id="json" aria-label="Duel log JSON" placeholder="Paste a full exported log here"></textarea>
    <div class="row"><button onclick="downloadLog()">Export JSON ↓</button><button onclick="importLog()">Import & open Replay</button></div>
    <p id="message" role="status"></p></div></div></div>`;
  $("json").value = exportDuelLogJson(match.log);
}

const $ = id => document.getElementById(id);
const escapeHtml = value => String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const roster = Object.keys(referenceBots);
const versions = ["Taktik v1","Taktik v2","Sprint","Sniper"];
const opponents = ["Marge","Guardian","Zufall-fix"];
const seeds = Array.from({length:7},(_,i)=>"arena-"+(42+i));
const screens = ["Arena","Replay","Leaderboard","Compare","Developer"];
const shot = new URLSearchParams(location.search).get("shot");
let xBot = versions[0], yBot = versions[1], timer = null, speed = 1, screenName;
const match = {log:runDuelBothSeats("Marge","Taktik",seeds[0]),index:shot==="arena"?37:shot==="replay"?38:0};

function table(head,rows,summary=false) {
  return "<table><thead><tr>"+head.map(h=>"<th>"+h+"</th>").join("")+"</tr></thead><tbody>"+
    rows.map((row,i)=>`<tr class="${summary && i===rows.length-1?"summary":""}">`+row.map(v=>"<td>"+v+"</td>").join("")+"</tr>").join("")+"</tbody></table>";
}
function options(list,selected,suffix="") {
  return list.map(v=>`<option value="${escapeHtml(v)}" ${v===selected?"selected":""}>${escapeHtml(v)}${suffix}</option>`).join("");
}
function selector(key,name,list) {
  const label = "AB".includes(key) ? "" : `<b class="${key==="X"?"cyan":"gold"}">${key}</b>`;
  return `<label class="row">${label}
    <select aria-label="${label ? "Version "+key : "Starting seat "+key}" id="bot${key}" onchange="chooseBot('${key}')">${options(list,name)}</select></label>`;
}
function chooseBot(key) {
  const compare = "XY".includes(key);
  const left = $(compare?"botX":"botA"), right = $(compare?"botY":"botB");
  if (left.value===right.value) {
    if ("AX".includes(key)) right.value = compare ? xBot : match.log.botA;
    else left.value = compare ? yBot : match.log.botB;
  }
  if (compare) {
    xBot = left.value; yBot = right.value;
    renderVersionComparison();
  } else if (screenName==="Arena") rebuild();
}
function currentStep() { return match.log.legs[Math.floor(match.index/30)].steps[match.index%30]; }
function seatName(seat) { return match.log.legs[Math.floor(match.index/30)]["seat"+seat]; }
function avatar(name,tone) {
  const model = roster.indexOf(name);
  const color = tone==="cyan"?"#48e6ff":"#ffb848";
  const id = "paint"+tone+model;
  const angular = model%2===0;
  return `<svg viewBox="0 0 160 134" aria-hidden="true">
    <defs><linearGradient id="${id}" x2="0.3" y2="1"><stop stop-color="white"/><stop offset=".28" stop-color="${color}"/><stop offset="1" stop-color="${tone==="cyan"?"#08739e":"#b44e09"}"/></linearGradient></defs>
    <g stroke="#051023" stroke-width="4" stroke-linejoin="round" fill="url(#${id})">
    <path d="M13 132L19 111L53 99H113L141 113L147 132" />
    <path fill="#263850" d="M40 107L56 133H105L119 106L97 95H59Z"/>
    <path d="M56 86H108V109L83 120L56 110Z"/>
    ${angular?'<path d="M32 53L10 10L53 35L110 34L139 12L126 59Z"/>':'<path d="M49 38L35 9"/><circle cx="35" cy="9" r="7"/>'}
    <path d="M23 50Q26 22 54 21H105Q125 21 134 46L142 76L125 99L75 106L34 94L23 77Z"/>
    <path fill="#0b1627" d="M52 51L129 45Q140 46 143 68L130 86L69 91Q51 88 47 71Z"/>
    <path fill="#1e354f" d="M14 57L29 46L43 55V82L30 91L14 82Z"/>
    <path stroke="${color}" d="M22 61V78M30 58V81M65 124H97"/>
    </g>
    <g fill="${color}" style="filter:drop-shadow(0 0 4px ${color})">
    ${angular?'<path d="M60 58L91 68L87 77L65 73ZM112 66L132 54L129 70L114 74Z"/>':'<rect x="69" y="59" width="13" height="21" rx="6"/><rect x="113" y="56" width="12" height="20" rx="6"/>'}
    </g><path fill="white" opacity=".7" d="M40 39L53 27H96L58 32Z"/></svg>`;
}
function panel(seat) {
  const t = currentStep(), name = seatName(seat), a = seat==="A";
  const leg2 = match.index >= 30 ? t.scores[seat] : 0;
  const leg1 = t.totals[name] - leg2;
  return `<article class="${a?"":"right"} ${t.winner===seat?"win":""}">
    <div class="face">${avatar(name,a?"cyan":"gold")}<div><small>Seat ${seat} ${t.winner===seat?" · ★ Won":""}</small>
    <h2>${escapeHtml(name)}</h2><p>Leg score &nbsp; ${t.scores[seat]}</p></div></div>
    <div class="stats"><div><small>Sealed bid</small><b>${t.bids[seat]??"Pass"}</b></div>
    <div><small>Total score</small><b>${t.totals[name]}</b>
      <div class="breakdown">Leg 1: ${leg1} + Leg 2: ${leg2}</div></div></div>
    <div class="spread capacity"><small>Capacity</small>${t.capacity[seat]} / 24</div>
    <div class="meter">${Array.from({length:24},(_,i)=>`<i class="${i<t.capacity[seat]?"filled":""}"></i>`).join("")}</div></article>`;
}
function stage() {
  const {order,cost} = currentStep();
  return `<div class="stage">${panel("A")}<div class="card order"><small>Leg ${match.index<30?1:2} of 2</small>
    <h2>Order ${String(order.index).padStart(2,"0")}<span style="color:#93a5c0">/30</span></h2>
    <svg viewBox="0 0 90 86" aria-hidden="true"><g stroke="#cbdcff" stroke-width="2.5" stroke-linejoin="round">
    <path fill="#425886" d="M6 22L45 3L84 22V64L45 83L6 64Z"/><path fill="#728fc1" d="M6 22L45 3L84 22L45 42Z"/>
    <path fill="#243c67" d="M45 83V42L84 22V64Z"/><path d="M24 12L63 32V48L71 44V28L32 9Z" fill="#cbdcff"/><path d="M14 55L26 61"/></g></svg>
    <div class="spread">Size <b>${order.size} units</b></div><div class="spread">Ceiling <b>${order.ceiling} pts</b></div>
    <div class="spread">Cost <b>3 × ${order.size} = ${cost}</b></div></div>${panel("B")}</div>`;
}
function stepButtons() {
  return '<button onclick="move(-1)" title="Step back">‹ Back</button><button onclick="move(1)" title="Step forward">Next ›</button>';
}
function showScreen(name) {
  stopPlay();
  screenName = name;
  for (const tab of screens) {
    $(tab).hidden = name!==tab;
    $(tab).innerHTML = "";
  }
  document.querySelector("nav").innerHTML = screens.map(tab=>
    `<button class="${tab===name?"active":""}" onclick="showScreen('${tab}')">${tab}</button>`).join("");
  if (name==="Developer") return renderDeveloperPage();
  if (name==="Leaderboard") return renderLeaderboardTable();
  if (name==="Compare") return renderVersionComparison();
  const {log} = match;
  const replay = name==="Replay";
  const names = Object.keys(botRegistry);
  const a = names.includes(log.botA)?log.botA:names[0];
  const b = names.includes(log.botB)&&log.botB!==a?log.botB:names.find(n=>n!==a);
  $(name).innerHTML = `<div class="card spread config">
    <div class="row"><span class="label">Duel</span>${selector("A",a,names)}<b class="label">vs</b>${selector("B",b,names)}<span class="swap">Seats swap in Leg 2</span></div>
    <div class="row"><label class="label" for="seed">Seed</label>
    <input id="seed" value="${escapeHtml(log.seed)}" onchange="if(screenName==='Arena') rebuild()" onkeydown="if(event.key==='Enter') {rebuild();this.blur()}">
    <button title="Random seed" aria-label="Random seed" onclick="randomSeed()">⚄</button></div>
    ${replay?'<button class="primary" onclick="rebuild()">Open replay</button>':
      `<div class="hash mono"><small>Log hash</small>${log.hash}</div>`}</div>`;
  $(name).insertAdjacentHTML("beforeend",replay?
    `<div class="card banner spread"><div><small>Replay seed</small><strong class="cyan">${escapeHtml(log.seed)}</strong></div>
    <div><small>Duel log hash</small><strong class="gold">${log.hash}</strong></div></div>
    <div class="row">${stepButtons()}<input type="range" id="scrub" aria-label="Replay step" min="1" max="60" oninput="move(this.value-1-match.index)">
    <b id="position" class="mono"></b></div><div id="review" style="display:contents"></div>`:
    `<div id="live" style="display:contents"></div><div class="strip spread"><div class="row">
    <b class="label">Developer</b><code>function bid(state) → integer | null</code></div>
    <div class="row"><button onclick="downloadLog()">↓ Export JSON</button><button onclick="openImport()">↑ Import JSON</button></div></div>`);
  refresh();
}
function refresh() {
  if (screenName==="Arena") renderArenaLiveDuel();
  if (screenName==="Replay") renderReplayStep();
}
function rebuild() {
  match.log = openReplayFromSeed($("seed").value,$("botA").value,$("botB").value);
  match.index = 0;
  if (screenName==="Arena") {
    stopPlay();
    document.querySelector(".hash").innerHTML = "<small>Log hash</small>"+match.log.hash;
    refresh();
  } else showScreen(screenName);
}
function randomSeed() {
  $("seed").value = "arena-"+Math.floor(Math.random()*1000000);
  if (screenName==="Arena") rebuild();
}
function stopPlay() { clearInterval(timer); timer = null; }
function restart() { stopPlay(); match.index = 0; refresh(); }
function move(delta,automatic=false) {
  match.index = Math.max(0,Math.min(59,match.index+delta));
  if (!automatic || match.index===59) stopPlay();
  refresh();
}
function togglePlay() {
  if (timer) stopPlay();
  else {
    if (match.index===59) match.index=0;
    timer = setInterval(()=>move(1,true),1300/speed);
  }
  refresh();
}
function setSpeed(value) {
  speed = Number(value);
  if (timer) { stopPlay(); togglePlay(); }
}
function registerBot() {
  const [margin,aggression,reserve] = [0,1,2].map(i=>Number($("param"+i).value));
  botRegistry.Custom = Object.assign(s =>
    s.ordersLeft>=10 && s.capacityLeft-s.order.size<reserve ? null :
      botInterfaceBidOrPass(s,Math.max(1,margin*(1-aggression/100))),{botName:"Custom"});
  match.log = runDuelBothSeats("Custom","Taktik",match.log.seed);
  match.index=0;
  showScreen("Arena");
}
function downloadLog() {
  const json = exportDuelLogJson(match.log);
  if ($("json")) $("json").value = json;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([json],{type:"application/json"}));
  link.download = "duel-"+match.log.hash+".json";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
function openImport() {
  showScreen("Developer");
  $("json").focus();
  $("json").select();
}
function importLog() {
  const result = importDuelLogJson($("json").value);
  if (typeof result==="string") { $("message").textContent=result; return; }
  match.log=result;
  match.index=0;
  showScreen("Replay");
}
document.addEventListener("keydown",event=>{
  if (!["Arena","Replay"].includes(screenName) || event.target.matches("input,select,textarea")) return;
  if (event.code==="Space") togglePlay();
  else if (event.key==="ArrowRight") move(1);
  else if (event.key==="ArrowLeft") move(-1);
  else return;
  event.preventDefault();
});
const initial = screens.find(name=>name.toLowerCase()===shot);
if (initial) document.body.classList.add("shot");
showScreen(initial || "Arena");
