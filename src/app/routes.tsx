import { createBrowserRouter } from "react-router";
import { Root } from "./Root";
import { Layout } from "./Layout";
import { Dashboard } from "./Dashboard";
import { ActivityPage } from "./pages/ActivityPage";
import { CataloguePage } from "./pages/CataloguePage";
import { GlobalPage } from "./pages/GlobalPage";
import { AlertsPage } from "./pages/AlertsPage";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Root,
    children: [
      {
        Component: Layout,
        children: [
          { index: true,         Component: Dashboard    },
          { path: "activity",    Component: ActivityPage  },
          { path: "catalogue",   Component: CataloguePage },
          { path: "global",      Component: GlobalPage    },
          { path: "alerts",      Component: AlertsPage    },
        ],
      },
    ],
  },
]);
