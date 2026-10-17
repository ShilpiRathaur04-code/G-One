function Header({ active, Icon, currentDate, onOpenMenu, notificationsOpen, setNotificationsOpen, onNavigate, alertCount }) {
  const formattedDate = currentDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  return <header className="topbar">
    <div className="topbar-left"><button className="menu-button icon-button" onClick={onOpenMenu} aria-label="Open navigation"><Icon name="menu" /></button><div className="breadcrumbs"><span>Workspace</span><Icon name="chevron" size={14} /><strong>{active}</strong></div></div>
    <div className="topbar-right"><span className="demo-badge"><i /> DEMO ENVIRONMENT</span><span className="topbar-divider" /><span className="date-label"><Icon name="calendar" size={16} /> {formattedDate}</span><div className="notification-wrap"><button className="icon-button notification-button" aria-label={`${alertCount} demo low-stock alerts`} aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(!notificationsOpen)}><Icon name="bell" />{alertCount > 0 && <i />}</button>{notificationsOpen && <div className="notification-popover"><strong>Demo alerts</strong><p><span className="notification-dot" /> {alertCount} low-stock {alertCount === 1 ? 'alert needs' : 'alerts need'} review.</p><button onClick={() => { onNavigate('Blood Inventory'); setNotificationsOpen(false) }}>View inventory alerts</button></div>}</div></div>
  </header>
}

export default Header
