// runs the JS copy of the model (the core script of index.html) under node: mean seconds until empty, 20 starts,
// the same cases and table as section 14 of evacuation.ipynb, so the two can be compared line by line
const fs = require("fs");
const html = fs.readFileSync(__dirname + "/index.html", "utf8");
const core = html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];
const model = fs.readFileSync(__dirname + "/model.js", "utf8");
const test = `
const cases = [["hall2", {}, ""], ["asym", {}, ""], ["tower3", {}, ""], ["towerasym", {}, ""],
  ["hall3", { fire: [23 * 42 + 11, 0.3 * DT / CELL] }, "fire 0.3 m/s"], ["asym", { herd: 0.6 }, "herding 0.6"],
  ["tower3", { fire: [7 * 50 + 6, 0.3 * DT / CELL] }, "fire 0.3 m/s"]];
for (const [name, opt, label] of cases) {
  const room = makeRoom(name, MODEL.rooms[name].rows, MODEL.rooms[name].blocked);
  const first = opt.fire ? fireRoom(room, opt.fire[0]) : room;
  for (const policy of ["nearest", "best", "q"]) {
    let sum = 0;
    for (let j = 0; j < 20; j++) {
      const e = runEpisode(room, spawn(first, 200, rng(100 + j)), policy, j, MODEL.Q.map(q => q.slice()), opt);
      sum += e.t * DT;
    }
    console.log("js", name, label, policy, (sum / 20).toFixed(1));
  }
}`;
new Function(model + core + test)();
