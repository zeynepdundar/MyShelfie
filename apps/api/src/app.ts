import express, { type Express } from "express";
import cors from "cors";

import { env } from "./env.js";
import { requireAuth } from "./middleware/auth.js";
import { clientInfo, trackActivity } from "./middleware/client.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { healthRouter } from "./routes/health.js";
import { booksRouter } from "./routes/books.js";
import { meRouter } from "./routes/me.js";
import { catalogRouter } from "./routes/catalog.js";
import { goalsRouter, readingDaysRouter } from "./routes/goals.js";

/**
 * Uygulamayı kurar ama dinlemeye başlamaz — testlerde de aynı örnek kullanılır.
 * Veritabanı ve Firebase bağlantıları tembel olduğu için burada hiçbir dış
 * servise bağlanılmaz.
 */
export function createApp(): Express {
  const app = express();

  app.disable("x-powered-by");
  // Barındırma ortamı (Render, Fly, Railway…) bir proxy arkasında çalıştırır.
  if (env.isProduction) app.set("trust proxy", 1);

  app.use(cors({ origin: env.corsOrigins }));
  // Toplu içe aktarma (2000 kitap + alıntılar) için 1 MB dar kalıyordu.
  app.use(express.json({ limit: "5mb" }));

  // Hangi istemciden (web / ios / android) geldiği; X-Client başlığı.
  app.use(clientInfo);

  app.use(healthRouter);

  // Oturum + platform bazında son aktiflik (günde bir yazma)
  const signedIn = [requireAuth, trackActivity];
  app.use("/api/me", signedIn, meRouter);
  app.use("/api/books", signedIn, booksRouter);
  app.use("/api/catalog", signedIn, catalogRouter);
  app.use("/api/goals", signedIn, goalsRouter);
  app.use("/api/reading-days", signedIn, readingDaysRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
