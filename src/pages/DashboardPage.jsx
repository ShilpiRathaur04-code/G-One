import Alerts from '../components/dashboard/Alerts.jsx'
import InventoryChart from '../components/dashboard/InventoryChart.jsx'
import PredictionCard from '../components/dashboard/PredictionCard.jsx'
import RequestTable from '../components/dashboard/RequestTable.jsx'
import StatCard from '../components/ui/StatCard.jsx'
import Icon from '../components/ui/Icon.jsx'
import CityBloodHealthIndex from '../components/dashboard/CityBloodHealthIndex.jsx'

function RoleDashboard({ role, dashboardDate, onNavigate, onNewRequest, onAddDonor, requests, donors, batches, inventory, totalUnits, citySupply, cityHealthRequests, currentYear, forecast }) {
  const urgentRequests = requests.filter(request => ['Emergency', 'Urgent'].includes(request.urgency))
  const availableDonors = donors.filter(donor => donor.availability === 'Available')
  const stockedGroups = inventory.filter(item => item.units > 0)
  const requestAction = role === 'Hospital' ? 'Open request queue' : role === 'Patient' ? 'See your requests' : 'Review urgent requests'
  const roleData = {
    Donor: {
      stats: [
        ['Requests available', requests.length, 'returned by the API', 'clipboard', 'tone-orange'],
        ['Inventory units recorded', totalUnits.toLocaleString(), 'in saved batches', 'drop', 'tone-red'],
        ['Blood groups with stock records', stockedGroups.length, 'from saved batches', 'drop', 'tone-purple'],
      ],
      actions: [
        ['Review urgent requests', 'See saved requests and demo matching tools.', 'clipboard', () => onNavigate('Requests')],
        ['Check recorded inventory', 'View saved batch totals and expiry dates.', 'drop', () => onNavigate('Blood Inventory')],
        ['View demand outlook', 'Open simulated predictions for the sample network.', 'chart', () => onNavigate('Predictions')],
      ],
      note: 'Request and inventory counts come from API records available to your account. Matching remains a demo interaction.',
    },
    Hospital: {
      stats: [
        ['Requests available', requests.length, 'returned by the API', 'clipboard', 'tone-red'],
        ['Urgent or emergency requests', urgentRequests.length, 'based on saved request urgency', 'pulse', 'tone-orange'],
        ['Inventory units recorded', totalUnits.toLocaleString(), 'in saved batches', 'drop', 'tone-green'],
      ],
      actions: [
        ['Create a request', 'Save a request through the API.', 'plus', onNewRequest],
        [requestAction, 'Review saved requests; matching is simulated.', 'clipboard', () => onNavigate('Requests')],
        ['View inventory batches', 'Review recorded units and expiry dates.', 'drop', () => onNavigate('Blood Inventory')],
      ],
      note: 'Counts use API records available to your role. Creating a request does not contact a hospital, donor, or blood bank.',
    },
    Patient: {
      stats: [
        ['Your requests', requests.length, 'returned by the API', 'clipboard', 'tone-red'],
        ['Urgent or emergency requests', urgentRequests.length, 'based on your saved requests', 'pulse', 'tone-orange'],
        ['Blood groups with stock records', stockedGroups.length, 'from saved batches', 'drop', 'tone-purple'],
      ],
      actions: [
        ['Create a request', 'Save a request through the API.', 'plus', onNewRequest],
        ['See your requests', 'Review requests returned for your account.', 'clipboard', () => onNavigate('Requests')],
        ['View recorded inventory', 'Browse saved batch records and expiry dates.', 'drop', () => onNavigate('Blood Inventory')],
      ],
      note: 'Requests are limited to your account by the API. Inventory values are saved batch records, not confirmed available stock.',
    },
    'Blood Bank': {
      stats: [
        ['Inventory units recorded', totalUnits.toLocaleString(), 'in saved batches', 'drop', 'tone-red'],
        ['Inventory batches', batches.length, 'returned by the API', 'clipboard', 'tone-orange'],
        ['Donor records marked available', availableDonors.length, 'based on saved donor records', 'users', 'tone-purple'],
      ],
      actions: [
        ['Open inventory controls', 'Review stock, expiry, and rare-group alerts.', 'drop', () => onNavigate('Blood Inventory')],
        ['Review saved requests', 'Open request records and demo matching tools.', 'clipboard', () => onNavigate('Requests')],
        ['Add a donor record', 'Save a donor record through the API.', 'plus', onAddDonor],
      ],
      note: 'Counts come from saved inventory and donor records. Recorded units do not guarantee that stock is currently available.',
    },
  }
  const data = roleData[role]
  const heading = role === 'Blood Bank' ? 'Blood bank overview' : `${role} overview`

  return <div className="dashboard-content role-dashboard">
    <div className="page-title dashboard-title"><div><span className="eyebrow">{dashboardDate} · API DATA</span><h1>{heading}</h1><p>Counts below use saved records available to your account. Forecasts use synthetic sample data; matching remains demo-only.</p></div></div>
    <div className="demo-notice"><span className="notice-mark"><Icon name="pulse" size={17} /></span><span><strong>API-backed records</strong> — Counts reflect saved donors, requests, and inventory batches available to your role.</span></div>
    <section className="stats-grid role-stats-grid" aria-label={`${role} overview`}>
      {data.stats.map(([label, value, note, icon, tone]) => <StatCard key={label} label={label} value={value} note={note} icon={icon} tone={tone} change="API data" />)}
    </section>
    <section className="role-quick-actions" aria-labelledby="role-actions-heading">
      <div className="panel-heading"><div><h2 id="role-actions-heading">Quick actions</h2><p>Open a saved-record page or an available API form.</p></div><span className="simulated-pill"><i /> API + DEMO</span></div>
      <div className="role-action-grid">{data.actions.map(([label, detail, icon, action]) => <button type="button" className="role-action-card" key={label} onClick={action}><span className="role-action-icon"><Icon name={icon} size={19} /></span><span className="role-action-copy"><strong>{label}</strong><small>{detail}</small></span><Icon name="chevron" size={16} /></button>)}</div>
    </section>
    <PredictionCard forecast={forecast} onOpen={() => onNavigate('Predictions')} />
    {role === 'Hospital' && <CityBloodHealthIndex citySupply={citySupply} requests={cityHealthRequests} />}
    <p className="role-dashboard-note"><Icon name="pulse" size={15} />{data.note}</p>
    <footer className="app-footer"><span>© {currentYear} G-One Blood Intelligence</span><span><i /> API-backed counts active</span><span>Forecast model uses synthetic sample data</span></footer>
  </div>
}

