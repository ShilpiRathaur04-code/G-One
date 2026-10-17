import Icon from '../ui/Icon.jsx'

function RequestTable({ requests, search, setSearch, onFindMatches, onViewAll, showAllLink = true }) {
  const filtered = requests.filter(request => `${request.id} ${request.patient} ${request.blood} ${request.hospital} ${request.city || ''} ${request.contactPerson || ''} ${request.contactPhone || ''}`.toLowerCase().includes(search.toLowerCase()))
  return <section className="panel requests-panel">
    <div className="panel-heading request-heading">
      <div><h2>Recent requests</h2><p>Latest blood requests from your network</p></div>
      {showAllLink && <button className="text-button" onClick={onViewAll}>View all <Icon name="chevron" size={15} /></button>}
    </div>
    <label className="table-search"><Icon name="search" size={16} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search requests..." aria-label="Search requests" /></label>
    <div className="table-wrap">
      <table>
        <thead><tr><th>REQUEST</th><th>BLOOD TYPE</th><th>HOSPITAL</th><th>URGENCY</th><th>TIME</th><th>MATCH</th></tr></thead>
        <tbody>{filtered.map(request => <tr key={request.id}>
          <td><div className="request-person"><span className="avatar">{request.initials}</span><span><strong>{request.id}</strong><small>{request.patient}</small>{request.contactPerson && <small>Contact: {request.contactPerson} · {request.contactPhone}</small>}</span></div></td>
          <td><span className="blood-type">{request.blood}</span><small className="unit-count">{request.units} units</small></td>
          <td className="hospital-cell">{request.hospital}{request.city && <small className="request-subdetail">{request.city}</small>}{request.requiredDate && <small className="request-subdetail">Needed by {request.requiredDate}</small>}</td>
          <td><span className={`urgency urgency-${request.urgency.toLowerCase()}`}><i />{request.urgency}</span></td>
          <td className="time-cell">{request.time}</td>
          <td><button type="button" className="find-matches-button" onClick={() => onFindMatches(request)}>Find matching donors</button></td>
        </tr>)}
        {filtered.length === 0 && <tr><td colSpan="6" className="empty-state">No requests match “{search}”.</td></tr>}</tbody>
      </table>
    </div>
  </section>
}

export default RequestTable
