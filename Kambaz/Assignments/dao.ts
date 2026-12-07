import { v4 as uuid } from "uuid";
import type db from "../Database";
import model from "./model";

type Fields = Omit<(typeof db.assignments)[number], "_id" | "course">;

export default function AssignmentsDao() {
  const findAssignmentsForCourse = (course: string) => model.find({ course }).lean();
  const findMatches = (id: string, course?: string) => model.find({ _id: id, ...(course ? { course } : {}) }).lean();
  const createAssignment = (course: string, fields: Fields) =>
    model.create({ ...fields, course, _id: uuid() });
  const updateAssignment = (id: string, changes: Partial<Fields>) =>
    model.findByIdAndUpdate(id, { $set: changes }, { returnDocument: "after" }).lean();
  const deleteAssignment = (id: string) => model.deleteOne({ _id: id });
  return { findAssignmentsForCourse, findMatches, createAssignment, updateAssignment, deleteAssignment };
}
