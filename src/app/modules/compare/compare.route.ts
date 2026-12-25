import { Router } from "express";
import { compareController } from "./compare.controller";
import optionalAuthMiddleware from "../../middleware/optionalAuthMiddleware";

const router = Router();

// Guest-friendly — optionalAuthMiddleware attaches req.user if logged in,
// but never blocks. Guests pass session_id in body/query instead.
router.get(
    "/compare", 
    optionalAuthMiddleware, 
    compareController.getAllOrQueryCompare
);
router.post(
    "/compare", 
    optionalAuthMiddleware, 
    compareController.createCompare
);
router.delete(
    "/compare/:compareId", 
    optionalAuthMiddleware, 
    compareController.deleteCompareItem
);

// Merge endpoint — no auth middleware needed, but validate user_id exists
router.post(
    "/compare/merge", 
    compareController.mergeGuestCompare
);

export const compareRouter = router;