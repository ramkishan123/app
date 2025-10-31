import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { MainLayout } from './components/common/Layout';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { SuppliersListPage } from './pages/SuppliersListPage';
import { SupplierDetailPage } from './pages/SupplierDetailPage';
import { RecycleBinPage } from './pages/RecycleBinPage';

const AppRouter: React.FC = () => {
  return (
    <Routes>
      <Route path="/auth" element={<AuthPage />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <MainLayout>
              <Routes>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/suppliers" element={<SuppliersListPage />} />
                <Route path="/supplier/:id" element={<SupplierDetailPage />} />
                <Route path="/recycle-bin" element={<RecycleBinPage />} />
                <Route path="*" element={<Navigate to="/" />} />
              </Routes>
            </MainLayout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
};

export default AppRouter;
