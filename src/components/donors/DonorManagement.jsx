import Icon from '../ui/Icon.jsx'
import { bloodGroups } from '../../data/demoData.js'

function DonorManagement({ donors, search, setSearch, bloodFilter, setBloodFilter, canReadDonors, canAddDonor, onAddDonor }) {
  const filteredDonors = donors.filter(donor => {
    const matchesSearch = `${donor.name} ${donor.city}`.toLowerCase().includes(search.trim().toLowerCase())
    return matchesSearch && (!bloodFilter || donor.blood === bloodFilter)
  })

  if (!canReadDonors) {
    return <>
      <div className="page-title"><div><span className="eyebrow">WORKSPACE / DONORS</span><h1>Donor network</h1><p>Donor records are not available for your role.</p></div></div>
      <section className="panel"><p>Donor records are restricted by the API and are not loaded for this account.</p></section>
    </>
  }

  return <>
    <div className="page-title"><div><span className="eyebrow">WORKSPACE / DONORS</span><h1>Donor network</h1><p>Donor records returned by the API for your account.</p></div>{canAddDonor && <button className="primary-button" onClick={onAddDonor}><Icon name="plus" size={17} /> Add donor</button>}</div>
    <div className="donor-summary">
      <div className="donor-hero"><div className="stat-icon tone-purple"><Icon name="users" size={20} /></div><strong>{donors.length.toLocaleString()}</strong><span>saved donor records</span><small>Returned by the API</small></div>
      <div className="donor-groups">{['O+', 'A+', 'B+', 'AB+'].map(group => <div key={group}><span className="blood-type">{group}</span><strong>{donors.filter(donor => donor.blood === group).length}</strong><small>saved records</small></div>)}</div>
    </div>
    <section className="panel donor-list-panel">
      <div className="panel-heading"><div><h2>Donor list</h2><p>{filteredDonors.length} of {donors.length} saved records</p></div><span className="simulated-pill"><i /> API DATA</span></div>
      <div className="donor-filters">
        <label className="table-search donor-search"><Icon name="search" size={16} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search name or city..." aria-label="Search donors by name or city" /></label>
        <label className="donor-filter-label"><span>Blood group</span><select aria-label="Filter donors by blood group" value={bloodFilter} onChange={event => setBloodFilter(event.target.value)}><option value="">All groups</option>{bloodGroups.map(group => <option key={group} value={group}>{group}</option>)}</select></label>
      </div>
      <div className="table-wrap donor-table-wrap"><table className="donor-table"><thead><tr><th>DONOR</th><th>BLOOD GROUP</th><th>CITY</th><th>LAST DONATION</th><th>AVAILABILITY</th></tr></thead>
        <tbody>{filteredDonors.map(donor => <tr key={donor.id}>
          <td><div className="request-person"><span className="avatar">{donor.name.split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase()}</span><span><strong>{donor.name}</strong><small>{donor.age} years · {donor.phone}</small></span></div></td>
          <td><span className="blood-type">{donor.blood}</span></td><td className="hospital-cell">{donor.city}</td>
          <td className="time-cell">{donor.lastDonation || 'Not provided'}</td>
          <td><span className={`donor-availability ${donor.availability === 'Available' ? 'donor-available' : 'donor-unavailable'}`}><i />{donor.availability}</span></td>
        </tr>)}
        {filteredDonors.length === 0 && <tr><td colSpan="5" className="empty-state">No donors match your search and filter.</td></tr>}</tbody>
      </table></div>
    </section>
  </>
}

export default DonorManagement
