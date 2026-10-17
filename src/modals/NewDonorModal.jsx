import { useEffect, useState } from 'react'
import Icon from '../components/ui/Icon.jsx'
import { bloodGroups } from '../data/demoData.js'

function NewDonorModal({ close, addDonor }) {
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [latestDonationDate] = useState(() => {
    const today = new Date()
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  })

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === 'Escape' && !saving) close()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [close, saving])

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const donor = {
      name: String(form.get('name') || '').trim(),
      age: Number(form.get('age')),
      blood: String(form.get('blood') || ''),
      phone: String(form.get('phone') || '').trim(),
      city: String(form.get('city') || '').trim(),
      lastDonation: String(form.get('lastDonation') || ''),
      availability: String(form.get('availability') || ''),
      consent: form.get('consent') === 'on',
    }
    const nextErrors = {}
    if (!donor.name) nextErrors.name = 'Enter the donor’s full name.'
    if (!form.get('age')) nextErrors.age = 'Enter the donor’s age.'
    else if (!Number.isInteger(donor.age) || donor.age < 1 || donor.age > 120) nextErrors.age = 'Enter a valid age between 1 and 120.'
    if (!donor.blood) nextErrors.blood = 'Select a blood group.'
    const phoneDigits = donor.phone.replace(/\D/g, '')
    if (!donor.phone) nextErrors.phone = 'Enter a phone number.'
    else if (!/^[+]?[\d\s().-]+$/.test(donor.phone) || phoneDigits.length < 7 || phoneDigits.length > 15) nextErrors.phone = 'Enter a valid phone number (7–15 digits).'
    if (!donor.city) nextErrors.city = 'Enter the donor’s city.'
    if (donor.lastDonation && donor.lastDonation > latestDonationDate) nextErrors.lastDonation = 'Last donation date cannot be in the future.'
    if (!donor.availability) nextErrors.availability = 'Select an availability status.'
    if (!donor.consent) nextErrors.consent = 'Consent is required before adding a donor.'
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }
    setSaving(true)
    try {
      await addDonor(donor)
      close()
    } catch (error) {
      setErrors(current => ({ ...current, form: error.message }))
    } finally {
      setSaving(false)
    }
  }

  function clearError(event) {
    const field = event.target.name
    if (errors[field] || errors.form) setErrors(current => ({ ...current, [field]: '', form: '' }))
  }

  return <div className="modal-backdrop donor-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !saving) close() }}>
    <section className="modal donor-modal" role="dialog" aria-modal="true" aria-labelledby="add-donor-title">
      <div className="modal-heading"><div><span className="eyebrow">DEMO WORKSPACE</span><h2 id="add-donor-title">Add donor</h2></div><button type="button" className="icon-button" onClick={close} aria-label="Close dialog"><Icon name="close" /></button></div>
      <p className="modal-intro">Save a donor record to the local MongoDB database. Use fictional information only; this local demo is not an operational donor registry.</p>
      <form noValidate onSubmit={submit} onChange={clearError}>
        <div className="donor-form-grid">
          <label className="donor-field donor-field-wide">Full name<input name="name" autoComplete="name" placeholder="e.g. Alex Morgan" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'donor-name-error' : undefined} />{errors.name && <small className="field-error" id="donor-name-error">{errors.name}</small>}</label>
          <label className="donor-field">Age<input name="age" type="number" inputMode="numeric" min="1" max="120" placeholder="e.g. 28" aria-invalid={Boolean(errors.age)} aria-describedby={errors.age ? 'donor-age-error' : undefined} />{errors.age && <small className="field-error" id="donor-age-error">{errors.age}</small>}</label>
          <label className="donor-field">Blood group<select name="blood" defaultValue="" aria-invalid={Boolean(errors.blood)} aria-describedby={errors.blood ? 'donor-blood-error' : undefined}><option value="" disabled>Select group</option>{bloodGroups.map(group => <option key={group} value={group}>{group}</option>)}</select>{errors.blood && <small className="field-error" id="donor-blood-error">{errors.blood}</small>}</label>
          <label className="donor-field donor-field-wide">Phone number<input name="phone" type="tel" autoComplete="tel" placeholder="e.g. (555) 012-3456" aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'donor-phone-error' : undefined} />{errors.phone && <small className="field-error" id="donor-phone-error">{errors.phone}</small>}</label>
          <label className="donor-field donor-field-wide">City<input name="city" autoComplete="address-level2" placeholder="e.g. Springfield" aria-invalid={Boolean(errors.city)} aria-describedby={errors.city ? 'donor-city-error' : undefined} />{errors.city && <small className="field-error" id="donor-city-error">{errors.city}</small>}</label>
          <label className="donor-field">Last donation date <span className="optional-label">(optional)</span><input name="lastDonation" type="date" max={latestDonationDate} aria-invalid={Boolean(errors.lastDonation)} aria-describedby={errors.lastDonation ? 'donor-lastDonation-error' : undefined} />{errors.lastDonation && <small className="field-error" id="donor-lastDonation-error">{errors.lastDonation}</small>}</label>
          <label className="donor-field">Availability status<select name="availability" defaultValue="Available" aria-invalid={Boolean(errors.availability)} aria-describedby={errors.availability ? 'donor-availability-error' : undefined}><option>Available</option><option>Unavailable</option></select>{errors.availability && <small className="field-error" id="donor-availability-error">{errors.availability}</small>}</label>
        </div>
        <div className={`consent-row ${errors.consent ? 'consent-invalid' : ''}`}><label><input type="checkbox" name="consent" aria-invalid={Boolean(errors.consent)} aria-describedby={errors.consent ? 'donor-consent-error' : undefined} /> <span>I have consent to contact this donor about blood donation.</span></label>{errors.consent && <small className="field-error" id="donor-consent-error">{errors.consent}</small>}</div>
        {errors.form && <p className="field-error" role="alert">{errors.form}</p>}
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={close} disabled={saving}>Cancel</button><button type="submit" className="primary-button" disabled={saving}><Icon name="plus" size={17} /> {saving ? 'Saving…' : 'Save donor'}</button></div>
      </form>
    </section>
  </div>
}

export default NewDonorModal
