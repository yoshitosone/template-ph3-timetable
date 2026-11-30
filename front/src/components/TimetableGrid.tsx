import type { Course } from "../types.ts";
import { DAYS, DAY_NAMES } from "../w01/timetable.ts";
import { PeriodCell } from "./PeriodCell.tsx";

type Props = { courses: Course[]; onSelect?: (id: number) => void };

const PERIODS = [1, 2, 3, 4, 5, 6];

export function TimetableGrid({ courses, onSelect }: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-[640px] w-full border-collapse">
        <thead>
          <tr>
            <th scope="col" className="border p-1"><span className="sr-only">時限</span></th>
            {DAYS.map((day) => (
              <th key={day} scope="col" className="border p-1">{DAY_NAMES[day]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PERIODS.map((period) => (
            <tr key={period}>
              <th scope="row" className="border p-1">{period}限</th>
              {DAYS.map((day) => (
                <PeriodCell
                  key={day}
                  courses={courses.filter((course) => course.day === day && course.period === period)}
                  onSelect={onSelect}
                />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
