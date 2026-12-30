import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { EnquiryBagProvider } from './context/EnquiryBagContext';
import { PublicLayout } from './components/PublicLayout';
import { AdminLayout } from './components/AdminLayout';
import { ProtectedRoute } from './components/ProtectedRoute';

import { HomePage } from './pages/public/HomePage';
import { AboutPage } from './pages/public/AboutPage';
import { ProductsCatalogPage } from './pages/public/ProductsCatalogPage';
import { PublicProductDetailPage } from './pages/public/PublicProductDetailPage';
import { ContactPage } from './pages/public/ContactPage';
import { PrivacyPolicyPage, TermsPage } from './pages/public/LegalPages';

import {
  AdminLoginPage,
  ForgotPasswordPage,
  ResetPasswordPage,
} from './pages/admin/AdminAuthPages';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { ProductsListPage } from './pages/admin/ProductsListPage';
import { ProductFormPage } from './pages/admin/ProductFormPage';
import { AdminProductDetailPage } from './pages/admin/AdminProductDetailPage';
import { CategoriesPage } from './pages/admin/CategoriesPage';
import { InventoryPage } from './pages/admin/InventoryPage';
import { SchoolsPage } from './pages/admin/SchoolsPage';
import { OrdersPage } from './pages/admin/OrdersPage';
import { CustomersPage } from './pages/admin/CustomersPage';
import { AuditLogsPage } from './pages/admin/AuditLogsPage';
import { ReportsPage } from './pages/admin/ReportsPage';

export function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <EnquiryBagProvider>
          <BrowserRouter>
          <Routes>
            {/* Public Website Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route
                path="/products"
                element={
                  <ProductsCatalogPage
                    title="All School Uniform Products"
                    subtitle="Explore our complete institutional uniform, sportswear, and accessory catalog."
                  />
                }
              />
              <Route path="/products/:id" element={<PublicProductDetailPage />} />
              <Route
                path="/school-uniforms"
                element={
                  <ProductsCatalogPage
                    title="School Uniforms"
                    subtitle="Daily shirts, skirts, trousers, blazers, and complete institutional uniform sets."
                    defaultCategoryKeyword="school uniform"
                  />
                }
              />
              <Route
                path="/sports-uniforms"
                element={
                  <ProductsCatalogPage
                    title="Sports Uniforms"
                    subtitle="Breathable house jerseys and athletic uniforms for PT and sports events."
                    defaultCategoryKeyword="sports"
                  />
                }
              />
              <Route
                path="/t-shirts"
                element={
                  <ProductsCatalogPage
                    title="School Polo T-Shirts"
                    subtitle="Colorfast cotton and poly-cotton polo t-shirts in all house colors."
                    defaultCategoryKeyword="polo"
                  />
                }
              />
              <Route
                path="/trousers"
                element={
                  <ProductsCatalogPage
                    title="School Trousers"
                    subtitle="Stain-resistant formal trousers with reinforced stitching."
                    defaultCategoryKeyword="trouser"
                  />
                }
              />
              <Route
                path="/tracksuits"
                element={
                  <ProductsCatalogPage
                    title="School Tracksuits"
                    subtitle="All-season breathable tracksuits tailored for school athletics."
                    defaultCategoryKeyword="track"
                  />
                }
              />
              <Route
                path="/school-ties"
                element={
                  <ProductsCatalogPage
                    title="School Ties"
                    subtitle="Custom woven striped and crested school ties."
                    defaultCategoryKeyword="tie"
                  />
                }
              />
              <Route
                path="/accessories"
                element={
                  <ProductsCatalogPage
                    title="School Accessories"
                    subtitle="Belts, socks, shoes, badges, sweaters, and winter essentials."
                    defaultCategoryKeyword="accessor"
                  />
                }
              />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
              <Route path="/terms" element={<TermsPage />} />
            </Route>

            {/* Admin Auth Routes */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/admin/reset-password" element={<ResetPasswordPage />} />

            {/* Protected Admin CRM Routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="products" element={<ProductsListPage />} />
                <Route path="products/new" element={<ProductFormPage />} />
                <Route path="products/:id" element={<AdminProductDetailPage />} />
                <Route path="products/:id/edit" element={<ProductFormPage />} />
                <Route path="categories" element={<CategoriesPage />} />
                <Route path="inventory" element={<InventoryPage />} />
                <Route path="schools" element={<SchoolsPage />} />
                <Route path="orders" element={<OrdersPage />} />
                <Route path="customers" element={<CustomersPage />} />
                <Route path="audit-logs" element={<AuditLogsPage />} />
                <Route path="reports" element={<ReportsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        </EnquiryBagProvider>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
