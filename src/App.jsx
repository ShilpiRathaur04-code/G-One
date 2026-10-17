import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Header from './components/layout/Header.jsx'
import Sidebar from './components/layout/Sidebar.jsx'
import PredictionCard from './components/dashboard/PredictionCard.jsx'
import NewRequestModal from './modals/NewRequestModal.jsx'
import MatchDonorsModal from './modals/MatchDonorsModal.jsx'
import NewDonorModal from './modals/NewDonorModal.jsx'
import NewInventoryBatchModal from './modals/NewInventoryBatchModal.jsx'
import Icon from './components/ui/Icon.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import BloodInventoryPage from './pages/BloodInventoryPage.jsx'
import DonorsPage from './pages/DonorsPage.jsx'
import RequestsPage from './pages/RequestsPage.jsx'
import AccessPage from './pages/AccessPage.jsx'
import { alertsSeed, bloodGroups, cityBloodSupplyDemo, cityHealthRequestsDemo, inventoryDemo } from './data/demoData.js'
import { getMatchingDonors } from './utils/donorMatching.js'
import { createDonor, createInventoryBatch, createRequest, getCurrentUser, getDemandForecast, listDonors, listInventoryBatches, listRequests, logOut } from './api/client.js'
import './App.css'

const navigation = [
  { label: 'Dashboard', icon: 'grid' },
  { label: 'Blood Inventory', icon: 'drop' },
  { label: 'Donors', icon: 'users' },
  { label: 'Requests', icon: 'clipboard' },
  { label: 'Predictions', icon: 'chart' },
  { label: 'Settings', icon: 'settings' },
]

const roleNavigation = {
  Donor: ['Dashboard', 'Requests', 'Blood Inventory', 'Donors', 'Predictions', 'Settings'],
  Hospital: ['Dashboard', 'Requests', 'Blood Inventory', 'Donors', 'Predictions', 'Settings'],
  Patient: ['Dashboard', 'Requests', 'Blood Inventory', 'Predictions', 'Settings'],
  'Blood Bank': ['Dashboard', 'Blood Inventory', 'Requests', 'Donors', 'Predictions', 'Settings'],
  Admin: ['Dashboard', 'Blood Inventory', 'Donors', 'Requests', 'Predictions', 'Settings'],
}

const roleDescriptions = {
  Donor: 'Review requests and inventory records available to your account.',
  Hospital: 'Review saved requests, inventory batches, and donor records.',
  Patient: 'Review your saved requests and recorded inventory batches.',
  'Blood Bank': 'Review saved inventory batches, donors, and requests.',
  Admin: 'Manage all role-protected G-One workspace areas.',
}

const roleActions = {
  Donor: { label: 'Review requests', page: 'Requests' },
  Hospital: { label: 'Review requests', page: 'Requests' },
  Patient: { label: 'View your requests', page: 'Requests' },
  'Blood Bank': { label: 'Open inventory', page: 'Blood Inventory' },
  Admin: { label: 'Open requests', page: 'Requests' },
}

function AlternatePage({ active, demoUser, onNavigate, forecast }) {
  const [notificationsEnabled, setNotificationsEnabled] = useState(true)
  const descriptions = {
    Predictions: ['Demand predictions', 'Explore a scikit-learn demonstration forecast trained on bundled synthetic sample data—not real-world demand or clinical forecasts.'],
    Settings: ['Workspace settings', 'Manage preferences for this local demo workspace.'],
  }
  const [title, text] = descriptions[active]
  if (active === 'Predictions') return <div className="section-page"><div className="page-title"><div><span className="eyebrow">WORKSPACE / PREDICTIONS</span><h1>{title}</h1><p>{text}</p></div><span className="simulated-pill"><i /> SYNTHETIC SAMPLE DATA</span></div><div className="prediction-wide"><PredictionCard forecast={forecast} onOpen={() => onNavigate('Dashboard')} actionLabel="Return to dashboard" /><div className="panel methodology"><span className="stat-icon tone-purple"><Icon name="chart" size={19} /></span><h2>About this demo</h2><p>A scikit-learn RandomForestRegressor is trained on the bundled synthetic weekly-demand CSV. The sample values are fictional and do not represent donors, hospitals, blood banks, or actual demand.</p><div className="methodology-note"><Icon name="pulse" size={17} /><span>Demonstration only—not for medical, emergency, purchasing, or donor-outreach decisions.</span></div></div></div></div>
  const initials = demoUser.name.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()
  return <div className="section-page"><div className="page-title"><div><span className="eyebrow">WORKSPACE / SETTINGS</span><h1>{title}</h1><p>{text}</p></div></div><section className="panel settings-card"><h2>Profile</h2><p>Signed-in account for this local workspace</p><div className="settings-profile"><div className="avatar avatar-profile">{initials}</div><span><strong>{demoUser.name}</strong><small>{demoUser.role} account</small></span></div><div className="setting-row"><span><strong>Sample data mode</strong><small>Some displayed information is fictional.</small></span><span className="simulated-pill"><i /> DEMO DATA</span></div><div className="setting-row"><span><strong>Notifications</strong><small>Interface-only notification preferences.</small></span><button type="button" aria-label="Toggle notifications" aria-pressed={notificationsEnabled} className={notificationsEnabled ? 'toggle-on' : 'toggle-off'} onClick={() => setNotificationsEnabled(enabled => !enabled)}><i /></button></div></section></div>
}

