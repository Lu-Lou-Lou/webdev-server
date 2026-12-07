import type { Express } from "express";
import { createTodo, deleteTodo, findTodoById, findTodos, updateTodo } from "./dao";

function readTodo(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const { title, completed } = body as Record<string, unknown>;
  if (title !== undefined && (typeof title !== "string" || !title.trim())) return null;
  if (completed !== undefined && typeof completed !== "boolean") return null;
  return {
    ...(typeof title === "string" ? { title: title.trim() } : {}),
    ...(typeof completed === "boolean" ? { completed } : {}),
  };
}

export default function TodoRoutes(app: Express) {
  const path = "/lab6/todos";
  app.get(path, async (req, res) => {
    const { completed } = req.query;
    if (completed !== undefined && completed !== "true" && completed !== "false") {
      res.status(400).json({ message: "Use completed=true or completed=false." });
      return;
    }
    res.json(await findTodos(completed === undefined ? undefined : completed === "true"));
  });
  app.get(`${path}/:id`, async (req, res) => {
    const todo = await findTodoById(req.params.id);
    if (todo) res.json(todo);
    else res.status(404).json({ message: "Todo not found." });
  });
  app.post(path, async (req, res) => {
    const fields = readTodo(req.body);
    if (!fields?.title) {
      res.status(400).json({ message: "Provide a title and an optional completed flag." });
      return;
    }
    res.json(await createTodo({ title: fields.title, completed: fields.completed ?? false }));
  });
  app.put(`${path}/:id`, async (req, res) => {
    const changes = readTodo(req.body);
    if (!changes || !Object.keys(changes).length) {
      res.status(400).json({ message: "Provide a title or completed flag." });
      return;
    }
    const todo = await updateTodo(req.params.id, changes);
    if (todo) res.json(todo);
    else res.status(404).json({ message: "Todo not found." });
  });
  app.delete(`${path}/:id`, async (req, res) => {
    const result = await deleteTodo(req.params.id);
    if (result.deletedCount) res.json(result);
    else res.status(404).json({ message: "Todo not found." });
  });
}
