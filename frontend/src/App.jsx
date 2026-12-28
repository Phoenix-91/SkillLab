import { lazy, Suspense, useEffect } from 'react';
import { ClerkProvider, useAuth, SignIn, SignUp, UserButton } from '@clerk/react';
import { Routes, Route, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { Home, Mic, Settings, Files } from 'lucide-react';
const key = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
import { Boundary, Loading, Brand } from './components/UI';
const pages = import.meta.glob(['./pages/**/*.jsx', '!./pages/Landing.jsx']);
const routes = [
  ['/dashboard', 'Dashboard', 'Overview', Home],
  ['/interview/setup', 'InterviewSetup', 'Practice', Mic],
  ['/resumes', 'Resumes', 'Résumés', Files],
  ['/settings', 'Settings', 'Settings', Settings],
  ['/interview/:sessionId', 'InterviewSession'],
  ['/report/:sessionId', 'Report'],
].map(([path, name, label, Icon]) => {
  const load = pages['./pages/' + name + '.jsx'];
  return { path, label, Icon, load, Page: lazy(load) };
});
function Private() {
  const { isLoaded, userId } = useAuth();
  const { pathname } = useLocation();
  if (!isLoaded) return <Loading />;
  if (!userId)
    return <Navigate replace to={'/sign-in?redirect_url=' + encodeURIComponent(pathname)} />;
  const focus = pathname.startsWith('/interview/') && !pathname.endsWith('/setup');
  if (focus)
    return (
      <main key={userId + pathname}>
        <Boundary>
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </Boundary>
      </main>
    );
  return (
    <div key={userId} className="workspace">
      <header className="top">
        <Brand />
        <div className="row">
          <UserButton />
        </div>
      </header>

      <nav aria-label="Workspace">
        {routes
          .filter((r) => r.label)
          .map(({ path, label, Icon, load }) => (
            <NavLink key={path} to={path} onFocus={load} onPointerEnter={load}>
              <Icon />
              {label}
            </NavLink>
          ))}
      </nav>
      <main key={pathname}>
        <Boundary>
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </Boundary>
      </main>
    </div>
  );
}
export default function App() {
  return key ? (
    <ClerkProvider
      publishableKey={key}
      signInFallbackRedirectUrl="/dashboard"
      signUpFallbackRedirectUrl="/dashboard"
      afterSignOutUrl="/"
      appearance={{
        elements: {
          socialButtonsBlockButton: { color: '#F8FAFC', background: '#192235' },
          socialButtonsBlockButtonText: { color: '#F8FAFC' },
          footerActionLink: { color: '#79d5ff' },
          formButtonPrimary: { color: '#090D18', background: '#ffda35' },
          cardBox: { maxWidth: '100%' },
        },
        variables: {
          colorBackground: '#111827',
          colorPrimary: '#38bdf8',
          colorForeground: '#F8FAFC',
          colorMutedForeground: '#bfcade',
          colorInput: '#090D18',
          colorInputForeground: '#F8FAFC',
          borderRadius: '12px',
          fontFamily: 'Inter Variable, sans-serif',
        },
      }}
    >
      <AuthenticatedRoutes />
    </ClerkProvider>
  ) : (
    <p>Configure Clerk to continue.</p>
  );
}
function AuthenticatedRoutes() {
  const { userId } = useAuth();
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title =
      (routes.find((r) => r.path === pathname)?.label || 'Interview practice') + ' · Nexus AI';
  }, [pathname]);
  if (userId && ['/sign-in', '/sign-up'].includes(pathname))
    return (
      <Navigate
        replace
        to={
          new URLSearchParams(search).get('redirect_url') === '/interview/setup'
            ? '/interview/setup'
            : '/dashboard'
        }
      />
    );
  return (
    <Boundary>
      <Routes>
        <Route
          path="/sign-in/*"
          element={
            <div className="auth">
              <Brand />
              <SignIn fallback={<Loading />} routing="path" path="/sign-in" signUpUrl="/sign-up" />
            </div>
          }
        />
        <Route
          path="/sign-up/*"
          element={
            <div className="auth">
              <Brand />
              <SignUp fallback={<Loading />} routing="path" path="/sign-up" signInUrl="/sign-in" />
            </div>
          }
        />
        <Route element={<Private />}>
          {routes.map(({ path, Page }) => (
            <Route key={path} path={path} element={<Page />} />
          ))}
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Boundary>
  );
}
