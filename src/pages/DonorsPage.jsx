import DonorManagement from '../components/donors/DonorManagement.jsx'

function DonorsPage({ donors, donorSearch, setDonorSearch, bloodFilter, setBloodFilter, canReadDonors, canAddDonor, onAddDonor }) {
  return <div className="section-page">
    <DonorManagement donors={donors} search={donorSearch} setSearch={setDonorSearch} bloodFilter={bloodFilter} setBloodFilter={setBloodFilter} canReadDonors={canReadDonors} canAddDonor={canAddDonor} onAddDonor={onAddDonor} />
  </div>
}

export default DonorsPage
