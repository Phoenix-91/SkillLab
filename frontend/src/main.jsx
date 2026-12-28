import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { StrictMode, lazy, Suspense } from 'react';
import { Boundary, Loading } from './components/UI';
import Landing from './pages/Landing';
import '@fontsource-variable/geist/index.css';
import '@fontsource-variable/geist-mono/index.css';
import '@fontsource/pixelify-sans/latin-600.css';
import './index.css';

const App = lazy(() => import('./App'));
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Boundary>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="*" element={<App />} />
          </Routes>
        </Suspense>
      </Boundary>
    </BrowserRouter>
  </StrictMode>,
);
