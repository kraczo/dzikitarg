import { SharedList } from '@/components/storefront/InspirationLists';
import React from 'react';
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import NavigationTracker from '@/lib/NavigationTracker'
import { pagesConfig } from './pages.config'
import { readingPages } from '../server/knowledge';
import Knowledge from './pages/Knowledge';
import { catalogPages } from '../server/catalogSeo';
import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ItemDetail from './pages/ItemDetail';
import MarketplacePage from './components/storefront/MarketplacePage';
import SiteMotion from './components/storefront/SiteMotion';
import AppErrorBoundary from './lib/AppErrorBoundary';
import { prototypeSite } from './lib/productPath';
import Messages from './pages/Messages';

if (prototypeSite) {
  function measureLanding() {
    if (!window.dzikiLanding) return;
    const source=window.dzikiLanding;
    delete window.dzikiLanding;
    base44.activity.source(source).catch(()=>{});
  }
  window.addEventListener('dzikitarg:landing',measureLanding);
  window.dzikiCatalogPaths=new Set([...catalogPages,...readingPages].map(p=>p.path));
  window.dispatchEvent(new Event('dzikitarg:catalog'));
  measureLanding();
}

import Help from './pages/Help';
import StudioDirectory from './pages/StudioDirectory';
import StudioRoute from './pages/StudioRoute';
import Basket from './components/item/Basket';
import SellerProfile from './pages/SellerProfile';
import ArtistPortfolio from './pages/ArtistPortfolio';
import { StudioPreviewPage } from './components/seller/StudioPreview';
import Pricing from './pages/Pricing';
import Terms from './pages/Terms';

import CookiePolicy from './pages/CookiePolicy';
import SellerTerms from './pages/SellerTerms';
import PrivacyPolicy from './pages/PrivacyPolicy';
import About from './pages/About';
import ForCreators from './pages/ForCreators';
import ShippingPayments from './pages/ShippingPayments';
import ReturnsComplaints from './pages/ReturnsComplaints';
import Polecane from './pages/Polecane';
import OnboardingModal from './components/OnboardingModal';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import { useQuery, useQueryClient } from '@tanstack/react-query';

const AdminPanel = React.lazy(() => import('./pages/AdminPanel'));
const Stats = React.lazy(() => import('./pages/Stats'));
import { LanguageProvider } from './i18n/LanguageContext';

const { Pages, Layout, mainPage } = pagesConfig;
const mainPageKey = mainPage ?? Object.keys(Pages)[0];
const MainPage = mainPageKey ? Pages[mainPageKey] : <></>;

function LayoutWrapper({children, currentPageName}) {
  if (prototypeSite && currentPageName !== 'Home') return <MarketplacePage name={currentPageName}>{children}</MarketplacePage>;
  return Layout ? <Layout currentPageName={currentPageName}>{children}</Layout> : children;
}

