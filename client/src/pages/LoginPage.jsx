import { useForm } from "react-hook-form"
import toast from "react-hot-toast"
import { yupResolver } from "@hookform/resolvers/yup"
import * as yup from "yup"
import axios from "axios"
import { Helmet } from "react-helmet-async"
import { useState, useEffect, useRef } from "react"
import { useNavigate, useLocation, useSearchParams, Link } from "react-router"
import { setUser } from "../store/authSlice"
import { useDispatch } from "react-redux"
import authFavIcon from "../assets/authFavIcon.png"
import mainLogo from "../assets/mainLogo.png"
import heroCourtImg from "../assets/hero1.png"
import { CheckCircleIcon, TrophyIcon } from "../components/Icons"

const loginSchema = yup.object({
    email: yup.string().email("Please enter a valid email").required("Email is required"),
    password: yup.string().required("Password is required").min(6, "Password must be at least 6 characters"),
    rememberMe: yup.boolean().default(false)
})

export default function LoginPage() {
    const [showPassword, setShowPassword] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const dispatch = useDispatch()
    const API_URL = import.meta.env.VITE_API_URL
    const navigate = useNavigate()
    const location = useLocation()
    const [searchParams] = useSearchParams()
    const shownInviteToastRef = useRef(false)

    const prefillEmail = searchParams.get("email") || ""
    const inviteConfirmed = searchParams.get("inviteConfirmed") === "true"
    const isUnregistered = searchParams.get("unregistered") === "true"
    const rawRedirect = searchParams.get("redirect")
    const safeRedirect = rawRedirect && rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
        ? rawRedirect
        : null
    const from = safeRedirect || location.state?.from || "/"

    const registerParams = new URLSearchParams()
    if (prefillEmail) registerParams.set("email", prefillEmail)
    if (inviteConfirmed) registerParams.set("inviteConfirmed", "true")
    if (safeRedirect) registerParams.set("redirect", safeRedirect)
    const registerHref = registerParams.toString() ? `/register?${registerParams.toString()}` : "/register"

    useEffect(() => {
        if (inviteConfirmed && !shownInviteToastRef.current) {
            shownInviteToastRef.current = true
            toast.success(
                isUnregistered
                    ? "Spot confirmed! Create an account or sign in to continue."
                    : "Spot confirmed! Sign in to view your tournament.",
                { id: "invite-login-toast" }
            )
        }
    }, [inviteConfirmed, isUnregistered])

    const { register, handleSubmit, formState: { errors } } = useForm({
        resolver: yupResolver(loginSchema),
        defaultValues: {
            email: prefillEmail,
            password: "",
            rememberMe: false
        }
    })

    const onSubmit = async (data) => {
        try {
            setIsSubmitting(true)
            const response = await axios.post(`${API_URL}/users/auth/login`, data)
            toast.success(response.data.message || "Logged in successfully!")
            dispatch(setUser(response.data.user))
            navigate(from, { replace: true })
        } catch (error) {
            console.error("Login error:", error)
            toast.error(error?.response?.data?.message || "Invalid email or password")
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div className="min-h-screen w-full flex bg-[#f4f7f5] font-sans text-slate-900 relative overflow-hidden">
            <Helmet>
                <title>Sign In | Padel Pulse</title>
                <link rel="icon" href={`${authFavIcon}?v=1`} />
            </Helmet>

            {/* Ambient Background Glows */}
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-200/30 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-teal-100/50 rounded-full blur-3xl pointer-events-none" />

            {/* Left Hero Showcase - Desktop only */}
            <div className="hidden lg:flex lg:w-1/2 xl:w-7/12 relative overflow-hidden flex-col justify-between p-12 lg:p-16">
                {/* Court Background with dark athletic overlays */}
                <img
                    src={heroCourtImg}
                    alt="Padel Court"
                    className="absolute inset-0 w-full h-full object-cover object-center scale-105 filter brightness-75 contrast-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-emerald-950/40" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(16,185,129,0.2),transparent_70%)]" />

                {/* Center Content / Value Proposition */}
                <div className="relative z-10 max-w-lg space-y-6">
                    <div className="inline-flex items-center gap-2 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold px-3 py-1 rounded-full">
                        <TrophyIcon className="w-3.5 h-3.5" />
                        <span>Pakistan's #1 Padel Community</span>
                    </div>

                    <h2 className="text-4xl xl:text-5xl font-bold text-white leading-tight tracking-tight">
                        Reserve Your Court. <br />
                        <span className="text-emerald-400">
                            Play Without Limits.
                        </span>
                    </h2>

                    <p className="text-slate-300 text-base leading-relaxed">
                        Access state-of-the-art panoramic courts, competitive local tournaments, and professional gear with instant confirmation.
                    </p>

                    {/* Features checklist */}
                    <div className="grid grid-cols-2 gap-3 pt-2">
                        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-200">
                            <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 text-xs">
                                ✓
                            </div>
                            <span>Instant Booking Pass</span>
                        </div>
                        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-200">
                            <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 text-xs">
                                ✓
                            </div>
                            <span>Cash & Card Payments</span>
                        </div>
                        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-200">
                            <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 text-xs">
                                ✓
                            </div>
                            <span>Official Tournaments</span>
                        </div>
                        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-200">
                            <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 text-xs">
                                ✓
                            </div>
                            <span>Pro Gear Shop</span>
                        </div>
                    </div>
                </div>

                {/* Bottom Testimonial / Social Proof Card */}
                <div className="relative z-10 pt-4">
                    <div className="bg-slate-900/60 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex items-center justify-between max-w-md">
                        <div className="flex items-center gap-3">
                            <div className="flex -space-x-2">
                                <span className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-xs font-bold text-slate-950 border-2 border-slate-900">
                                    AP
                                </span>
                                <span className="w-8 h-8 rounded-full bg-teal-500 flex items-center justify-center text-xs font-bold text-slate-950 border-2 border-slate-900">
                                    SK
                                </span>
                                <span className="w-8 h-8 rounded-full bg-cyan-500 flex items-center justify-center text-xs font-bold text-slate-950 border-2 border-slate-900">
                                    MR
                                </span>
                            </div>
                            <div>
                                <p className="text-xs font-bold text-white">2,500+ Active Players</p>
                                <p className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1 mt-0.5">
                                    <CheckCircleIcon className="w-3.5 h-3.5" />
                                    <span>4.9 Member Rating</span>
                                </p>
                            </div>
                        </div>
                        <span className="text-xs font-bold text-slate-400 bg-white/5 px-2.5 py-1 rounded-lg">
                            Verified
                        </span>
                    </div>
                </div>
            </div>

            {/* Right Form Container */}
            <div className="w-full lg:w-1/2 xl:w-5/12 flex items-center justify-center p-6 sm:p-10 lg:p-12 z-10">
                <div className="w-full max-w-md">
                    {/* Top Navigation & Mobile Brand */}
                    <div className="flex items-center justify-between mb-8">
                        <Link
                            to="/"
                            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-emerald-800 transition group cursor-pointer"
                        >
                            <span className="group-hover:-translate-x-1 transition-transform">←</span>
                            <span>Back to Website</span>
                        </Link>
                        <img src={mainLogo} alt="Padel Pulse" className="h-7 w-auto sm:h-8" />
                    </div>

                    {/* Form Card */}
                    <div className="bg-white/95 backdrop-blur-xl border border-slate-200 rounded-2xl p-7 sm:p-9 shadow-xl shadow-slate-900/10">
                        {/* Header */}
                        <div className="mb-7">
                            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-100 px-3 py-1 rounded-full mb-3">
                                <span>🔒</span>
                                <span>Member Sign In</span>
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                                Welcome Back
                            </h1>
                            <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
                                Enter your credentials to access your court reservations and player profile.
                            </p>
                        </div>

                        {/* Login Form */}
                        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                            {/* Email Input */}
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                                    Email Address
                                </label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                                        </svg>
                                    </div>
                                    <input
                                        type="email"
                                        placeholder="player@padelpulse.com"
                                        {...register("email")}
                                        className={`w-full bg-white border ${errors.email ? "border-rose-500 ring-1 ring-rose-500" : "border-slate-300 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"} rounded-xl pl-10 pr-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none transition`}
                                    />
                                </div>
                                {errors.email && (
                                    <p className="text-xs font-medium text-rose-400 mt-1 flex items-center gap-1">
                                        <span>⚠</span> {errors.email.message}
                                    </p>
                                )}
                            </div>

                            {/* Password Input */}
                            <div>
                                <div className="flex justify-between items-center mb-1.5">
                                    <label className="block text-sm font-semibold text-slate-700">
                                        Password
                                    </label>
                                </div>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                        </svg>
                                    </div>
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        placeholder="••••••••"
                                        {...register("password")}
                                        className={`w-full bg-white border ${errors.password ? "border-rose-500 ring-1 ring-rose-500" : "border-slate-300 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"} rounded-xl pl-10 pr-11 py-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none transition`}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 transition cursor-pointer"
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                    >
                                        {showPassword ? (
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                                            </svg>
                                        ) : (
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                            </svg>
                                        )}
                                    </button>
                                </div>
                                {errors.password && (
                                    <p className="text-xs font-medium text-rose-400 mt-1 flex items-center gap-1">
                                        <span>⚠</span> {errors.password.message}
                                    </p>
                                )}
                            </div>

                            {/* Remember Me Option */}
                            <div className="flex items-center justify-between pt-1">
                                <label className="flex items-center gap-2 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        {...register("rememberMe")}
                                        className="w-4 h-4 rounded border-slate-300 bg-white text-emerald-800 focus:ring-emerald-700 focus:ring-offset-white cursor-pointer accent-emerald-800"
                                    />
                                    <span className="text-xs font-medium text-slate-600">Remember me</span>
                                </label>
                                <span className="text-xs text-slate-500 hover:text-emerald-800 transition cursor-pointer">
                                    Need help?
                                </span>
                            </div>

                            {/* Submit Button */}
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full mt-2 bg-emerald-800 hover:bg-emerald-900 text-white font-semibold py-3.5 px-4 rounded-xl shadow-md shadow-emerald-900/15 hover:shadow-lg transition-all duration-200 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer text-sm"
                            >
                                {isSubmitting ? (
                                    <>
                                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        <span>Signing In...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Sign In to Court</span>
                                        <span>→</span>
                                    </>
                                )}
                            </button>
                        </form>

                        {/* Switch to Register */}
                        <div className="mt-6 pt-5 border-t border-slate-200 text-center">
                            <p className="text-xs text-slate-600">
                                New to Padel Pulse?{" "}
                                <Link
                                    to={registerHref}
                                    replace
                                    className="text-emerald-800 hover:text-emerald-950 font-semibold underline underline-offset-2 transition"
                                >
                                    Create an account
                                </Link>
                            </p>
                        </div>
                    </div>

                    {/* Trust footer */}
                    <div className="mt-6 text-center">
                        <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
                            <span>🔒</span>
                            <span>256-Bit SSL Encrypted & Secure Authentication</span>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
