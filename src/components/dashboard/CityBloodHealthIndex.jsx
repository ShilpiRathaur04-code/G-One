import { useState } from 'react'

function getCityIndex(availableUnits, requestedUnits) {
  if (requestedUnits === 0) return 100
  return Math.min(100, Math.round((availableUnits / requestedUnits / 4) * 100))
}

function getRiskLevel(index) {
  if (index >= 75) return 'Stable'
  if (index >= 40) return 'Watch'
  return 'Critical'
}

function CityBloodHealthIndex({ citySupply, requests }) {
  const [selectedCity, setSelectedCity] = useState(citySupply[0]?.city || '')
  const selectedSupply = citySupply.find(item => item.city === selectedCity)
  const cityRequests = requests.filter(request =>
    request.city?.trim().toLocaleLowerCase() === selectedCity.toLocaleLowerCase()
  )
  const requestedUnits = cityRequests.reduce((total, request) => total + request.units, 0)
  const index = selectedSupply ? getCityIndex(selectedSupply.availableUnits, requestedUnits) : 0
  const riskLevel = getRiskLevel(index)

  return <section className="panel city-health-panel" aria-labelledby="city-health-heading">
    <div className="panel-heading city-health-heading">
      <div><h2 id="city-health-heading">City Blood Health Index</h2><p>Illustrative score calculated from demo supply and demand only.</p></div>
      <span className="simulated-pill"><i /> DEMO DATA</span>
    </div>
    <label className="city-health-selector">
      <span>Select city</span>
      <select aria-label="Select city for blood health index" value={selectedCity} onChange={event => setSelectedCity(event.target.value)}>
        {citySupply.map(item => <option key={item.city} value={item.city}>{item.city}</option>)}
      </select>
    </label>
    {selectedSupply && <div className="city-health-detail">
      <div className="city-health-score">
        <span className={`city-health-risk city-health-risk-${riskLevel.toLowerCase()}`}>Shortage risk: {riskLevel}</span>
        <strong>{index}<small>/100</small></strong>
        <span>Illustrative health index</span>
      </div>
      <div className="city-health-meter" role="progressbar" aria-label={`${selectedCity} illustrative blood health index`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={index}>
        <span className={`city-health-meter-fill city-health-meter-${riskLevel.toLowerCase()}`} style={{ width: `${index}%` }} />
      </div>
      <div className="city-health-metrics">
        <div><strong>{selectedSupply.availableUnits}</strong><span>Available demo blood units</span></div>
        <div><strong>{cityRequests.length}</strong><span>Open demo requests</span></div>
        <div><strong>{requestedUnits}</strong><span>Demo units requested</span></div>
      </div>
    </div>}
    <div className="city-health-method">
      <strong>How this illustrative index is calculated</strong>
      <p>Score = min(100, round((available demo units ÷ requested demo units) ÷ 4 × 100)). All listed demo request records are counted as open. When a city has no open demo requests, its score is 100. Stable: 75–100; Watch: 40–74; Critical: 0–39.</p>
      <p>City supply allocations are illustrative sample figures and are not reconciled with the inventory totals. This is not real-time city data or a medically validated measure.</p>
    </div>
  </section>
}

export default CityBloodHealthIndex
