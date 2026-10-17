import Icon from '../components/ui/Icon.jsx'
import RequestTable from '../components/dashboard/RequestTable.jsx'

const urgencyPriority = {
  Emergency: 0,
  Urgent: 1,
}

function RequestsPage({ title, text, onNewRequest, canCreateRequest, requests, search, setSearch, onFindMatches, rescueStatuses, rescueMatches, onFindRescueMatches }) {
  const prioritizedRequests = [...requests].sort((first, second) =>
    (urgencyPriority[first.urgency] ?? 2) - (urgencyPriority[second.urgency] ?? 2)
  )
  const urgentRequestCount = requests.filter(request => ['Urgent', 'Emergency'].includes(request.urgency)).length
  const requestedUnits = requests.reduce((total, request) => total + request.units, 0)
  const representedCities = new Set(requests.map(request => request.city?.trim()).filter(Boolean)).size

  return <div className="section-page">
    <div className="page-title"><div><span className="eyebrow">WORKSPACE / REQUESTS</span><h1>{title}</h1><p>{text}</p></div>{canCreateRequest && <button className="primary-button" onClick={onNewRequest}><Icon name="plus" size={17} /> New request</button>}</div>
    <div className="request-summary"><div><strong>{requests.length}</strong><span>Requests returned</span></div><div><strong>{urgentRequestCount}</strong><span>Urgent or emergency</span></div><div><strong>{requestedUnits}</strong><span>Units requested</span></div><div><strong>{representedCities}</strong><span>Cities represented</span></div></div>
    <section className="panel emergency-rescue-panel" aria-labelledby="emergency-rescue-heading">
      <div className="panel-heading emergency-rescue-heading">
        <div><h2 id="emergency-rescue-heading">Request triage</h2><p>Saved API requests prioritized by urgency. Donor matching and status shown here are demo-only and are not saved.</p></div>
        <span className="simulated-pill"><i /> DEMO TOOLS</span>
      </div>
      <div className="rescue-request-list">
        {prioritizedRequests.map(request => {
          const matches = rescueMatches[request.id]
          const status = rescueStatuses[request.id] || 'Open'
          const location = [request.hospital, request.city].filter(Boolean).join(' · ')
          return <article className={`rescue-request-card ${urgencyPriority[request.urgency] === 0 ? 'rescue-request-critical' : urgencyPriority[request.urgency] === 1 ? 'rescue-request-urgent' : ''}`} key={request.id}>
            <div className="rescue-request-top">
              <div className="rescue-request-identity"><span className="blood-type">{request.blood}</span><div><strong>{request.id}</strong><span>{request.units} {request.units === 1 ? 'unit' : 'units'} needed</span></div></div>
              <span className={`urgency urgency-${request.urgency.toLowerCase()}`}><i />{request.urgency}</span>
            </div>
            <p className="rescue-location">{location || 'Location not provided'}</p>
            <div className="rescue-request-actions">
              <span className={`rescue-status rescue-status-${status.toLowerCase().replace(' ', '-')}`}>Status: {status}</span>
              <button type="button" className="find-matches-button" onClick={() => onFindRescueMatches(request)}>Find compatible donors</button>
            </div>
            {matches && <div className="rescue-match-results" aria-live="polite">
              <strong>Available compatible demo donors</strong>
              {matches.length
                ? <ul>{matches.map(({ donor, sameCity }) => <li key={donor.id}><span><strong>{donor.name}</strong><small>{donor.blood} · {donor.city}</small></span>{sameCity && <span className="rescue-local-match">Same city</span>}</li>)}</ul>
                : <p>No compatible available demo donors found in the current list.</p>}
            </div>}
          </article>
        })}
        {prioritizedRequests.length === 0 && <p className="expiry-empty">No requests are available for your account.</p>}
      </div>
      <p className="rescue-demo-disclaimer">Demo only: no real donor has been contacted, and no blood has been reserved or dispatched.</p>
    </section>
    <RequestTable requests={requests} search={search} setSearch={setSearch} onFindMatches={onFindMatches} showAllLink={false} />
  </div>
}

export default RequestsPage
