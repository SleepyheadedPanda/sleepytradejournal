import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import TradeLog from './pages/TradeLog';
import Reports from './pages/Reports';
import Rules from './pages/Rules';
import Journal from './pages/Journal';
import { computeTrades } from './utils/calculations';

const PRESET_FIRMS = [
  { id:'topstep_50', name:'Topstep (50K)', start:50000, target:3000, maxDD:2000 },
  { id:'topstep_100', name:'Topstep (100K)', start:100000, target:6000, maxDD:3000 },
  { id:'topstep_150', name:'Topstep (150K)', start:150000, target:9000, maxDD:4500 },
  { id:'custom', name:'Custom', start:50000, target:3000, maxDD:2000 }
];

export default function App(){
  const [view, setView] = useState('home');
  const [rows, setRows] = useState([]);
  const [state, setState] = useState({trades:[], dailyHighs:{}, dailyLimits:{}, accountHigh:0});
  const [settings, setSettings] = useState(PRESET_FIRMS[0]);
  const [soundOn, setSoundOn] = useState(true);

  useEffect(()=>{
    fetch('/src/data/user_trades.csv').then(r=> r.text()).then(txt=>{
      if(!txt) return;
      const lines = txt.trim().split(/\r?\n/);
      const headers = lines[0].split(',').map(h=>h.trim());
      const data = lines.slice(1).map(l=>{ const parts = l.split(','); const obj={}; headers.forEach((h,i)=> obj[h]=parts[i]); return obj; });
      if(data.length){ setRows(data); setState(computeTrades(data, settings)); }
    }).catch(()=>{});
  }, []);

  useEffect(()=> setState(computeTrades(rows, settings)), [rows, settings]);

  function handleUpload(file){
    const reader = new FileReader();
    reader.onload = (e)=>{
      try{
        const text = e.target.result;
        const lines = text.trim().split(/\r?\n/);
        const headers = lines[0].split(',').map(h=>h.trim());
        const data = lines.slice(1).map(l=>{ const parts = l.split(','); const obj={}; headers.forEach((h,i)=> obj[h]=parts[i]); return obj; });
        setRows(data); setState(computeTrades(data, settings)); setView('dashboard');
      }catch(err){ alert('CSV read error'); }
    };
    reader.readAsText(file);
  }

  return (
    <div>
      <div className="sidebar"><Sidebar view={view} setView={setView} onUpload={(f)=>handleUpload(f)} /></div>
      <div className="main">
        <div className="header-banner card" style={{marginBottom:16}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <div><h1 style={{margin:0}}>🌫️ The Sleepy Trading Journal</h1><div className="small">Misty Horizon • Pastel • Sleepy's Dashboard</div></div>
            <div><label style={{marginRight:8}}>Sound: <input type="checkbox" checked={soundOn} onChange={(e)=>setSoundOn(e.target.checked)} /></label></div>
          </div>
        </div>
        {view==='home' && <Home state={state} settings={settings} setSettings={(s)=>{ setSettings(s); setState(computeTrades(rows,s)); }} presetFirms={PRESET_FIRMS} />}
        {view==='dashboard' && <Dashboard state={state} settings={settings} soundOn={soundOn} />}
        {view==='trades' && <TradeLog rows={rows} setRows={setRows} state={state} />}
        {view==='reports' && <Reports state={state} />}
        {view==='rules' && <Rules />}
        {view==='journal' && <Journal />}
      </div>
    </div>
  );
}
