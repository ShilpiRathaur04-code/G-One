export function assertAllowedFields(body, allowedFields) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    const error = new Error('Request body must be a JSON object.')
    error.status = 400
    throw error
  }
  const unexpectedFields = Object.keys(body).filter(field => !allowedFields.includes(field))
  if (unexpectedFields.length) {
    const error = new Error('Request contains unsupported fields.')
    error.status = 400
    throw error
  }
}
