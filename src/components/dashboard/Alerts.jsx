import Icon from '../ui/Icon.jsx'

function Alerts({ alerts, dismiss, onViewInventory }) {
  return <section className="panel alerts-panel">
    <div className="panel-heading"><div><h2>Demo low-stock alerts</h2><p>Illustrative sample alerts, separate from saved inventory</p></div><span className="alert-counter">{alerts.length} demo</span></div>
    <div className="alert-list">{alerts.map(alert => <div className={`alert-row alert-${alert.level}`} key={alert.id}>
      <span className="alert-mark"><Icon name={alert.level === 'critical' ? 'pulse' : 'drop'} size={17} /></span>
      <div className="alert-copy"><strong>{alert.group} blood</strong><span>{alert.text}</span></div>
      <button aria-label={`Dismiss ${alert.group} alert`} title="Dismiss alert" onClick={() => dismiss(alert.id)}><Icon name="close" size={16} /></button>
    </div>)}
    {alerts.length === 0 && <div className="all-clear"><span><Icon name="check" size={17} /></span>All alerts are cleared</div>}</div>
    <button className="alert-link" onClick={onViewInventory}>View inventory details <Icon name="chevron" size={14} /></button>
  </section>
}

export default Alerts
