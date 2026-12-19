import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

export const getAllCourts = async () => {
  try {
    const response = await axios.get(`${API_URL}/courts/getAllCourts`);
    return response.data;
  } catch (error) {
    console.error("Error fetching courts:", error);
    throw error;
  }
};

// Save court details in PostgreSQL
export const createCourt = async (courtData) => {
  const response = await axios.post(`${API_URL}/courts/createCourt`, courtData);
  return response.data;
};

export const getCourtById = async (id) => {
  try {
    const response = await axios.get(`${API_URL}/courts/${id}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching court by id:", error);
    throw error;
  }
};

export const updateCourt = async (id, courtData) => {
  try {
    const response = await axios.put(`${API_URL}/courts/${id}`, courtData);
    return response.data;
  } catch (error) {
    console.error("Error updating court:", error);
    throw error;
  }
};

export const deleteCourt = async (id) => {
  try {
    const response = await axios.delete(`${API_URL}/courts/${id}`);
    return response.data;
  } catch (error) {
    console.error("Error deleting court:", error);
    throw error;
  }
};

export const courtBooking = async (userId, courtId, bookingData) => {
  try {
    const response = await axios.post(`${API_URL}/courts/${userId}/${courtId}/bookings`, bookingData);
    return response.data;
  } catch (error) {
    console.error("Error booking court:", error);
    throw error;
  }
};

export const getAllBookings = async () => {
  try {
    const response = await axios.get(`${API_URL}/courts/getAllBookings`);
    return response.data;
  } catch (error) {
    console.error("Error fetching all bookings:", error);
    throw error;
  }
};

export const getMyBookings = async (id) => {
  try {
    const response = await axios.get(`${API_URL}/courts/getMyBookings/${id}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching my bookings:", error);
    throw error;
  }
};

export const getBookingsByCourtId = async (id) => {
  try {
    const response = await axios.get(`${API_URL}/courts/getBookingsByCourtId/${id}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching bookings by court id:", error);
    throw error;
  }
};

export const cancelBooking = async (id, cancelReason) => {
  try {
    const response = await axios.put(`${API_URL}/courts/cancelBooking/${id}`, { cancelReason });
    return response.data;
  } catch (error) {
    console.error("Error cancelling booking:", error);
    throw error;
  }
};

export const addCancelReason = async (id, cancelReason) => {
  try {
    const response = await axios.post(`${API_URL}/courts/addCancelReason/${id}`, { cancelReason });
    return response.data;
  } catch (error) {
    console.error("Error adding cancel reason:", error);
    throw error;
  }
};

export const createCourtPaymentIntent = async (userId, courtId, totalPrice) => {
  try {
    const response = await axios.post(`${API_URL}/payment/createCourtPaymentIntent`, {
      userId,
      courtId,
      totalPrice,
    });
    return response.data;
  } catch (error) {
    console.error("Error creating court payment intent:", error);
    throw error;
  }
};

export const confirmStripeCourtBooking = async (userId, courtId, paymentIntentId, bookingData) => {
  try {
    const response = await axios.post(`${API_URL}/payment/confirmStripeCourtBooking`, {
      userId,
      courtId,
      paymentIntentId,
      bookingData,
    });
    return response.data;
  } catch (error) {
    console.error("Error confirming stripe court booking:", error);
    throw error;
  }
};