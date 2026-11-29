import { Navigate, Routes, Route } from "react-router";
import { AttributesPage } from "./pages/AttributesPage";
import { CategoriesPage } from "./pages/CategoriesPage";
import { CollectionPage } from "./pages/CollectionPage";
import { ItemDetailPage } from "./pages/ItemDetailPage";
import { ItemEditorPage } from "./pages/ItemEditorPage";
import { MainLayout } from "./layouts/MainLayout";
import { ROUTES } from "./utils/routes";

function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path={ROUTES.collection} element={<CollectionPage />} />
        <Route path={ROUTES.itemsRoot} element={<Navigate to={ROUTES.collection} replace />} />
        <Route path={ROUTES.newItem} element={<ItemEditorPage />} />
        <Route path={ROUTES.item} element={<ItemDetailPage />} />
        <Route path={ROUTES.editItem} element={<ItemEditorPage />} />
        <Route path={ROUTES.categories} element={<CategoriesPage />} />
        <Route path={ROUTES.attributes} element={<AttributesPage />} />
      </Route>
    </Routes>
  );
}

export default App;
