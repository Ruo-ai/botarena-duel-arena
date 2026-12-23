function seededOrderSequence(seed) {
  const random = seededStream(String(seed));
  return Array.from({length:30}, (_, i) => ({
    index:i+1, size:1+Math.floor(random()*5), ceiling:8+Math.floor(random()*21)
  }));
}

function validateBid(bid, order, capacityLeft) {
  const cost = order.size*3;
  let reason = "";
  if (bid === null) reason = capacityLeft < order.size ? "insufficient capacity" :
    order.ceiling <= cost ? "ceiling at or below cost" : "strategic pass";
  else if (!Number.isInteger(bid)) reason = "not an integer";
  else if (bid <= cost) reason = "at or below cost";
  else if (bid > order.ceiling) reason = "above ceiling";
  else if (capacityLeft < order.size) reason = "insufficient capacity";
  return {valid:!reason, reason:reason || "valid"};
}

function resolveSealedBidOrder(order, bids, before) {
  const cost = order.size*3;
  const checks = bySeat(s => validateBid(bids[s], order, before[s]));
  const price = bySeat(s => checks[s].valid ? bids[s] : Infinity);
  const winner = Math.min(price.A,price.B) === Infinity ? null : price.A <= price.B ? "A" : "B";
  const profit = winner ? bids[winner]-cost : 0;
  const capacity = bySeat(s => before[s]-(winner === s ? order.size : 0));
  const detail = ["A","B"].map(s => s+" "+(checks[s].valid ? "bid "+bids[s] :
    (bids[s] === null ? "passed" : "invalid")+" ("+checks[s].reason+")")).join(" · ");
  const why = !winner ? "No valid bid. No capacity spent, +0 points." :
    (price.A === price.B ? "Seat A wins the tie" : "Seat "+winner+" wins with the lowest valid bid")+
    ". "+bids[winner]+" − 3 × "+order.size+" = +"+profit+" points.";
  return {order,cost,bids,checks,before,capacity,winner,profit,explanation:detail+". "+why};
}

function runDuelBothSeats(botA, botB, seed) {
  seed = String(seed);
  const bots = [botA,botB].map(b => typeof b === "string" ? botRegistry[b] : b);
  const names = bots.map(b => b.botName || b.name);
  if (!names[0] || !names[1] || names[0] === names[1]) throw Error("Choose two distinct named bots.");
  const orders = seededOrderSequence(seed);
  const totals = Object.fromEntries(names.map(name => [name,0]));
  const legs = [0,1].map(first => {
    const players = {A:bots[first], B:bots[1-first]};
    const seats = {A:names[first], B:names[1-first]};
    let capacity = bySeat(() => 24), scores = bySeat(() => 0);
    const steps = [];
    for (const order of orders) {
      const bids = bySeat(seat => players[seat]({
        order:{...order}, cost:3*order.size, capacityLeft:capacity[seat],
        ordersLeft:30-order.index, myScore:scores[seat], seat, seed, history:steps.slice()
      }));
      const step = resolveSealedBidOrder(order,bids,capacity);
      capacity = step.capacity;
      scores = bySeat(s => scores[s]+(step.winner === s ? step.profit : 0));
      if (step.winner) totals[seats[step.winner]] += step.profit;
      steps.push({...step,scores,totals:{...totals}});
    }
    return {seatA:seats.A,seatB:seats.B,steps,scores};
  });
  const difference = totals[names[0]]-totals[names[1]];
  const winner = difference === 0 ? null : names[difference > 0 ? 0 : 1];
  const log = {seed,botA:names[0],botB:names[1],orders,legs,totals,winner};
  return {...log,hash:duelLogHash(log)};
}

function duelLogHash(log) {
  const {hash,...body} = log;
  const data = JSON.stringify(body);
  return [2166136261,3141592653].map(start =>
    stringHash(data,start).toString(16).padStart(8,"0")).join("").slice(0,10);
}

function bySeat(fn) { return {A:fn("A"),B:fn("B")}; }
function stringHash(text, h=2166136261) {
  for (let i=0; i<text.length; i++) h = Math.imul(h ^ text.charCodeAt(i),16777619);
  return h >>> 0;
}
function seededStream(seed) {
  let n = stringHash(seed);
  return () => {
    n = (n+0x6d2b79f5)|0;
    let t = Math.imul(n ^ n>>>15,n|1);
    t ^= t+Math.imul(t ^ t>>>7,t|61);
    return ((t ^ t>>>14)>>>0)/4294967296;
  };
}
Object.assign(globalThis,{seededOrderSequence,validateBid,resolveSealedBidOrder,runDuelBothSeats,duelLogHash,seededStream});
