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