function presentRequest(request) {
  const initials = request.initials || request.hospital.split(/\s+/).map(word => word[0]).join('').slice(0, 2).toUpperCase()
  return { ...request, initials, time: request.time || 'Saved to local database' }
}

function App() {
  const [authReady, setAuthReady] = useState(false)
  const [demoUser, setDemoUser] = useState(null)
  const sessionCheckId = useRef(0)
  const [currentDate, setCurrentDate] = useState(() => new Date())
  const [active, setActive] = useState('Dashboard')
  const [period, setPeriod] = useState('This week')
  const [search, setSearch] = useState('')
  const [donorSearch, setDonorSearch] = useState('')
  const [bloodFilter, setBloodFilter] = useState('')
  const [alerts, setAlerts] = useState(alertsSeed)
  const [requests, setRequests] = useState([])
  const [donors, setDonors] = useState([])
  const [batches, setBatches] = useState([])
  const [apiStatus, setApiStatus] = useState('loading')
  const [apiError, setApiError] = useState('')
  const [forecast, setForecast] = useState({ status: 'loading', data: null, error: '' })
  const [rescueStatuses, setRescueStatuses] = useState({})
  const [rescueMatches, setRescueMatches] = useState({})
  const [acknowledgedRareAlerts, setAcknowledgedRareAlerts] = useState([])
  const [modal, setModal] = useState(false)
  const [donorModal, setDonorModal] = useState(false)
  const [inventoryModal, setInventoryModal] = useState(false)
  const [matchingRequest, setMatchingRequest] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  useEffect(() => {
    const timer = window.setInterval(() => setCurrentDate(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  const clearSessionState = useCallback(() => {
    setDemoUser(null)
    setForecast({ status: 'loading', data: null, error: '' })
    setDonors([])
    setRequests([])
    setBatches([])
    setAlerts(alertsSeed)
    setRescueStatuses({})
    setRescueMatches({})
    setAcknowledgedRareAlerts([])
    setActive('Dashboard')
    setMenuOpen(false)
    setNotificationsOpen(false)
    setModal(false)
    setDonorModal(false)
    setInventoryModal(false)
    setMatchingRequest(null)
    setSearch('')
    setDonorSearch('')
    setBloodFilter('')
  }, [])
  const validateSession = useCallback(async () => {
    const checkId = ++sessionCheckId.current
    setAuthReady(false)
    try {
      const user = await getCurrentUser()
      if (checkId !== sessionCheckId.current) return
      setForecast({ status: 'loading', data: null, error: '' })
      setDemoUser(user)
      setApiError('')
      setApiStatus('loading')
    } catch (error) {
      if (checkId !== sessionCheckId.current) return
      clearSessionState()
      setApiError(error.status === 401 ? '' : error.message)
      setApiStatus(error.status === 401 ? 'loading' : 'error')
    } finally {
      if (checkId === sessionCheckId.current) setAuthReady(true)
    }
  }, [clearSessionState])
  useEffect(() => {
    let active = true
    Promise.resolve().then(() => {
      if (active) return validateSession()
    })
    return () => { active = false }
  }, [validateSession])
  useEffect(() => {
    function revalidateOnHistoryNavigation() {
      void validateSession()
    }
    function revalidateOnPageRestore(event) {
      if (event.persisted) void validateSession()
    }
    window.addEventListener('popstate', revalidateOnHistoryNavigation)
    window.addEventListener('pageshow', revalidateOnPageRestore)
    return () => {
      window.removeEventListener('popstate', revalidateOnHistoryNavigation)
      window.removeEventListener('pageshow', revalidateOnPageRestore)
    }
  }, [validateSession])
  const loadApiData = useCallback(async role => {
    const checkId = sessionCheckId.current
    const canReadDonors = ['Hospital', 'Blood Bank', 'Admin'].includes(role)
    const results = await Promise.allSettled([
      canReadDonors ? listDonors() : Promise.resolve(null),
      listInventoryBatches(),
      listRequests(),
    ])
    if (checkId !== sessionCheckId.current) return
    const failures = []
    if (results[0].status === 'fulfilled' && results[0].value) setDonors(results[0].value)
    else if (results[0].status === 'rejected') failures.push(`Donors: ${results[0].reason.message}`)
    else setDonors([])
    if (results[1].status === 'fulfilled') setBatches(results[1].value)
    else failures.push(`Inventory: ${results[1].reason.message}`)
    if (results[2].status === 'fulfilled') setRequests(results[2].value.map(presentRequest))
    else failures.push(`Requests: ${results[2].reason.message}`)
    if (results.some(result => result.status === 'rejected' && result.reason.status === 401)) {
      sessionCheckId.current += 1
      clearSessionState()
      setApiError('Your session expired. Please log in again.')
      setApiStatus('error')
      return
    }
    setApiError(failures.join(' '))
    setApiStatus(failures.length ? 'error' : 'connected')
  }, [clearSessionState])
  useEffect(() => {
    if (!demoUser) return
    let active = true
    Promise.resolve().then(() => {
      if (active) return loadApiData(demoUser.role)
    }).catch(error => {
      if (!active) return
      setApiError(error.message)
      setApiStatus('error')
    })
    return () => { active = false }
  }, [demoUser, loadApiData])
  useEffect(() => {
    if (!demoUser) return
    let active = true
    getDemandForecast().then(data => {
      if (active) setForecast({ status: 'ready', data, error: '' })
    }).catch(error => {
      if (active) setForecast({ status: 'error', data: null, error: error.message })
    })
    return () => { active = false }
  }, [demoUser])
  const inventory = useMemo(() => {
    const colors = ['#e85c68', '#ee8490', '#7278dc', '#999eed', '#39a98a', '#76c6ae', '#ed9c4d', '#f4be7e']
    const unitsByGroup = new Map()
    for (const batch of batches) {
      unitsByGroup.set(batch.group, (unitsByGroup.get(batch.group) || 0) + batch.units)
    }
    return bloodGroups.map((group, index) => ({
      group,
      units: unitsByGroup.get(group) || 0,
      color: colors[index],
    }))
  }, [batches])
  const totalUnits = useMemo(() => batches.reduce((sum, batch) => sum + batch.units, 0), [batches])
  const openRequestCount = requests.length
  const dashboardDate = currentDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()
  const currentYear = currentDate.getFullYear()
  const roleNavigationItems = demoUser
    ? roleNavigation[demoUser.role].map(label => navigation.find(item => item.label === label))
    : navigation
  const roleAction = roleActions[demoUser?.role]

  function enterSession(user) {
    sessionCheckId.current += 1
    const name = user.name?.trim() || 'Demo User'
    const nextUser = { ...user, name }
    setForecast({ status: 'loading', data: null, error: '' })
    setDemoUser(nextUser)
    setAuthReady(true)
    setApiError('')
    setApiStatus('loading')
    setActive('Dashboard')
  }

  async function logout() {
    let logoutError = ''
    try {
      await logOut()
    } catch (error) {
      logoutError = `Could not confirm server logout: ${error.message}`
    }
    sessionCheckId.current += 1
    clearSessionState()
    setApiError(logoutError)
    setApiStatus(logoutError ? 'error' : 'loading')
    setAuthReady(true)
  }

  async function saveDonor(donor) {
    try {
      const savedDonor = await createDonor(donor)
      setDonors(current => [savedDonor, ...current])
      setApiError('')
      setApiStatus('connected')
      return savedDonor
    } catch (error) {
      setApiError(`Donor was not saved: ${error.message}`)
      setApiStatus('error')
      throw error
    }
  }

  async function saveRequest(request) {
    try {
      const savedRequest = presentRequest(await createRequest(request))
      setRequests(current => [savedRequest, ...current])
      setApiError('')
      setApiStatus('connected')
      return savedRequest
    } catch (error) {
      setApiError(`Request was not saved: ${error.message}`)
      setApiStatus('error')
      throw error
    }
  }

  async function saveInventoryBatch(batch) {
    try {
      const savedBatch = await createInventoryBatch(batch)
      setBatches(current => [savedBatch, ...current])
      setApiError('')
      setApiStatus('connected')
      return savedBatch
    } catch (error) {
      setApiError(`Inventory batch was not saved: ${error.message}`)
      setApiStatus('error')
      throw error
    }
  }

  function findRescueMatches(request) {
    const matches = getMatchingDonors(request, donors)
    setRescueMatches(current => ({ ...current, [request.id]: matches }))
    setRescueStatuses(current => ({
      ...current,
      [request.id]: matches.length ? 'Donor Found' : 'Matching Donors',
    }))
  }

  if (!authReady) return <main className="access-page"><p role="status">Checking your account session…</p></main>
  if (!demoUser) return <AccessPage initialRole="Donor" initialMessage={apiError} onAuthenticated={enterSession} />

  return <div className="app-shell">
    <Sidebar Icon={Icon} navigation={roleNavigationItems} active={active} onNavigate={setActive} open={menuOpen} closeMenu={() => setMenuOpen(false)} requestCount={openRequestCount} profileName={demoUser.name} profileRole={demoUser.role} onLogout={logout} />
    <main className="main-area">
      <Header active={active} Icon={Icon} currentDate={currentDate} onOpenMenu={() => setMenuOpen(true)} notificationsOpen={notificationsOpen} setNotificationsOpen={setNotificationsOpen} onNavigate={setActive} alertCount={alerts.length} />
      <div className="role-demo-banner"><div><span className="role-demo-label">{demoUser.role} workspace</span><span>{roleDescriptions[demoUser.role]}</span><small>Data access is checked by the API. Some information shown remains fictional demo data and is not for medical decisions.</small></div><div className="role-demo-actions"><button type="button" className="role-demo-action" onClick={() => setActive(roleAction.page)}>{roleAction.label}</button></div></div>
      <div className={`api-status-banner ${apiStatus === 'error' ? 'api-status-error' : ''}`} role={apiStatus === 'error' ? 'alert' : 'status'}>
        <span>{apiStatus === 'loading' ? 'Connecting to the local MongoDB API…' : apiStatus === 'connected' ? 'Local MongoDB API connected. Saved donors, requests, and inventory batches below come from the API; demo charts are labelled separately.' : `Some saved API data could not be loaded. Demo-only charts are separate from database records. ${apiError}`}</span>
        {apiStatus === 'error' && <button type="button" onClick={() => { setApiStatus('loading'); loadApiData(demoUser.role) }}>Retry connection</button>}
      </div>
      {active === 'Dashboard' ? <DashboardPage
        dashboardDate={dashboardDate}
        onNewRequest={() => setModal(true)}
        onNavigate={setActive}
        totalUnits={totalUnits}
        period={period}
        setPeriod={setPeriod}
        alerts={alerts}
        dismissAlert={id => setAlerts(current => current.filter(alert => alert.id !== id))}
        requests={requests}
        search={search}
        setSearch={setSearch}
        onFindMatches={setMatchingRequest}
        onViewAllRequests={() => setActive('Requests')}
        currentYear={currentYear}
        workspaceRole={demoUser.role}
        donors={donors}
        inventory={inventory}
        batches={batches}
        onAddDonor={() => setDonorModal(true)}
        citySupply={cityBloodSupplyDemo}
        cityHealthRequests={cityHealthRequestsDemo}
        profileName={demoUser.name}
        forecast={forecast}
      /> : <div className="dashboard-content alternate-content">{active === 'Blood Inventory' ? <BloodInventoryPage inventory={inventory} demoInventory={inventoryDemo} batches={batches} currentDate={currentDate} acknowledgedRareAlerts={acknowledgedRareAlerts} onAcknowledgeRareAlert={id => setAcknowledgedRareAlerts(current => current.includes(id) ? current : [...current, id])} canManageInventory={['Blood Bank', 'Admin'].includes(demoUser.role)} onAddBatch={() => setInventoryModal(true)} /> : active === 'Donors' ? <DonorsPage donors={donors} donorSearch={donorSearch} setDonorSearch={setDonorSearch} bloodFilter={bloodFilter} setBloodFilter={setBloodFilter} canReadDonors={['Hospital', 'Blood Bank', 'Admin'].includes(demoUser.role)} canAddDonor={['Hospital', 'Blood Bank', 'Admin'].includes(demoUser.role)} onAddDonor={() => setDonorModal(true)} /> : active === 'Requests' ? <RequestsPage title="Blood requests" text="Requests shown here come from the API and reflect the records available to your account." onNewRequest={() => setModal(true)} canCreateRequest={demoUser.role !== 'Donor'} requests={requests} search={search} setSearch={setSearch} onFindMatches={setMatchingRequest} rescueStatuses={rescueStatuses} rescueMatches={rescueMatches} onFindRescueMatches={findRescueMatches} /> : <AlternatePage active={active} demoUser={demoUser} onNavigate={setActive} forecast={forecast} />}<footer className="app-footer"><span>© {currentYear} G-One Blood Intelligence</span><span><i /> Signed in as {demoUser.role}</span><span>Sample information is illustrative</span></footer></div>}
    </main>
    {modal && <NewRequestModal close={() => setModal(false)} addRequest={saveRequest} role={demoUser.role} accountName={demoUser.name} />}
    {donorModal && <NewDonorModal close={() => setDonorModal(false)} addDonor={saveDonor} />}
    {inventoryModal && <NewInventoryBatchModal close={() => setInventoryModal(false)} addBatch={saveInventoryBatch} />}
    {matchingRequest && <MatchDonorsModal request={matchingRequest} donors={donors} close={() => setMatchingRequest(null)} />}
  </div>
}

export default App
