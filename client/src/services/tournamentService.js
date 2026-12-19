import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

export const createTournament = async (payload) => {
    try {
        const response = await axios.post(`${API_URL}/tournament/createTournament`, payload);
        return response?.data;
    } catch (error) {
        console.error("createTournament error:", error);
        throw error;
    }
};

export const getAllTournaments = async () => {
    try {
        const response = await axios.get(`${API_URL}/tournament/getAllTournaments`);
        return response?.data;
    } catch (error) {
        console.error("getAllTournaments error:", error);
        throw error;
    }
};

export const updateTournament = async (tournamentId, payload) => {
    try {
        const response = await axios.put(`${API_URL}/tournament/updateTournament/${tournamentId}`, payload);
        return response?.data;
    } catch (error) {
        console.error("updateTournament error:", error);
        throw error;
    }
};

export const deleteTournament = async (tournamentId) => {
    try {
        const response = await axios.delete(`${API_URL}/tournament/deleteTournament/${tournamentId}`);
        return response?.data;
    } catch (error) {
        console.error("deleteTournament error:", error);
        throw error;
    }
};

export const sendTournamentInvites = async (emails, tournamentId, inviterId) => {
    try {
        const response = await axios.post(`${API_URL}/tournament/sendTournamentInvites`, {
            emails,
            tournamentId,
            inviterId
        });
        return response?.data;
    } catch (error) {
        console.error("sendTournamentInvites error:", error);
        throw error;
    }
};

export const confirmInvite = async (tournamentId, email, inviterId) => {
    try {
        const response = await axios.post(`${API_URL}/tournament/confirmInvite`, {
            tournamentId,
            email,
            inviterId
        });
        return response?.data;
    } catch (error) {
        console.error("confirmInvite error:", error);
        throw error;
    }
};

export const getTeamApprovalStatus = async (tournamentId, userId) => {
    try {
        const response = await axios.get(`${API_URL}/tournament/teamApprovalStatus`, {
            params: { tournamentId, userId }
        });
        return response?.data;
    } catch (error) {
        console.error("getTeamApprovalStatus error:", error);
        throw error;
    }
};

export const createTournamentPaymentIntent = async (userId, tournamentId) => {
    try {
        const response = await axios.post(`${API_URL}/payment/createTournamentPaymentIntent`, {
            userId,
            tournamentId
        });
        return response?.data;
    } catch (error) {
        console.error("createTournamentPaymentIntent error:", error);
        throw error;
    }
};

export const confirmStripeTournamentPayment = async (userId, tournamentId, paymentIntentId) => {
    try {
        const response = await axios.post(`${API_URL}/payment/confirmStripeTournamentPayment`, {
            userId,
            tournamentId,
            paymentIntentId
        });
        return response?.data;
    } catch (error) {
        console.error("confirmStripeTournamentPayment error:", error);
        throw error;
    }
};