import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

// Save product details in PostgreSQL
export const createProduct = async (productData) => {
  const response = await axios.post(`${API_URL}/shop/createProduct`, productData);
  return response.data;
};

export const getAllProducts = async () => {
  try {
    const response = await axios.get(`${API_URL}/shop/getAllProducts`);
    return response.data;
  } catch (error) {
    console.error("Error fetching products:", error);
    throw error;
  }
};

export const getProductById = async (id) => {
  try {
    const response = await axios.get(`${API_URL}/shop/${id}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching product by id:", error);
    throw error;
  }
};

export const updateProduct = async (id, productData) => {
  try {
    const response = await axios.put(`${API_URL}/shop/updateProduct/${id}`, productData);
    return response.data;
  } catch (error) {
    console.error("Error updating product:", error);
    throw error;
  }
};

export const deleteProduct = async (id) => {
  try {
    const response = await axios.delete(`${API_URL}/shop/deleteProduct/${id}`);
    return response.data;
  } catch (error) {
    console.error("Error deleting product:", error);
    throw error;
  }
};

export const getCartItems = async (userId) => {
  try {
    const response = await axios.get(`${API_URL}/shop/getCartItems?userId=${userId}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching cart items:", error);
    throw error;
  }
};

export const addToCart = async ({ userId, productId, productName, productPrice }) => {
  try {
    const response = await axios.post(`${API_URL}/shop/addToCart`, { userId, productId, productName, productPrice });
    return response.data;
  } catch (error) {
    console.error("Error adding to cart:", error);
    throw error;
  }
};

export const removeFromCart = async (cartId) => {
  try {
    const response = await axios.delete(`${API_URL}/shop/cart/${cartId}`);
    return response.data;
  } catch (error) {
    console.error("Error removing from cart:", error);
    throw error;
  }
};

export const updateCartQuantity = async (cartId, quantity) => {
  try {
    const response = await axios.put(`${API_URL}/shop/cart/${cartId}`, { quantity });
    return response.data;
  } catch (error) {
    console.error("Error updating cart quantity:", error);
    throw error;
  }
};