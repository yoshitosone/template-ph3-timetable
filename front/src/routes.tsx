import { createBrowserRouter } from "react-router";
import { Layout } from "./pages/Layout.tsx";
import { MyTimetablePage } from "./pages/MyTimetablePage.tsx";
import { CourseListPage } from "./pages/CourseListPage.tsx";
import { CourseDetailPage } from "./pages/CourseDetailPage.tsx";
import { CourseCreatePage } from "./pages/CourseCreatePage.tsx";
import { CourseEditPage } from "./pages/CourseEditPage.tsx";
import { NotFoundPage } from "./pages/NotFoundPage.tsx";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <MyTimetablePage /> },
      { path: "courses", element: <CourseListPage /> },
      { path: "courses/new", element: <CourseCreatePage /> },
      { path: "courses/:id", element: <CourseDetailPage /> },
      { path: "courses/:id/edit", element: <CourseEditPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);