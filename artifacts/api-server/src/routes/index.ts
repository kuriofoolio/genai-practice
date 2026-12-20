import { Router, type IRouter } from "express";
import healthRouter from "./health";
import designRequestsRouter from "./design-requests";
import commerceRouter from "./commerce";

const router: IRouter = Router();

router.use(healthRouter);
router.use(designRequestsRouter);
router.use(commerceRouter);

export default router;
