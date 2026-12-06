import type { ClientInfo } from "../middleware/client.js";
import type { AuthUser } from "../services/users.js";

/** requireAuth doğrulamayı geçen isteklere kullanıcıyı ekler. */
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      /** X-Client / X-Signup-Source başlıklarından (middleware/client.ts). */
      client?: ClientInfo;
    }
  }
}

export {};
