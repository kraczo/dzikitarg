import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useNavigate } from 'react-router-dom';
import { useSeoMeta } from '@/lib/useSeoMeta';
import { createPageUrl } from '../utils';
import { ArrowLeft, Star, UserPlus, UserMinus, Package, MessageCircle, Palette, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';



import ItemCard from '../components/home/ItemCard';
import CreatorStudio from '../components/seller/CreatorStudio';
import { studioName } from '@/lib/studioPath';
import PortfolioCard from '../components/seller/PortfolioCard';

export default function SellerProfile({studio, previewPortfolio}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const params = new URLSearchParams(window.location.search);
  const sellerEmail = studio?.email || params.get('email');

  const [activeTab, setActiveTab] = useState(params.get('tab') || 'listings');
  const { data: sessionUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me().catch(() => null)
  });

  const user = previewPortfolio ? null : sessionUser;

  const { data: sellerInfo } = useQuery({
    queryKey: ['sellerInfo', sellerEmail],
    queryFn: async () => {
      const users = await base44.entities.User.filter({ email: sellerEmail });
      return users[0] || null;
    },
    enabled: !!sellerEmail && !studio
  });

  const { data: savedPortfolio } = useQuery({
    queryKey: ['portfolio', sellerEmail],
    queryFn: () => base44.entities.Portfolio.filter({ artist_email:sellerEmail }),
    select: portfolios => portfolios[0] || null,
    enabled: !!sellerEmail && !previewPortfolio
  });
  const portfolio = previewPortfolio || savedPortfolio;

  const { data: sellerItems = [], isLoading: itemsLoading, isError: itemsFailed, refetch: reloadItems } = useQuery({
    queryKey: ['sellerItems', sellerEmail, studio ? 'public' : 'all'],
    queryFn: () => studio ? base44.entities.Item.filter({created_by:sellerEmail,status:{ $in:['available','sold','reserved'] }}, '-created_date', 1000) : base44.entities.Item.filter({created_by:sellerEmail}),
    enabled: !!sellerEmail
  });

  const sellerId=studio?.seller?.id||sellerInfo?.id;
  const {data:trust,isError:trustFailed}=useQuery({queryKey:['studioTrust',sellerId],queryFn:()=>base44.studioTrust(sellerId),enabled:!!sellerId && !previewPortfolio});
  const reviews=trust?.reviews||[];

  const { data: followRecord } = useQuery({
    queryKey: ['follow', user?.email, sellerEmail],
    queryFn: async () => {
      if (!user) return null;
      const res = await base44.entities.UserFollow.filter({ follower_email: user.email, followed_email: sellerEmail });
      return res[0] || null;
    },
    enabled: !!user && !!sellerEmail
  });

  const { data: followersCount = 0 } = useQuery({
    queryKey: ['followersCount', sellerEmail],
    queryFn: async () => {
      const res = await base44.entities.UserFollow.filter({ followed_email: sellerEmail });
      return res[0]?.count || 0;
    },
    enabled: !!sellerEmail
  });

  const toggleFollow = useMutation({
    mutationFn: async () => {
      if (followRecord) {
        await base44.entities.UserFollow.delete(followRecord.id);
      } else {
        await base44.entities.UserFollow.create({ follower_email: user.email, followed_email: sellerEmail });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey:['followedOffers']});
      queryClient.invalidateQueries({queryKey:['follow', user?.email, sellerEmail]});
      queryClient.invalidateQueries({queryKey:['followersCount', sellerEmail]});
    }
  });

  const sellerName = studio ? studioName(studio.seller, portfolio) : sellerInfo?.display_name || sellerInfo?.full_name || sellerEmail;
  useSeoMeta({
    title: sellerName ? `${sellerName} – profil sprzedawcy` : 'Profil sprzedawcy',
    description: sellerName ? `Profil sprzedawcy ${sellerName} na dzikitarg.pl. Przeglądaj oferty i poznaj historię sprzedawcy.` : undefined,
    canonicalPath: studio?.path || `/SellerProfile?email=${sellerEmail}`,
  });

  const soldItems = sellerItems.filter(i => i.status === 'sold');
  const activeItems = sellerItems.filter(i => i.status === 'available' && (!studio || (i.created_by === sellerEmail && (i.type === 'auction' || i.quantity !== 0))));
  const avgRating = trust?.average;
  const isOwnProfile = user?.email === sellerEmail;

  if (!sellerEmail) return null;

  const tabs = [
    { id: 'listings', label: 'Ogłoszenia', icon: Tag, count: sellerItems.length },
    ...(portfolio ? [{ id: 'portfolio', label: 'Portfolio', icon: Palette }] : []),
    { id: 'reviews', label: 'Oceny', icon: Star, count: reviews.length },
  ];

  const login = () => base44.auth.redirectToLogin(studio?.path);
  return (<>
    {studio ? <CreatorStudio studio={studio} user={user} portfolio={portfolio} items={activeItems}
      loading={itemsLoading} failed={itemsFailed} retry={reloadItems}
      follow={followRecord} followPending={toggleFollow.isPending} onFollow={()=>user ? toggleFollow.mutate() : login()}
      onContact={()=>user ? navigate('/Messages?'+new URLSearchParams({seller:sellerEmail,item_id:activeItems[0]?.id})) : login()}
      reviews={reviews} trust={trust} trustFailed={trustFailed} reviewAllowed={!isOwnProfile} onReview={()=>navigate('/MyOrders')}
      followersCount={followersCount} soldCount={soldItems.length} /> : <div className="min-h-screen pb-8">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#1a1a1a]/95 backdrop-blur-lg border-b border-[#3d3a35] px-4 py-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2">
            <ArrowLeft className="w-5 h-5 text-[#f5f0e8]" />
          </button>
          <h1 className="text-lg font-bold text-[#f5f0e8]">Profil sprzedawcy</h1>
          {portfolio && (
            <span className="ml-auto flex items-center gap-1 px-2.5 py-1 bg-[#c4a77d]/15 border border-[#c4a77d]/30 rounded-full">
              <Palette className="w-3 h-3 text-[#c4a77d]" />
              <span className="text-[10px] font-bold text-[#c4a77d] uppercase tracking-wider">Artysta</span>
            </span>
          )}
        </div>
      </header>

      {/* Seller Info */}
      <div className="bg-gradient-to-b from-[#2d2a26] to-[#1a1a1a] px-4 py-6">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#c4a77d] to-[#8b7355] flex items-center justify-center overflow-hidden flex-shrink-0 ring-2 ring-[#c4a77d]/30">
            {sellerInfo?.avatar_url ? (
              <img src={sellerInfo.avatar_url} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="text-[#1a1a1a] font-bold text-3xl">
                {(sellerInfo?.display_name || sellerInfo?.full_name || sellerEmail)?.[0]?.toUpperCase()}
              </span>
            )}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-[#f5f0e8]">{sellerInfo?.display_name || sellerInfo?.full_name || sellerEmail}</h2>
            </div>
            {sellerInfo?.bio && <p className="text-sm text-[#8b8580] mt-1 line-clamp-2">{sellerInfo.bio}</p>}
            {avgRating && (
              <div className="flex items-center gap-1 mt-1">
                <Star className="w-4 h-4 fill-[#c4a77d] text-[#c4a77d]" />
                <span className="text-[#c4a77d] font-semibold">{avgRating}</span>
                <span className="text-[#8b8580] text-sm">({trust.rated} ocen z zakupów)</span>
              </div>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="bg-[#1a1a1a] rounded-xl p-3 text-center">
            <p className="text-xl font-bold text-[#c4a77d]">{soldItems.length}</p>
            <p className="text-xs text-[#8b8580]">Sprzedane</p>
          </div>
          <div className="bg-[#1a1a1a] rounded-xl p-3 text-center">
            <p className="text-xl font-bold text-[#c4a77d]">{followersCount}</p>
            <p className="text-xs text-[#8b8580]">Obserwujący</p>
          </div>
          <div className="bg-[#1a1a1a] rounded-xl p-3 text-center">
            <p className="text-xl font-bold text-[#c4a77d]">{activeItems.length}</p>
            <p className="text-xs text-[#8b8580]">Aktywne</p>
          </div>
        </div>

        {/* Action Buttons */}
        {!isOwnProfile && (
          <div className="flex gap-2">
            <Button
              onClick={() => user ? toggleFollow.mutate() : base44.auth.redirectToLogin()}
              className={`flex-1 h-11 font-semibold ${
                followRecord
                  ? 'bg-[#2d2a26] border border-[#c4a77d] text-[#c4a77d] hover:bg-[#c4a77d]/10'
                  : 'bg-[#c4a77d] hover:bg-[#d4b78d] text-[#1a1a1a]'
              }`}
            >
              {followRecord ? <><UserMinus className="w-4 h-4 mr-2" />Obserwujesz</> : <><UserPlus className="w-4 h-4 mr-2" />Obserwuj</>}
            </Button>
            <Button
              className="flex-1 h-11 bg-[#c23a3a] hover:bg-[#d44a4a] text-white font-semibold"
              onClick={() => navigate(createPageUrl(`Messages?seller=${sellerEmail}`))}
            >
              <MessageCircle className="w-4 h-4 mr-2" />
              Kontakt
            </Button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 px-4 py-3 border-b border-[#3d3a35] overflow-x-auto">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                isActive
                  ? tab.id === 'portfolio'
                    ? 'bg-[#c4a77d] text-[#1a1a1a]'
                    : 'bg-[#2d2a26] text-[#f5f0e8]'
                  : 'text-[#6b6560] hover:text-[#8b8580]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${
                  isActive ? 'bg-black/20 text-inherit' : 'bg-[#2d2a26] text-[#8b8580]'
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      <div className="pt-4">
        {/* Listings */}
        {activeTab === 'listings' && (
          <div className="px-4">
            {sellerItems.length === 0 ? (
              <div className="text-center py-12">
                <Package className="w-12 h-12 text-[#3d3a35] mx-auto mb-3" />
                <p className="text-[#8b8580]">Brak ogłoszeń</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {sellerItems.map(item => (
                  <ItemCard key={item.id} item={item} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Portfolio */}
        {activeTab === 'portfolio' && portfolio && (
          <PortfolioCard portfolio={portfolio} sellerInfo={sellerInfo} />
        )}

        {/* Reviews */}
        {activeTab === 'reviews' && (
          <div className="px-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[#f5f0e8] font-semibold">
                Oceny ({reviews.length})
              </h3>
              {!isOwnProfile && (
                <Button
                  size="sm"
                  onClick={() => navigate('/MyOrders')}
                  className="bg-[#c4a77d] hover:bg-[#d4b78d] text-[#1a1a1a] text-xs h-8"
                >
                  Oceń
                </Button>
              )}
            </div>
            {reviews.length === 0 ? (
              <p className="text-[#8b8580] text-sm text-center py-6">Brak ocen</p>
            ) : (
              <div className="space-y-3">
                {reviews.map(review => (
                  <div key={review.id} className="bg-[#2d2a26] rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-[#f5f0e8] text-sm">{review.verified?'Potwierdzony zakup':'Opinia archiwalna'}</span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map(s => (
                          <Star key={s} className={`w-3.5 h-3.5 ${s <= review.rating ? 'fill-[#c4a77d] text-[#c4a77d]' : 'text-[#3d3a35]'}`} />
                        ))}
                      </div>
                    </div>
                    {review.photo && <img width="160" loading="lazy" src={review.photo} alt="Praca na zdjęciu kupującego"/>}{review.comment && <p className="text-[#8b8580] text-sm leading-relaxed">{review.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

    </div>}

    </>
  );
}
