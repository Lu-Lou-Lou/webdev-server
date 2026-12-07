import mongoose from "mongoose";
import express from "express";
import cors from "cors";
import session from "express-session";
import "dotenv/config";
import { randomBytes } from "node:crypto";
import Lab5 from "./Lab5";
import Lab6 from "./Lab6";
import UserRoutes from "./Kambaz/Users/routes";
import CourseRoutes from "./Kambaz/Courses/routes";
import ModuleRoutes from "./Kambaz/Modules/routes";
import AssignmentRoutes from "./Kambaz/Assignments/routes";
import EnrollmentRoutes from "./Kambaz/Enrollments/routes";

const app = express();
const production = (process.env.SERVER_ENV ?? process.env.NODE_ENV) === "production";
const clientOrigin = process.env.CLIENT_URL || "http://localhost:3000";
if (production && (!process.env.SESSION_SECRET || !process.env.CLIENT_URL)) {
  throw new Error("Set both SESSION_SECRET and CLIENT_URL for production.");
}
if (production) app.set("trust proxy", 1);

app.use(cors({
  credentials: true,
  origin: clientOrigin,
}));
app.use("/api", (req, res, next) => {
  const origin = req.get("Origin");
  if (origin && origin !== clientOrigin && !["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    res.status(403).json({ message: "Request origin is not allowed." });
    return;
  }
  next();
});
app.use(session({
  secret: process.env.SESSION_SECRET || randomBytes(32).toString("hex"),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: production ? "none" : "lax", secure: production },
}));
app.use(express.json());

app.get("/", (_req, res) => {
  res.send("Welcome to WebDev Server!");
});

Lab5(app);
Lab6(app);
UserRoutes(app);
CourseRoutes(app);
ModuleRoutes(app);
AssignmentRoutes(app);
EnrollmentRoutes(app);

const port = process.env.PORT || 4000;

const CONNECTION_STRING =
  process.env.DATABASE_CONNECTION_STRING ||
  "mongodb://127.0.0.1:27017/kambaz";

async function startServer() {
  try {
    await mongoose.connect(CONNECTION_STRING, { dbName: "kambaz" });
    console.log("Connected to MongoDB");

    app.listen(port, () => {
      console.log(`Server listening on port ${port}`);
    });
  } catch (error) {
    console.error("MongoDB connection failed.", error instanceof Error ? error.name : "Unknown error");
    process.exit(1);
  }
}

startServer();
