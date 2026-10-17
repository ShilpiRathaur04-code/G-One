import { useEffect } from 'react'
import Icon from '../components/ui/Icon.jsx'
import { getMatchingDonors } from '../utils/donorMatching.js'

function MatchDonorsModal({ request, donors, close }) {
  const matches = getMatchingDonors(request, donors)
  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [close])

  return <div className="modal-backdrop matches-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) close() }}>
    <section className="modal matches-modal" role="dialog" aria-modal="true" aria-labelledby="matches-title">
      <div className="modal-heading"><div><span className="eyebrow">REQUEST {request.id}</span><h2 id="matches-title">Matching donors</h2></div><button type="button" className="icon-button" onClick={close} aria-label="Close dialog"><Icon name="close" /></button></div>
      <p className="modal-intro">Available demo donors compatible with <strong>{request.blood}</strong> for {request.patient}{request.city ? ` in ${request.city}` : ''}. Same-city donors are shown first.</p>
      {matches.length ? <div className="match-list">{matches.map(({ donor, sameCity, reason }) => <article className="match-card" key={donor.id}>
        <div className="match-card-top"><span className="avatar">{donor.name.split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase()}</span><span className="match-person"><strong>{donor.name}</strong><small>{donor.city}</small></span><span className="blood-type">{donor.blood}</span></div>
        <div className="match-detail"><span className="donor-availability donor-available"><i />{donor.availability}</span><span className={`match-reason ${sameCity ? 'match-reason-local' : ''}`}>{sameCity && <Icon name="check" size={14} />}{reason}</span></div>
      </article>)}</div> : <div className="match-empty"><span className="stat-icon tone-orange"><Icon name="users" size={19} /></span><strong>No suitable donors found</strong><p>No available donor in the current demo list has a compatible blood group for this request.</p></div>}
      <div className="matches-disclaimer">Demo matching only. Confirm eligibility and availability through the appropriate real-world process.</div>
      <div className="modal-actions"><button type="button" className="secondary-button" onClick={close}>Close</button></div>
    </section>
  </div>
}

export default MatchDonorsModal
