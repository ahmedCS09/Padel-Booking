import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

export const getAllUsers = async () => {
    try {
        const response = await axios.get(`${API_URL}/users/auth/getAllUsers`);
        return response?.data?.users || [];
    } catch (error) {
        console.error("Failed to fetch users:", error);
        throw error;
    }
};

export const updateProfile = async (profileData) => {
    try {
        const response = await axios.post(`${API_URL}/users/auth/updateProfile`, profileData);
        return response?.data;
    } catch (error) {
        console.error("Failed to update profile:", error);
        throw error;
    }
};