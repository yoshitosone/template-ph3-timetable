import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useSearchParams } from "react-router";
import { isAdmin } from "../api/auth.ts";
import { fetchCourses } from "../api/courses.ts";
import type { LoadState } from "../api/courses.ts";
import { TimetableGrid } from "../components/TimetableGrid.tsx";
import { DAYS, DAY_NAMES } from "../w01/timetable.ts";
import type { LayoutContext } from "./Layout.tsx";

export function CourseListPage() {
  const navigate = useNavigate();
  const { auth } = useOutletContext<LayoutContext>();
  const [searchParams] = useSearchParams();
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    fetchCourses().then((state) => setLoadState(state));
  }, []);

  // URL の ?day= を読み、DAYS の中の数字だけを通す(合わなければ null = 全部)
  const rawDay = searchParams.get("day");
  const day = DAYS.find((d) => d === Number(rawDay)) ?? null;

  const visible = loadState.status === "success"
    ? day === null ? loadState.courses : loadState.courses.filter((c) => c.day === day)
    : [];

  return (
    <main className="p-4">
      {isAdmin(auth) && (
        <p className="mb-2">
          <Link to="/courses/new" className="underline">授業を登録する</Link>
        </p>
      )}
      <nav className="mb-2 flex gap-2">
        <Link to="/courses" className="underline">全部</Link>
        {DAYS.map((d) => (
          <Link key={d} to={`/courses?day=${d}`} className="underline">
            {DAY_NAMES[d]}
          </Link>
        ))}
      </nav>

      {loadState.status === "loading" && <p>読み込み中</p>}
      {loadState.status === "network-error" && <p>通信できませんでした</p>}
      {loadState.status === "error" && <p>授業を読み込めませんでした</p>}
      {loadState.status === "invalid-data" && <p>授業のデータに不備があります</p>}
      {loadState.status === "empty" && <p>授業はまだありません</p>}
      {loadState.status === "success" && (
        <TimetableGrid courses={visible} onSelect={(id) => navigate(`/courses/${id}`)} />
      )}
    </main>
  );
}