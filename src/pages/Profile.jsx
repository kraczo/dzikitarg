import { AccountGreeting } from '@/components/storefront/AccountNavigation';
import { hasStudioContent } from '../../server/studioContent';
import StudioTools from '@/components/profile/StudioTools';
import PaymentDetailsNotice from '@/components/profile/PaymentDetailsNotice';
import { productPath } from '@/lib/productPath';
import React, { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { useNavigate } from 'react-router-dom';
import { User, Heart, LogOut, ChevronRight, ShoppingBag, Edit, Tag, Store, Shield, Eye, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ProfileItemCard from '../components/profile/ProfileItemCard';

export default function Profile() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [recentlyViewed, setRecentlyViewed] = useState([]);

  useEffect(() => {
    let stored = [];
    try {
      const value = JSON.parse(localStorage.getItem('recently_viewed') || '[]');
      if (Array.isArray(value)) stored = value;
    } catch { /* An invalid local preference must not break the account page. */ }
    if (stored.length > 0) {
      base44.entities.Item.filter({ id: { $in: stored } }).then(items => {
        const sorted = stored.map(id => items.find(i => i.id === id)).filter(Boolean);
        setRecentlyViewed(sorted);
      }).catch(() => {});
    }
  }, []);

  const { data: user, isLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me().catch(() => null)
  });

  const { data: myPortfolios = [] } = useQuery({
    queryKey: ['portfolio', user?.email],
    queryFn: () => base44.entities.Portfolio.filter({ artist_email: user.email }),
    enabled: !!user?.email,
  });
  const publishedStudio = hasStudioContent(myPortfolios[0]);

  const { data: purchases = [] } = useQuery({
    queryKey: ['purchases', user?.email],
    queryFn: async () => {
      if (!user) return [];
      return base44.entities.Order.filter({ buyer_email: user.email });
    },
    enabled: !!user
  });

  const { data: myListings = [] } = useQuery({
    queryKey: ['myListings', user?.email],
    queryFn: async () => {
      if (!user) return [];
      return base44.entities.Item.filter({ created_by: user.email });
    },
    enabled: !!user
  });

  const { data: favorites = [] } = useQuery({
    queryKey: ['favorites', user?.email],
    queryFn: async () => {
      if (!user) return [];
      return base44.entities.Favorite.filter({ user_email: user.email });
    },
    enabled: !!user
  });

  const [showAllListings, setShowAllListings] = useState(false);
  const LISTINGS_PER_PAGE = 12; // 4 rows × 3 cols

  const activeListings = myListings.filter(i => i.status === 'available');

  const { data: pendingOrders = [] } = useQuery({
    queryKey: ['pendingOrdersForProfile', user?.email],
    queryFn: async () => {
      if (!user) return [];
      const myIds = myListings.map(i => i.id);
      if (myIds.length === 0) return [];
      const orders = await base44.entities.Order.filter({ seller_email:user.email, status: { $in:['pending','confirmed'] } });
      return orders.filter(o => myIds.includes(o.item_id));
    },
    enabled: !!user && myListings.length > 0,
    refetchInterval: 15000
  });

  const pendingOrdersCount = pendingOrders.length;
  const pendingItemIds = new Set(pendingOrders.map(o => o.item_id));

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <div className="w-20 h-20 rounded-full bg-[#2d2a26] flex items-center justify-center mb-4">
          <User className="w-10 h-10 text-[#6b6560]" />
        </div>
        <h2 className="text-xl font-bold text-[#f5f0e8] mb-2">Witaj na dzikitarg.pl</h2>
        <p className="text-[#8b8580] text-center mb-6">
          Zaloguj się, aby odkrywać i kupować polskie rękodzieło.
        </p>
        <Button 
          onClick={() => base44.auth.redirectToLogin()}
          className="bg-[#c4a77d] hover:bg-[#d4b78d] text-[#1a1a1a] font-semibold px-8"
        >
          Zaloguj się
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-gradient-to-b from-[#2d2a26] to-[#1a1a1a] px-4 pt-8 pb-6">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#c4a77d] to-[#8b7355] flex items-center justify-center overflow-hidden">
              {user.avatar_url ? (
                <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-[#1a1a1a] font-bold text-2xl">
                  {(user.display_name || user.full_name || user.email)?.[0]?.toUpperCase()}
                </span>
              )}
            </div>
            <Link
              to={publishedStudio ? '/SellerProfile?' + new URLSearchParams({email:user.email}) : '/ArtistPortfolio'} aria-label={publishedStudio ? "Zobacz moją pracownię" : "Załóż pracownię"}
              className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#c4a77d] flex items-center justify-center hover:bg-[#d4b78d] transition-colors"
            >
              <Store className="w-3 h-3 text-[#1a1a1a]" />
            </Link>
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-[#f5f0e8]">
                <AccountGreeting user={user}/>
              </h1>
              {user.portfolio_active && (
                <Link to="/ArtistPortfolio" className="flex items-center gap-1 px-2 py-0.5 bg-[#c4a77d]/20 border border-[#c4a77d]/40 rounded-full">
                  <span className="text-xs">🎨</span>
                  <span className="text-xs text-[#c4a77d] font-semibold">Artysta</span>
                </Link>
              )}
            </div>
            <p className="text-sm text-[#8b8580]">{user.email}</p>
            {user.bio && <p className="text-xs text-[#c4a77d] mt-1 line-clamp-1">{user.bio}</p>}
          </div>
          <Link to={createPageUrl('EditProfile')} className="p-2 rounded-full bg-[#3d3a35]">
            <Edit className="w-4 h-4 text-[#c4a77d]" />
          </Link>
        </div>
      </header>

      {/* No display name banner */}
      {!user.display_name && !user.full_name && (
        <div className="mx-4 mt-3 p-3 bg-[#c23a3a]/20 border border-[#c23a3a]/40 rounded-xl flex items-center gap-3">
          <span className="text-xl">⚠️</span>
          <div className="flex-1">
            <p className="text-sm font-semibold text-[#f5f0e8]">Uzupełnij nazwę wyświetlaną</p>
            <p className="text-xs text-[#8b8580]">Bez niej Twój adres e-mail może być widoczny dla innych.</p>
          </div>
          <Link to={createPageUrl('EditProfile')} className="text-xs text-[#c4a77d] font-semibold whitespace-nowrap">Uzupełnij →</Link>
        </div>
      )}

      {/* Stats */}
      <div className="px-4 -mt-2">
        <div className="bg-[#2d2a26] rounded-xl p-4 grid grid-cols-3 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-[#c4a77d]">{activeListings.length}</p>
            <p className="text-xs text-[#8b8580]">Wystawione</p>
          </div>
          <div className="text-center border-l border-[#3d3a35]">
            <p className="text-2xl font-bold text-[#c4a77d]">{purchases.length}</p>
            <p className="text-xs text-[#8b8580]">Kupione</p>
          </div>
          <div className="text-center border-l border-[#3d3a35]">
            <p className="text-2xl font-bold text-[#c4a77d]">{favorites.length}</p>
            <p className="text-xs text-[#8b8580]">Ulubione</p>
          </div>
        </div>
      </div>

      <StudioTools user={user} items={myListings} published={publishedStudio}/>
      <section className="account-next" aria-labelledby="account-next-title">
        <PaymentDetailsNotice user={user} listings={myListings} />
        <div className="account-next-heading">
          <p>TWÓJ DZIKITARG</p>
          <h2 id="account-next-title">Co chcesz teraz zrobić?</h2>
        </div>
        <div className="account-next-grid">
          <Link to={pendingOrdersCount ? '/MySales' : '/CreateItem'}>
            <Plus aria-hidden="true" />
            <strong>{pendingOrdersCount ? `${pendingOrdersCount} zamówień do obsługi` : activeListings.length ? 'Dodaj kolejną pracę' : 'Wystaw pierwszą pracę'}</strong>
            <span>{pendingOrdersCount ? 'Przejdź do sprzedaży' : 'Pokaż swoje rękodzieło innym'} →</span>
          </Link>
          <Link to={favorites.length ? '/Favorites' : '/'}>
            <Heart aria-hidden="true" />
            <strong>{favorites.length ? `${favorites.length} zapisanych prac` : 'Znajdź coś dla siebie'}</strong>
            <span>{favorites.length ? 'Otwórz ulubione i listy' : 'Odkrywaj rękodzieło'} →</span>
          </Link>
          <Link to={purchases.length ? '/MyOrders' : '/pracownie/'}>
            <ShoppingBag aria-hidden="true" />
            <strong>{purchases.length ? `${purchases.length} zakupów` : 'Poznaj polskie pracownie'}</strong>
            <span>{purchases.length ? 'Sprawdź status zamówień' : 'Zobacz twórców i ich prace'} →</span>
          </Link>
        </div>
      </section>

      {/* My Listings Section */}
      {myListings.length > 0 && (
        <div className="px-4 pt-4">
          <h3 className="text-[#f5f0e8] font-semibold mb-3 flex items-center gap-2">
            <Tag className="w-4 h-4 text-[#c4a77d]" />
            Moje ogłoszenia ({myListings.length})
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {(showAllListings ? myListings : myListings.slice(0, LISTINGS_PER_PAGE)).map(item => (
              <ProfileItemCard 
                key={item.id} 
                item={item} 
                hasPendingOrder={pendingItemIds.has(item.id)}
                onDelete={() => queryClient.invalidateQueries(['myListings'])}
              />
            ))}
          </div>
          {myListings.length > LISTINGS_PER_PAGE && !showAllListings && (
            <button
              onClick={() => setShowAllListings(true)}
              className="w-full mt-3 py-2.5 rounded-xl bg-[#2d2a26] text-[#c4a77d] text-sm font-medium hover:bg-[#3d3a35] transition-colors"
            >
              Rozwiń więcej ({myListings.length - LISTINGS_PER_PAGE})
            </button>
          )}
        </div>
      )}

      {/* Admin link — only for admins, not visible in normal nav */}
      <div className="px-4 py-3">
        <Link className="block rounded-xl p-4 underline" to="/Cennik">Cennik, konto Pro i płatności Stripe</Link>
        <Link to="/ArtistPortfolio" className="flex items-center gap-4 rounded-xl bg-[#2d2a26] p-4 text-[#f5f0e8] hover:bg-[#3d3a35]">
          <span className="text-2xl">🎨</span>
          <span className="flex-1"><strong className="block">{publishedStudio ? 'Moja pracownia' : 'Załóż pracownię'}</strong><small className="text-[#8b8580]">{publishedStudio ? 'Edytuj opis i zdjęcia pracowni' : 'Dodaj opis lub zdjęcia i opublikuj pracownię w katalogu'}</small></span>
          <ChevronRight className="h-5 w-5 text-[#c4a77d]" />
        </Link>
      </div>
      {user?.role === 'admin' && (
        <div className="px-4 pb-2">
          <Link
            to="/dashboard/admin?tab=activity"
            className="flex items-center gap-4 p-4 w-full bg-[#2d2a26] rounded-xl hover:bg-[#3d3a35] transition-colors"
          >
            <div className="w-10 h-10 rounded-full bg-[#1a1a1a] flex items-center justify-center">
              <Shield className="w-5 h-5 text-[#c4a77d]" />
            </div>
            <span className="flex-1 text-left text-[#f5f0e8] font-medium">Panel Administratora</span>
            <ChevronRight className="w-5 h-5 text-[#6b6560]" />
          </Link>
        </div>
      )}

      {/* Logout */}
      <div className="px-4 pb-8">
        <button
          onClick={() => base44.auth.logout('/')}
          className="flex items-center gap-4 p-4 w-full text-left text-[#c23a3a] hover:bg-[#2d2a26] rounded-xl transition-colors"
        >
          <div className="w-10 h-10 rounded-full bg-[#c23a3a]/10 flex items-center justify-center">
            <LogOut className="w-5 h-5" />
          </div>
          <span className="font-medium">Wyloguj się</span>
        </button>
      </div>

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <div className="px-4 pb-6">
          <h3 className="text-[#f5f0e8] font-semibold mb-3 flex items-center gap-2">
            <Eye className="w-4 h-4 text-[#c4a77d]" />
            Ostatnio przeglądane
          </h3>
          <div className="overflow-x-auto -mx-4 px-4 scrollbar-hide">
            <div className="flex gap-3">
              {recentlyViewed.map(item => (
                <Link
                  key={item.id}
                  to={productPath(item)}
                  className="flex-shrink-0 w-[110px] group"
                >
                  <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#2d2a26] mb-1.5">
                    <img
                      src={item.images?.[0] || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=200'}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <p className="text-xs text-[#f5f0e8] line-clamp-1 group-hover:text-[#c4a77d] transition-colors">{item.title}</p>
                  <p className="text-xs text-[#c4a77d] font-semibold">{item.price?.toLocaleString('pl-PL')} zł</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
