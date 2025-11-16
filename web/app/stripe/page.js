export default function Stripe() {
  return (
    <div style={{ fontFamily: 'Arial', backgroundColor: '#000', color: '#00ff00', textAlign: 'center', padding: '50px' }}>
      <h1>Stripe Revenue Ticker</h1>
      <p>€ tick. € tick. € tick.</p>
      <p>Last invoice: €1,299 (Agency annual)</p>
      <p>Revenue: €XXX,XXX / month</p>
      <p>Runway: 19 months</p>
    </div>
  );
}