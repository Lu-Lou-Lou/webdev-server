import courseModel from "../Courses/model";
import type { Express, Request, Response } from "express";
import userModel from "../Users/model";
import EnrollmentsDao from "./dao";
import { requireUser } from "../http";

export default function EnrollmentRoutes(app: Express) {
  const dao = EnrollmentsDao();
  async function target(req: Request<{ uid: string; cid: string }>, res: Response) {
    const { uid, cid } = req.params;
    const userId = uid === "current" ? requireUser(req, res)?._id : uid;
    if (!userId) return;
    if (!(await courseModel.exists({ _id: cid }))) {
      res.status(404).json({ message: "Course not found." });
      return;
    }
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
    if (entry) res.json(await dao.unenrollUserFromCourse(entry.user, entry.course));
  });
}
