export default function Healthz() {
  return (
    <div style={{ fontFamily: 'Arial', backgroundColor: '#000', color: '#00ff00', textAlign: 'center', padding: '50px' }}>
      <h1>Codex Heartbeat</h1>
      <pre>{JSON.stringify({"status":"nominal","Δ":"10"}, null, 2)}</pre>
    </div>
  );
}