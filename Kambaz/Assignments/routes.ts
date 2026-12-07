import courseModel from "../Courses/model";
import type { Express, Request, Response } from "express";
import AssignmentsDao from "./dao";
import { readChanges } from "../http";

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

function withTitle<T extends { name?: string | null }>(assignment: T) {
  return { ...assignment, title: assignment.name };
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
    const assignments = await dao.findAssignmentsForCourse(req.params.courseId);
    res.json(assignments.map(withTitle));
  });
  app.post("/api/courses/:courseId/assignments", async (req, res) => {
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
    const assignment = await dao.createAssignment(courseId, { ...defaults, ...changes });
    res.json(withTitle(assignment.toObject()));
  });
  app.put("/api/assignments/:assignmentId", async (req, res) => {
    const item = await findTarget(req, res);
    if (!item) return;
    const changes = readChanges(assignmentFields(req.body), defaults);
    if (!changes) {
      res.status(400).json({ message: "Provide valid assignment fields." });
      return;
    }
    const assignment = await dao.updateAssignment(item._id, changes);
    if (assignment) res.json(withTitle(assignment));
    else res.status(404).json({ message: "Assignment not found." });
  });
  app.delete("/api/assignments/:assignmentId", async (req, res) => {
    const item = await findTarget(req, res);
    if (item) {
      res.json(await dao.deleteAssignment(item._id));
    }
  });
}
