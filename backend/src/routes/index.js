import walletRoutes from "./wallet.routes.js";
import authRoutes from "./auth.routes.js";

router.use("/wallets", walletRoutes);
router.use("auth", authRoutes);
