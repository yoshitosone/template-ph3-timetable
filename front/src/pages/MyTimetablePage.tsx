import { useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { fetchCourses } from "../api/courses.ts";
import type { LoadState } from "../api/courses.ts";
import { addEntry, fetchMyEntries, removeEntry } from "../api/auth.ts";
import type { MyEntry } from "../api/auth.ts";
import type { Course } from "../types.ts";
import { DAY_NAMES } from "../w01/timetable.ts";
import { TimetableGrid } from "../components/TimetableGrid.tsx";
import { AddCourseForm } from "../components/AddCourseForm.tsx";
import type { LayoutContext } from "./Layout.tsx";

type EntriesState =
  | { status: "loading" }
  | { status: "success"; entries: MyEntry[] }
  | { status: "error" };

const STATUS_LABELS: Record<MyEntry["status"], string> = {
  pending: "申請中",
  approved: "承認",
  rejected: "却下",
};

export function MyTimetablePage() {
  const { setAuth } = useOutletContext<LayoutContext>();
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
  const [entriesState, setEntriesState] = useState<EntriesState>({ status: "loading" });
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    fetchCourses().then((state) => setLoadState(state));
  }, []);

  useEffect(() => {
    fetchMyEntries().then((result) => {
      if (result.status === "success") {
        setEntriesState({ status: "success", entries: result.entries });
      } else if (result.status === "unauthorized") {
        // ① ログインが切れていた（別のタブでログアウトした、など）。ログイン状態を「ログインしていない」にする
        setAuth("not-logged-in");
      } else {
        setEntriesState({ status: "error" });
      }
    });
  }, [setAuth]);

  const apiCourses = loadState.status === "success" ? loadState.courses : [];
  const entries = entriesState.status === "success" ? entriesState.entries : [];
  // 却下された申請は、時間割にも単位にも入れない
  const activeEntries = entries.filter((entry) => entry.status !== "rejected");

  async function handleAdd(course: Course) {
    const same = activeEntries.find((e) => e.course.day === course.day && e.course.period === course.period);
    if (same !== undefined) {
      setNotice(`${DAY_NAMES[course.day]}${course.period}にはすでに${same.course.name}があります`);
      return;
    }
    const result = await addEntry(course.id);
    if (result.status === "success") {
      // 返事を待っているあいだに他の操作で一覧が変わっていても消えないよう、「今の一覧」に足す
      setEntriesState((prev) =>
        prev.status === "success" ? { status: "success", entries: [...prev.entries, result.entry] } : prev,
      );
      setNotice(null);
    } else if (result.status === "unauthorized") {
      // ② ログインが切れていた（別のタブでログアウトした、など）。ログイン状態を「ログインしていない」にする
      setAuth("not-logged-in");
    } else if (result.status === "invalid") {
      setNotice(result.message);
    } else {
      setNotice("申請できませんでした。しばらくしてからもう一度試してください");
    }
  }

  async function handleRemove(entryId: number) {
    const result = await removeEntry(entryId);
    if (result.status === "success") {
      setEntriesState((prev) =>
        prev.status === "success" ? { status: "success", entries: prev.entries.filter((e) => e.id !== entryId) } : prev,
      );
      setNotice(null);
    } else if (result.status === "unauthorized") {
      // ③ ここも同じ
      setAuth("not-logged-in");
    } else {
      setNotice("取り消せませんでした");
    }
  }

  const totalCredits = activeEntries.reduce((sum, e) => sum + e.course.credits, 0);

  return (
    <main className="p-4">
      <AddCourseForm courses={apiCourses} onAdd={handleAdd} />

      {notice !== null && <p className="mb-2 text-red-600">{notice}</p>}
      {entriesState.status === "loading" && <p>読み込み中…</p>}
      {entriesState.status === "error" && <p className="text-red-600">時間割を読み込めませんでした</p>}

      {entriesState.status === "success" && (
        <>
          <p className="mb-2">合計 {totalCredits} 単位（申請中と承認）</p>

          <TimetableGrid courses={activeEntries.map((e) => e.course)} />

          <ul className="mt-4">
            {entries.map((e) => (
              <li key={e.id}>
                {e.course.name}（{STATUS_LABELS[e.status]}）
                {e.status === "pending" && (
                  <button onClick={() => handleRemove(e.id)} className="ml-2 border px-2">
                    取り消す
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
