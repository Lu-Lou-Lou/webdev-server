import mongoose from "mongoose";
import type { User } from "./dao";

const userSchema = new mongoose.Schema<User>(
  {
    _id: { type: String, required: true },
    username: { type: String, required: true, unique: true },
    password: { type: String, select: false },
    firstName: String,
    lastName: String,
    email: String,
    dob: String,
    role: {
      type: String,
      default: "STUDENT",
      enum: ["STUDENT", "FACULTY", "ADMIN", "USER", "TA"],
    },
    loginId: String,
    section: String,
    lastActivity: String,
    totalActivity: String,
  },
  {
    collection: "users",
    versionKey: false,
  }
);

export default userSchema;