function DashboardPage({ dashboardDate, onNewRequest, onAddDonor, onNavigate, totalUnits, period, setPeriod, alerts, dismissAlert, requests, donors, batches, inventory, search, setSearch, onFindMatches, onViewAllRequests, currentYear, citySupply, cityHealthRequests, workspaceRole, profileName, forecast }) {
  const displayName = profileName?.trim() || 'Demo User'
  const roleHeadings = {
    Donor: ['Donor workspace', 'Review requests and inventory records available to your account.'],
    Hospital: ['Hospital workspace', 'Review saved requests, inventory batches, and donor records.'],
    Patient: ['Patient workspace', 'Review your saved requests and recorded inventory batches.'],
    'Blood Bank': ['Blood bank workspace', 'Review saved inventory batches, donors, and requests.'],
    Admin: [`Good morning, ${displayName}`, 'Here’s what’s happening across your blood network today.'],
  }
  const [heading, summary] = roleHeadings[workspaceRole] || roleHeadings.Admin
  if (workspaceRole !== 'Admin') {
    return <RoleDashboard role={workspaceRole} dashboardDate={dashboardDate} onNavigate={onNavigate} onNewRequest={onNewRequest} onAddDonor={onAddDonor} requests={requests} donors={donors} batches={batches} inventory={inventory} totalUnits={totalUnits} citySupply={citySupply} cityHealthRequests={cityHealthRequests} currentYear={currentYear} forecast={forecast} />
  }
  return <div className="dashboard-content">
    <div className="page-title dashboard-title"><div><span className="eyebrow">{dashboardDate}</span><h1>{heading} <span className="wave">✦</span></h1><p>{summary}</p></div><button className="primary-button" onClick={onNewRequest}><Icon name="plus" size={17} /> New request</button></div>
    <div className="demo-notice"><span className="notice-mark"><Icon name="pulse" size={17} /></span><span><strong>API-backed counts</strong> — Saved records are shown below; charts and alerts are illustrative. Forecasts use a trained model on synthetic sample data.</span><button onClick={() => onNavigate('Predictions')}>About predictions <Icon name="chevron" size={14} /></button></div>
    <section className="stats-grid" aria-label="Network overview">
      <StatCard label="Inventory units recorded" value={totalUnits.toLocaleString()} note="in saved batches" icon="drop" tone="tone-red" change="API data" />
      <StatCard label="Donor records marked available" value={donors.filter(donor => donor.availability === 'Available').length.toLocaleString()} note="based on saved records" icon="users" tone="tone-purple" change="API data" />
      <StatCard label="Urgent or emergency requests" value={requests.filter(request => ['Urgent', 'Emergency'].includes(request.urgency)).length.toLocaleString()} note="based on saved requests" icon="clipboard" tone="tone-orange" change="API data" />
      <StatCard label="Next sample-week forecast" value={forecast?.status === 'ready' ? forecast.data.predictions.reduce((sum, item) => sum + item.predictedUnits, 0).toLocaleString() : '—'} note="units; trained demo model" icon="chart" tone="tone-green" change="Sample data" />
    </section>
    <CityBloodHealthIndex citySupply={citySupply} requests={cityHealthRequests} />
    <div className="dashboard-grid"><InventoryChart period={period} setPeriod={setPeriod} /><Alerts alerts={alerts} dismiss={dismissAlert} onViewInventory={() => onNavigate('Blood Inventory')} /></div>
    <PredictionCard forecast={forecast} onOpen={() => onNavigate('Predictions')} />
    <RequestTable requests={requests} search={search} setSearch={setSearch} onFindMatches={onFindMatches} onViewAll={onViewAllRequests} />
    <footer className="app-footer"><span>© {currentYear} G-One Blood Intelligence</span><span><i /> API-backed counts active</span><span>Forecast model uses synthetic data</span></footer>
  </div>
}

export default DashboardPage
