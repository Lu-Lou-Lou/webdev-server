import courseModel from "../Courses/model";
import type { Express } from "express";
import ModulesDao from "./dao";
import { readChanges, requireFaculty } from "../http";

const defaults = { name: "", description: "" };

export default function ModuleRoutes(app: Express) {
  const dao = ModulesDao();
  app.get("/api/courses/:courseId/modules", async (req, res) => {
    res.json(await dao.findModulesForCourse(req.params.courseId));
  });
  app.post("/api/courses/:courseId/modules", async (req, res) => {
    if (!requireFaculty(req, res)) return;
    const { courseId } = req.params;
    if (!(await courseModel.exists({ _id: courseId }))) {
      res.status(404).json({ message: "Course not found." });
      return;
    }
    const changes = readChanges(req.body, defaults);
    if (!changes?.name) {
      res.status(400).json({ message: "Provide a valid module name and description." });
      return;
    }
    res.json(await dao.createModule(courseId, { ...defaults, ...changes }));
  });
  app.put("/api/modules/:moduleId", async (req, res) => {
    if (!requireFaculty(req, res)) return;
    const changes = readChanges(req.body, defaults);
    if (!changes) {
      res.status(400).json({ message: "Provide valid module fields." });
      return;
    }
    const module = await dao.updateModule(req.params.moduleId, changes);
    if (module) res.json(module);
    else res.status(404).json({ message: "Module not found." });
  });
  app.delete("/api/modules/:moduleId", async (req, res) => {
    if (!requireFaculty(req, res)) return;
    if (!(await dao.deleteModule(req.params.moduleId)).deletedCount) {
      res.status(404).json({ message: "Module not found." });
      return;
    }
    res.sendStatus(200);
  });
}
