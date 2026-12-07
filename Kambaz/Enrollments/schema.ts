import mongoose from "mongoose";

const schema = new mongoose.Schema({
  _id: { type: String, required: true },
  user: { type: String, ref: "User", required: true },
  course: { type: String, ref: "Course", required: true },
}, { collection: "enrollments", versionKey: false });

schema.index({ user: 1, course: 1 }, { unique: true });
schema.index({ course: 1 });

export default schema;
