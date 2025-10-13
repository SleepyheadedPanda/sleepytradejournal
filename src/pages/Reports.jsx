import React from 'react';
export default function Reports({ state }){
  return (<div><div className="card mb-4"><h3>Reports & Reviews</h3><p className="small">Expectancy, consecutive trades, duration, emotion impact, heatmap.</p></div><div className="card"><h4>Consecutive trades by instrument</h4><pre className="small">{JSON.stringify(state.trades.slice(0,20),null,2)}</pre></div></div>);
}
