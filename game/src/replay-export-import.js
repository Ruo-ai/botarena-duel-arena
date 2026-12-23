function openReplayFromSeed(seed, botA, botB) {
  return runDuelBothSeats(botA,botB,seed);
}
function explainOrderOutcome(step) { return step.explanation; }
function exportDuelLogJson(log) { return JSON.stringify(log,null,2); }
function importDuelLogJson(text) {
  try {
    const log = JSON.parse(text);
    if (typeof log.seed !== "string" || ![log.botA,log.botB].every(n => typeof n === "string" && n.trim()) ||
        log.orders.length !== 30 || log.legs.length !== 2 ||
        !log.legs.every(l => Array.isArray(l.steps) && l.steps.length === 30)) throw Error("Invalid duel structure.");
    if (duelLogHash(log) !== log.hash) throw Error("Log hash mismatch.");
    // Re-resolve recorded decisions, including bots unavailable on this device.
    const recorded = botName => {
      let i = 0;
      return Object.assign(({seat}) => {
        const step = log.legs[Math.floor(i/30)].steps[i++%30];
        const bid = step.bids[seat];
        if (bid !== null && !Number.isInteger(bid)) throw Error("Malformed bid.");
        return bid;
      },{botName});
    };
    const rebuilt = runDuelBothSeats(recorded(log.botA),recorded(log.botB),log.seed);
    if (JSON.stringify(log) !== JSON.stringify(rebuilt)) throw Error("Inconsistent order or scoring data.");
    return rebuilt;
  } catch (error) { return "Import failed — "+error.message; }
}
Object.assign(globalThis,{openReplayFromSeed,explainOrderOutcome,exportDuelLogJson,importDuelLogJson});
