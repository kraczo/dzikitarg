import { soldItemLabel } from '@/lib/saleStatus';
import { rememberCard } from '@/lib/rememberCard';
import { shippingLabel } from '@/lib/workshop';
import { productPath, prototypeSite } from '@/lib/productPath';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Gavel, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { buildSrcSet } from '@/lib/compressImage';
import { base44 } from '@/api/base44Client';
import { useQueryClient } from '@tanstack/react-query';

export { default as ItemCardSkeleton } from './ItemCardSkeleton';

export default function ItemCard({ item, cardId, detailState, auction, isFavorite, onFavoriteToggle, favoritePending = false, favoritesCount, creatorName, creatorAvatar, showCreator = false }) {
  const [liked, setLiked] = useState(isFavorite);
  const [localCount, setLocalCount] = useState(favoritesCount || 0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [imgLoaded, setImgLoaded] = useState(false);
  const queryClient = useQueryClient();
  const pendingRef = useRef(false);

  useEffect(() => { setLiked(isFavorite); }, [isFavorite]);
  useEffect(() => { setLocalCount(favoritesCount || 0); }, [favoritesCount]);

  const images = item.images?.length > 0 ? item.images : ['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400'];
  const hasMultipleImages = images.length > 1;

  const isAuction = item.type === 'auction' && auction;
  const price = isAuction ? (auction.current_bid || auction.starting_price) : item.price;

  const isNew = useMemo(() => {
    if (!item.created_date) return false;
    const days = (Date.now() - new Date(item.created_date).getTime()) / (1000 * 60 * 60 * 24);
    return days <= 7;
  }, [item.created_date]);

  const isHandmade = item.category === 'handmade';

  const handleFavorite = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (pendingRef.current) return;

    if (onFavoriteToggle) {
      onFavoriteToggle(!isFavorite);
      return;
    }

    const nowLiked = !liked;
    setLiked(nowLiked);
    setLocalCount(c => nowLiked ? c + 1 : Math.max(0, c - 1));
    setIsAnimating(true);
    setTimeout(() => setIsAnimating(false), 300);

    pendingRef.current = true;
    try {
      const user = await base44.auth.me().catch(() => null);
      if (!user) {
        base44.auth.redirectToLogin();
        setLiked(!nowLiked);
        setLocalCount(c => nowLiked ? Math.max(0, c - 1) : c + 1);
        return;
      }
      if (nowLiked) {
        await base44.entities.Favorite.create({ item_id: item.id, user_email: user.email });
        window.dispatchEvent(new CustomEvent('dzikitarg:metric',{detail:{kind:'add_to_wishlist',item_id:item.id}}));
      } else {
        const existing = await base44.entities.Favorite.filter({ item_id: item.id, user_email: user.email });
        if (existing.length > 0) {
          await base44.entities.Favorite.delete(existing[0].id);
        }
      }
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      queryClient.invalidateQueries({ queryKey: ['allFavorites'] });
    } catch {
      setLiked(!nowLiked);
      setLocalCount(c => nowLiked ? Math.max(0, c - 1) : c + 1);
    } finally {
      pendingRef.current = false;
    }
  };

  const handlePrevImage = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex(i => (i - 1 + images.length) % images.length);
  };

  const handleNextImage = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex(i => (i + 1) % images.length);
  };

  return (
    <Link
      id={cardId}
      onClick={cardId ? rememberCard : undefined}
      state={detailState}
      to={productPath(item)}
      className="block group"
    >
      <div className="relative aspect-[4/5] rounded-2xl overflow-hidden p-1 ring-1 ring-[#c4a77d]/30 shadow-md shadow-black/30 transition-all duration-300 group-hover:shadow-xl group-hover:shadow-black/40 group-hover:ring-[#c4a77d]/60">
        {/* Labels */}
        <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 items-start">
          {item.promoted && <span className="rounded-full bg-white px-2 py-1 text-xs font-bold text-black">Promowane</span>}
          {isNew && (
            <span className="px-2.5 py-1 rounded-full bg-[#c4a77d] text-[#1a1a1a] text-[10px] font-bold tracking-wide">
              Nowość
            </span>
          )}

        </div>

        {/* Favorite */}
        <button
          type="button"
          disabled={favoritePending}
          aria-pressed={Boolean(liked)}
          aria-label={(liked ? 'Usuń z ulubionych' : 'Dodaj do ulubionych') + ' · ' + item.title}
          onClick={handleFavorite}
          className="absolute top-3 right-3 z-10 flex items-center gap-1 px-2 h-8 rounded-full bg-[#1a1a1a]/50 backdrop-blur-md transition-all active:scale-90 hover:bg-[#1a1a1a]/70"
        >
          <motion.div animate={isAnimating ? { scale: [1, 1.3, 1] } : {}} transition={{ duration: 0.3 }}>
            <Heart className={`w-4 h-4 transition-colors ${liked ? 'fill-[#c23a3a] text-[#c23a3a]' : 'text-white'}`} />
          </motion.div>
          {localCount > 0 && (
            <span className="text-[11px] font-medium text-white">{localCount}</span>
          )}
        </button>

        {/* Image */}
        {!imgLoaded && <div className="absolute inset-0 bg-[#2d2a26] animate-pulse" />}
        {(() => {
          const src = images[currentImageIndex];
          const srcset = buildSrcSet(src, [400, 800]);
          return (
            <img
              src={src}
              srcSet={srcset || undefined}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 200px"
              alt={item.title}
              loading="lazy"
              decoding="async"
              onLoad={() => setImgLoaded(true)}
              className={`w-full h-full object-cover transition-all duration-700 group-hover:scale-110 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
            />
          );
        })()}

        {/* Image navigation */}
        {hasMultipleImages && (
          <>
            <button
              onClick={handlePrevImage}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#1a1a1a]/50 backdrop-blur-md flex items-center justify-center text-white text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[#1a1a1a]/70"
            >
              ‹
            </button>
            <button
              onClick={handleNextImage}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#1a1a1a]/50 backdrop-blur-md flex items-center justify-center text-white text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[#1a1a1a]/70"
            >
              ›
            </button>
          </>
        )}

        {/* Auction badge */}
        {isAuction && (
          <div className="absolute bottom-3 left-3 z-10 flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#c4a77d] text-[#1a1a1a]">
            <Gavel className="w-3 h-3" />
            <span className="text-[10px] font-bold">AUKCJA</span>
          </div>
        )}

        {/* Featured badge */}
        {item.featured && !isAuction && (
          <div className="absolute bottom-3 left-3 z-10 flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#c23a3a] text-white">
            <Zap className="w-3 h-3" />
            <span className="text-[10px] font-bold">WYRÓŻNIONE</span>
          </div>
        )}

        {/* Sold overlay */}
        {item.status === 'sold' && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <span className="block text-center mx-2 px-4 py-2 bg-[#c23a3a] text-white font-bold text-sm rounded-lg">
              {soldItemLabel(item)}
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="mt-3 space-y-1">
        <h3 className="font-medium text-[#f5f0e8] text-sm line-clamp-2 leading-tight group-hover:text-[#c4a77d] transition-colors">
          {item.title}
        </h3>
        {prototypeSite && !isAuction && item.workshop?.personalization && <p className="shipping-label">Personalizacja w cenie</p>}
        {prototypeSite && shippingLabel(item.workshop) && <p className="shipping-label">{shippingLabel(item.workshop)}</p>}
        {showCreator && creatorName && <div className="prototype-maker-line">{creatorAvatar ? <img src={creatorAvatar} alt="" /> : <span className="prototype-maker-initial">{creatorName.slice(0, 1).toUpperCase()}</span>}<span>{creatorName}</span></div>}
        <div className="flex items-center gap-2">
          <p className="text-[#c4a77d] font-bold text-base">
            {price?.toLocaleString('pl-PL')} zł
            {isAuction && auction.bid_count > 0 && (
              <span className="text-[10px] text-[#8b8580] font-normal ml-1.5">{auction.bid_count} ofert</span>
            )}
          </p>
        </div>
      </div>
    </Link>
  );
}
