import { Request, Response, NextFunction } from "express";
import { auth } from "../lib/auth";

/**
 * Like authMiddleware, but never blocks.
 * - If a valid better-auth session exists → sets req.user
 * - Otherwise → silently continues (guest mode)
 *
 * The guest's `session_id` is NOT read here — the controller
 * reads it from req.body / req.query. This middleware's only
 * job is "attach user if present, otherwise no-op".
 */
const optionalAuthMiddleware = async (
    req: Request,
    _res: Response,
    next: NextFunction
) => {
    try {
        const session = await auth.api.getSession({
            headers: req.headers,
        });

        if (session?.user) {
            req.user = {
                id: session.user.id,
                name: session.user.name,
                email: session.user.email,
                role: session.user.role as string,
                emailVerified: session.user.emailVerified,
            };
        }
    } catch {
        // Invalid / expired session → treat as guest, don't block
    }

    next(); // always continue
};

export default optionalAuthMiddleware;