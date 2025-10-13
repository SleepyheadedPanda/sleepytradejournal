import React from 'react';
export default function Sidebar({ view, setView, onUpload }){
  function handleFile(e){ const f = e.target.files && e.target.files[0]; if(f) onUpload(f); }
  return (<div style={{padding:18}}>
    <div style={{display:'flex',gap:12,alignItems:'center',marginBottom:12}}>
      <div style={{width:56,height:56,borderRadius:10,background:'linear-gradient(135deg,#9fa2ae,#847c84)',color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:800}}>TS</div>
      <div><div style={{fontWeight:800}}>The Sleepy Trading Journal</div><div style={{fontSize:12,color:'#6b7280'}}>Misty Horizon • Pastel</div></div>
    </div>
    <nav style={{display:'flex',flexDirection:'column',gap:8}}>
      <button onClick={()=>setView('home')}>🏠 Home</button>
      <button onClick={()=>setView('dashboard')}>📊 Dashboard</button>
      <button onClick={()=>setView('trades')}>📘 Trade Log</button>
      <button onClick={()=>setView('reports')}>🪞 Reports</button>
      <button onClick={()=>setView('rules')}>🕊️ Rules</button>
      <button onClick={()=>setView('journal')}>💎 Journal</button>
    </nav>
    <div style={{marginTop:14}}>
      <input id="csvInput" type="file" accept=".csv" onChange={handleFile} />
      <div style={{marginTop:8}}>
        <button onClick={()=>{ const f = document.getElementById('csvInput').files[0]; if(f) onUpload(f); else alert('Choose a CSV'); }} className="button">Upload CSV</button>
      </div>
      <div style={{marginTop:10}}><button onClick={()=>{ const data = localStorage.getItem('sleepy_trades'); if(data){ const a=document.createElement('a'); const blob=new Blob([data],{type:'application/json'}); a.href=URL.createObjectURL(blob); a.download='sleepy_trades_backup.json'; a.click(); } else alert('No backup found'); }}>Backup</button></div>
    </div>
  </div>);
}
