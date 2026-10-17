import User from '../models/User.js'

export async function requireAuthentication(request, response, next) {
  if (!request.session?.userId) {
    response.status(401).json({ success: false, message: 'Please log in to continue.' })
    return
  }

  try {
    const user = await User.findById(request.session.userId).lean()
    if (!user || !user.isActive) {
      request.session.destroy(error => {
        if (error) {
          next(error)
          return
        }
        response.status(401).json({ success: false, message: 'This account is unavailable. Please log in again.' })
      })
      return
    }
    request.user = user
    next()
  } catch (error) {
    next(error)
  }
}

export function authorizeRoles(...allowedRoles) {
  return (request, response, next) => {
    if (!request.user || !allowedRoles.includes(request.user.role)) {
      response.status(403).json({ success: false, message: 'Your account role is not allowed to perform this action.' })
      return
    }
    next()
  }
}

export function publicUser(user) {
  return { id: user._id.toString(), name: user.name, email: user.email, role: user.role }
}
