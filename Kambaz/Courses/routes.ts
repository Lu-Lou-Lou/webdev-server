import type { Express } from "express";
import type { Request, Response } from "express";
import EnrollmentsDao from "../Enrollments/dao";
import CoursesDao from "./dao";
import { readChanges, requireFaculty, requireUser } from "../http";

const defaults = {
  name: "", number: "", description: "", startDate: "", endDate: "",
  department: "", credits: 0, image: "/images/reactjs.jpg",
};

export default function CourseRoutes(app: Express) {
  const dao = CoursesDao();
  app.get("/api/courses", async (_req, res) => res.json(await dao.findAllCourses()));
  app.get("/api/courses/:courseId", async (req, res) => {
    const course = await dao.findCourseById(req.params.courseId);
    if (course) res.json(course);
    else res.status(404).json({ message: "Course not found." });
  });
  app.get("/api/users/:userId/courses", async (req, res) => {
    const { userId } = req.params;
    const id = userId === "current" ? requireUser(req, res)?._id : userId;
    if (id) res.json(await dao.findCoursesForEnrolledUser(id));
  });
  const createCourse = async (req: Request, res: Response) => {
    if (!requireFaculty(req, res)) return;
    const changes = readChanges(req.body, defaults);
    if (!changes?.name) {
      res.status(400).json({ message: "Provide a valid course name and course fields." });
      return;
    }
    res.json(await dao.createCourse({ ...defaults, ...changes }, req.session.currentUser!._id));
  };
  app.post("/api/courses", createCourse);
  app.post("/api/users/current/courses", createCourse);
  app.get("/api/courses/:cid/users", async (req, res) => {
    res.json(await EnrollmentsDao().findUsersForCourse(req.params.cid));
  });
  app.put("/api/courses/:courseId", async (req, res) => {
    if (!requireFaculty(req, res)) return;
    const changes = readChanges(req.body, defaults);
    if (!changes) {
      res.status(400).json({ message: "Provide valid course fields." });
      return;
    }
    const course = await dao.updateCourse(req.params.courseId, changes);
    if (course) res.json(course);
    else res.status(404).json({ message: "Course not found." });
  });
  app.delete("/api/courses/:courseId", async (req, res) => {
    if (!requireFaculty(req, res)) return;
    if (!(await dao.deleteCourse(req.params.courseId)).deletedCount) {
      res.status(404).json({ message: "Course not found." });
      return;
    }
    res.sendStatus(200);
  });
}
