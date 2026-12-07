import courseModel from "../Courses/model";
import type { Express, Request, Response } from "express";
import AssignmentsDao from "./dao";
import { readChanges, requireFaculty } from "../http";

const defaults = {
  name: "", description: "", points: 100, dueDate: "", availableFrom: "", availableUntil: "",
  group: "ASSIGNMENTS", displayGradeAs: "Percentage", submissionType: "Online", assignTo: "Everyone",
  textEntry: false, websiteUrl: false, mediaRecordings: false, studentAnnotation: false, fileUpload: false, notes: "",
};

function assignmentFields(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return body;
  const { title, ...fields } = body as Record<string, unknown>;
  return title === undefined ? fields : { ...fields, name: fields.name ?? title };
}

export default function AssignmentRoutes(app: Express) {
  const dao = AssignmentsDao();
  async function findTarget(req: Request<{ assignmentId: string }>, res: Response) {
    const scope = req.query.courseId;
    if (scope !== undefined && (typeof scope !== "string" || !scope)) {
      res.status(400).json({ message: "Provide a single courseId." });
      return;
    }
    const matches = await dao.findMatches(req.params.assignmentId, scope);
    if (matches.length > 1) {
      res.status(409).json({ message: "Provide courseId to identify this assignment." });
    } else if (!matches.length) {
      res.status(404).json({ message: "Assignment not found." });
    } else {
      return matches[0];
    }
  }
  app.get("/api/courses/:courseId/assignments", async (req, res) => {
    res.json(await dao.findAssignmentsForCourse(req.params.courseId));
  });
  app.post("/api/courses/:courseId/assignments", async (req, res) => {
    if (!requireFaculty(req, res)) return;
    const { courseId } = req.params;
    if (!(await courseModel.exists({ _id: courseId }))) {
      res.status(404).json({ message: "Course not found." });
      return;
    }
    const changes = readChanges(assignmentFields(req.body), defaults);
    if (!changes?.name) {
      res.status(400).json({ message: "Provide a valid assignment name and fields." });
      return;
    }
    res.json(await dao.createAssignment(courseId, { ...defaults, ...changes }));
  });
  app.put("/api/assignments/:assignmentId", async (req, res) => {
    if (!requireFaculty(req, res)) return;
    const item = await findTarget(req, res);
    if (!item) return;
    const changes = readChanges(assignmentFields(req.body), defaults);
    if (!changes) {
      res.status(400).json({ message: "Provide valid assignment fields." });
      return;
    }
    const assignment = await dao.updateAssignment(item._id, changes);
    if (assignment) res.json(assignment);
    else res.status(404).json({ message: "Assignment not found." });
  });
  app.delete("/api/assignments/:assignmentId", async (req, res) => {
    if (!requireFaculty(req, res)) return;
    const item = await findTarget(req, res);
    if (item) {
      await dao.deleteAssignment(item._id);
      res.sendStatus(200);
    }
  });
}
