import courseModel from "../Courses/model";
import type { Express, Request, Response } from "express";
import userModel from "../Users/model";
import EnrollmentsDao from "./dao";
import { requireUser } from "../http";

export default function EnrollmentRoutes(app: Express) {
  const dao = EnrollmentsDao();
  async function target(req: Request<{ uid: string; cid: string }>, res: Response) {
    const user = requireUser(req, res);
    if (!user) return;
    const { uid, cid } = req.params;
    if (uid !== "current" && uid !== user._id && !["ADMIN", "FACULTY"].includes(user.role)) {
      res.status(403).json({ message: "You can only change your own enrollments." });
      return;
    }
    if (!(await courseModel.exists({ _id: cid }))) {
      res.status(404).json({ message: "Course not found." });
      return;
    }
    const userId = uid === "current" ? user._id : uid;
    if (!(await userModel.exists({ _id: userId }))) {
      res.status(404).json({ message: "User not found." });
      return;
    }
    return { user: userId, course: cid };
  }

  app.post("/api/users/:uid/courses/:cid", async (req, res) => {
    const entry = await target(req, res);
    if (entry) res.json(await dao.enrollUserInCourse(entry.user, entry.course));
  });
  app.delete("/api/users/:uid/courses/:cid", async (req, res) => {
    const entry = await target(req, res);
    if (entry) {
      await dao.unenrollUserFromCourse(entry.user, entry.course);
      res.sendStatus(200);
    }
  });
}