// These routes have their own layout on the original marketplace.
function standalone(name, page) {
  return prototypeSite ? <MarketplacePage name={name}>{page}</MarketplacePage> : page;
}

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();
  const queryClient = useQueryClient();

  const { data: currentUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me().catch(() => null),
    enabled: !isLoadingAuth
  });

  const needsOnboarding = currentUser && !currentUser.onboarding_done;


  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return prototypeSite ? <div className="onboard-surface"><UserNotRegisteredError /></div> : <UserNotRegisteredError />;
    }
    // For auth_required or any other error - render app anyway (public browsing)
    // Login is only required for specific actions
  }

  // Show onboarding if user hasn't completed it
  if (needsOnboarding) {
    const form = <OnboardingModal onComplete={() => queryClient.invalidateQueries(['currentUser'])} />;
    return prototypeSite ? <div className="onboard-surface">{form}</div> : form;
  }

  // Render the main app
  return (
    <>
    <React.Suspense fallback={<p role="status">Ładowanie…</p>}>
    <Routes>
      <Route path="/koszyk" element={<MarketplacePage name="Basket"><Basket/></MarketplacePage>}/>
      <Route path="/login" element={standalone('Login', <Login />)} />
      <Route path="/register" element={standalone('Register', <Register />)} />
      <Route path="/forgot-password" element={standalone('ForgotPassword', <ForgotPassword />)} />
      <Route path="/reset-password" element={standalone('ResetPassword', <ResetPassword />)} />
      <Route path="/ResetPassword" element={standalone('ResetPassword', <ResetPassword />)} />
      <Route path="/" element={
        <LayoutWrapper currentPageName={mainPageKey}>
          <MainPage />
        </LayoutWrapper>
      } />
      {prototypeSite && readingPages.map(page=><Route key={page.path} path={page.path} element={<MarketplacePage name="Knowledge"><Knowledge page={page}/></MarketplacePage>}/>)}
      {prototypeSite && catalogPages.map(page => <Route key={page.path} path={page.path} element={<MainPage />} />)}
      {prototypeSite && <Route path="/inspiracje/:token/" element={standalone('Inspirations', <SharedList />)} />}
      {prototypeSite && <Route path="/produkt/:slug" element={<ItemDetail />} />}
      {Object.entries(Pages).map(([path, Page]) => (
        <Route
          key={path}
          path={`/${path}`}
          element={
            prototypeSite && path === "ItemDetail" ? <ItemDetail /> : <LayoutWrapper currentPageName={path}>
              <Page />
            </LayoutWrapper>
          }
        />
      ))}
      <Route path="/Messages" element={<LayoutWrapper currentPageName="Messages"><Messages /></LayoutWrapper>} />
      <Route path="/Help" element={<LayoutWrapper currentPageName="Help"><Help /></LayoutWrapper>} />
      {prototypeSite && <Route path="/pracownie/" element={<StudioDirectory />} />}
      {prototypeSite && <Route path="/pracownia/:slug" element={<StudioRoute />} />}
      <Route path="/SellerProfile" element={prototypeSite ? <StudioRoute /> : <LayoutWrapper currentPageName="SellerProfile"><SellerProfile /></LayoutWrapper>} />
      <Route path="/ArtistPortfolio/podglad" element={<StudioPreviewPage user={currentUser}/>} />
      <Route path="/ArtistPortfolio" element={<LayoutWrapper currentPageName="ArtistPortfolio"><ArtistPortfolio /></LayoutWrapper>} />
      <Route path="/Cennik" element={standalone('Cennik',<Pricing/>)} />
      <Route path="/Terms" element={<LayoutWrapper currentPageName="Terms"><Terms /></LayoutWrapper>} />
      <Route path="/Stats" element={<LayoutWrapper currentPageName="Stats"><Stats /></LayoutWrapper>} />
      <Route path="/CookiePolicy" element={<LayoutWrapper currentPageName="CookiePolicy"><CookiePolicy /></LayoutWrapper>} />
      <Route path="/SellerTerms" element={<LayoutWrapper currentPageName="SellerTerms"><SellerTerms /></LayoutWrapper>} />
      <Route path="/PrivacyPolicy" element={<LayoutWrapper currentPageName="PrivacyPolicy"><PrivacyPolicy /></LayoutWrapper>} />
      <Route path="/About" element={<LayoutWrapper currentPageName="About"><About /></LayoutWrapper>} />
      <Route path="/ForCreators" element={<LayoutWrapper currentPageName="ForCreators"><ForCreators /></LayoutWrapper>} />
      <Route path="/ShippingPayments" element={<LayoutWrapper currentPageName="ShippingPayments"><ShippingPayments /></LayoutWrapper>} />
      <Route path="/ReturnsComplaints" element={<LayoutWrapper currentPageName="ReturnsComplaints"><ReturnsComplaints /></LayoutWrapper>} />
      <Route path="/Polecane" element={standalone('Polecane', <Polecane />)} />
      <Route path="/dashboard/admin" element={<LayoutWrapper currentPageName="AdminPanel"><AdminPanel /></LayoutWrapper>} />
      <Route path="*" element={standalone('NotFound', <PageNotFound />)} />
    </Routes>
    </React.Suspense>
    </>
  );
};


// Keep the initial server data until React navigates to a different document.
function SeoNavigation() {
  const { pathname, search } = useLocation();
  const page = new URLSearchParams(search).get('strona');
  React.useLayoutEffect(() => {
    return () => {
      document.getElementById('catalog-schema')?.remove();
      document.querySelector('link[rel="canonical"]')?.remove();
      document.querySelector('meta[name="robots"]')?.setAttribute('content', 'index, follow, max-image-preview:large');
    };
  }, [pathname, page]);
  return null;
}

function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          {prototypeSite && <SeoNavigation />}
          <NavigationTracker />
          {prototypeSite ? <LanguageProvider><AppErrorBoundary><SiteMotion><AuthenticatedApp /></SiteMotion></AppErrorBoundary></LanguageProvider> : <AuthenticatedApp />}
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App
