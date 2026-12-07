import mongoose from "mongoose";

const schema = new mongoose.Schema({
  _id: { type: String, required: true },
  name: String, number: String, description: String, startDate: String, endDate: String,
  department: String, credits: Number, image: String,
}, { collection: "courses", versionKey: false });

export default schema;
