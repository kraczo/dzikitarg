import BrandLogo from '@/components/BrandLogo';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Facebook, Send } from 'lucide-react';

export default function SiteFooter() {
  const [email, setEmail] = useState('');

  return (
    <footer className="border-t border-[#3d3a35] mt-8 pb-20">
      {/* Main footer */}
      <div className="max-w-5xl mx-auto px-4 py-8 grid grid-cols-2 md:grid-cols-4 gap-6">
        <div>
          <BrandLogo footer className="legacy-brand-logo mb-2" />
          <p className="text-[#6b6560] text-xs leading-relaxed">Polskie rękodzieło tworzone z pasją.</p>
        </div>
        <div>
          <p className="text-[#f5f0e8] text-sm font-semibold mb-3">Informacje</p>
          <div className="space-y-2">
            <Link to="/About" className="block text-[#6b6560] text-xs hover:text-[#c4a77d] transition-colors">O nas</Link>
            <Link to="/ForCreators" className="block text-[#6b6560] text-xs hover:text-[#c4a77d] transition-colors">Dla twórców</Link>
            <Link to="/Terms" className="block text-[#6b6560] text-xs hover:text-[#c4a77d] transition-colors">Regulamin</Link>
            <Link to="/PrivacyPolicy" className="block text-[#6b6560] text-xs hover:text-[#c4a77d] transition-colors">Polityka prywatności</Link>
          </div>
        </div>
        <div>
          <p className="text-[#f5f0e8] text-sm font-semibold mb-3">Pomoc</p>
          <div className="space-y-2">
            <Link to="/Help" className="block text-[#6b6560] text-xs hover:text-[#c4a77d] transition-colors">FAQ</Link>
            <Link to="/ShippingPayments" className="block text-[#6b6560] text-xs hover:text-[#c4a77d] transition-colors">Wysyłka i płatności</Link>
            <Link to="/ReturnsComplaints" className="block text-[#6b6560] text-xs hover:text-[#c4a77d] transition-colors">Zwroty i reklamacje</Link>
            <Link to="/Help" className="block text-[#6b6560] text-xs hover:text-[#c4a77d] transition-colors">Kontakt</Link>
          </div>
        </div>
        <div>
          <p className="text-[#f5f0e8] text-sm font-semibold mb-3">Bądź na bieżąco</p>
          <p className="text-[#6b6560] text-xs mb-3">Newsletter z nowymi produktami.</p>
          <div className="flex gap-1">
            <input
              type="email"
              placeholder="E-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="flex-1 min-w-0 bg-[#2d2a26] border border-[#3d3a35] rounded-lg px-2.5 py-2 text-xs text-[#f5f0e8] placeholder:text-[#6b6560] focus:outline-none focus:border-[#c4a77d]/50"
            />
            <button className="px-3 py-2 rounded-lg bg-[#c4a77d] text-[#1a1a1a] flex items-center justify-center">
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Social + copyright */}
      <div className="border-t border-[#3d3a35]">
        <div className="max-w-5xl mx-auto px-4 py-4 flex flex-col items-center gap-3">
          <div className="flex items-center gap-4">
            <Instagram className="w-4 h-4 text-[#6b6560] hover:text-[#c4a77d] cursor-pointer transition-colors" />
            <Facebook className="w-4 h-4 text-[#6b6560] hover:text-[#c4a77d] cursor-pointer transition-colors" />
          </div>
          <p className="text-xs text-[#4a4540]">© {new Date().getFullYear()} dzikitarg.pl</p>
        </div>
      </div>
    </footer>
  );
}