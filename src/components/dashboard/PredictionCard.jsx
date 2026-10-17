import Icon from '../ui/Icon.jsx'

function PredictionCard({ forecast, onOpen, actionLabel = 'Explore predictions' }) {
  const predictions = forecast?.data?.predictions || []
  const totalUnits = predictions.reduce((total, item) => total + item.predictedUnits, 0)
  const highestGroup = predictions.reduce((highest, item) => item.predictedUnits > (highest?.predictedUnits || 0) ? item : highest, null)
  const predictionText = forecast?.status === 'loading'
    ? 'Running the sample-trained model…'
    : forecast?.status === 'error'
      ? forecast.error
      : forecast?.status === 'ready'
        ? `The scikit-learn model estimates ${totalUnits} units across the listed groups. ${forecast.data.disclaimer}`
        : 'Forecast data is not available.'

  return <section className="prediction-card">
    <div className="prediction-head"><span className="prediction-icon"><Icon name="chart" size={18} /></span><span className="simulated-pill"><i /> TRAINED DEMO MODEL</span></div>
    <p className="eyebrow">NEXT SAMPLE WEEK FORECAST</p>
    <h2>{forecast?.status === 'ready' ? <>Model estimate: <span>{totalUnits} units</span></> : forecast?.status === 'error' ? 'Forecast unavailable' : 'Generating sample forecast'}</h2>
    <p className="prediction-copy">{predictionText}</p>
    <div className="prediction-bottom"><span><Icon name="pulse" size={16} />{highestGroup ? `${highestGroup.bloodGroup}: ${highestGroup.predictedUnits} units (highest modeled group)` : 'Synthetic sample data only'}</span><button onClick={onOpen}>{actionLabel} <Icon name="chevron" size={14} /></button></div>
  </section>
}

export default PredictionCard
