import { Router } from "express";
import { createWallet, getWallets } from "../controllers/wallet.controller.js";
import protect from "../middleware/auth.js";

const router = Router();

router.use(protect); // every route below needs login

router.route("/").get(getWallets).post(createWallet);
router.route("/:id").patch(updateWallet).delete(deleteWallet);
export default router;
