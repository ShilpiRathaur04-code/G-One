import Icon from '../ui/Icon.jsx'
import { monthlyData, weeklyData } from '../../data/demoData.js'

function InventoryChart({ period, setPeriod }) {
  const data = period === 'This week' ? weeklyData : monthlyData
  const days = period === 'This week' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['1–4', '5–8', '9–12', '13–16', '17–20', '21–24', '25–28']
  return <section className="panel inventory-panel">
    <div className="panel-heading">
    <div><h2>Sample inventory trend</h2><p>Illustrative demo values, separate from saved API batches</p></div>
      <button className="select-button" onClick={() => setPeriod(period === 'This week' ? 'This month' : 'This week')}>{period}<Icon name="down" size={15} /></button>
    </div>
    <div className="chart-summary"><strong>542 <span>sample units</span></strong><span className="positive"><Icon name="arrow" size={13} /> 8.4%</span><small>illustrative demo comparison</small></div>
    <div className="chart-area" role="img" aria-label={`${period} sample inventory trend`}>
      <div className="chart-ylabels"><span>200</span><span>150</span><span>100</span><span>50</span><span>0</span></div>
      <div className="chart-content">
        <div className="chart-grid"><i /><i /><i /><i /><i /></div>
        <svg className="line-chart" viewBox="0 0 700 175" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="chart-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#e85665" stopOpacity=".17" /><stop offset="100%" stopColor="#e85665" stopOpacity="0" /></linearGradient></defs>
          <path d={`M ${data.map((value, i) => `${28 + i * 107},${155 - value * 0.775}`).join(' L ')} L 670,175 L 28,175 Z`} fill="url(#chart-fill)" />
          <path d={`M ${data.map((value, i) => `${28 + i * 107},${155 - value * 0.775}`).join(' L ')}`} fill="none" stroke="#e85665" strokeWidth="3" vectorEffect="non-scaling-stroke" />
          {data.map((value, i) => <circle key={i} cx={28 + i * 107} cy={155 - value * 0.775} r="4" fill="#fff" stroke="#e85665" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />)}
        </svg>
        <div className="chart-xlabels">{days.map(day => <span key={day}>{day}</span>)}</div>
      </div>
    </div>
    <div className="chart-legend"><span><i /> Collected units</span><span><i /> Target range</span></div>
  </section>
}

export default InventoryChart
