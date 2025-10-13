import React from 'react';
export default function Home({ state, settings, presetFirms=[] }){
  const last = state.trades.length ? state.trades[state.trades.length-1] : null;
  const balance = last ? last.Balance : settings.start;
  return (<div>
    <div className="card">
      <h2>🌫️ The Sleepy Trading Journal</h2>
      <p className="small">Welcome — quick status & goals</p>
      <div style={{display:'flex',gap:12,marginTop:12}}>
        <div style={{flex:1}} className="card"><div className="small">Current Balance</div><div style={{fontWeight:800,fontSize:18}}>${balance.toLocaleString()}</div><div className="small">Last Trade: { last ? (last.TradeDay || last.EnteredAt) : '—' }</div></div>
        <div style={{flex:1}} className="card"><div className="small">Win Rate</div><div style={{fontWeight:800,fontSize:18}}>{computeWinRate(state)}%</div><div className="small">Goal: 60%</div></div>
        <div style={{flex:1}} className="card"><div className="small">Progress to Target</div><div style={{fontWeight:800,fontSize:18}}>${Math.max(0,(balance - settings.start)).toFixed(2)} / ${settings.target}</div><div className="progressbar" style={{marginTop:6}}><div className="fill mint" style={{width: `${Math.min(100,Math.max(0,((balance - settings.start)/settings.target)*100))}%`}}></div></div></div>
      </div>
    </div>
    <div className="card"><h3>Daily Checklist</h3><p className="small">Track which days you journaled. Use the Journal page to create entries.</p></div>
  </div>);
}
function computeWinRate(state){ if(!state.trades || !state.trades.length) return '—'; const wins = state.trades.filter(t=>t.Net>0).length; const losses = state.trades.filter(t=>t.Net<0).length; return (wins + losses) ? Math.round(100 * wins / (wins + losses)) : 0; }
