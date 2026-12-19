import { createSlice } from "@reduxjs/toolkit";

const getStoredUser = () => {
    try {
        const stored = localStorage.getItem("padel_user");
        return stored ? JSON.parse(stored) : null;
    } catch {
        return null;
    }
};

const authSlice = createSlice({
    name: "auth",
    initialState: {
        user: getStoredUser(),
        loading: true
    },
    reducers: {
        setUser: (state, action) => {
            state.user = action.payload;
            state.loading = false;
            try {
                if (action.payload) {
                    localStorage.setItem("padel_user", JSON.stringify(action.payload));
                } else {
                    localStorage.removeItem("padel_user");
                }
            } catch (err) {
                console.error("localStorage sync error:", err);
            }
        },
        logoutUser: (state) => {
            state.user = null;
            state.loading = false;
            try {
                localStorage.removeItem("padel_user");
            } catch (err) {
                console.error("localStorage clear error:", err);
            }
        },
        setLoading: (state, action) => {
            state.loading = action.payload;
        }
    },
});

export const { setUser, logoutUser, setLoading } = authSlice.actions;
export default authSlice.reducer;