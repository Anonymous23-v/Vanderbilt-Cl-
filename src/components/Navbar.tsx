import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { VANDERBILT_ASSETS } from '../shared/constants.ts';
import type { PageRoute } from '../App.tsx';

interface NavbarProps {
  activeRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
}

const NAV_ITEMS: Array<{ route: PageRoute; label: string }> = [
  { route: 'hierarquia', label: 'Hierarquia' },
  { route: 'codigo', label: 'Código' },
  { route: 'consulta', label: 'Consultar' },
  { route: 'admin', label: 'Administração' },
];

export function Navbar({ activeRoute, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (route: PageRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#D4AF37]/15 bg-[#070707]/92 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:h-16 sm:px-6 lg:px-8">
        {/* Zone 1: Brand mark */}
        <button
          type="button"
          onClick={() => handleLink('inicio')}
          aria-current={activeRoute === 'inicio' ? 'page' : undefined}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <img
            src={VANDERBILT_ASSETS.crest}
            alt="Logótipo oficial Vanderbilt"
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-sm object-cover ring-1 ring-[#D4AF37]/45 sm:h-9 sm:w-9"
          />
          <span className="font-display text-sm font-semibold tracking-[0.14em] text-[#EBD288] sm:text-base">
            VANDERBILT CLÃ
          </span>
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Navegação principal"
          className="hidden items-center gap-7 text-sm font-medium md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleLink(item.route)}
                aria-current={isActive ? 'page' : undefined}
                className={`whitespace-nowrap shrink-0 border-b py-1 transition-colors ${
                  isActive
                    ? 'border-[#D4AF37] text-[#EBD288]'
                    : 'border-transparent text-[#C8C0B4] hover:border-[#D4AF37]/60 hover:text-[#F4EFE6]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleLink('cadastro')}
            aria-current={activeRoute === 'cadastro' ? 'page' : undefined}
            className={`hidden whitespace-nowrap shrink-0 rounded-sm px-5 py-2 text-xs font-semibold tracking-[0.06em] transition-colors md:inline-flex ${
              activeRoute === 'cadastro'
                ? 'bg-[#EBD288] text-[#070707] ring-1 ring-[#F4EFE6]/40'
                : 'bg-[#D4AF37] text-[#070707] hover:bg-[#EBD288]'
            }`}
          >
            Candidatar-se
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-[#D4AF37]/25 text-[#EBD288] transition-colors hover:bg-[#141414] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="border-t border-[#D4AF37]/15 bg-[#0A0A0A] px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Navegação móvel">
            {(
              [
                { route: 'inicio', label: 'Início' },
                { route: 'hierarquia', label: 'Hierarquia Oficial' },
                { route: 'codigo', label: 'Código de Conduta e Juramento' },
                { route: 'consulta', label: 'Consultar Candidatura' },
                { route: 'admin', label: 'Painel Administrativo' },
              ] as Array<{ route: PageRoute; label: string }>
            ).map((item) => (
              <button
                key={item.route}
                type="button"
                onClick={() => handleLink(item.route)}
                aria-current={activeRoute === item.route ? 'page' : undefined}
                className={`flex min-h-[44px] items-center rounded-sm px-3 text-left text-sm font-medium transition-colors ${
                  activeRoute === item.route
                    ? 'bg-[#D4AF37]/12 text-[#EBD288]'
                    : 'text-[#E5DEC9] hover:bg-[#141414]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleLink('cadastro')}
              className="mt-2 flex min-h-[44px] items-center justify-center rounded-sm bg-[#D4AF37] px-4 text-sm font-semibold text-[#070707] hover:bg-[#EBD288]"
            >
              Candidatar-se Agora
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
