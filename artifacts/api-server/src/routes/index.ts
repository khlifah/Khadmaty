import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import dashboardRouter from "./dashboard";
import providersRouter from "./providers";
import customersRouter from "./customers";
import servicesRouter from "./services";
import ordersRouter from "./orders";
import reportsRouter from "./reports";
import auditRouter from "./audit";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use("/dashboard", dashboardRouter);
router.use("/providers", providersRouter);
router.use(customersRouter);
router.use("/services", servicesRouter);
router.use("/orders", ordersRouter);
router.use("/reports", reportsRouter);
router.use("/audit-logs", auditRouter);

export default router;
