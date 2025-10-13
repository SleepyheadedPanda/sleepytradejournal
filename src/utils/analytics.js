export function expectancy(trades, windowSize=50){
  const nets = trades.map(t=> t.Net || 0);
  const results = [];
  for(let i=0;i<nets.length;i++){
    const start = Math.max(0, i - windowSize + 1);
    const window = nets.slice(start, i+1);
    const wins = window.filter(v=>v>0).length;
    const losses = window.filter(v=>v<0).length;
    const avgWin = window.filter(v=>v>0).reduce((a,b)=>a+b,0) / (wins||1);
    const avgLoss = Math.abs(window.filter(v=>v<0).reduce((a,b)=>a+b,0) / (losses||1));
    const winProb = (wins + losses) ? (wins / (wins + losses)) : 0;
    const ev = winProb * avgWin - (1 - winProb) * avgLoss;
    results.push({index:i, ev, winProb, avgWin, avgLoss});
  }
  return results;
}

export function rHistogram(trades, bins=12){
  const values = trades.map(t=> t.R || 0);
  const min = Math.min(...values, -2);
  const max = Math.max(...values, 5);
  const size = (max - min) / bins;
  const counts = Array(bins).fill(0);
  values.forEach(v=>{
    const idx = Math.min(bins-1, Math.max(0, Math.floor((v - min) / size)));
    counts[idx]++;
  });
  const labels = Array.from({length:bins}, (_,i)=> (min + i*size).toFixed(2) + '→' + (min + (i+1)*size).toFixed(2));
  return { labels, counts };
}

export function dailyPnLHeatmap(trades){
  const map = {};
  trades.forEach(t => {
    const day = (t.TradeDay || (t.EnteredAt ? t.EnteredAt.split('T')[0] : 'unknown')).slice(0,10);
    map[day] = (map[day]||0) + (t.Net||0);
  });
  return map; // { '2025-09-29': 123.45, ... }
}
