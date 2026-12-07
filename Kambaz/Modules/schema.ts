import mongoose from "mongoose";

const schema = new mongoose.Schema({
  _id: { type: String, required: true },
  name: String, description: String,
  course: { type: String, ref: "Course", index: true },
  lessons: [new mongoose.Schema({ _id: String, name: String, description: String, module: String }, { strict: false })],
}, { collection: "modules", versionKey: false });

export default schema;
