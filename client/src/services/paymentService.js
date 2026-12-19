import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

// Stripe payment services
export const createPaymentIntent = async (userId) => {
    try {
        const response = await axios.post(`${API_URL}/payment/createPaymentIntent`, { userId });
        return response.data;
    } catch (error) {
        console.error("Error creating payment intent:", error);
        throw error;
    }
};

export const confirmStripeOrder = async (userId, paymentIntentId) => {
    try {
        const response = await axios.post(`${API_URL}/payment/confirmStripeOrder`, { userId, paymentIntentId });
        return response.data;
    } catch (error) {
        console.error("Error confirming order:", error);
        throw error;
    }
};

export const createOrderCOD = async (payload) => {
    try {
        const response = await axios.post(`${API_URL}/payment/createOrderCOD`, payload);
        return response?.data;
    } catch (error) {
        console.error("Error creating COD order:", error);
        throw error;
    }
};

export const updateStatus = async (orderId, status) => {
    try {
        const response = await axios.put(`${API_URL}/payment/updateStatus`, { orderId, status });
        return response?.data;
    }
    catch (error) {
        console.error("Error updating status:", error);
        throw error;
    }
}

export const getAllOrders = async () => {
    try {
        const response = await axios.get(`${API_URL}/payment/getAllOrders`);
        return response?.data;
    }
    catch (error) {
        console.error("Error fetching all orders:", error);
        throw error;
    }
}

export const getMyOrders = async (userId) => {
    try {
        const response = await axios.get(`${API_URL}/payment/getMyOrders/${userId}`);
        return response?.data;
    }
    catch (error) {
        console.error("Error fetching user orders:", error);
        throw error;
    }
}

export const getOrderById = async (orderId) => {
    try {
        const response = await axios.get(`${API_URL}/payment/getOrderById/${orderId}`); 
        return response?.data;
    }
    catch (error) {
        console.error("Error fetching order by ID:", error);
        throw error;
    }
}