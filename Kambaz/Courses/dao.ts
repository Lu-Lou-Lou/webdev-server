import { v4 as uuid } from "uuid";
import type db from "../Database";
import EnrollmentsDao from "../Enrollments/dao";
import enrollmentModel from "../Enrollments/model";
import moduleModel from "../Modules/model";
import assignmentModel from "../Assignments/model";
import model from "./model";

export type Course = (typeof db.courses)[number];
type Fields = Omit<Course, "_id">;

export default function CoursesDao() {
  const enrollments = EnrollmentsDao();
  const findAllCourses = () => model.find().lean();
  const findCourseById = (id: string) => model.findById(id).lean();
  const findCoursesForEnrolledUser = async (id: string) => {
    const entries = await enrollments.findEnrollmentsForUser(id);
    return model.find({ _id: { $in: entries.map(({ course }) => course) } }).lean();
  };
  const createCourse = async (course: Fields, creator?: string) => {
    const created = await model.create({ ...course, _id: uuid() });
    if (creator) {
      try {
        await enrollments.enrollUserInCourse(creator, created._id);
      } catch (error) {
        await deleteCourse(created._id);
        throw error;
      }
    }
    return created;
  };
  const updateCourse = (id: string, changes: Partial<Fields>) =>
    model.findByIdAndUpdate(id, { $set: changes }, { returnDocument: "after" }).lean();

  async function deleteCourse(id: string) {
    const result = await model.deleteOne({ _id: id });
    await Promise.all([
      enrollmentModel.deleteMany({ course: id }),
      moduleModel.deleteMany({ course: id }),
      assignmentModel.deleteMany({ course: id }),
    ]);
    return result;
  }

  return { findAllCourses, findCourseById, findCoursesForEnrolledUser, createCourse, updateCourse, deleteCourse };
}
