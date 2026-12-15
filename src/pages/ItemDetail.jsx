import { soldItemLabel } from '@/lib/saleStatus';
import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { productTitle, productDescription } from '../../server/productSeo';
import { useSeoMeta } from '@/lib/useSeoMeta';
import { useProductSchema } from '@/lib/useSchemaOrg';
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { 
  ArrowLeft, Heart, Share2, ChevronLeft, ChevronRight, 
  Clock, MessageCircle, Gavel, Send, Phone, Star, UserPlus
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { motion, AnimatePresence } from 'framer-motion';
import CountdownTimer from '../components/ui/CountdownTimer';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import MarketplacePage from '../components/storefront/MarketplacePage';
import WorkshopProduct from '../components/item/WorkshopProduct';
import { idFromSlug, productPath, prototypeSite } from '@/lib/productPath';
import SimilarItems from '../components/item/SimilarItems';
const LocationMap = React.lazy(() => import('../components/item/LocationMap'));

const conditionLabels = {
  new: 'Nowy',
  used: 'Używany',
  mint: 'Idealny',
  excellent: 'Bardzo dobry',
  good: 'Dobry',
  fair: 'Zadowalający',
  restoration_needed: 'Do renowacji'
};

const eraLabels = {
  'pre-1900': 'Przed 1900',
  '1920s': 'Lata 20.',
  '1930s': 'Lata 30.',
  '1940s': 'Lata 40.',
  '1950s': 'Lata 50.',
  '1960s': 'Lata 60.',
  '1970s': 'Lata 70.',
  '1980s': 'Lata 80.',
  '1990s': 'Lata 90.',
  '2000s': 'Lata 2000.',
  'unknown': 'Nieznana'
};

export default function ItemDetail() {
  const { slug } = useParams();
  const { search } = useLocation();
  const itemId = slug ? idFromSlug(slug) : new URLSearchParams(search).get('id');
  return <ItemContent key={itemId} itemId={itemId} />;
}

function ItemContent({ itemId }) {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [currentImage, setCurrentImage] = useState(0);
  const [bidAmount, setBidAmount] = useState('');

  const [showNegotiateModal, setShowNegotiateModal] = useState(false);
  const [proposedPrice, setProposedPrice] = useState('');
  const [negotiateMessage, setNegotiateMessage] = useState('');
  const [similarRequest, setSimilarRequest] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [contactMessage, setContactMessage] = useState('');
  const [showPhonePopup, setShowPhonePopup] = useState(false);


  useEffect(() => {
    if (!itemId) return;
    const stored = JSON.parse(localStorage.getItem('recently_viewed') || '[]');
    const updated = [itemId, ...stored.filter(id => id !== itemId)].slice(0, 10);
    localStorage.setItem('recently_viewed', JSON.stringify(updated));
  }, [itemId]);

  const { data: item, isLoading, isError, refetch } = useQuery({
    queryKey: ['item', itemId],
    queryFn: () => base44.entities.Item.filter({ id: itemId }).then(res => res[0] || null),
    enabled: !!itemId
  });

  const { data: auction, isLoading: auctionLoading } = useQuery({
    queryKey: ['auction', itemId],
    queryFn: () => base44.entities.Auction.filter({ item_id: itemId }).then(res => res[0] || null),
    enabled: !!itemId && item?.type === 'auction'
  });

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me().catch(() => null)
  });

  const { data: favorite } = useQuery({
    queryKey: ['favorite', itemId],
    queryFn: async () => {
      if (!user) return null;
      const favs = await base44.entities.Favorite.filter({ 
        item_id: itemId, 
        user_email: user.email 
      });
      return favs[0] || null;
    },
    enabled: !!user && !!itemId
  });

  useEffect(()=>{
    if(item?.id) window.dispatchEvent(new CustomEvent('dzikitarg:metric',{detail:{kind:'view_item',item_id:item.id}}));
  },[item?.id]);
  const toggleFavorite = useMutation({
    mutationFn: async () => {
      if (favorite) {
        await base44.entities.Favorite.delete(favorite.id);
      } else {
        await base44.entities.Favorite.create({
          item_id: itemId,
          user_email: user.email
        });
      }
    },
    onSuccess: () => {
      if(!favorite)window.dispatchEvent(new CustomEvent('dzikitarg:metric',{detail:{kind:'add_to_wishlist',item_id:itemId}}));
      queryClient.invalidateQueries(['favorite', itemId]);
      queryClient.invalidateQueries(['favorites']);
    }
  });

  const placeBid = useMutation({
    mutationFn: async () => {
      const amount = parseFloat(bidAmount);
      if (!Number.isFinite(amount) || amount < minBid || auction?.status !== 'active' ||
          (auction.end_time && new Date(auction.end_time) <= new Date())) throw new Error('Licytacja niedostępna');
      await base44.entities.Bid.create({
        auction_id: auction.id,
        item_id: itemId,
        amount,
        bidder_email: user.email,
        bidder_name: user.display_name || user.full_name,
        type: 'auction'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey:['auction', itemId] });
      queryClient.invalidateQueries({ queryKey:['auctionBids', auction.id] });
      setBidAmount('');
    }
  });

  const { data: auctionBids = [] } = useQuery({
    queryKey: ['auctionBids', auction?.id],
    queryFn: () => base44.entities.Bid.filter({ auction_id: auction.id, type: 'auction' })
      .then(bids => bids.sort((a, b) => b.amount - a.amount)),
    enabled: !!auction?.id
  });

  const lastBid = auctionBids[0] || null;

  const { data: sellerInfo } = useQuery({
    queryKey: ['sellerInfo', item?.created_by],
    queryFn: async () => {
      if (!item?.created_by) return null;
      const users = await base44.entities.User.filter({ email: item.created_by });
      return users[0] || null;
    },
    enabled: !!item?.created_by
  });

  const { data: sellerReviews = [] } = useQuery({
    queryKey: ['sellerReviews', item?.created_by],
    select:rows=>rows.filter(r=>r.verified),
    queryFn: () => base44.entities.UserReview.filter({ seller_email: item.created_by, role: 'buyer_reviews_seller' }),
    enabled: !!item?.created_by
  });

  const { data: sellerSoldCount = 0 } = useQuery({
    queryKey: ['sellerSold', item?.created_by],
    queryFn: async () => {
      const items = await base44.entities.Item.filter({ created_by: item.created_by, status: 'sold' });
      return items.length;
    },
    enabled: !!item?.created_by
  });

  const { data: sellerFollow } = useQuery({
    queryKey: ['sellerFollow', user?.email, item?.created_by],
    queryFn: async () => {
      if (!user || !item?.created_by) return null;
      const res = await base44.entities.UserFollow.filter({ follower_email: user.email, followed_email: item.created_by });
      return res[0] || null;
    },
    enabled: !!user && !!item?.created_by
  });

  const toggleSellerFollow = useMutation({
    mutationFn: async () => {
      if (sellerFollow) {
        await base44.entities.UserFollow.delete(sellerFollow.id);
      } else {
        await base44.entities.UserFollow.create({ follower_email: user.email, followed_email: item.created_by });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey:['followedOffers']});
      queryClient.invalidateQueries(['sellerFollow', user?.email, item?.created_by]);
    }
  });

  const sendContactMessage = useMutation({
    mutationFn: async () => {
      await base44.entities.Message.create({
        item_id: itemId,
        sender_email: user.email,
        sender_name: user.display_name || user.full_name,
        receiver_email: item.created_by,
        similar_request: similarRequest,
        message: similarRequest ? 'Zapytanie o podobną pracę „' + item.title + '”\n' + window.location.origin + productPath(item) + '\n\n' + contactMessage.trim() : contactMessage,
        type: 'message'
      });
    },
    onSuccess: () => {
      setShowContactModal(false);
      setContactMessage('');
      navigate(createPageUrl(`Messages?item_id=${encodeURIComponent(item.id)}&seller=${encodeURIComponent(item.created_by)}`));
    }
  });

  const sendPriceOffer = useMutation({
    mutationFn: async () => {
      await base44.entities.Message.create({
        item_id: itemId,
        sender_email: user.email,
        sender_name: user.display_name || user.full_name,
        receiver_email: item.created_by,
        message: negotiateMessage || `Propozycja ceny: ${proposedPrice} zł`,
        proposed_price: parseFloat(proposedPrice),
        type: 'price_offer'
      });
    },
    onSuccess: () => {
      setShowNegotiateModal(false);
      setProposedPrice('');
      setNegotiateMessage('');
    }
  });

  const images = item?.images?.length ? item.images : [
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'
  ];

  const canonical = item ? productPath(item) : location.pathname;
  useEffect(() => {
    if (prototypeSite && item && location.pathname !== canonical) navigate(canonical, {replace:true});
  }, [canonical, item, location.pathname, navigate]);

  useSeoMeta({
    enabled: Boolean(item),
    title: item ? productTitle(item) : undefined,
    description: item ? productDescription(item) : undefined,
    image: item?.images?.[0],
    canonicalPath: canonical,
    type: 'product',
  });

  useProductSchema({ item, sellerInfo });

  const nextImage = () => setCurrentImage((prev) => (prev + 1) % images.length);
  const prevImage = () => setCurrentImage((prev) => (prev - 1 + images.length) % images.length);

  const minBid = auction ? (auction.current_bid || auction.starting_price) + (auction.bid_increment || 10) : 0;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#c4a77d] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (prototypeSite && (isError || !item)) return <MarketplacePage name="Product"><main className="page-notice">
    <h1>{isError ? 'Nie udało się pobrać oferty' : 'Nie znaleziono oferty'}</h1>
    {isError && <button onClick={()=>refetch()}>Spróbuj ponownie</button>}
    <Link className="story-action" to="/">Wróć do katalogu →</Link></main></MarketplacePage>;

  if (!item) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <p className="text-[#8b8580] mb-4">Przedmiot nie został znaleziony</p>
        <Button onClick={() => navigate(-1)} variant="outline">
          Wróć
        </Button>
      </div>
    );
  }

  const checkout = '/Checkout?id=' + encodeURIComponent(item.id);
  function openCheckout(variantSize) {
    const target = typeof variantSize === 'string' ? checkout + '&rozmiar=' + encodeURIComponent(variantSize) : checkout;
    let opened = false;
    const proceed = () => {
      if (opened) return;
      opened = true;
      navigate(target, {state:{fromProduct:{id:item.id, index:window.history.state?.idx}}});
    };
    const variant = item.size_variants?.find(option => option.size === variantSize);
    const event = new CustomEvent('dzikitarg:begin_checkout', { cancelable: true, detail: {
      item_id: item.id, value: Number(variant?.price ?? item.price), proceed,
    } });
    // Tracking must never prevent checkout, even if Analytics is blocked.
    if (window.dispatchEvent(event)) proceed();
    else window.setTimeout(proceed, 800);
  }
  const login = () => base44.auth.redirectToLogin(canonical);
  return (<>
    {prototypeSite ? <WorkshopProduct key={item.id} item={item} user={user} seller={sellerInfo} favorite={favorite}
      save={{pending:toggleFavorite.isPending, run:()=>user ? toggleFavorite.mutate() : login()}}
      follow={sellerFollow} toggleFollow={()=>user ? toggleSellerFollow.mutate() : login()}
      contact={similar=>{setSimilarRequest(similar===true); setShowContactModal(true);}} negotiate={()=>user ? setShowNegotiateModal(true) : login()}
      buy={openCheckout}
      bid={{auction, loading:auctionLoading, min:minBid, last:lastBid, pending:placeBid.isPending, error:placeBid.isError,
        submit:()=>user ? placeBid.mutate() : login(), amount:bidAmount, setAmount:setBidAmount}}
      condition={conditionLabels[item.condition]} era={item.era !== 'unknown' && eraLabels[item.era]}
      soldCount={sellerSoldCount} reviewCount={sellerReviews.length} /> :
    <div className="min-h-screen pb-32">
      {/* Image Gallery */}
      <div className="relative bg-[#2d2a26]" style={{ maxHeight: '60vh', height: '60vh' }}>
        <AnimatePresence mode="wait">
          <motion.img
            key={currentImage}
            src={images[currentImage]}
            alt={item.title}
            className="w-full h-full object-contain"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
        </AnimatePresence>

        {/* Navigation */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-center z-10">
          <button
            onClick={() => navigate(createPageUrl('Home'))}
            className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <div className="flex gap-2">
            <button
              onClick={() => toggleFavorite.mutate()}
              className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center"
            >
              <Heart className={`w-5 h-5 ${favorite ? 'fill-[#c23a3a] text-[#c23a3a]' : 'text-white'}`} />
            </button>
            <button className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
              <Share2 className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>

        {/* Image Navigation */}
        {images.length > 1 && (
          <>
            <button
              onClick={prevImage}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center"
            >
              <ChevronLeft className="w-5 h-5 text-white" />
            </button>
            <button
              onClick={nextImage}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center"
            >
              <ChevronRight className="w-5 h-5 text-white" />
            </button>
          </>
        )}

        {/* Image Dots */}
        {images.length > 1 && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
            {images.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentImage(idx)}
                className={`w-2 h-2 rounded-full transition-all ${
                  idx === currentImage ? 'bg-[#c4a77d] w-4' : 'bg-white/50'
                }`}
              />
            ))}
          </div>
        )}

        {/* Status Badge */}
        {item.status === 'sold' && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
            <span className="block text-center mx-2 px-6 py-3 bg-[#c23a3a] text-white font-bold text-lg rounded-lg transform shadow-xl">
              {soldItemLabel(item)}
            </span>
          </div>
        )}
      </div>

      {/* Bid Bar - directly under image for auctions */}
      {item.status === 'available' && item.type === 'auction' && auction && auction.status === 'active' && (
        <div className="relative z-20 px-4 py-3 bg-[#1a1a1a] border-b border-[#3d3a35] shadow-lg">
          {!user ? (
            <Button onClick={() => base44.auth.redirectToLogin(prototypeSite ? canonical : undefined)} className="w-full h-12 bg-[#c23a3a] hover:bg-[#d44a4a] text-white font-bold">
              Zaloguj się, aby licytować
            </Button>
          ) : (
            <div className="flex gap-3">
              <input
                type="number"
                placeholder={`Min. ${minBid.toLocaleString('pl-PL')} zł`}
                value={bidAmount}
                onChange={(e) => setBidAmount(e.target.value)}
                className="flex-1 h-12 px-4 bg-[#2d2a26] border border-[#3d3a35] rounded-xl text-[#f5f0e8] placeholder:text-[#6b6560] text-lg font-semibold focus:outline-none focus:border-[#c23a3a]"
              />
              <Button
                onClick={() => placeBid.mutate()}
                disabled={!bidAmount || parseFloat(bidAmount) < minBid || placeBid.isPending}
                className="h-12 px-6 bg-[#c23a3a] hover:bg-[#d44a4a] text-white font-bold text-base disabled:opacity-40"
              >
                <Gavel className="w-5 h-5 mr-2" />
                Licytuj
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Content */}
      <div className="px-4 relative z-10">
        <div className="bg-[#1a1a1a] rounded-t-3xl pt-6 space-y-6">
          {/* Tags */}
          <div className="flex flex-wrap gap-2">
            {item.type === 'auction' && (
              <Badge className="bg-[#c4a77d] text-[#1a1a1a] hover:bg-[#d4b78d]">
                <Gavel className="w-3 h-3 mr-1" />
                Aukcja
              </Badge>
            )}
            {item.era && (
              <Badge variant="outline" className="border-[#5a6650] text-[#5a6650]">
                <Clock className="w-3 h-3 mr-1" />
                {eraLabels[item.era] || item.era}
              </Badge>
            )}
            {item.condition && (
              <Badge variant="outline" className="border-[#8b8580] text-[#8b8580]">
                {conditionLabels[item.condition] || item.condition}
              </Badge>
            )}
          </div>

          {/* Title & Price */}
          <div>
            <h1 className="text-2xl font-bold text-[#f5f0e8] mb-1">{item.title}</h1>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-xs text-[#6b6560]">Nr ogłoszenia: <span className="font-mono text-[#8b8580]">{item.id?.slice(-8).toUpperCase()}</span></span>
              <span className="text-[#3d3a35]">·</span>
              <span className="text-xs text-[#6b6560]">{item.created_date ? new Date(item.created_date).toLocaleDateString('pl-PL', { day: '2-digit', month: 'long', year: 'numeric' }) : ''}</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-[#c4a77d]">
                {(auction?.current_bid || item.price)?.toLocaleString('pl-PL')} zł
              </span>
              {item.negotiable && item.type !== 'auction' && (
                <span className="text-sm text-[#5a6650]">Do negocjacji</span>
              )}
            </div>
            {item.type !== 'auction' && typeof item.quantity === 'number' && item.quantity > 0 && (
              <p className="text-xs text-[#8b8580] mt-1">
                Dostępnych: <span className="font-semibold text-[#f5f0e8]">{item.quantity}</span> szt.
              </p>
            )}
          </div>

          {/* Auction Timer */}
          {item.type === 'auction' && auction && auction.status === 'active' && (
            <div className="bg-[#2d2a26] rounded-xl p-4">
              <p className="text-sm text-[#8b8580] mb-2">Aukcja kończy się za:</p>
              <CountdownTimer endTime={auction.end_time} size="large" />
              <div className="flex justify-between mt-3 pt-3 border-t border-[#3d3a35]">
                <div>
                  <p className="text-xs text-[#8b8580]">Liczba ofert</p>
                  <p className="font-bold text-[#f5f0e8]">{auction.bid_count || 0}</p>
                </div>
                <div>
                  <p className="text-xs text-[#8b8580]">Minimalna oferta</p>
                  <p className="font-bold text-[#c4a77d]">{minBid.toLocaleString('pl-PL')} zł</p>
                </div>
              </div>
              {lastBid && (
                <div className="mt-3 pt-3 border-t border-[#3d3a35] flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#c4a77d]/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-[10px] font-bold text-[#c4a77d]">
                      {(lastBid.bidder_name || lastBid.bidder_email)?.[0]?.toUpperCase()}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-[#8b8580]">Ostatnio licytował</p>
                    <p className="text-sm font-semibold text-[#f5f0e8] truncate">
                      {lastBid.bidder_name || lastBid.bidder_email?.split('@')[0]}
                    </p>
                  </div>
                  <p className="ml-auto text-sm font-bold text-[#c4a77d] flex-shrink-0">{lastBid.amount.toLocaleString('pl-PL')} zł</p>
                </div>
              )}
            </div>
          )}

          {/* Buy Now Bar */}
          {item.status === 'available' && item.type !== 'auction' && (
            <div className="bg-[#2d2a26] rounded-xl p-4 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-xs text-[#8b8580] mb-0.5">Cena</p>
                <p className="text-2xl font-bold text-[#c4a77d]">
                  {item.price?.toLocaleString('pl-PL')} zł
                </p>
              </div>
              <Button
                onClick={openCheckout}
                className="h-12 px-8 bg-[#c23a3a] hover:bg-[#d44a4a] text-white font-bold text-base"
              >
                Kup teraz
              </Button>
            </div>
          )}

          {/* Description */}
          <div>
            <h3 className="font-semibold text-[#f5f0e8] mb-2">Opis</h3>
            <p className="text-[#8b8580] leading-relaxed whitespace-pre-line">
              {item.description || 'Brak opisu'}
            </p>
          </div>

          {/* Tags */}
          {item.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {item.tags.map(tag => (
                <span key={tag} className="px-2.5 py-1 bg-[#2d2a26] rounded-full text-xs text-[#8b8580]">
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* Location Map */}
          {(item.lat || item.city) && (
            <React.Suspense fallback={<p>Ładowanie mapy…</p>}><LocationMap item={item} user={user} /></React.Suspense>
          )}

          {/* Seller */}
          <div className="bg-[#2d2a26] rounded-xl p-4">
            <Link to={createPageUrl(`SellerProfile?email=${encodeURIComponent(item.created_by)}`)} className="flex items-center gap-4 mb-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#c4a77d] to-[#8b7355] flex items-center justify-center overflow-hidden flex-shrink-0">
                {sellerInfo?.avatar_url ? (
                  <img src={sellerInfo.avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-[#1a1a1a] font-bold text-xl">
                    {(sellerInfo?.display_name || sellerInfo?.full_name || item.created_by)?.[0]?.toUpperCase()}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-semibold text-[#f5f0e8]">{sellerInfo?.display_name || sellerInfo?.full_name || item.created_by}</p>
                  {sellerReviews.length > 0 && (
                    <div className="flex items-center gap-1">
                      {[1,2,3,4,5].map(s => (
                        <Star key={s} className={`w-3 h-3 ${s <= Math.round(sellerReviews.reduce((a,r)=>a+r.rating,0)/sellerReviews.length) ? 'fill-[#c4a77d] text-[#c4a77d]' : 'text-[#3d3a35]'}`} />
                      ))}
                      <span className="text-xs text-[#8b8580] ml-0.5">({sellerReviews.length})</span>
                    </div>
                  )}
                </div>
                {sellerSoldCount > 0 && (
                  <span className="text-xs text-[#8b8580]">{sellerSoldCount} sprzedanych</span>
                )}
              </div>
            </Link>
            <div className="flex gap-2">
              <Button 
                size="sm"
                className="flex-1 bg-[#2d5a3d] hover:bg-[#3d6a4d] text-white border-none"
                onClick={() => user ? navigate(createPageUrl(`Messages?item_id=${encodeURIComponent(item.id)}&seller=${encodeURIComponent(item.created_by)}`)) : base44.auth.redirectToLogin()}
              >
                <MessageCircle className="w-4 h-4 mr-1" />
                Wiadomość
              </Button>
              <Button
                size="sm"
                onClick={() => user ? toggleSellerFollow.mutate() : base44.auth.redirectToLogin()}
                className={`flex-1 ${sellerFollow ? 'bg-[#3d3a35] hover:bg-[#4d4a45] text-[#c4a77d]' : 'bg-[#c4a77d] hover:bg-[#d4b78d] text-[#1a1a1a]'} transition-colors`}
              >
                <UserPlus className="w-4 h-4 mr-1" />
                {sellerFollow ? 'Obserwujesz' : 'Obserwuj'}
              </Button>
              {sellerInfo?.phone && sellerInfo?.show_phone !== false && (
                <div className="relative">
                  <button
                    onClick={() => setShowPhonePopup(v => !v)}

                    className="flex items-center justify-center gap-1 px-3 py-2 rounded-md border border-[#5a6650] text-[#5a6650] text-sm hover:bg-[#5a6650]/10 transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                  </button>
                  {showPhonePopup && (
                    <div className="absolute bottom-full mb-2 right-0 bg-[#2d2a26] border border-[#3d3a35] rounded-xl px-4 py-3 shadow-xl z-50 flex items-center gap-3 whitespace-nowrap">
                      <Phone className="w-4 h-4 text-[#5a6650] flex-shrink-0" />
                      <a href={`tel:${sellerInfo.phone}`} className="text-[#f5f0e8] font-semibold text-base">{sellerInfo.phone}</a>
                    </div>
                  )}
                </div>
              )}
            </div>
            {sellerInfo?.show_email && sellerInfo?.email && (
             <a
               href={`mailto:${sellerInfo.email}`}
               className="flex items-center gap-2 mt-2 px-3 py-2 rounded-md border border-[#3d3a35] text-[#8b8580] text-sm hover:bg-[#3d3a35] transition-colors w-full"
             >
               <span className="text-xs">✉</span>
               <span className="truncate">{sellerInfo.email}</span>
             </a>
            )}
            </div>

            </div>
            </div>

      <SimilarItems item={item} />

      {/* Bottom Action Bar */}
      {item.status === 'available' && (
        <div className="fixed bottom-20 left-0 right-0 p-4 bg-[#1a1a1a]/95 backdrop-blur-lg border-t border-[#3d3a35]">
          {!user ? (
            // Niezalogowany: tylko telefon lub info o logowaniu
            <div className="flex gap-3">
              {sellerInfo?.phone && sellerInfo?.show_phone !== false ? (
                <a
                  href={`tel:${sellerInfo.phone}`}
                  className="flex-1 h-12 flex items-center justify-center gap-2 bg-[#2d5a3d] hover:bg-[#3d6a4d] text-white font-bold rounded-md text-sm"
                >
                  <Phone className="w-5 h-5" />
                  Zadzwoń do sprzedającego
                </a>
              ) : (
                <div className="flex-1 h-12 flex items-center justify-center gap-2 bg-[#2d2a26] rounded-md text-sm text-[#8b8580]">
                  <Phone className="w-4 h-4" />
                  Numer telefonu niedostępny
                </div>
              )}
              <Button
                onClick={() => base44.auth.redirectToLogin(prototypeSite ? canonical : undefined)}
                className="h-12 px-4 bg-[#c4a77d] hover:bg-[#d4b78d] text-[#1a1a1a] font-bold text-sm"
              >
                Zaloguj się
              </Button>
            </div>
          ) : item.type === 'auction' ? null : (
            <div className="flex gap-3">
              {item.negotiable && (
                <Button 
                  onClick={() => setShowNegotiateModal(true)}
                  className="flex-1 h-12 bg-[#5a6650] hover:bg-[#6a7660] text-white"
                >
                  <MessageCircle className="w-5 h-5 mr-2" />
                  Negocjuj cenę
                </Button>
              )}
              <Button 
                onClick={openCheckout}
                className="flex-1 h-12 bg-[#c23a3a] hover:bg-[#d44a4a] text-white font-bold"
              >
                Kup teraz
              </Button>
            </div>
          )}
        </div>
      )}

    </div>}
      {/* Contact Modal */}
      <Dialog open={showContactModal} onOpenChange={setShowContactModal}>
        <DialogContent data-workshop-modal={prototypeSite || undefined} className={prototypeSite ? "product-dialog seller-contact" : "bg-[#1a1a1a] border-[#3d3a35] max-w-md"}>
          <DialogHeader>
            <DialogTitle className="text-[#f5f0e8]">{similarRequest ? 'Zamów podobną pracę' : 'Kontakt ze sprzedającym'}</DialogTitle>
            {prototypeSite && <DialogDescription>{item.title}</DialogDescription>}
          </DialogHeader>
          <div className="space-y-4 pt-2">
            {sellerInfo?.phone && sellerInfo?.show_phone !== false && (
              <a
                href={`tel:${sellerInfo.phone}`}
                className="flex items-center gap-3 p-3 bg-[#2d5a3d] rounded-xl text-white hover:bg-[#3d6a4d] transition-colors"
              >
                <Phone className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>
                  {prototypeSite && <span className="block text-sm">Zadzwoń do sprzedającego</span>}
                  <span className="block font-bold text-lg">{sellerInfo.phone}</span>
                </span>
              </a>
            )}
            {!user ? (
              <div className="space-y-3">
                <p className="text-sm text-[#8b8580] text-center">
                  Zaloguj się, aby wysłać wiadomość do sprzedającego.
                </p>
                <Button
                  onClick={() => base44.auth.redirectToLogin(prototypeSite ? canonical : undefined)}
                  className="w-full h-12 bg-[#c4a77d] hover:bg-[#d4b78d] text-[#1a1a1a] font-bold"
                >
                  Zaloguj się, aby napisać
                </Button>
              </div>
            ) : (
              <>
                <Textarea
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  placeholder={similarRequest ? 'Jaką pracę chcesz zamówić? Opisz np. kolor, rozmiar i potrzebny termin.' : 'Napisz wiadomość do sprzedającego...'}
                  aria-label="Treść wiadomości" maxLength={similarRequest ? 3500 : 5000}
                  rows={4}
                  className="bg-[#2d2a26] border-none text-[#f5f0e8] resize-none"
                />
                {sendContactMessage.isError && <p role="alert">Nie udało się wysłać wiadomości. Spróbuj ponownie.</p>}
                <Button
                  onClick={() => sendContactMessage.mutate()}
                  disabled={!contactMessage.trim() || sendContactMessage.isPending}
                  className="w-full h-12 bg-[#c4a77d] hover:bg-[#d4b78d] text-[#1a1a1a] font-bold"
                >
                  {sendContactMessage.isPending ? (
                    <div className="w-5 h-5 border-2 border-[#1a1a1a] border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <><Send className="w-5 h-5 mr-2" />Wyślij</>
                  )}
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Negotiate Price Modal */}
      <Dialog open={showNegotiateModal} onOpenChange={setShowNegotiateModal}>
        <DialogContent data-workshop-modal={prototypeSite || undefined} className={prototypeSite ? "product-dialog" : "bg-[#1a1a1a] border-[#3d3a35] max-w-md"}>
          <DialogHeader>
            <DialogTitle className="text-[#f5f0e8]">Zaproponuj cenę</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="bg-[#2d2a26] rounded-xl p-3 flex items-center gap-3">
              <img 
                src={item?.images?.[0] || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=100'}
                alt=""
                className="w-12 h-12 rounded-lg object-cover"
              />
              <div className="min-w-0 flex-1">
                <DialogDescription className="text-sm text-[#f5f0e8]">{item?.title}</DialogDescription>
                <p className="text-[#c4a77d] font-bold">{item?.price?.toLocaleString('pl-PL')} zł</p>
              </div>
            </div>

            <div>
              <label htmlFor="offer-price" className="text-sm text-[#8b8580] mb-1 block">Twoja propozycja (zł)</label>
              <Input
                id="offer-price" inputMode="decimal" step="0.01"
                type="number"
                value={proposedPrice}
                onChange={(e) => setProposedPrice(e.target.value)}
                placeholder={`np. ${Math.floor((item?.price || 0) * 0.8)}`}
                className="bg-[#2d2a26] border-none text-[#f5f0e8] text-xl font-bold"
              />
            </div>

            <div>
              <label htmlFor="offer-message" className="text-sm text-[#8b8580] mb-1 block">Wiadomość (opcjonalnie)</label>
              <Textarea
                id="offer-message"
                value={negotiateMessage}
                onChange={(e) => setNegotiateMessage(e.target.value)}
                placeholder="Napisz wiadomość do sprzedającego..."
                maxLength={5000}
                rows={3}
                className="bg-[#2d2a26] border-none text-[#f5f0e8] resize-none"
              />
            </div>

            <Button
              onClick={() => sendPriceOffer.mutate()}
              disabled={!(Number(proposedPrice) > 0) || sendPriceOffer.isPending || !user}
              className="w-full h-12 bg-[#c4a77d] hover:bg-[#d4b78d] text-[#1a1a1a] font-bold"
            >
              {sendPriceOffer.isPending ? (
                <div className="w-5 h-5 border-2 border-[#1a1a1a] border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Send className="w-5 h-5 mr-2" />
                  Wyślij propozycję
                </>
              )}
            </Button>

            {!user && (
              <p className="text-xs text-center text-[#c23a3a]">
                Zaloguj się, aby negocjować cenę
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
