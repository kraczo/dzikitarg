import { Link } from 'react-router-dom';
import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Heart, Share2, 
  Send, Gavel, X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { motion, AnimatePresence } from 'framer-motion';
import { prototypeSite } from '@/lib/productPath';
import LiveBadge from '../components/home/LiveBadge';

export default function LiveStream() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const chatRef = useRef(null);
  const [message, setMessage] = useState('');
  const [bidAmount, setBidAmount] = useState('');
  const [showBidPanel, setShowBidPanel] = useState(false);

  const params = new URLSearchParams(window.location.search);
  const liveId = params.get('id');

  const { data: live, isLoading: loadingStream } = useQuery({
    queryKey: ['live', liveId],
    queryFn: () => base44.entities.LiveAuction.filter({ id: liveId }).then(res => res[0]),
    enabled: !!liveId,
    refetchInterval: 5000
  });

  const { data: currentItem } = useQuery({
    queryKey: ['currentItem', live?.current_item_id],
    queryFn: () => base44.entities.Item.filter({ id: live.current_item_id }).then(res => res[0]),
    enabled: !!live?.current_item_id
  });

  const { data: messages = [] } = useQuery({
    queryKey: ['chatMessages', liveId],
    queryFn: () => base44.entities.ChatMessage.filter({ live_auction_id: liveId }, '-created_date', 100),
    enabled: !!liveId,
    refetchInterval: 2000
  });

  const { data: bids = [] } = useQuery({
    queryKey: ['liveBids', liveId, live?.current_item_id],
    queryFn: () => base44.entities.Bid.filter({ 
      auction_id: liveId, 
      item_id: live.current_item_id,
      type: 'live'
    }, '-created_date', 10),
    enabled: !!liveId && !!live?.current_item_id,
    refetchInterval: 2000
  });

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me().catch(() => null)
  });

  const sendMessage = useMutation({
    mutationFn: async () => {
      await base44.entities.ChatMessage.create({
        live_auction_id: liveId,
        message,
        sender_name: user?.full_name || 'Gość',
        sender_email: user?.email,
        type: 'message'
      });
    },
    onSuccess: () => {
      setMessage('');
      queryClient.invalidateQueries(['chatMessages', liveId]);
    }
  });

  const placeBid = useMutation({
    mutationFn: async () => {
      const amount = parseFloat(bidAmount);
      await base44.entities.Bid.create({
        auction_id: liveId,
        item_id: live.current_item_id,
        amount,
        bidder_email: user.email,
        bidder_name: user.full_name,
        type: 'live'
      });
      
      await base44.entities.ChatMessage.create({
        live_auction_id: liveId,
        message: `${user.full_name || 'Ktoś'} licytuje ${amount.toLocaleString('pl-PL')} zł`,
        sender_name: 'System',
        type: 'bid'
      });
    },
    onSuccess: () => {
      setBidAmount('');
      setShowBidPanel(false);
      queryClient.invalidateQueries(['liveBids', liveId]);
      queryClient.invalidateQueries(['chatMessages', liveId]);
    }
  });

  const currentHighestBid = bids.length > 0 ? Math.max(...bids.map(b => b.amount)) : (currentItem?.price || 0);
  const minBid = currentHighestBid + 10;

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [messages]);

  if (prototypeSite && !live && (!liveId || !loadingStream)) {
    return <div className="page-notice"><h1>Transmisja niedostępna</h1><p>Wróć do katalogu, aby przeglądać oferty twórców.</p><Link className="story-action" to="/">Przeglądaj oferty</Link></div>;
  }
  if (!live) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="w-8 h-8 border-2 border-[#c4a77d] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className={prototypeSite ? 'live-room' : 'h-screen bg-black flex flex-col'}>
      {prototypeSite && <h1>{live.title}</h1>}
      {/* Video Area */}
      <div className="relative flex-1 bg-[#1a1a1a]">
        {live.stream_url ? (
          <video
            src={live.stream_url}
            className="w-full h-full object-cover"
            autoPlay
            muted
            playsInline
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <img
              src={live.thumbnail || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'}
              alt={live.title}
              className="w-full h-full object-cover opacity-50"
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <p className="text-[#8b8580] mb-2">
                  {live.status === 'scheduled' ? 'Transmisja wkrótce się rozpocznie' : 'Transmisja zakończona'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Overlay Gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80 pointer-events-none" />

        {/* Top Bar */}
        <div className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          
          <div className="flex items-center gap-3">
            <LiveBadge isLive={live.status === 'live'} viewers={live.viewer_count} />
          </div>

          <div className="flex gap-2">
            <button className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
              <Heart className="w-5 h-5 text-white" />
            </button>
            <button className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
              <Share2 className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>

        {/* Current Item */}
        {currentItem && (
          <div className="absolute bottom-4 left-4 right-4">
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="bg-black/60 backdrop-blur-md rounded-xl p-4"
            >
              <div className="flex gap-3">
                <img
                  src={currentItem.images?.[0] || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=200'}
                  alt={currentItem.title}
                  className="w-16 h-16 rounded-lg object-cover"
                />
                <div className="flex-1">
                  <p className="text-white font-semibold line-clamp-1">{currentItem.title}</p>
                  <p className="text-[#c4a77d] text-lg font-bold">
                    {currentHighestBid.toLocaleString('pl-PL')} zł
                  </p>
                  {bids.length > 0 && (
                    <p className="text-xs text-[#8b8580]">{bids.length} ofert</p>
                  )}
                </div>
                <Button
                  onClick={() => setShowBidPanel(true)}
                  className="bg-[#c23a3a] hover:bg-[#d44a4a] text-white"
                >
                  <Gavel className="w-4 h-4 mr-1" />
                  Licytuj
                </Button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Chat Overlay */}
        <div className="absolute bottom-24 left-0 right-0 h-40 px-4">
          <div ref={chatRef} className="h-full overflow-y-auto space-y-2 scrollbar-hide">
            <AnimatePresence>
              {messages.slice(-20).reverse().map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className={`flex items-start gap-2 ${
                    msg.type === 'bid' ? 'bg-[#c4a77d]/20 rounded-lg p-2' : ''
                  }`}
                >
                  {msg.type === 'bid' ? (
                    <Gavel className="w-4 h-4 text-[#c4a77d] mt-0.5" />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-[#c4a77d]/30 flex items-center justify-center text-xs text-[#c4a77d]">
                      {msg.sender_name?.[0] || '?'}
                    </div>
                  )}
                  <div>
                    <span className={`text-sm font-medium ${
                      msg.type === 'bid' ? 'text-[#c4a77d]' : 'text-[#c4a77d]'
                    }`}>
                      {msg.sender_name}
                    </span>
                    <span className="text-sm text-white ml-2">{msg.message}</span>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Chat Input */}
      <div className="bg-[#1a1a1a] border-t border-[#3d3a35] p-4">
        <div className="flex gap-2">
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Napisz wiadomość..."
            className="flex-1 bg-[#2d2a26] border-none text-white placeholder:text-[#6b6560]"
            onKeyPress={(e) => e.key === 'Enter' && message && sendMessage.mutate()}
          />
          <Button
            onClick={() => sendMessage.mutate()}
            disabled={!message || !user}
            className="bg-[#c4a77d] hover:bg-[#d4b78d] text-[#1a1a1a]"
          >
            <Send className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Bid Panel */}
      <AnimatePresence>
        {showBidPanel && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowBidPanel(false)}
              className="fixed inset-0 bg-black/60 z-40"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="fixed bottom-0 left-0 right-0 bg-[#1a1a1a] rounded-t-3xl p-6 z-50"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-[#f5f0e8]">Złóż ofertę</h3>
                <button aria-label="Zamknij" className="grid h-11 w-11 place-items-center" onClick={() => setShowBidPanel(false)}>
                  <X className="w-6 h-6 text-[#8b8580]" />
                </button>
              </div>

              <div className="text-center mb-6">
                <p className="text-sm text-[#8b8580]">Aktualna cena</p>
                <p className="text-3xl font-bold text-[#c4a77d]">
                  {currentHighestBid.toLocaleString('pl-PL')} zł
                </p>
                <p className="text-sm text-[#8b8580] mt-1">
                  Minimalna oferta: {minBid.toLocaleString('pl-PL')} zł
                </p>
              </div>

              <div className="flex gap-2 mb-4">
                {[10, 50, 100].map(increment => (
                  <button
                    key={increment}
                    onClick={() => setBidAmount(String(currentHighestBid + increment))}
                    className="flex-1 py-3 rounded-xl bg-[#2d2a26] text-[#c4a77d] font-medium"
                  >
                    +{increment} zł
                  </button>
                ))}
              </div>

              <Input
                type="number"
                value={bidAmount}
                onChange={(e) => setBidAmount(e.target.value)}
                placeholder={`Min. ${minBid.toLocaleString('pl-PL')} zł`}
                className="bg-[#2d2a26] border-none text-[#f5f0e8] text-center text-xl h-14 mb-4"
              />

              <Button
                onClick={() => placeBid.mutate()}
                disabled={!bidAmount || parseFloat(bidAmount) < minBid || !user || placeBid.isPending}
                className="w-full h-14 bg-[#c23a3a] hover:bg-[#d44a4a] text-white font-bold text-lg"
              >
                {placeBid.isPending ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Gavel className="w-5 h-5 mr-2" />
                    Licytuj {bidAmount && `${parseFloat(bidAmount).toLocaleString('pl-PL')} zł`}
                  </>
                )}
              </Button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}