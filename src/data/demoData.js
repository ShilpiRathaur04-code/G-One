export const inventoryDemo = [
  { group: 'A+', units: 124, status: 'Healthy', color: '#e85c68' },
  { group: 'A−', units: 38, status: 'Healthy', color: '#ee8490' },
  { group: 'B+', units: 96, status: 'Healthy', color: '#7278dc' },
  { group: 'B−', units: 21, status: 'Low stock', color: '#999eed' },
  { group: 'AB+', units: 52, status: 'Healthy', color: '#39a98a' },
  { group: 'AB−', units: 14, status: 'Critical', color: '#76c6ae' },
  { group: 'O+', units: 168, status: 'Healthy', color: '#ed9c4d' },
  { group: 'O−', units: 29, status: 'Low stock', color: '#f4be7e' },
]

export const cityBloodSupplyDemo = [
  { city: 'Springfield', availableUnits: 16 },
  { city: 'Riverside', availableUnits: 6 },
  { city: 'Lakeside', availableUnits: 5 },
  { city: 'Northside', availableUnits: 3 },
]

export const cityHealthRequestsDemo = [
  { id: 'REQ-2481', patient: 'Patient #PT-1042', blood: 'O−', units: 2, hospital: 'City General Hospital', city: 'Springfield', time: '12 min ago', urgency: 'Critical', initials: 'CG' },
  { id: 'REQ-2480', patient: 'Patient #PT-2087', blood: 'AB+', units: 1, hospital: 'St. Mary’s Medical Center', city: 'Lakeside', time: '38 min ago', urgency: 'Urgent', initials: 'SM' },
  { id: 'REQ-2479', patient: 'Patient #PT-1834', blood: 'B−', units: 3, hospital: 'Riverside Health', city: 'Riverside', time: '1 hr ago', urgency: 'Urgent', initials: 'RH' },
  { id: 'REQ-2478', patient: 'Patient #PT-0916', blood: 'A+', units: 2, hospital: 'Northside Hospital', city: 'Northside', time: '2 hrs ago', urgency: 'Routine', initials: 'NH' },
]

export const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

export const alertsSeed = [
  { id: 1, group: 'AB−', text: 'Only 14 units remaining', level: 'critical' },
  { id: 2, group: 'B−', text: 'Below recommended threshold (25 units)', level: 'warning' },
  { id: 3, group: 'O−', text: 'High demand expected this week', level: 'warning' },
]

export const weeklyData = [42, 55, 48, 72, 61, 83, 68]
export const monthlyData = [53, 42, 68, 57, 81, 63, 75]
