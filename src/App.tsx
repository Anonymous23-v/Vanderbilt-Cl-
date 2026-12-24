import { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { HierarchySection } from './components/HierarchySection.tsx';
import { CodeAndOathSection } from './components/CodeAndOathSection.tsx';
import { ApplicationForm } from './components/ApplicationForm.tsx';
import { ReceiptView } from './components/ReceiptView.tsx';
import { LookupSection } from './components/LookupSection.tsx';
import { Footer } from './components/Footer.tsx';
import { AdminPanel } from './components/AdminPanel.tsx';
import type { ApplicationRecord } from './types.ts';

export type PageRoute =
  | 'inicio'
  | 'hierarquia'
  | 'codigo'
  | 'cadastro'
  | 'consulta'
  | 'admin';

const ROUTE_PATHS: Record<PageRoute, string> = {
  inicio: '/',
  hierarquia: '/hierarquia',
  codigo: '/codigo',
  cadastro: '/cadastro',
  consulta: '/consulta',
  admin: '/admin',
};

function resolveRouteFromLocation(): PageRoute {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const hash = window.location.hash.replace(/^#/, '');

  if (path === '/admin' || hash === 'admin') return 'admin';
  if (path === '/hierarquia' || hash === 'hierarquia') return 'hierarquia';
  if (path === '/codigo' || hash === 'codigo') return 'codigo';
  if (path === '/cadastro' || path === '/comprovativo' || hash === 'cadastro') return 'cadastro';
  if (path === '/consulta' || hash === 'consulta') return 'consulta';
  return 'inicio';
}

export default function App() {
  const [route, setRoute] = useState<PageRoute>(() => resolveRouteFromLocation());
  const [submittedApplication, setSubmittedApplication] =
    useState<ApplicationRecord | null>(null);

  useEffect(() => {
    const syncRoute = () => setRoute(resolveRouteFromLocation());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const navigate = (target: PageRoute) => {
    const targetPath = ROUTE_PATHS[target];
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleApplicationSuccess = (application: ApplicationRecord) => {
    setSubmittedApplication(application);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetApplication = () => {
    setSubmittedApplication(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (route === 'admin') {
    return <AdminPanel onBackToPortal={() => navigate('inicio')} />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#070707] text-[#F4EFE6]">
      <Navbar activeRoute={route} onNavigate={navigate} />

      <main className="flex-1 pb-28 sm:pb-24">
        {route === 'inicio' && (
          <HeroSection
            onStartApplication={() => navigate('cadastro')}
            onViewCode={() => navigate('codigo')}
          />
        )}

        {route === 'hierarquia' && <HierarchySection />}

        {route === 'codigo' && (
          <CodeAndOathSection onProceedToForm={() => navigate('cadastro')} />
        )}

        {route === 'cadastro' &&
          (submittedApplication ? (
            <ReceiptView
              application={submittedApplication}
              onReset={handleResetApplication}
            />
          ) : (
            <ApplicationForm
              onSuccess={handleApplicationSuccess}
              onReviewCode={() => navigate('codigo')}
            />
          ))}

        {route === 'consulta' && <LookupSection />}
      </main>

      <Footer />
    </div>
  );
}
