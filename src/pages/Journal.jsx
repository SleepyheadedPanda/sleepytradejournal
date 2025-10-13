import React, { useState, useEffect } from 'react';
export default function Journal(){
  const [note,setNote]=useState('');
  const [notes,setNotes]=useState([]);
  useEffect(()=>{ const s = JSON.parse(localStorage.getItem('sleepy_notes')||'[]'); setNotes(s); }, []);
  function save(){ const arr = JSON.parse(localStorage.getItem('sleepy_notes')||'[]'); arr.push({ts:new Date().toISOString(), note}); localStorage.setItem('sleepy_notes', JSON.stringify(arr)); setNotes(arr); setNote(''); alert('Saved'); }
  return (<div><div className="card mb-4"><h3>Daily Check-in</h3><textarea value={note} onChange={e=>setNote(e.target.value)} style={{width:'100%',height:120}}></textarea><div style={{marginTop:8}}><button onClick={save} className="button">Save</button></div></div><div className="card"><h4>Saved Notes</h4>{notes.map((n,i)=>(<div key={i}><div style={{fontSize:12,color:'#6b7280'}}>{new Date(n.ts).toLocaleString()}</div><div>{n.note}</div></div>))}</div></div>);
}
