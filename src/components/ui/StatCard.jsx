import Icon from './Icon.jsx'

function StatCard({ label, value, note, icon, tone, change }) {
  return <article className="stat-card">
    <div className="stat-top"><span>{label}</span><span className={`stat-icon ${tone}`}><Icon name={icon} size={18} /></span></div>
    <div className="stat-value">{value}</div>
    <div className="stat-foot"><span className="trend"><Icon name="arrow" size={13} /> {change}</span><span>{note}</span></div>
  </article>
}

export default StatCard
