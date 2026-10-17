import { useState } from 'react'
import Brand from '../components/layout/Brand.jsx'
import Icon from '../components/ui/Icon.jsx'
import { logIn, signUp } from '../api/client.js'

const roles = [
  { name: 'Donor', detail: 'Explore donor-focused workspace views', icon: 'users' },
  { name: 'Hospital', detail: 'Hospital accounts are provisioned by an administrator', icon: 'pulse' },
  { name: 'Patient', detail: 'Preview a patient-focused workspace', icon: 'heart' },
  { name: 'Blood Bank', detail: 'Blood Bank accounts are provisioned by an administrator', icon: 'drop' },
  { name: 'Admin', detail: 'Admin accounts are provisioned by an administrator', icon: 'settings' },
]

function AccessPage({ initialRole = 'Donor', initialMessage = '', onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [role, setRole] = useState(initialRole)
  const [message, setMessage] = useState(initialMessage)
  const [submitting, setSubmitting] = useState(false)
  const availableRoles = mode === 'signup'
    ? roles.filter(item => ['Donor', 'Patient'].includes(item.name))
    : roles

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') || '').trim()
    const email = String(form.get('email') || '').trim().toLowerCase()
    const password = String(form.get('password') || '')
    const confirmation = String(form.get('confirmPassword') || '')
    if (mode === 'signup' && password !== confirmation) {
      setMessage('Those passwords do not match. Please try again.')
      return
    }
    if (mode === 'signup' && !name) {
      setMessage('Enter your full name to create your account.')
      return
    }

    setSubmitting(true)
    setMessage('')
    try {
      window.localStorage.removeItem('g-one-demo-profiles')
      const user = mode === 'signup'
        ? await signUp({ name, email, password, role })
        : await logIn({ email, password, role })
      onAuthenticated(user)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode)
    setMessage('')
    if (nextMode === 'signup' && !['Donor', 'Patient'].includes(role)) setRole('Donor')
  }

  return <main className="access-page">
    <div className="access-orb access-orb-one" />
    <div className="access-orb access-orb-two" />
    <div className="access-shell">
      <section className="access-story">
        <Brand />
        <div className="access-story-copy">
          <span className="access-kicker"><i /> PREDICTIVE BLOOD INTELLIGENCE</span>
          <h1>Better visibility.<br /><span>Stronger connections.</span></h1>
          <p>Sign in to G-One’s role-based workspace for blood availability, requests, donors, and illustrative city insights.</p>
        </div>
        <div className="access-story-footer"><Icon name="pulse" size={17} /> Role-protected local API · Sample data may be fictional</div>
      </section>

      <section className="access-card" aria-labelledby="access-title">
        <div className="access-card-top">
          <span className="access-demo-tag"><i /> ACCOUNT ACCESS</span>
          <div className="access-tabs" role="tablist" aria-label="Access mode">
            <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'access-tab access-tab-active' : 'access-tab'} onClick={() => changeMode('login')}>Log in</button>
            <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'access-tab access-tab-active' : 'access-tab'} onClick={() => changeMode('signup')}>Sign up</button>
          </div>
        </div>
        <h2 id="access-title">{mode === 'login' ? 'Welcome to G-One' : 'Create your account'}</h2>
        <p className="access-intro">{mode === 'login' ? 'Sign in with the email, password, and role assigned to your account.' : 'Only Donor and Patient accounts can self-register.'}</p>

        <form className="access-form" onSubmit={submit}>
          {mode === 'signup' && <label className="access-field">Full Name
            <span className="access-input-wrap"><Icon name="users" size={17} /><input name="name" autoComplete="name" placeholder="Your full name" minLength="2" maxLength="120" required /></span>
          </label>}
          <label className="access-field">Email address
            <span className="access-input-wrap"><Icon name="mail" size={17} /><input name="email" type="email" autoComplete="email" placeholder="you@example.com" maxLength="254" required /></span>
          </label>
          <label className="access-field">Password
            <span className="access-input-wrap"><Icon name="lock" size={17} /><input name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength="8" maxLength="72" placeholder="At least 8 characters" required /></span>
          </label>
          {mode === 'signup' && <label className="access-field">Confirm password
            <span className="access-input-wrap"><Icon name="lock" size={17} /><input name="confirmPassword" type="password" autoComplete="new-password" minLength="8" maxLength="72" placeholder="Re-enter your password" required /></span>
          </label>}
          <label className="access-field">Role
            <span className="access-input-wrap access-select-wrap"><Icon name="users" size={17} /><select value={role} onChange={event => setRole(event.target.value)} aria-label="Role">{availableRoles.map(item => <option key={item.name} value={item.name}>{item.name}</option>)}</select><Icon name="down" size={16} /></span>
          </label>
          {message && <p className="access-error" role="alert">{message}</p>}
          <button className="primary-button access-submit" type="submit" disabled={submitting}>{submitting ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}<Icon name="arrow" size={16} /></button>
        </form>
        <div className="access-disclaimer"><Icon name="pulse" size={16} /><p><strong>Local account security.</strong> Passwords are hashed by the server and sessions use HTTP-only cookies. Hospital, Blood Bank, and Admin roles require administrator provisioning. Use fictional data only; this local app is not a production medical system.</p></div>
        <div className="access-role-note"><strong>{role}</strong><span>{roles.find(item => item.name === role)?.detail}</span></div>
      </section>
    </div>
  </main>
}

export default AccessPage
