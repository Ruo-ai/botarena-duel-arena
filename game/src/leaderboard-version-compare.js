function roundRobinLeaderboard(bots, seeds) {
  const names = bots.map(botLabel);
  const rows = names.map(name => ({name,w:0,d:0,l:0,points:0,score:0}));
  rows.forEach((row,i) => {
    for (let j=i+1;j<rows.length;j++) for (const seed of seeds) {
      const duel = runDuelBothSeats(bots[i],bots[j],seed);
      for (const team of [row,rows[j]]) {
        team[!duel.winner ? "d" : duel.winner === team.name ? "w" : "l"]++;
        team.points = team.w*3+team.d;
        team.score += duel.totals[team.name];
        team.average = team.score/(team.w+team.l+team.d);
      }
    }
  });
  return rows.sort((a,b) => b.points-a.points || b.average-a.average);
}
function compareBotVersions(versionX, versionY, opponents, seeds) {
  const changes = [];
  function summary(opponent) {
    const stats = () => ({w:0,d:0,l:0,score:0});
    return {opponent,x:stats(),y:stats()};
  }
  const total = summary("Total");
  const rows = opponents.map(bot => {
    const row = summary(botLabel(bot));
    for (const seed of seeds) {
      const x = runDuelBothSeats(versionX,bot,seed);
      const y = runDuelBothSeats(versionY,bot,seed);
      for (const [key,log] of [["x",x],["y",y]]) {
        for (const target of [row[key],total[key]]) {
          target[!log.winner ? "d" : log.winner === log.botA ? "w" : "l"]++;
          target.score += log.totals[log.botA];
          target.average = target.score/(target.w+target.d+target.l);
        }
      }
      changes.push(...changedOrdersBetweenVersions(x,y));
    }
    return row;
  });
  for (const row of [...rows,total]) row.delta = row.y.average-row.x.average;
  return {rows,total,changes};
}
function changedOrdersBetweenVersions(x,y) {
  const changes = [];
  x.legs.forEach((leg,i) => leg.steps.forEach((step,j) => {
    const result = t => !t.winner ? "Unclaimed" :
      (t.winner === (i ? "B" : "A") ? "Won +" : "Lost · rival +")+t.profit;
    const a = result(step), b = result(y.legs[i].steps[j]);
    if (a !== b) changes.push({seed:x.seed,opponent:x.botB,leg:i+1,order:j+1,x:a,y:b});
  }));
  return changes;
}
function botLabel(bot) { return typeof bot === "string" ? bot : bot.botName || bot.name; }
Object.assign(globalThis,{roundRobinLeaderboard,compareBotVersions,changedOrdersBetweenVersions});
