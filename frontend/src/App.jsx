import { Scene, PixelAvatar, MotionToggle } from './components/PixelAvatar';
import { Menu, X } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef } from 'react';
import { ClerkProvider, useAuth, SignIn, SignUp, UserButton } from '@clerk/react';
import { Routes, Route, NavLink, Navigate, Outlet, useLocation, matchPath } from 'react-router-dom';
import { Home, Mic, Settings, Files } from 'lucide-react';
const key = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
import { Boundary, Loading, Brand, Button, Title } from './components/UI';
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
  return <AppShell key={userId} pathname={pathname} />;
}
function AppShell({ pathname }) {
  const drawer = useRef(null);
  const navigation = (
    <nav aria-label="Workspace">
      {routes
        .filter((r) => r.label)
        .map(({ path, label, Icon, load }) => (
          <NavLink
            key={path}
            to={path}
            onFocus={load}
            onPointerEnter={load}
            onClick={() => drawer.current?.close()}
          >
            <Icon />
            {label}
          </NavLink>
        ))}
    </nav>
  );
  return (
    <div className="workspace">
      <header className="top">
        <button
          className="drawer-toggle"
          aria-label="Open navigation"
          onClick={() => drawer.current.showModal()}
        >
          <Menu />
        </button>
        <Brand />
        <MotionToggle />
        <UserButton />
      </header>
      <aside>{navigation}</aside>
      <dialog ref={drawer} className="drawer" aria-label="Navigation">
        <button aria-label="Close navigation" onClick={() => drawer.current.close()}>
          <X />
        </button>
        {navigation}
      </dialog>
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
function AuthScene({ signup = false, children }) {
  return (
    <main className={'auth ' + (signup ? 'signup' : '')}>
      <Scene name={signup ? 'windmill' : 'lanterns'} priority />
      <header className="top">
        <Brand />
        <MotionToggle />
      </header>
      <div className="auth-content">
        <PixelAvatar state="wave" size={88} />
        {children}
      </div>
    </main>
  );
}
export default function App() {
  return key ? (
    <ClerkProvider
      publishableKey={key}
      signInFallbackRedirectUrl="/dashboard"
      signUpFallbackRedirectUrl="/dashboard"
      afterSignOutUrl="/"
      localization={{
        signIn: { start: { title: 'Welcome back', subtitle: 'Sign in to continue your practice' } },
        signUp: { start: { title: 'Create your account', subtitle: 'Start practicing with Nova' } },
      }}
      appearance={{
        elements: {
          headerTitle: {
            fontFamily: 'Pixelify Sans, monospace',
            fontSize: '28px',
            lineHeight: '1.1',
          },
          socialButtonsBlockButton: { color: '#F5FAFF', background: '#173554', minHeight: '44px' },
          socialButtonsBlockButtonText: { color: '#F5FAFF' },
          footerActionLink: { color: '#62DEFF' },
          formButtonPrimary: {
            color: '#091528',
            background: '#FFDA4D',
            minHeight: '44px',
            boxShadow: '0 4px #AE6818',
          },
          formFieldInput: { minHeight: '44px', fontSize: '16px' },
          userButtonTrigger: { minWidth: '44px', minHeight: '44px' },
          cardBox: { maxWidth: '100%', border: '2px solid #315778', boxShadow: '0 5px #091528' },
        },
        variables: {
          colorBackground: '#102541',
          colorPrimary: '#62DEFF',
          colorForeground: '#F5FAFF',
          colorMutedForeground: '#B4C9DA',
          colorInput: '#091528',
          colorInputForeground: '#F5FAFF',
          colorDanger: '#FF747D',
          borderRadius: '4px',
          fontFamily: 'Geist Variable, sans-serif',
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
    const homeTitle = document.title;
    const title = routes.find((route) => route.path === pathname)?.label ||
      (matchPath('/interview/:sessionId', pathname) ? 'Live interview'
        : matchPath('/report/:sessionId', pathname) ? 'Interview feedback'
        : matchPath('/sign-in/*', pathname) ? 'Sign in'
        : matchPath('/sign-up/*', pathname) ? 'Sign up'
        : 'Page not found');
    document.title = title + ' · SkillLab';
    return () => {
      document.title = homeTitle;
    };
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
            <AuthScene>
              <SignIn fallback={<Loading />} routing="path" path="/sign-in" signUpUrl="/sign-up" />
            </AuthScene>
          }
        />
        <Route
          path="/sign-up/*"
          element={
            <AuthScene signup>
              <SignUp fallback={<Loading />} routing="path" path="/sign-up" signInUrl="/sign-in" />
            </AuthScene>
          }
        />
        <Route element={<Private />}>
          {routes.map(({ path, Page }) => (
            <Route key={path} path={path} element={<Page />} />
          ))}
        </Route>
        <Route
          path="*"
          element={
            <main className="not-found">
              <PixelAvatar state="sleepy" size={144} />
              <Title tag="404" title="Page not found" />
              <Button to="/">Return home</Button>
              <MotionToggle />
            </main>
          }
        />
      </Routes>
    </Boundary>
  );
}
