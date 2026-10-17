import Brand from './Brand.jsx'

function Sidebar({ Icon, navigation, active, onNavigate, open, closeMenu, requestCount, profileName, profileRole, onLogout }) {
  const initials = profileName.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()
  return <>
    {open && <button className="sidebar-scrim" aria-label="Close navigation" onClick={closeMenu} />}
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      <Brand />
      <div className="nav-label">{profileRole.toUpperCase()} DEMO WORKSPACE</div>
      <nav className="side-nav" aria-label="Main navigation">
        {navigation.map(({ label, icon }) => <button key={label} className={`nav-item ${active === label ? 'nav-active' : ''}`} onClick={() => { onNavigate(label); closeMenu() }}>
          <Icon name={icon} size={19} /><span>{label}</span>{label === 'Requests' && <span className="nav-count">{requestCount}</span>}
        </button>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="support-card">
          <div className="support-icon"><Icon name="pulse" size={17} /></div>
          <strong>Need a hand?</strong>
          <span>Open workspace settings and preferences.</span>
          <button onClick={() => { onNavigate('Settings'); closeMenu() }}>Open settings <Icon name="chevron" size={14} /></button>
        </div>
        <div className="profile-area">
          <button className="profile-button" onClick={() => { onNavigate('Settings'); closeMenu() }}>
            <div className="avatar avatar-profile">{initials}</div>
            <span className="profile-copy"><strong>{profileName}</strong><small>{profileRole} account</small></span>
            <Icon name="more" size={18} />
          </button>
          <button className="logout-button" onClick={onLogout}><Icon name="arrow" size={14} /> Logout</button>
        </div>
      </div>
    </aside>
  </>
}

export default Sidebar
