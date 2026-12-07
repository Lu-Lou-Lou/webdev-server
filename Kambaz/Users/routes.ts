import type { Express, Request, Response } from "express";
import UsersDao from "./dao";
import type { Credentials, User, UserUpdates } from "./dao";

function readCredentials(body: unknown): Credentials | null {
  if (!body || typeof body !== "object") return null;
  const { username, password } = body as Record<string, unknown>;
  return typeof username === "string" && username.trim() && typeof password === "string" && password
    ? { username: username.trim(), password }
    : null;
}

const profileFields = ["username", "password", "firstName", "lastName", "email", "dob"] as const;
const peopleFields = [...profileFields, "loginId", "section", "lastActivity", "totalActivity", "role"] as const;
const roles = ["STUDENT", "FACULTY", "ADMIN", "USER", "TA"];

function isDuplicateUsername(error: unknown) {
  return (error as { code?: number }).code === 11000;
}

export default function UserRoutes(app: Express) {
  const dao = UsersDao();
  const startSession = (req: Request, res: Response, user: Omit<User, "password">) => {
    req.session.regenerate((error) => {
      if (error) {
        res.status(500).json({ message: "Unable to start the session." });
        return;
      }
      req.session.currentUser = user;
      res.json(req.session.currentUser);
    });
  };

  const signin = async (req: Request, res: Response) => {
    const credentials = readCredentials(req.body);
    if (!credentials) {
      res.status(400).json({ message: "Username and password are required." });
      return;
    }
    const user = await dao.findUserByCredentials(credentials.username, credentials.password);
    if (!user) {
      res.status(401).json({ message: "Invalid username or password." });
      return;
    }
    startSession(req, res, user);
  };

  const signup = async (req: Request, res: Response) => {
    const credentials = readCredentials(req.body);
    if (!credentials) {
      res.status(400).json({ message: "Username and password are required." });
      return;
    }
    if (await dao.findUserByUsername(credentials.username)) {
      res.status(400).json({ message: "Username already in use" });
      return;
    }
    try {
      startSession(req, res, await dao.createUser(credentials));
    } catch (error) {
      if (!isDuplicateUsername(error)) throw error;
      res.status(400).json({ message: "Username already in use" });
    }
  };

  const updateUser = async (req: Request<{ userId: string }, unknown, unknown>, res: Response) => {
    const { userId } = req.params;
    const currentUser = req.session.currentUser;
    if (!currentUser) {
      res.status(401).json({ message: "Sign in to update your profile." });
      return;
    }
    const isAdmin = currentUser.role === "ADMIN";
    const canManage = isAdmin || (currentUser.role === "FACULTY" &&
      (await dao.findUserById(userId))?.role === "STUDENT");
    if (currentUser._id !== userId && !canManage) {
      res.status(403).json({ message: "You can only update your own profile." });
      return;
    }
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      res.status(400).json({ message: "Provide a profile object." });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const updates: UserUpdates = {};
    for (const field of canManage ? peopleFields : profileFields) {
      if (!Object.hasOwn(body, field)) continue;
      const value = body[field];
      if (typeof value !== "string") {
        res.status(400).json({ message: `Invalid ${field}.` });
        return;
      }
      updates[field] = value;
    }
    if (updates.username !== undefined) {
      updates.username = updates.username.trim();
      if (!updates.username) {
        res.status(400).json({ message: "Username is required." });
        return;
      }
      const existing = await dao.findUserByUsername(updates.username);
      if (existing && existing._id !== userId) {
        res.status(400).json({ message: "Username already in use" });
        return;
      }
    }
    if (updates.password === "") delete updates.password;
    if (updates.role !== undefined && (!roles.includes(updates.role) || currentUser.role !== "ADMIN")) {
      res.status(400).json({ message: "Invalid role change." });
      return;
    }
    let user;
    try {
      user = await dao.updateUser(userId, updates);
    } catch (error) {
      if (!isDuplicateUsername(error)) throw error;
      res.status(400).json({ message: "Username already in use" });
      return;
    }
    if (!user) {
      res.status(404).json({ message: "User not found." });
      return;
    }
    if (currentUser._id === userId) req.session.currentUser = user;
    res.json(user);
  };

  app.post("/api/users/signin", signin);
  app.post("/api/users/signup", signup);
  app.get("/api/users/profile", async (req, res) => {
    res.set("Cache-Control", "no-store");
    const id = req.session.currentUser?._id;
    const user = id ? await dao.findUserById(id) : null;
    if (!user) delete req.session.currentUser;
    if (user) res.json(user);
    else res.status(401).json({ message: "Sign in to view your profile." });
  });
  app.get("/api/users", async (req, res) => {
    const { role, name } = req.query;
    if ((role !== undefined && typeof role !== "string") || (name !== undefined && (typeof name !== "string" || name.length > 100))) {
      res.status(400).json({ message: "Provide valid role and name filters." });
      return;
    }
    res.json(await dao.findAllUsers(role, name?.trim()));
  });
  app.get("/api/users/:userId", async (req, res) => {
    const user = await dao.findUserById(req.params.userId);
    if (user) res.json(user);
    else res.status(404).json({ message: "User not found." });
  });
  app.post("/api/users", async (req, res) => {
    const manager = req.session.currentUser;
    if (!manager || !["ADMIN", "FACULTY"].includes(manager.role)) {
      res.status(manager ? 403 : 401).json({ message: "Faculty access is required." });
      return;
    }
    const credentials = readCredentials(req.body);
    const role = req.body?.role ?? "STUDENT";
    if (!credentials || !roles.includes(role) || (manager.role !== "ADMIN" && role !== "STUDENT")) {
      res.status(400).json({ message: "Provide valid credentials and role." });
      return;
    }
    const fields: UserUpdates = {};
    for (const field of peopleFields) {
      if (field === "role" || field === "username" || field === "password") continue;
      const value = req.body[field];
      if (value === undefined) continue;
      if (typeof value !== "string") {
        res.status(400).json({ message: `Invalid ${field}.` });
        return;
      }
      fields[field] = value;
    }
    try {
      res.json(await dao.createUser({ ...fields, ...credentials, role }));
    } catch (error) {
      if (!isDuplicateUsername(error)) throw error;
      res.status(400).json({ message: "Username already in use" });
    }
  });
  app.put("/api/users/:userId", updateUser);
  app.delete("/api/users/:userId", async (req, res) => {
    const user = req.session.currentUser;
    if (!user || (user.role !== "ADMIN" && user._id !== req.params.userId)) {
      res.status(user ? 403 : 401).json({ message: "You can only delete your own account." });
      return;
    }
    const result = await dao.deleteUser(req.params.userId);
    if (user._id === req.params.userId) delete req.session.currentUser;
    if (result.deletedCount) res.json(result);
    else res.status(404).json({ message: "User not found." });
  });
  app.post("/api/users/signout", (req, res) => {
    const { httpOnly, sameSite, secure } = req.session.cookie;
    req.session.destroy((error) => {
      if (error) {
        res.status(500).json({ message: "Unable to sign out." });
        return;
      }
      res.clearCookie("connect.sid", { httpOnly, sameSite, secure: secure === true });
      res.sendStatus(200);
    });
  });
}
