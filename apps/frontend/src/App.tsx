import { Navigate, Routes, Route } from "react-router";
import { AttributesPage } from "./pages/AttributesPage";
import { BacklogPage } from "./pages/BacklogPage";
import { CategoriesPage } from "./pages/CategoriesPage";
import { CollectionPage } from "./pages/CollectionPage";
import { DataPage } from "./pages/DataPage";
import { ItemDetailPage } from "./pages/ItemDetailPage";
import { ItemEditorPage } from "./pages/ItemEditorPage";
import { LoginPage } from "./pages/LoginPage";
import { SetupPage } from "./pages/SetupPage";
import { StatsPage } from "./pages/StatsPage";
import { UsersPage } from "./pages/UsersPage";
import { AuthProvider } from "./context/auth";
import { useAuth } from "./context/authContext";
import { ToastProvider } from "./context/toast";
import { MainLayout } from "./layouts/MainLayout";
import { ROUTES } from "./utils/routes";

function AuthGate() {
  const { user, setupRequired } = useAuth();
  if (setupRequired) return <SetupPage />;
  if (!user) return <LoginPage />;
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path={ROUTES.collection} element={<CollectionPage />} />
        <Route path={ROUTES.itemsRoot} element={<Navigate to={ROUTES.collection} replace />} />
        <Route path={ROUTES.newItem} element={<ItemEditorPage />} />
        <Route path={ROUTES.item} element={<ItemDetailPage />} />
        <Route path={ROUTES.editItem} element={<ItemEditorPage />} />
        <Route path={ROUTES.backlog} element={<BacklogPage />} />
        <Route path={ROUTES.categories} element={<CategoriesPage />} />
        <Route path={ROUTES.attributes} element={<AttributesPage />} />
        <Route path={ROUTES.stats} element={<StatsPage />} />
        <Route path={ROUTES.data} element={<DataPage />} />
        {user.role === "admin" && <Route path={ROUTES.users} element={<UsersPage />} />}
        <Route path="*" element={<Navigate to={ROUTES.collection} replace />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AuthGate />
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
