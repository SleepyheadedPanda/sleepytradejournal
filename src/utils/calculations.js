export function parseNumber(v){ if(v===undefined||v===null||v==='') return 0; const n=Number(String(v).replace(/[^0-9.-]/g,'')); return isNaN(n)?0:n; }
export function toDateKey(s){ if(!s) return 'unknown'; const d=new Date(s); if(!isNaN(d.getTime())) return d.toISOString().slice(0,10); try{return String(s).split(' ')[0].slice(0,10);}catch(e){return 'unknown';} }
export function computeTrades(rows=[], settings={start:50000,target:3000,maxDD:2000,riskPerTrade:100}){
  const r = rows.map(row=>({ Id: row.Id||row.id||Math.random().toString(36).slice(2,9), ContractName: row.ContractName||row.Contract||'', EnteredAt: row.EnteredAt||row.Entered||'', ExitedAt: row.ExitedAt||row.Exited||'', EntryPrice: parseNumber(row.EntryPrice||row.Entry||0), ExitPrice: parseNumber(row.ExitPrice||row.Exit||0), Fees: parseNumber(row.Fees||0), PnL: (row.PnL!==undefined&&row.PnL!=='')?parseNumber(row.PnL):null, Size: parseNumber(row.Size||1), Type: row.Type||row.Side||'', TradeDay: row.TradeDay||(row.EnteredAt? toDateKey(row.EnteredAt):''), TradeDuration: row.TradeDuration||'', Strategy: row.Strategy||'Supply & Demand', Emotion: row.Emotion? (Array.isArray(row.Emotion)?row.Emotion:[row.Emotion]) : [], Session: row.Session||'', Notes: row.Notes||'' }));
  r.forEach(t=> t._ts = t.EnteredAt? new Date(t.EnteredAt) : (t.TradeDay? new Date(t.TradeDay) : new Date(0)));
  r.sort((a,b)=> a._ts - b._ts);
  let running = settings.start; let cumulative=0; let accountHigh=running; const dailyHighs={}; const trades=[];
  r.forEach(t=>{
    let gross = t.PnL;
    if((gross===null||gross===undefined) && t.EntryPrice && t.ExitPrice){
      if(String(t.Type||'').toLowerCase().includes('short')) gross = (t.EntryPrice - t.ExitPrice)*(t.Size||1);
      else gross = (t.ExitPrice - t.EntryPrice)*(t.Size||1);
    }
    gross = parseNumber(gross);
    const net = gross - parseNumber(t.Fees||0);
    cumulative += net; running += net; if(running>accountHigh) accountHigh=running;
    const dayKey = toDateKey(t.TradeDay || t.EnteredAt || ''); dailyHighs[dayKey] = Math.max(dailyHighs[dayKey]||-Infinity, running);
    const drawdown = accountHigh - running;
    const R = settings.riskPerTrade ? (settings.riskPerTrade!==0 ? net / settings.riskPerTrade : 0) : 0;
    trades.push({...t, Gross:Number(gross.toFixed(2)), Net:Number(net.toFixed(2)), Cumulative:Number(cumulative.toFixed(2)), Balance:Number(running.toFixed(2)), Drawdown:Number(drawdown.toFixed(2)), R:Number(R.toFixed(2)), Result: net>0?'Win':net<0?'Loss':'Breakeven'});
  });
  const dailyLimits = {}; Object.keys(dailyHighs).forEach(day => dailyLimits[day] = Number((dailyHighs[day] - settings.maxDD).toFixed(2)));
  const sorted = Object.keys(dailyHighs).sort(); let runningLimit=null; sorted.forEach(day => { const limit = dailyLimits[day]; if(runningLimit===null||limit>runningLimit) runningLimit=limit; dailyLimits[day]=runningLimit; });
  return { trades, dailyHighs, dailyLimits, accountHigh };
}
