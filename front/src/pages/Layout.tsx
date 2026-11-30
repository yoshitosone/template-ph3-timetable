import { useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { Link, Outlet } from "react-router";
import type { Course } from "../types.ts";

export type LayoutContext = {
  myCourses: Course[];
  setMyCourses: Dispatch<SetStateAction<Course[]>>;
};

export function Layout() {
  const [myCourses, setMyCourses] = useState<Course[]>([]);

  return (
    <div>
      <nav className="flex gap-4 border-b p-4">
        <Link to="/" className="underline">自分の時間割</Link>
        <Link to="/courses" className="underline">授業の一覧</Link>
      </nav>
      <Outlet context={{ myCourses, setMyCourses } satisfies LayoutContext} />
    </div>
  );
}