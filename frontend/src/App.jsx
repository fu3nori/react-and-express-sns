import React, { useEffect, useState } from 'react';

export default function App() {
  const [health, setHealth] = useState(null);
  const [users, setUsers] = useState([]);

  useEffect(() => {
    fetch('/api/health').then(r => r.json()).then(setHealth).catch(console.error);
    fetch('/api/users').then(r => r.json()).then(setUsers).catch(console.error);
  }, []);

  return (
    <div style={{ fontFamily: 'sans-serif', padding: 24 }}>
      <h1>omukkusu SNS (local)</h1>
      <pre>health: {JSON.stringify(health, null, 2)}</pre>
      <h2>users</h2>
      <ul>{users.map(u => <li key={u.id}>{u.id}: {u.name} ({u.email})</li>)}</ul>
    </div>
  );
}
