import { runSimulation } from '../src/engine/bot';

const arg = (name: string, def: number) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? Number(process.argv[i + 1]) : def;
};

const t = Date.now();
const r = runSimulation({ runs: arg('runs', 500), seed: arg('seed', 1) });
console.log(`Партий: ${r.runs} (${((Date.now() - t) / 1000).toFixed(1)} с)`);
console.log(`Побед: ${(r.winRate * 100).toFixed(1)} %, старость: ${(r.oldAgeRate * 100).toFixed(1)} %`);
console.log(`Ходов до победы: медиана ${r.medianTurnsToWin}, 10 % ${r.p10TurnsToWin}, 90 % ${r.p90TurnsToWin}`);
console.log(`Сезонов в малаях (медиана): ${r.medianMalaiSeasons}`);
console.log(`Жұтов за партию: ${r.avgZhut.toFixed(2)}`);
console.log(`Партий с разорением: ${(r.ruinRate * 100).toFixed(1)} %`);
if (r.invariantViolations.length) console.log('НАРУШЕНИЯ:', r.invariantViolations);
