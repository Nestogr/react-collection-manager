import { Navigate, Routes, Route } from "react-router";
import { AttributesPage } from "./pages/AttributesPage";
import { CategoriesPage } from "./pages/CategoriesPage";
import { CollectionPage } from "./pages/CollectionPage";
import { DataPage } from "./pages/DataPage";
import { ItemDetailPage } from "./pages/ItemDetailPage";
import { ItemEditorPage } from "./pages/ItemEditorPage";
import { StatsPage } from "./pages/StatsPage";
import { ToastProvider } from "./context/toast";
import { MainLayout } from "./layouts/MainLayout";
import { ROUTES } from "./utils/routes";

function App() {
  return (
    <ToastProvider>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path={ROUTES.collection} element={<CollectionPage />} />
          <Route path={ROUTES.itemsRoot} element={<Navigate to={ROUTES.collection} replace />} />
          <Route path={ROUTES.newItem} element={<ItemEditorPage />} />
          <Route path={ROUTES.item} element={<ItemDetailPage />} />
          <Route path={ROUTES.editItem} element={<ItemEditorPage />} />
          <Route path={ROUTES.categories} element={<CategoriesPage />} />
          <Route path={ROUTES.attributes} element={<AttributesPage />} />
          <Route path={ROUTES.stats} element={<StatsPage />} />
          <Route path={ROUTES.data} element={<DataPage />} />
        </Route>
      </Routes>
    </ToastProvider>
  );
}

export default App;
