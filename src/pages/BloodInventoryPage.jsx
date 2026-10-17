import { useState } from 'react'
import Icon from '../components/ui/Icon.jsx'
import { bloodGroups } from '../data/demoData.js'

const millisecondsPerDay = 24 * 60 * 60 * 1000

function daysUntil(dateString, currentDate) {
  const [year, month, day] = dateString.split('-').map(Number)
  const [currentYear, currentMonth, currentDay] = [
    currentDate.getFullYear(),
    currentDate.getMonth() + 1,
    currentDate.getDate(),
  ]
  const expiryDay = Date.UTC(year, month - 1, day)
  const today = Date.UTC(currentYear, currentMonth - 1, currentDay)
  return Math.round((expiryDay - today) / millisecondsPerDay)
}

function expiryStatus(days) {
  if (days < 0) return 'Expired'
  if (days <= 7) return 'Expiring Soon'
  return 'Safe'
}

function formatDate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function BloodInventoryPage({ inventory, demoInventory, batches, currentDate, acknowledgedRareAlerts, onAcknowledgeRareAlert, onAddBatch, canManageInventory }) {
  const [bloodFilter, setBloodFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [rareRiskFilter, setRareRiskFilter] = useState('')
  const maxGroupUnits = Math.max(0, ...inventory.map(item => item.units))
  const trackedBatches = batches.map(batch => {
    const daysRemaining = daysUntil(batch.expiresOn, currentDate)
    return { ...batch, daysRemaining, status: expiryStatus(daysRemaining) }
  })
  const expiringUnits = trackedBatches
    .filter(batch => batch.status === 'Expiring Soon')
    .reduce((total, batch) => total + batch.units, 0)
  const expiredUnits = trackedBatches
    .filter(batch => batch.status === 'Expired')
    .reduce((total, batch) => total + batch.units, 0)
  const filteredBatches = trackedBatches.filter(batch =>
    (!bloodFilter || batch.group === bloodFilter) &&
    (!statusFilter || batch.status === statusFilter)
  )
  const priorityBatches = trackedBatches
    .filter(batch => batch.status === 'Expiring Soon')
    .sort((first, second) => first.daysRemaining - second.daysRemaining)
  const rareBloodAlerts = demoInventory
    .filter(item => item.group.endsWith('−'))
    .map(item => ({
      id: `rh-negative-${item.group}`,
      group: item.group,
      units: item.units,
      riskLevel: item.status === 'Critical' ? 'Critical' : item.status === 'Low stock' ? 'Low Stock' : 'Monitor',
      message: item.status === 'Critical'
        ? `Critical demo stock: ${item.units} units shown. Verify current supply with a qualified blood bank.`
        : item.status === 'Low stock'
          ? `Low demo stock: ${item.units} units shown. Confirm live availability with a qualified blood bank.`
          : `Rh-negative group flagged for monitoring. ${item.units} demo units shown; verify actual supply with a qualified blood bank.`,
    }))
  const criticalRareAlerts = rareBloodAlerts.filter(alert => alert.riskLevel === 'Critical' || alert.riskLevel === 'Low Stock')
  const filteredRareAlerts = rareRiskFilter
    ? criticalRareAlerts.filter(alert => alert.riskLevel === rareRiskFilter)
    : rareBloodAlerts

  return <div className="section-page">
    <div className="page-title"><div><span className="eyebrow">WORKSPACE / INVENTORY</span><h1>Inventory overview</h1><p>Units by blood group and expiry dates are calculated from saved API batches. Recorded units are not a confirmation of current availability.</p></div>{canManageInventory && <button className="primary-button" type="button" onClick={onAddBatch}><Icon name="plus" size={17} /> Add batch</button>}</div>
    <div className="inventory-grid">{inventory.map(item => <article className="inventory-item-card" key={item.group}><div className="inv-card-top"><span className="blood-type">{item.group}</span></div><strong>{item.units}</strong><small>units recorded</small><div className="stock-meter"><i style={{ width: `${maxGroupUnits ? item.units / maxGroupUnits * 100 : 0}%`, background: item.color }} /></div></article>)}</div>
    <section className="panel rare-guardian-panel" aria-labelledby="rare-guardian-heading">
      <div className="panel-heading rare-guardian-heading">
        <div><h2 id="rare-guardian-heading">Rare Blood Guardian</h2><p>Demo stock watch for Rh-negative groups. These sample alerts are separate from saved API inventory batches.</p></div>
        <span className="simulated-pill"><i /> DEMO DATA</span>
      </div>
      <div className="rare-guardian-notice"><strong>Bombay blood group (Oh)</strong><span>Exceptionally rare and not listed in this demo inventory. No stock amount is assumed. Blood typing, availability, and compatibility must be confirmed by a qualified blood bank; this page does not determine compatibility.</span></div>
      <div className="rare-guardian-controls" role="group" aria-label="Filter rare blood alerts by risk">
        <span>Show stock alerts</span>
        <button type="button" className={!rareRiskFilter ? 'rare-filter-active' : ''} aria-pressed={!rareRiskFilter} onClick={() => setRareRiskFilter('')}>All Rh-negative</button>
        <button type="button" className={rareRiskFilter === 'Critical' ? 'rare-filter-active' : ''} aria-pressed={rareRiskFilter === 'Critical'} onClick={() => setRareRiskFilter('Critical')}>Critical</button>
        <button type="button" className={rareRiskFilter === 'Low Stock' ? 'rare-filter-active' : ''} aria-pressed={rareRiskFilter === 'Low Stock'} onClick={() => setRareRiskFilter('Low Stock')}>Low Stock</button>
      </div>
      <div className="rare-alert-list">
        {filteredRareAlerts.map(alert => {
          const acknowledged = acknowledgedRareAlerts.includes(alert.id)
          return <article className={`rare-alert-card ${alert.riskLevel === 'Critical' ? 'rare-alert-critical' : alert.riskLevel === 'Low Stock' ? 'rare-alert-low' : ''}`} key={alert.id}>
            <div className="rare-alert-top"><span className="blood-type">{alert.group}</span><span className={`rare-risk rare-risk-${alert.riskLevel.toLowerCase().replace(' ', '-')}`}>{alert.riskLevel === 'Monitor' ? 'Monitor' : alert.riskLevel}</span></div>
            <p>{alert.message}</p>
            <div className="rare-alert-actions">
              <span className={`rare-ack-status ${acknowledged ? 'rare-acknowledged' : ''}`}>{acknowledged ? 'Acknowledged' : 'Needs review'}</span>
              <button type="button" className="secondary-button" disabled={acknowledged} onClick={() => onAcknowledgeRareAlert(alert.id)}>{acknowledged ? 'Acknowledged' : 'Acknowledge alert'}</button>
            </div>
          </article>
        })}
        {filteredRareAlerts.length === 0 && <p className="expiry-empty">No Rh-negative demo groups match this risk filter.</p>}
      </div>
      <p className="rare-guardian-disclaimer">Demo monitoring only. Rarity, stock, typing, and compatibility require verification through a qualified blood-bank process. No medical or transfusion decisions should be based on this display.</p>
    </section>
    <section className="expiry-summary" aria-label="Saved batch expiry summary">
      <article className="expiry-summary-card expiry-summary-soon"><span>Expiring within 7 days</span><strong>{expiringUnits} units</strong></article>
      <article className="expiry-summary-card expiry-summary-expired"><span>Expired units</span><strong>{expiredUnits} units</strong></article>
      <article className="expiry-summary-card"><span>Saved inventory batches</span><strong>{batches.length}</strong></article>
    </section>
    <section className="panel expiry-prevention-panel">
      <div className="panel-heading"><div><h2>Wastage prevention</h2><p>Prioritize usable units with the nearest expiry date. Demo guidance only.</p></div><span className="expiry-status expiry-status-soon">{priorityBatches.length} {priorityBatches.length === 1 ? 'batch' : 'batches'} to review</span></div>
      {priorityBatches.length > 0
        ? <ol className="expiry-priority-list">{priorityBatches.map((batch, index) => <li className="expiry-priority-item" key={batch.id}>
          <span className="expiry-priority-number">{index + 1}</span>
          <div className="expiry-priority-copy"><strong>{batch.group} · {batch.units} {batch.units === 1 ? 'unit' : 'units'}</strong><span>{batch.id} · Expires {formatDate(batch.expiresOn)}</span></div>
          <span className="expiry-days">{batch.daysRemaining === 0 ? 'Expires today' : `${batch.daysRemaining} days left`}</span>
        </li>)}</ol>
        : <p className="expiry-empty">No usable demo batches are due to expire within the next 7 days.</p>}
    </section>
    <section className="panel expiry-batches-panel">
      <div className="panel-heading"><div><h2>Batch expiry tracking</h2><p>Saved API batches. Expiry status is calculated from the current date; filters apply to this list.</p></div></div>
      <div className="expiry-filters">
        <label className="expiry-filter"><span>Blood group</span><select aria-label="Filter batches by blood group" value={bloodFilter} onChange={event => setBloodFilter(event.target.value)}><option value="">All groups</option>{bloodGroups.map(group => <option key={group} value={group}>{group}</option>)}</select></label>
        <label className="expiry-filter"><span>Expiry status</span><select aria-label="Filter batches by expiry status" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="">All statuses</option><option value="Expiring Soon">Expiring Soon</option><option value="Expired">Expired</option><option value="Safe">Safe</option></select></label>
      </div>
      <div className="table-wrap expiry-table-wrap"><table className="expiry-table">
        <thead><tr><th>BATCH</th><th>BLOOD GROUP</th><th>UNITS</th><th>COLLECTION DATE</th><th>EXPIRY DATE</th><th>STATUS</th></tr></thead>
        <tbody>{filteredBatches.map(batch => <tr key={batch.id}>
          <td><strong>{batch.id}</strong></td>
          <td><span className="blood-type">{batch.group}</span></td>
          <td>{batch.units}</td>
          <td>{formatDate(batch.collectedOn)}</td>
          <td>{formatDate(batch.expiresOn)}</td>
          <td><span className={`expiry-status expiry-status-${batch.status === 'Expiring Soon' ? 'soon' : batch.status.toLowerCase()}`}>{batch.status}</span></td>
        </tr>)}
        {filteredBatches.length === 0 && <tr><td colSpan="6" className="empty-state">No batches match these filters.</td></tr>}</tbody>
      </table></div>
    </section>
  </div>
}

export default BloodInventoryPage
