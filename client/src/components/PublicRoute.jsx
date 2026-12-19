import { useSelector } from "react-redux"
import { Navigate, Outlet, useSearchParams } from "react-router"

export default function PublicRoute() {
    const { user, loading } = useSelector((state) => state.auth)
    const [searchParams] = useSearchParams()
    const isInviteRedirect = searchParams.get("inviteConfirmed") === "true"

    if (loading) {
        return (
            <div className="flex justify-center items-center h-screen">
                <div className="w-10 h-10 border-4 border-green-700 border-t-transparent rounded-full animate-spin"></div>
            </div>
        )
    }

    return user && !isInviteRedirect ? <Navigate to="/" replace /> : <Outlet />
}
