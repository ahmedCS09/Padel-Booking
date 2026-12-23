import jwt from "jsonwebtoken"

export const verifyToken = (req, res, next) => {
    try {
        // Read the token from the cookies
        const token = req.cookies.jwt

        if (!token) {
            return res.status(401).json({ message: "Access denied. No token provided." })
        }

        // Verify the token
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        
        // Attach user info to req.user so controllers can access it
        req.user = decoded 
        next()
    } catch (error) {
        return res.status(403).json({ message: "Invalid or expired token." })
    }
}

// Must run after verifyToken
export const requireAdmin = (req, res, next) => {
    if (req.user?.role !== "admin") {
        return res.status(403).json({ message: "Admin access required." })
    }
    next()
}

// Rejects a request that names another user's ID. Must run after verifyToken.
export const requireSelf = (req, res, next) => {
    const ids = [req.params?.userId, req.body?.userId, req.query?.userId, req.body?.inviterId]
    if (ids.some((id) => id != null && String(id) !== String(req.user?.id))) {
        return res.status(403).json({ message: "You can only access your own account." })
    }
    next()
}
