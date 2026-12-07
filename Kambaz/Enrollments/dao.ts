import { v4 as uuid } from "uuid";
import model from "./model";
import userModel from "../Users/model";

export default function EnrollmentsDao() {
  const findEnrollmentsForUser = (user: string) => model.find({ user }).lean();

  const findUsersForCourse = async (course: string) => {
    const users = await model.distinct("user", { course });
    return userModel.find({ _id: { $in: users } }).select("-password").lean();
  };

  const enrollUserInCourse = async (user: string, course: string) => {
    try {
      return await model.findOneAndUpdate(
        { user, course }, { $setOnInsert: { _id: uuid() } }, { upsert: true, returnDocument: "after" },
      ).lean();
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      const existing = await model.findOne({ user, course }).lean();
      if (!existing) throw error;
      return existing;
    }
  };

  const unenrollUserFromCourse = (user: string, course: string) => model.deleteMany({ user, course });
  return { findEnrollmentsForUser, findUsersForCourse, enrollUserInCourse, unenrollUserFromCourse };
}
