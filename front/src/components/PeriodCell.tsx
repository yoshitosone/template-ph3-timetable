import type { Course } from "../types.ts";
import { CourseCard } from "./CourseCard.tsx";

type Props = { courses: Course[]; onSelect?: (id: number) => void };

export function PeriodCell({ courses, onSelect }: Props) {
  if (courses.length === 0) {
    return <td className="border p-1 text-center">—</td>;
  }
  return (
    <td className="border p-1">
      {courses.map((course) => (
        <CourseCard key={course.id} course={course} onSelect={onSelect} />
      ))}
    </td>
  );
}
