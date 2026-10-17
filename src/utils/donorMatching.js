const compatibleDonorGroups = {
  'A+': ['A+', 'A-', 'O+', 'O-'],
  'A-': ['A-', 'O-'],
  'B+': ['B+', 'B-', 'O+', 'O-'],
  'B-': ['B-', 'O-'],
  'AB+': ['AB+', 'AB-', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-'],
  'AB-': ['AB-', 'A-', 'B-', 'O-'],
  'O+': ['O+', 'O-'],
  'O-': ['O-'],
}

function normalizeBloodGroup(group = '') {
  return group.replaceAll('−', '-').trim().toUpperCase()
}

export function getMatchingDonors(request, donors) {
  const requestGroup = normalizeBloodGroup(request.blood)
  const compatibleGroups = compatibleDonorGroups[requestGroup] || []
  const requestCity = (request.city || '').trim().toLocaleLowerCase()
  return donors
    .filter(donor => donor.availability === 'Available' && compatibleGroups.includes(normalizeBloodGroup(donor.blood)))
    .map(donor => {
      const sameCity = Boolean(requestCity) && donor.city.trim().toLocaleLowerCase() === requestCity
      const reason = sameCity
        ? `Compatible ${donor.blood} donor for ${request.blood}; same city as the request.`
        : requestCity
          ? `Compatible ${donor.blood} donor for ${request.blood}; donor is in ${donor.city}, request is in ${request.city}.`
          : `Compatible ${donor.blood} donor for ${request.blood}; the request does not specify a city.`
      return { donor, sameCity, reason }
    })
    .sort((first, second) => Number(second.sameCity) - Number(first.sameCity))
}
