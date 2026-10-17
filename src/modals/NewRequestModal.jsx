import { useEffect, useState } from 'react'
import Icon from '../components/ui/Icon.jsx'
import { bloodGroups } from '../data/demoData.js'

function NewRequestModal({ close, addRequest, role, accountName }) {
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [minimumRequiredDate] = useState(() => {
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
    const request = {
      patient: String(form.get('patient') || '').trim(),
      hospital: String(form.get('hospital') || '').trim(),
      blood: String(form.get('blood') || ''),
      units: Number(form.get('units')),
      city: String(form.get('city') || '').trim(),
      urgency: String(form.get('urgency') || ''),
      requiredDate: String(form.get('requiredDate') || ''),
      contactPerson: String(form.get('contactPerson') || '').trim(),
      contactPhone: String(form.get('contactPhone') || '').trim(),
    }
    const nextErrors = {}
    if (!request.patient) nextErrors.patient = 'Enter the patient’s name.'
    if (!request.hospital) nextErrors.hospital = 'Enter the hospital name.'
    if (!request.blood) nextErrors.blood = 'Select a required blood group.'
    if (!form.get('units')) nextErrors.units = 'Enter the number of units required.'
    else if (!Number.isInteger(request.units) || request.units < 1 || request.units > 20) nextErrors.units = 'Enter a whole number of units from 1 to 20.'
    if (!request.city) nextErrors.city = 'Enter the city.'
    if (!request.urgency) nextErrors.urgency = 'Select an urgency level.'
    if (!request.requiredDate) nextErrors.requiredDate = 'Select the date the blood is required.'
    else if (request.requiredDate < minimumRequiredDate) nextErrors.requiredDate = 'Choose today or a future date.'
    if (!request.contactPerson) nextErrors.contactPerson = 'Enter a contact person.'
    const phoneDigits = request.contactPhone.replace(/\D/g, '')
    if (!request.contactPhone) nextErrors.contactPhone = 'Enter a contact phone number.'
    else if (!/^[+]?[\d\s().-]+$/.test(request.contactPhone) || phoneDigits.length < 7 || phoneDigits.length > 15) nextErrors.contactPhone = 'Enter a valid phone number (7–15 digits).'
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }
    setSaving(true)
    try {
      await addRequest(request)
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
  function fieldError(field) {
    return errors[field] && <small className="field-error" id={`request-${field}-error`}>{errors[field]}</small>
  }

  return <div className="modal-backdrop request-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !saving) close() }}>
    <section className="modal request-modal" role="dialog" aria-modal="true" aria-labelledby="new-request-title">
      <div className="modal-heading"><div><span className="eyebrow">DEMO WORKSPACE</span><h2 id="new-request-title">Create blood request</h2></div><button type="button" className="icon-button" onClick={close} aria-label="Close dialog"><Icon name="close" /></button></div>
      <p className="modal-intro">Save a sample request to the local MongoDB database. Use fictional information only; this does not contact a real hospital or donor.</p>
      <form noValidate onSubmit={submit} onChange={clearError}>
        <div className="request-form-grid">
          <label className="request-field">Patient name{role === 'Patient' ? <input name="patient" value={accountName} readOnly /> : <input name="patient" autoComplete="name" placeholder="e.g. Alex Morgan" aria-invalid={Boolean(errors.patient)} aria-describedby={errors.patient ? 'request-patient-error' : undefined} />}{fieldError('patient')}</label>
          <label className="request-field">Hospital name<input name="hospital" placeholder="e.g. City General Hospital" aria-invalid={Boolean(errors.hospital)} aria-describedby={errors.hospital ? 'request-hospital-error' : undefined} />{fieldError('hospital')}</label>
          <label className="request-field">Required blood group<select name="blood" defaultValue="" aria-invalid={Boolean(errors.blood)} aria-describedby={errors.blood ? 'request-blood-error' : undefined}><option value="" disabled>Select group</option>{bloodGroups.map(group => <option key={group} value={group}>{group}</option>)}</select>{fieldError('blood')}</label>
          <label className="request-field">Units required<input name="units" type="number" inputMode="numeric" min="1" max="20" placeholder="e.g. 2" aria-invalid={Boolean(errors.units)} aria-describedby={errors.units ? 'request-units-error' : undefined} />{fieldError('units')}</label>
          <label className="request-field">City<input name="city" autoComplete="address-level2" placeholder="e.g. Springfield" aria-invalid={Boolean(errors.city)} aria-describedby={errors.city ? 'request-city-error' : undefined} />{fieldError('city')}</label>
          <label className="request-field">Urgency<select name="urgency" defaultValue="" aria-invalid={Boolean(errors.urgency)} aria-describedby={errors.urgency ? 'request-urgency-error' : undefined}><option value="" disabled>Select urgency</option><option>Normal</option><option>Urgent</option><option>Emergency</option></select>{fieldError('urgency')}</label>
          <label className="request-field">Required date<input name="requiredDate" type="date" min={minimumRequiredDate} aria-invalid={Boolean(errors.requiredDate)} aria-describedby={errors.requiredDate ? 'request-requiredDate-error' : undefined} />{fieldError('requiredDate')}</label>
          <label className="request-field">Contact person<input name="contactPerson" autoComplete="name" placeholder="e.g. Taylor Lee" aria-invalid={Boolean(errors.contactPerson)} aria-describedby={errors.contactPerson ? 'request-contactPerson-error' : undefined} />{fieldError('contactPerson')}</label>
          <label className="request-field request-field-wide">Contact phone number<input name="contactPhone" type="tel" autoComplete="tel" placeholder="e.g. (555) 012-3456" aria-invalid={Boolean(errors.contactPhone)} aria-describedby={errors.contactPhone ? 'request-contactPhone-error' : undefined} />{fieldError('contactPhone')}</label>
        </div>
        {errors.form && <p className="field-error" role="alert">{errors.form}</p>}
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={close} disabled={saving}>Cancel</button><button type="submit" className="primary-button" disabled={saving}><Icon name="plus" size={17} /> {saving ? 'Saving…' : 'Save demo request'}</button></div>
      </form>
    </section>
  </div>
}

export default NewRequestModal
