import { createBrowserRouter } from "react-router";
import type { RouteObject } from "react-router";
import { Layout } from "./pages/Layout.tsx";
import { RequireLogin } from "./pages/RequireLogin.tsx";
import { LoginPage } from "./pages/LoginPage.tsx";
import { RequireAdmin } from "./pages/RequireAdmin.tsx";
import { MyTimetablePage } from "./pages/MyTimetablePage.tsx";
import { CourseListPage } from "./pages/CourseListPage.tsx";
import { CourseDetailPage } from "./pages/CourseDetailPage.tsx";
import { CourseCreatePage } from "./pages/CourseCreatePage.tsx";
import { CourseEditPage } from "./pages/CourseEditPage.tsx";
import { NotFoundPage } from "./pages/NotFoundPage.tsx";

// 画面のテスト（createMemoryRouter）でも同じ道筋を使えるように、道筋だけを分けて export する
export const routes: RouteObject[] = [
  {
    path: "/",
    element: <Layout />,
    children: [
      // ログインしていなくても見られる画面
      { path: "login", element: <LoginPage /> },
      { path: "courses", element: <CourseListPage /> },
      { path: "courses/:id", element: <CourseDetailPage /> },
      // ログインが要る画面（RequireLogin の中に入れる）
      {
        element: <RequireLogin />,
        children: [
          { index: true, element: <MyTimetablePage /> },
          // 職員（教務課）だけが入れる画面
          {
            element: <RequireAdmin />,
            children: [
              { path: "courses/new", element: <CourseCreatePage /> },
              { path: "courses/:id/edit", element: <CourseEditPage /> },
            ],
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
