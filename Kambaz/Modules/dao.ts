import { v4 as uuid } from "uuid";
import model from "./model";

type Fields = { name: string; description: string };

export default function ModulesDao() {
  const findModulesForCourse = (course: string) => model.find({ course }).lean();
  const createModule = (course: string, fields: Fields) =>
    model.create({ ...fields, _id: uuid(), course, lessons: [] });
  const updateModule = (id: string, changes: Partial<Fields>) =>
    model.findByIdAndUpdate(id, { $set: changes }, { returnDocument: "after" }).lean();
  const deleteModule = (id: string) => model.deleteOne({ _id: id });
  return { findModulesForCourse, createModule, updateModule, deleteModule };
}
