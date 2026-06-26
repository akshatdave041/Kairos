import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Suppress internal Firebase Auth assertion errors in iframe environment
if (typeof window !== "undefined") {
  const isFirebaseAssertionError = (err: any) => {
    if (!err) return false;
    const msg = err.message || String(err);
    return (
      msg.includes("Pending promise was never set") ||
      msg.includes("INTERNAL ASSERTION FAILED")
    );
  };

  window.addEventListener("unhandledrejection", (event) => {
    if (isFirebaseAssertionError(event.reason)) {
      event.preventDefault();
      console.warn("Caught and suppressed Firebase Auth internal assertion error:", event.reason);
    }
  });

  window.addEventListener("error", (event) => {
    if (isFirebaseAssertionError(event.error) || isFirebaseAssertionError(event.message)) {
      event.preventDefault();
      console.warn("Caught and suppressed Firebase Auth internal assertion error:", event.error || event.message);
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
