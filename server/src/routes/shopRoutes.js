import express from "express";
import {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getCartItems,
  addToCart,
  removeFromCart,
  updateCartQuantity,
} from "../controllers/shop.js";
import { verifyToken, requireAdmin, requireSelf } from "../middlewares/auth.js";

const router = express.Router();

router.post("/createProduct", verifyToken, requireAdmin, createProduct);
router.get("/getAllProducts", getAllProducts);
router.get("/getProductById/:id", getProductById);
router.put("/updateProduct/:id", verifyToken, requireAdmin, updateProduct);
router.delete("/deleteProduct/:id", verifyToken, requireAdmin, deleteProduct);

// Cart routes
router.get("/getCartItems", verifyToken, requireSelf, getCartItems);
router.get("/getCartItems/:userId", verifyToken, requireSelf, getCartItems);
router.post("/addToCart", verifyToken, requireSelf, addToCart);
router.delete("/cart/:id", verifyToken, removeFromCart);
router.put("/cart/:id", verifyToken, updateCartQuantity);

export default router;
