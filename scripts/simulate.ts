import { runSimulation } from '../src/engine/bot';

const arg = (name: string, def: number) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? Number(process.argv[i + 1]) : def;
};
const pct = (x: number) => `${(x * 100).toFixed(1)} %`;

const t = Date.now();
const r = runSimulation({ runs: arg('runs', 300), seed: arg('seed', 1) });
console.log(`Жизней: ${r.runs} (${((Date.now() - t) / 1000).toFixed(1)} с)`);
console.log(`Конец: разорение ${pct(r.ruinRate)}, передал шаңырақ ${pct(r.retiredRate)}, старость ${pct(r.oldAgeRate)}`);
console.log(`Стал баем: ${pct(r.reachedBaiRate)}, дал ас: ${pct(r.asRate)}`);
console.log(`Ходов в жизни (медиана): ${r.medianLifeTurns}, в малаях: ${r.medianMalaiSeasons}`);
console.log(`Вех за жизнь (медиана): ${r.medianMilestonesPerLife}, первая веха на ходу ${r.medianTurnsToFirstMilestone}`);
console.log(`Пустых ходов: ${pct(r.emptyTurnShare)}; жұт у героя: ${r.avgZhut.toFixed(2)} за жизнь; мест под қыстау: ${r.distinctQystau}, самое частое — ${pct(r.topQystauShare)}`);
if (r.invariantViolations.length) console.log('НАРУШЕНИЯ:', r.invariantViolations);
