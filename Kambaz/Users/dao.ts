import { v4 as uuid } from "uuid";
import type db from "../Database";
import enrollmentModel from "../Enrollments/model";
import model from "./model";

export type User = (typeof db.users)[number] & { dob?: string };
export type Credentials = Pick<User, "username" | "password">;
export type UserUpdates = Partial<Omit<User, "_id">>;

export default function UsersDao() {
  const findAllUsers = (role?: string, name?: string) => {
    const pattern = name ? new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : undefined;
    return model.find({
      ...(role ? { role } : {}),
      ...(pattern ? { $or: [{ firstName: pattern }, { lastName: pattern }] } : {}),
    }).select("-password").lean();
  };
  const findUserById = (id: string) => model.findById(id).select("-password").lean();
  const findUserByUsername = (username: string) => model.findOne({ username }).select("-password").lean();
  const findUserByCredentials = (username: string, password: string) =>
    model.findOne({ username, password }).select("-password").lean();

  const createUser = async (fields: Credentials & UserUpdates) => {
    const user = await model.create({
      firstName: "", lastName: "", email: "", role: "STUDENT", loginId: "",
      section: "", lastActivity: "", totalActivity: "",
      ...fields, _id: uuid(),
    });
    const { password: _password, ...profile } = user.toObject();
    return profile;
  };

  const updateUser = (id: string, updates: UserUpdates) =>
    model.findByIdAndUpdate(id, { $set: updates }, { returnDocument: "after", runValidators: true })
      .select("-password").lean();
  const deleteUser = async (id: string) => {
    const result = await model.deleteOne({ _id: id });
    await enrollmentModel.deleteMany({ user: id });
    return result;
  };

  return { findAllUsers, findUserById, findUserByUsername, findUserByCredentials, createUser, updateUser, deleteUser };
}
