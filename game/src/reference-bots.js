function botInterfaceBidOrPass(state, margin) {
  const bid = Math.min(state.order.ceiling,state.cost+Math.round(margin));
  return validateBid(bid,state.order,state.capacityLeft).valid ? bid : null;
}
function botSprintLowBidWinsVolume(s) {
  return botInterfaceBidOrPass(s,s.order.size < 3 ? 2 : 1);
}
function botMargeBidsForMargin(s) {
  const room = s.order.ceiling-s.cost;
  return room < 6 ? null : botInterfaceBidOrPass(s,room-1);
}
function botTaktikAdaptsToCapacity(s) {
  return taktikVersion2(s);
}
function botZufallSeededRandom(s) {
  const roll = seededStream(s.seed+"#"+s.order.index)();
  return botInterfaceBidOrPass(s,1+Math.floor(roll*(s.order.ceiling-s.cost)));
}
function botSniperLateGame(s) {
  const room = s.order.ceiling-s.cost;
  if (s.ordersLeft > 11 && room < 5*s.order.size) return null;
  return botInterfaceBidOrPass(s,s.ordersLeft > 11 ? room*.7 : 2);
}
function botGuardianValueDensity(s) {
  const room = s.order.ceiling-s.cost;
  return room < 4*s.order.size ? null : botInterfaceBidOrPass(s,room*.8);
}
function taktikVersion1(s) {
  return botInterfaceBidOrPass(s,s.capacityLeft > s.ordersLeft ? 2 : 4);
}
function taktikVersion2(s) {
  // Price scarce units higher. Estimate competing margins from previous reveals.
  const pressure = s.ordersLeft/Math.max(1,s.capacityLeft);
  const room = s.order.ceiling-s.cost;
  if (room < s.order.size*Math.min(5,pressure*2.2)) return null;
  const rival = s.seat === "A" ? "B" : "A";
  const offers = s.history.filter(t => t.bids[rival] !== null);
  const share = offers.length ? offers.reduce((sum,t) =>
    sum+(t.bids[rival]-t.cost)/(t.order.ceiling-t.cost),0)/offers.length : .65;
  const target = room*Math.max(.35,share)-Number(s.seat === "B");
  return botInterfaceBidOrPass(s,Math.max(2,target,Math.min(6,pressure*3)));
}
const referenceBots = {
  Sprint:botSprintLowBidWinsVolume,Marge:botMargeBidsForMargin,Taktik:botTaktikAdaptsToCapacity,
  "Zufall-fix":botZufallSeededRandom,Sniper:botSniperLateGame,Guardian:botGuardianValueDensity
};
const botRegistry = Object.assign(Object.create(null),referenceBots,{"Taktik v1":taktikVersion1,"Taktik v2":taktikVersion2});
for (const [name,bot] of Object.entries(botRegistry)) bot.botName = name;
Object.assign(globalThis,{referenceBots,botRegistry,botInterfaceBidOrPass,taktikVersion1,taktikVersion2});
