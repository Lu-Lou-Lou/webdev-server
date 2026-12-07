import type { Express } from "express";
import mongoose from "mongoose";
import TodoRoutes from "./Todos/routes";

export default function Lab6(app: Express) {
  app.get("/lab6/status", (_req, res) => {
    res.set("Cache-Control", "no-store").json({
      mongo: mongoose.connection.readyState === 1,
      note: process.env.DATABASE_CONNECTION_STRING ? "configured" : "not set",
    });
  });
  TodoRoutes(app);
}
