import React from 'react';
import { Link } from 'react-router-dom';
import { Search, UserPlus, Sun, Moon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { base44 } from '@/api/base44Client';
import TabNav from './TabNav';
import CategoryIcons from './CategoryIcons';
import { useTheme } from '@/lib/useTheme';

export default function HomeHeader({ user, searchQuery, setSearchQuery, activeTab, setActiveTab, selectedCategory, handleCategorySelect, location, setLocation }) {
  const { theme, toggle } = useTheme();
  return (
    <header className="sticky top-0 z-40 bg-[#1a1a1a]/95 backdrop-blur-lg border-b border-[#3d3a35]">
      <div className="max-w-5xl mx-auto px-4 py-3">
        {/* Row 1: logo + search + actions */}
        <div className="flex items-center gap-3 md:gap-4 mb-3">
          <Link to="/Home" className="flex flex-col flex-shrink-0">
            <span className="text-[#f5f0e8] font-black text-lg md:text-xl tracking-widest italic uppercase leading-none">dzikitarg.pl</span>
            <span className="text-[#c4a77d] text-[8px] md:text-[9px] tracking-[0.25em] uppercase mt-0.5">Rękodzieło & Art</span>
          </Link>

          <div className="relative flex-1 max-w-md mx-auto">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6b6560]" />
            <Input
              placeholder="Szukaj produktów..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 bg-[#2d2a26] border-none text-[#f5f0e8] placeholder:text-[#6b6560] rounded-full h-10"
            />
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <TabNav active={activeTab} onChange={setActiveTab} />
            <button
              onClick={toggle}
              aria-label="Przełącz motyw"
              className="w-10 h-10 rounded-full bg-[#2d2a26] flex items-center justify-center text-[#c4a77d] hover:text-[#f5f0e8] transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {user ? (
              <Link
                to="/Profile"
                className="flex items-center gap-1.5 px-3 py-2.5 rounded-full bg-[#2d2a26] text-[#c4a77d] text-sm font-semibold"
              >
                <UserPlus className="w-4 h-4" />
                <span className="hidden md:inline">Mój profil</span>
              </Link>
            ) : (
              <button
                onClick={() => base44.auth.redirectToLogin()}
                className="flex items-center gap-1.5 px-3 py-2.5 rounded-full bg-[#c4a77d] text-[#1a1a1a] text-sm font-semibold"
              >
                <UserPlus className="w-4 h-4" />
                <span className="hidden md:inline">Zaloguj</span>
              </button>
            )}
          </div>
        </div>

        {/* Row 2: category icons */}
        <div className="flex items-center gap-4">
          <div className="flex-1 min-w-0">
            <CategoryIcons selected={selectedCategory} onSelect={handleCategorySelect} />
          </div>
        </div>
      </div>
    </header>
  );
}