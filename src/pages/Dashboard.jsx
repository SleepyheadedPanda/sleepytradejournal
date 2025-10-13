import React, { useRef, useEffect } from 'react';
import Chart from 'chart.js/auto';
import 'chartjs-adapter-date-fns';
import { rHistogram, dailyPnLHeatmap } from '../utils/analytics';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export default function Dashboard({ state, settings, soundOn }){
  const eqRef = useRef(null);
  const winRef = useRef(null);
  const monthRef = useRef(null);
  const rRef = useRef(null);

  useEffect(()=>{
    if(!eqRef.current) return;
    const daily = {};
    state.trades.forEach(t=>{ const key = t.TradeDay || (t.EnteredAt ? t.EnteredAt.split('T')[0] : ''); daily[key] = t.Balance; });
    const labels = Object.keys(daily).sort(); const balances = labels.map(k=>daily[k]);
    const eqChart = new Chart(eqRef.current, { type:'line', data:{ labels, datasets:[{ label:'Balance', data:balances, borderColor:'#5e6888', backgroundColor:'rgba(94,104,136,0.12)', fill:true, tension:0.25 }] }, options:{ plugins:{legend:{display:false}}, scales:{ x:{ type:'time', time:{ unit:'day' } } } } });
    const wins = state.trades.filter(t=>t.Net>0).length; const losses = state.trades.filter(t=>t.Net<0).length; const be = state.trades.filter(t=>t.Net===0).length;
    const winChart = new Chart(winRef.current, { type:'doughnut', data:{ labels:['Wins','Losses','BE'], datasets:[{ data:[wins,losses,be], backgroundColor:['#DFF3EA','#FFDDE6','#EFE8FF'] }] }, options:{ plugins:{legend:{position:'bottom'}} } });
    const monthly = {}; state.trades.forEach(t=>{ const key = (t.TradeDay || (t.EnteredAt ? t.EnteredAt.split('T')[0] : '')).slice(0,7); monthly[key] = (monthly[key]||0) + (t.Net || 0); });
    const mKeys = Object.keys(monthly).sort(); const mVals = mKeys.map(k=> monthly[k]);
    const monthChart = new Chart(monthRef.current, { type:'bar', data:{ labels:mKeys, datasets:[{ label:'Monthly P/L', data:mVals, backgroundColor:'#FFDDE6' }] }, options:{ plugins:{legend:{display:false}} } });
    const rh = rHistogram(state.trades, 16);
    const rChart = new Chart(rRef.current, { type:'bar', data:{ labels:rh.labels, datasets:[{ label:'R-Multiple', data:rh.counts, backgroundColor:'#DFF3EA' }] }, options:{ plugins:{legend:{display:false}}, scales:{ x:{ ticks:{maxRotation:0}} } } });
    return ()=>{ eqChart.destroy(); winChart.destroy(); monthChart.destroy(); rChart.destroy(); };
  }, [state.trades]);

  function exportPDF(){ const doc = new jsPDF('landscape'); const node = document.getElementById('export-area'); html2canvas(node,{scale:2}).then(canvas=>{ const imgData = canvas.toDataURL('image/png'); const imgProps = doc.getImageProperties(imgData); const pdfWidth = doc.internal.pageSize.getWidth(); const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width; doc.addImage(imgData,'PNG',0,0,pdfWidth,pdfHeight); doc.save('sleepy_report.pdf'); }); }

  return (<section id="export-area"><div className="kpi-grid grid grid-cols-4 gap-4 mb-4"><div className="card p-3"><div className="small">Win Rate</div><div style={{fontSize:20,fontWeight:800}}>—% <span className="tooltip" title="Win Rate = wins / (wins + losses)">ℹ️</span></div></div><div className="card p-3"><div className="small">Net P/L</div><div style={{fontSize:20,fontWeight:800}}>$—</div></div><div className="card p-3"><div className="small">Last Trade Date</div><div style={{fontSize:20,fontWeight:800}}>—</div></div><div className="card p-3"><div className="small">Win Streak</div><div style={{fontSize:20,fontWeight:800}}>—</div></div></div><div className="grid grid-cols-3 gap-4"><div className="card col-span-2"><h4 className="font-bold mb-2">Equity Curve (by day)</h4><canvas ref={eqRef}></canvas></div><div className="card"><h4 className="font-bold">Topstep Metrics</h4><div className="small">Profit Progress</div><div style={{fontWeight:800}}>$0 / $0</div><div className="progressbar" style={{marginTop:6}}><div className="fill mint" style={{width:'0%'}}></div></div><div style={{marginTop:8}} className="small">Daily Max Loss Limit: <strong>—</strong></div><div style={{marginTop:6}} className="small">Highest Day: <strong>—</strong></div><div style={{marginTop:6}} className="small">Lowest Day: <strong>—</strong></div><div style={{marginTop:8}}><button onClick={exportPDF} className="button">Export PDF</button></div></div></div><div className="grid grid-cols-3 gap-4 mt-4"><div className="card"><h4 className="font-bold">Win vs Loss</h4><canvas ref={winRef}></canvas></div><div className="card"><h4 className="font-bold">R-Multiple (per trade)</h4><canvas ref={rRef}></canvas></div><div className="card"><h4 className="font-bold">Monthly P/L</h4><canvas ref={monthRef}></canvas></div></div></section>);
}
