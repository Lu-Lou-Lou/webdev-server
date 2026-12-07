import { v4 as uuid } from "uuid";
import model from "./model";

type TodoFields = { title: string; completed: boolean };

export const findTodos = (completed?: boolean) => model.find(completed === undefined ? {} : { completed }).lean();
export const findTodoById = (id: string) => model.findById(id).lean();
export const createTodo = (fields: TodoFields) => model.create({ ...fields, _id: uuid() });
export const updateTodo = (id: string, changes: Partial<TodoFields>) =>
  model.findByIdAndUpdate(id, { $set: changes }, { returnDocument: "after" }).lean();
export const deleteTodo = (id: string) => model.deleteOne({ _id: id });
