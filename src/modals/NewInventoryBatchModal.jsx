import { useEffect, useState } from 'react'
import Icon from '../components/ui/Icon.jsx'
import { bloodGroups } from '../data/demoData.js'

function NewInventoryBatchModal({ close, addBatch }) {
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [today] = useState(() => {
    const date = new Date()
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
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
    const batch = {
      group: String(form.get('group') || ''),
      units: Number(form.get('units')),
      collectedOn: String(form.get('collectedOn') || ''),
      expiresOn: String(form.get('expiresOn') || ''),
    }
    if (batch.expiresOn < batch.collectedOn) {
      setError('Expiry date cannot be before the collection date.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await addBatch(batch)
      close()
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  return <div className="modal-backdrop donor-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !saving) close() }}>
    <section className="modal donor-modal" role="dialog" aria-modal="true" aria-labelledby="new-batch-title">
      <div className="modal-heading"><div><span className="eyebrow">LOCAL MONGODB</span><h2 id="new-batch-title">Add inventory batch</h2></div><button type="button" className="icon-button" onClick={close} aria-label="Close dialog" disabled={saving}><Icon name="close" /></button></div>
      <p className="modal-intro">Add a demo batch to the local database. Use fictional information only; this does not represent operational blood-bank stock.</p>
      <form noValidate onSubmit={submit}>
        <div className="donor-form-grid">
          <label className="donor-field">Blood group<select name="group" defaultValue="" required><option value="" disabled>Select group</option>{bloodGroups.map(group => <option key={group} value={group}>{group}</option>)}</select></label>
          <label className="donor-field">Units<input name="units" type="number" min="1" max="10000" step="1" required /></label>
          <label className="donor-field">Collection date<input name="collectedOn" type="date" max={today} required /></label>
          <label className="donor-field">Expiry date<input name="expiresOn" type="date" min={today} required /></label>
        </div>
        {error && <p className="field-error" role="alert">{error}</p>}
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={close} disabled={saving}>Cancel</button><button type="submit" className="primary-button" disabled={saving}><Icon name="plus" size={17} /> {saving ? 'Saving…' : 'Save batch'}</button></div>
      </form>
    </section>
  </div>
}

export default NewInventoryBatchModal
