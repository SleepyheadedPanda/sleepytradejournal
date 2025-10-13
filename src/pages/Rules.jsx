import React from 'react';
export default function Rules(){
  const rules = [
    "Pray before trading — ask God for wisdom and confidence.",
    "Respect daily loss limit (−$250).",
    "No forcing trades; don’t rush into setups.",
    "Only enter trades you understand.",
    "Don’t get distracted while trading.",
    "Don’t go on tilt — take breaks when overwhelmed.",
    "Avoid overtrading (10+ trades/day = review).",
    "Target/Stop (ticks): +80 / -60",
    "Only place trades at supply and demand zones and key levels.",
    "Over 10 trades a day = overtrade — review."
  ];
  return (<div><div className="card"><h3>Rules & Reminders</h3><ol>{rules.map((r,i)=><li key={i}>{r}</li>)}</ol></div></div>);
}
