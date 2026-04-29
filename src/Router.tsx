import { createBrowserRouter, RouterProvider } from "react-router-dom";

// Layouts
import RootLayout from "./layouts/RootLayout";

// Pages
import App from "./App";
import MarketPage from "./pages/Market";
import ClubPage from "./pages/Club";
import MatchesPage from "./pages/Matches";
//import NotFound from "@/pages/NotFound";

const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    //errorElement: <NotFound />,
    children: [
      {
        index: true,
        element: <App />,
      },
      {
        path: "/market",
        element: <MarketPage />,
      },
      {
        path: "/club",
        element: <ClubPage />,
      },
      {
        path: "/matches",
        element: <MatchesPage />,
      },
    ],
  },
]);

export default function AppRoutes() {
  return <RouterProvider router={router} />;
}
