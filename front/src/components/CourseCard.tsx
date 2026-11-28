import type { Course } from "../types.ts";

type Props = { course: Course };

export function CourseCard({ course }: Props) {
  return (
    <div className="rounded border p-1 text-xs">
      <p className="font-bold">{course.name}</p>
      <p>{course.room}</p>
      <p>{course.teacher ?? "担当未定"}</p>
      {course.required && <span className="text-red-600">必修</span>}
    </div>
  );
}