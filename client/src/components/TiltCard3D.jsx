import { useRef, useState } from "react"

export default function TiltCard3D({ children, className = "", glare = true, maxTilt = 8, scale = 1.02 }) {
    const cardRef = useRef(null)
    const [style, setStyle] = useState({
        transform: "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)",
        transition: "transform 0.4s cubic-bezier(0.25, 1, 0.5, 1)",
    })
    const [glareStyle, setGlareStyle] = useState({
        opacity: 0,
        transform: "translate(-50%, -50%)",
    })

    const handleMouseMove = (e) => {
        if (!cardRef.current) return
        const rect = cardRef.current.getBoundingClientRect()
        const x = e.clientX - rect.left
        const y = e.clientY - rect.top

        const centerX = rect.width / 2
        const centerY = rect.height / 2

        const rotateX = ((y - centerY) / centerY) * -maxTilt
        const rotateY = ((x - centerX) / centerX) * maxTilt

        setStyle({
            transform: `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(${scale}, ${scale}, ${scale})`,
            transition: "transform 0.1s ease-out",
        })

        if (glare) {
            setGlareStyle({
                opacity: 0.18,
                transform: `translate(${x}px, ${y}px) translate(-50%, -50%)`,
                transition: "opacity 0.2s ease-out",
            })
        }
    }

    const handleMouseLeave = () => {
        setStyle({
            transform: "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)",
            transition: "transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)",
        })
        if (glare) {
            setGlareStyle((prev) => ({
                ...prev,
                opacity: 0,
                transition: "opacity 0.4s ease-out",
            }))
        }
    }

    return (
        <div
            ref={cardRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={style}
            className={`relative will-change-transform ${className}`}
        >
            {children}
            {glare && (
                <div
                    className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] z-20"
                >
                    <div
                        className="absolute w-64 h-64 rounded-full bg-gradient-to-tr from-emerald-400 via-white to-transparent blur-2xl pointer-events-none"
                        style={glareStyle}
                    />
                </div>
            )}
        </div>
    )
}

