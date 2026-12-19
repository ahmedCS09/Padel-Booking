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

const router = express.Router();

router.post("/createProduct", createProduct);
router.get("/getAllProducts", getAllProducts);
router.get("/getProductById/:id", getProductById);
router.put("/updateProduct/:id", updateProduct);
router.delete("/deleteProduct/:id", deleteProduct);

// Cart routes
router.get("/getCartItems", getCartItems);
router.get("/getCartItems/:userId", getCartItems);
router.post("/addToCart", addToCart);
router.delete("/cart/:id", removeFromCart);
router.put("/cart/:id", updateCartQuantity);

export default router;
