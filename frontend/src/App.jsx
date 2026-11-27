import { Navigate, Route, Routes } from 'react-router-dom';

function Dashboard() {
  return (
    <main className="welcome">
      <div className="eyebrow">INVENTORY CONTROL</div>
      <h1>Your stock, in one place.</h1>
      <p>The inventory workspace is ready for setup. Connect a database to begin managing stock.</p>
      <a className="button" href="/api/health">Check API status</a>
    </main>
  );
}

export default function App() {
  return <Routes><Route path="/" element={<Dashboard />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes>;
}
