import mongoose from "mongoose";
import userSchema from "./schema";

const userModel = mongoose.model("User", userSchema);

export default userModel;