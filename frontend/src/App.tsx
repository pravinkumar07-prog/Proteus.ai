import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useAppStore } from "./store/authStore";
import { AppShell } from "./components/AppShell";
import { LandingPage } from "./pages/LandingPage";
import { AuthPage } from "./pages/AuthPage";
import { DashboardPage } from "./pages/DashboardPage";
import { FileViewerPage } from "./pages/FileViewerPage";
import { PublicSharePage, SharedFilesPage } from "./pages/SharedFilesPage";
import { SettingsPage } from "./pages/SettingsPage";
import { ChatPage } from "./pages/ChatPage";

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { user, loadingAuth } = useAppStore();
  if (loadingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-800 font-mono text-xs uppercase tracking-widest text-mint-200">
        Mounting Proteus Vault...
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" replace />;
  return <AppShell>{children}</AppShell>;
}

export default function App() {
  const initAuth = useAppStore((s) => s.initAuth);

  useEffect(() => {
    void initAuth();
  }, [initAuth]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/s/:token" element={<PublicSharePage />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedLayout>
              <DashboardPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/chat"
          element={
            <ProtectedLayout>
              <ChatPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/files/:fileId"
          element={
            <ProtectedLayout>
              <FileViewerPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/shared"
          element={
            <ProtectedLayout>
              <SharedFilesPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedLayout>
              <SettingsPage />
            </ProtectedLayout>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
