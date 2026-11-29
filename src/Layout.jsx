import { prototypeSite as isPrototype } from '@/lib/productPath';
import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';

const legalPages = ['Terms', 'CookiePolicy', 'SellerTerms', 'PrivacyPolicy'];

const SiteFooter = () => (
  <footer className="border-t border-[#3d3a35] px-4 py-6 pb-24">
    <div className="max-w-5xl mx-auto flex flex-wrap justify-center gap-x-6 gap-y-2">
      <Link to="/Terms" className="text-xs text-[#6b6560] hover:text-[#c4a77d] transition-colors">Regulamin</Link>
      <Link to="/CookiePolicy" className="text-xs text-[#6b6560] hover:text-[#c4a77d] transition-colors">Polityka Cookies</Link>
      <Link to="/SellerTerms" className="text-xs text-[#6b6560] hover:text-[#c4a77d] transition-colors">Regulamin Sprzedającego</Link>
      <Link to="/PrivacyPolicy" className="text-xs text-[#6b6560] hover:text-[#c4a77d] transition-colors">Polityka Prywatności</Link>
      <Link to="/About" className="text-xs text-[#6b6560] hover:text-[#c4a77d] transition-colors">O nas</Link>
      <Link to="/ForCreators" className="text-xs text-[#6b6560] hover:text-[#c4a77d] transition-colors">Dla twórców</Link>
    </div>
    <p className="text-center text-xs text-[#4a4540] mt-3">© {new Date().getFullYear()} dzikitarg.pl</p>
  </footer>
);
import { createPageUrl } from './utils';
import { Home, Search, PlusCircle, User, Heart } from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const navItems = [
    { icon: Home, label: 'Home', page: 'Home' },
    { icon: Search, label: 'Szukaj', page: 'Search' },
    { icon: PlusCircle, label: 'Sprzedaj', page: user ? 'CreateItem' : null, special: true, login: !user },
    { icon: Heart, label: 'Ulubione', page: 'Favorites' },
    { icon: User, label: user ? 'Profil' : 'Zaloguj się', page: user ? 'Profile' : null, login: !user },
  ];

  const hideNav = ['LiveStream'].includes(currentPageName);

  return (
    <div className={`min-h-screen ${isPrototype ? 'prototype-site' : 'bg-[#1a1a1a] text-[#f5f0e8]'}`}>
      <style>{`
        :root {
          --color-vintage-cream: #f5f0e8;
          --color-vintage-beige: #e8dcc8;
          --color-vintage-sepia: #c4a77d;
          --color-vintage-olive: #5a6650;
          --color-vintage-dark: #1a1a1a;
          --color-vintage-brown: #8b7355;
          --color-accent-red: #c23a3a;
        }
        
        * {
          scrollbar-width: thin;
          scrollbar-color: var(--color-vintage-sepia) var(--color-vintage-dark);
        }
        
        .vintage-gradient {
          background: linear-gradient(135deg, #2d2a26 0%, #1a1a1a 100%);
        }
        
        .sepia-overlay {
          position: relative;
        }
        
        .sepia-overlay::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(180deg, transparent 60%, rgba(26,26,26,0.8) 100%);
          pointer-events: none;
        }
      `}</style>
      
      {currentPageName !== 'Home' && <header className="sticky top-0 z-40 bg-[#1a1a1a]/95 backdrop-blur-lg border-b border-[#3d3a35] px-4 py-3">
        <div className="flex items-center justify-between max-w-lg mx-auto">
          <Link to="/Home" className="flex items-center">
            <span className="text-[#f5f0e8] font-black text-xl tracking-widest italic">dzikitarg.pl</span>
          </Link>
        </div>
      </header>}

      <div className={`${hideNav || isPrototype ? '' : 'pb-20'}`}>
        <div className={isPrototype ? 'w-full' : 'max-w-5xl mx-auto'}>
          {children}
        </div>
        {currentPageName !== 'Home' && !hideNav && <SiteFooter />}
      </div>

      {!hideNav && !isPrototype && (
        <nav className="fixed bottom-0 left-0 right-0 bg-[#1a1a1a]/95 backdrop-blur-lg border-t border-[#3d3a35] z-50 safe-area-inset-bottom">
          <div className="max-w-lg mx-auto flex items-center justify-around py-2">
            {navItems.map((item) => {
              const isActive = currentPageName === item.page;
              const Icon = item.icon;
              
              if (item.special) {
                if (!user) {
                  return (
                    <button
                      key="sell-login"
                      onClick={() => base44.auth.redirectToLogin()}
                      className="flex flex-col items-center relative -top-3"
                    >
                      <div className="w-11 h-11 rounded-full bg-[#c23a3a] flex items-center justify-center shadow-lg shadow-[#c23a3a]/30">
                        <Icon className="w-5 h-5 text-white" />
                      </div>
                      <span className="text-[10px] mt-1 text-[#c4a77d]">{item.label}</span>
                    </button>
                  );
                }
                return (
                  <Link
                    key={item.page}
                    to={createPageUrl(item.page)}
                    className="flex flex-col items-center relative -top-3"
                  >
                    <div className="w-11 h-11 rounded-full bg-[#c23a3a] flex items-center justify-center shadow-lg shadow-[#c23a3a]/30">
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-[10px] mt-1 text-[#c4a77d]">{item.label}</span>
                  </Link>
                );
              }

              if (item.login) {
                return (
                  <button
                    key="login"
                    onClick={() => base44.auth.redirectToLogin()}
                    className="flex flex-col items-center py-2 px-4"
                  >
                    <Icon className="w-6 h-6 text-[#6b6560]" />
                    <span className="text-[10px] mt-1 text-[#6b6560]">{item.label}</span>
                  </button>
                );
              }

              return (
                <Link
                  key={item.page}
                  to={createPageUrl(item.page)}
                  className="flex flex-col items-center py-2 px-4"
                >
                  <Icon 
                    className={`w-6 h-6 transition-colors ${
                      isActive ? 'text-[#c4a77d]' : 'text-[#6b6560]'
                    }`} 
                  />
                  <span className={`text-[10px] mt-1 transition-colors ${
                    isActive ? 'text-[#c4a77d]' : 'text-[#6b6560]'
                  }`}>
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
