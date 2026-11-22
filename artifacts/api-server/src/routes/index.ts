import { Router, type IRouter } from "express";
import healthRouter from "./health";
import designRequestsRouter from "./design-requests";

const router: IRouter = Router();

router.use(healthRouter);
router.use(designRequestsRouter);

export default router;
