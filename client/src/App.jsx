import { useEffect, useRef } from "react"
import { Route, Routes, Navigate } from "react-router"
import { useDispatch, useSelector } from "react-redux"
import axios from "axios"
import toast, { Toaster } from "react-hot-toast"
import { setUser, setLoading, logoutUser } from "./store/authSlice"
import { Helmet } from "react-helmet-async"
import RegisterPage from "./pages/RegisterPage"
import LoginPage from "./pages/LoginPage"
import LandingPage from "./pages/LandingPage"
import TournamentsPage from "./pages/TournamentsPage"
import AboutPage from "./pages/AboutPage"
import CourtsPage from "./pages/CourtsPage"
import PublicRoute from "./components/PublicRoute"
import ProtectedRoute from "./components/ProtectedRoute"
import ShopPage from "./pages/ShopPage"
import BookingsPage from "./pages/BookingsPage"
import UsersPage from "./pages/UsersPage"
import { socket } from "./socket"

export default function App() {
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)
  const userIdRef = useRef(user?.id)
  const API_URL = import.meta.env.VITE_API_URL

  useEffect(() => {
    userIdRef.current = user?.id
    if (user?.id && socket.connected) {
      socket.emit("join", user.id)
    }
  }, [user?.id])

  useEffect(() => {
    const handleConnect = () => {
      console.log("Connected to server:", socket.id)
      if (userIdRef.current) {
        socket.emit("join", userIdRef.current)
      }
    }

    const handleDisconnect = () => {
      console.log("Disconnected from server")
    }

    const handleNotification = (notification) => {
      toast.success(notification.message)
    }

    socket.on("connect", handleConnect)
    socket.on("disconnect", handleDisconnect)
    socket.on("notification", handleNotification)
    socket.connect()

    return () => {
      socket.off("connect", handleConnect)
      socket.off("disconnect", handleDisconnect)
      socket.off("notification", handleNotification)
      socket.disconnect()
    }
  }, [])

  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const response = await axios.get(`${API_URL}/users/auth/getCurrentUser`)
        dispatch(setUser(response.data.user))
      } catch (error) {
        if (error.response?.status === 401 || error.response?.status === 403) {
          dispatch(logoutUser())
        } else {
          dispatch(setLoading(false))
        }
      }
    }

    fetchCurrentUser()
  }, [dispatch, API_URL])

  return (
    <>
      <Helmet>
        <title>Padel Pulse</title>
      </Helmet>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            background: "#0f172a",
            color: "#ffffff",
            border: "1px solid rgba(16, 185, 129, 0.35)",
            boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 0 15px -2px rgba(16, 185, 129, 0.25)",
            borderRadius: "14px",
            fontSize: "13px",
            fontWeight: "600",
            padding: "12px 18px",
          },
          success: {
            iconTheme: {
              primary: "#10b981",
              secondary: "#ffffff",
            },
          },
          error: {
            iconTheme: {
              primary: "#ef4444",
              secondary: "#ffffff",
            },
          },
        }}
      />
      <Routes>
        <Route element={<PublicRoute />}>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
        </Route>

        <Route path="/" element={<LandingPage />} />
        <Route path="/tournaments" element={<TournamentsPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/courts" element={<CourtsPage />} />
        <Route path="/shop" element={<ShopPage />} />
        <Route path="/bookings" element={<BookingsPage />} />
        <Route path="/users" element={<UsersPage />} />

        <Route element={<ProtectedRoute />}>

        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}