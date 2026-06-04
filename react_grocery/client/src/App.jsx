import React, { Suspense, lazy } from "react";
import Navbar from "./components/Navbar";
import CartDrawer from "./components/CartDrawer";
import { Routes, Route, useLocation } from "react-router-dom";
import "./App.css";

// Lazy-loaded pages
const Home = lazy(() => import("./pages/Home"));
const ProductDetails = lazy(() => import("./pages/ProductDetails"));
const CategoryProducts = lazy(() => import("./pages/CategoryProducts"));
const Login = lazy(() => import("./pages/Login"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
const Search = lazy(() => import("./pages/Search"));
const UserProfile = lazy(() => import("./pages/UserProfile"));
const Payment = lazy(() => import("./pages/Payment"));
const AboutUs = lazy(() => import("./pages/AboutUs"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const TermsAndConditions = lazy(() => import("./pages/TermsAndConditions"));
const RefundPolicy = lazy(() => import("./pages/RefundPolicy"));

function App() {
  const location = useLocation();
  const hideNavbar = location.pathname === "/payment";

  return (
    <>
      {!hideNavbar && <Navbar />}
      <Suspense fallback={<div className="loading-fallback">Loading page...</div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/product/:id" element={<ProductDetails />} />
          <Route path="/category/:categoryId" element={<CategoryProducts />} />
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/profile" element={<UserProfile />} />
          <Route path="/payment" element={<Payment />} />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
          <Route path="/refund-policy" element={<RefundPolicy />} />
        </Routes>
      </Suspense>
      <CartDrawer />
    </>
  );
}

export default App;
