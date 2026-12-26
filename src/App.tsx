import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext';
import { StorefrontLayout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ProductLinePage } from './pages/ProductLinePage';
import { RecipeDetailPage, RecipesListPage } from './pages/RecipesPages';
import { OffersPage } from './pages/OffersPage';
import { CartPage, CheckoutPage, OrderConfirmationPage } from './pages/CartCheckoutPages';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { AccountPage, LoginPage, RegisterPage, ResetPasswordPage, WishlistPage } from './pages/AccountPages';
import {
  AboutPage,
  B2bEnquiryPage,
  ContactPage,
  CustomCmsPage,
  FaqPage,
  NotFoundPage,
  PolicyPage,
  QualityPage,
} from './pages/ContentPages';
import { AdminApp } from './admin/AdminApp';

function StorefrontRoute({ children }: { children: React.ReactNode }) {
  return <StorefrontLayout>{children}</StorefrontLayout>;
}

export function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <Routes>
          {/* Separate Admin Portal */}
          <Route path="/admin/*" element={<AdminApp />} />

          {/* Storefront */}
          <Route path="/" element={<StorefrontRoute><HomePage /></StorefrontRoute>} />
          <Route path="/shop" element={<StorefrontRoute><ShopPage /></StorefrontRoute>} />
          <Route path="/line/:slug" element={<StorefrontRoute><ProductLinePage /></StorefrontRoute>} />
          <Route path="/category/:slug" element={<StorefrontRoute><ShopPage /></StorefrontRoute>} />
          <Route path="/product/:slug" element={<StorefrontRoute><ProductDetailPage /></StorefrontRoute>} />
          <Route path="/offers" element={<StorefrontRoute><OffersPage /></StorefrontRoute>} />
          <Route path="/recipes" element={<StorefrontRoute><RecipesListPage /></StorefrontRoute>} />
          <Route path="/recipes/:slug" element={<StorefrontRoute><RecipeDetailPage /></StorefrontRoute>} />
          <Route path="/about" element={<StorefrontRoute><AboutPage /></StorefrontRoute>} />
          <Route path="/quality" element={<StorefrontRoute><QualityPage /></StorefrontRoute>} />
          <Route path="/contact" element={<StorefrontRoute><ContactPage /></StorefrontRoute>} />
          <Route path="/bulk-orders" element={<StorefrontRoute><B2bEnquiryPage type="bulk" /></StorefrontRoute>} />
          <Route path="/distributors" element={<StorefrontRoute><B2bEnquiryPage type="distributor" /></StorefrontRoute>} />
          <Route path="/wishlist" element={<StorefrontRoute><WishlistPage /></StorefrontRoute>} />
          <Route path="/cart" element={<StorefrontRoute><CartPage /></StorefrontRoute>} />
          <Route path="/checkout" element={<StorefrontRoute><CheckoutPage /></StorefrontRoute>} />
          <Route path="/order-confirmation/:orderNumber" element={<StorefrontRoute><OrderConfirmationPage /></StorefrontRoute>} />
          <Route path="/track-order" element={<StorefrontRoute><TrackOrderPage /></StorefrontRoute>} />
          <Route path="/login" element={<StorefrontRoute><LoginPage /></StorefrontRoute>} />
          <Route path="/register" element={<StorefrontRoute><RegisterPage /></StorefrontRoute>} />
          <Route path="/reset-password" element={<StorefrontRoute><ResetPasswordPage /></StorefrontRoute>} />
          <Route path="/account" element={<StorefrontRoute><AccountPage /></StorefrontRoute>} />
          <Route path="/faq" element={<StorefrontRoute><FaqPage /></StorefrontRoute>} />
          <Route path="/privacy-policy" element={<StorefrontRoute><PolicyPage kind="privacy" /></StorefrontRoute>} />
          <Route path="/terms" element={<StorefrontRoute><PolicyPage kind="terms" /></StorefrontRoute>} />
          <Route path="/shipping-policy" element={<StorefrontRoute><PolicyPage kind="shipping" /></StorefrontRoute>} />
          <Route path="/refund-policy" element={<StorefrontRoute><PolicyPage kind="refund" /></StorefrontRoute>} />
          <Route path="/p/:slug" element={<StorefrontRoute><CustomCmsPage /></StorefrontRoute>} />
          <Route path="*" element={<StorefrontRoute><NotFoundPage /></StorefrontRoute>} />
        </Routes>
      </BrowserRouter>
    </StoreProvider>
  );
}

export default App;
