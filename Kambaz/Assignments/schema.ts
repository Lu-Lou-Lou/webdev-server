import mongoose from "mongoose";

const schema = new mongoose.Schema({
  _id: { type: String, required: true },
  course: { type: String, ref: "Course", index: true },
  name: String, description: String, points: Number, dueDate: String, availableFrom: String, availableUntil: String,
  group: String, displayGradeAs: String, submissionType: String, assignTo: String, notes: String,
  textEntry: Boolean, websiteUrl: Boolean, mediaRecordings: Boolean, studentAnnotation: Boolean, fileUpload: Boolean,
}, { collection: "assignments", versionKey: false });

export default schema;
