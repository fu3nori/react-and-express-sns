// frontend/src/main.jsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

export default function start() {
    const rootEl = document.getElementById('root');
    createRoot(rootEl).render(<App />);
}
