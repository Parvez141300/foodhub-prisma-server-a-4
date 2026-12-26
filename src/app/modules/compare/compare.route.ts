import { Router } from "express";
import { compareController } from "./compare.controller";

const router = Router();

// No middleware — session_id is passed by the client in body/query.
// Compare works for all roles (ADMIN / CUSTOMER / RIDER / PROVIDER / guest).
router.get(
    "/compare", 
    compareController.getAllOrQueryCompare
);
router.post(
    "/compare", 
    compareController.createCompare
);
router.delete(
    "/compare/:compareId", 
    compareController.deleteCompareItem
);

export const compareRouter = router;