import { TrackingLinks } from '@/components/profile/ShipmentTracking';
import { confirmedOrderLabel } from '@/lib/saleStatus';
import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Package, Truck, CheckCircle, Clock, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ReviewModal from '@/components/review/ReviewModal';
import { Link } from 'react-router-dom';

const statusConfig = {
  pending:   { label: 'Oczekuje na akceptację',     icon: Clock,        color: 'text-[#d4c46a]',  bg: 'bg-[#d4c46a]/10' },
  confirmed: { label: 'Potwierdzone', icon: Package,      color: 'text-[#7cb587]',  bg: 'bg-[#7cb587]/10' },
  shipped:   { label: 'Wysłane',      icon: Truck,        color: 'text-[#c4a77d]',  bg: 'bg-[#c4a77d]/10' },
  delivered: { label: 'Dostarczone',  icon: CheckCircle,  color: 'text-[#7cb587]',  bg: 'bg-[#7cb587]/10' },
  cancelled: { label: 'Anulowane',    icon: Clock,        color: 'text-[#c23a3a]',  bg: 'bg-[#c23a3a]/10' },
};

export default function MyOrders() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [reviewTarget, setReviewTarget] = useState(null); // { order, item }

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me().catch(() => null)
  });

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['orders', user?.email],
    queryFn: () => base44.entities.Order.filter({ buyer_email: user.email }, '-created_date'),
    enabled: !!user
  });

  const { data: items = [] } = useQuery({
    queryKey: ['orderItems', orders.map(o => o.id).join(',')],
    queryFn: async () => {
      const itemIds = [...new Set(orders.map(o => o.item_id))];
      if (itemIds.length === 0) return [];
      const allItems = await base44.entities.Item.list();
      return allItems.filter(i => itemIds.includes(i.id));
    },
    enabled: orders.length > 0
  });

  // Reviews written by the current user as a buyer
  const { data: myReviews = [] } = useQuery({
    queryKey: ['myBuyerReviews', user?.email],
    queryFn: () => base44.entities.UserReview.filter({ reviewer_email: user.email, role: 'buyer_reviews_seller' }),
    enabled: !!user
  });

  const reviewedOrderIds = new Set(myReviews.map(r => r.order_id));
  const itemMap = items.reduce((acc, i) => { acc[i.id] = i; return acc; }, {});

  const canReview = (order) =>
    order.status === 'delivered' && order.payment_status==='paid' && !order.guest &&
    !reviewedOrderIds.has(order.id);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 bg-[#1a1a1a]/95 backdrop-blur-lg border-b border-[#3d3a35] px-4 py-3">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2">
            <ArrowLeft className="w-5 h-5 text-[#f5f0e8]" />
          </button>
          <h1 className="text-lg font-bold text-[#f5f0e8]">Moje zakupy</h1>
        </div>
      </header>

      <div className="px-4 py-4 space-y-3">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-2 border-[#c4a77d] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-12">
            <Package className="w-16 h-16 text-[#3d3a35] mx-auto mb-4" />
            <p className="text-[#8b8580]">Nie masz jeszcze żadnych zamówień</p>
            <p className="mt-2 text-sm text-[#8b8580]">Poznaj prace polskich twórców i znajdź coś dla siebie.</p>
            <Link className="story-action" to="/">Odkryj prace →</Link>
          </div>
        ) : (
          orders.map(order => {
            const item = itemMap[order.item_id];
            const status = statusConfig[order.status] || statusConfig.pending;
            const StatusIcon = status.icon;
            const alreadyReviewed = reviewedOrderIds.has(order.id);
            const reviewable = canReview(order);

            return (
              <div key={order.id} className="bg-[#2d2a26] rounded-xl p-4 space-y-3">
                <div className="flex gap-4">
                  <img
                    src={item?.images?.[0] || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=100'}
                    alt=""
                    className="w-20 h-20 rounded-lg object-cover flex-shrink-0"
                  />
                  <div className="flex-1">
                    <h3 className="font-semibold text-[#f5f0e8] mb-1 line-clamp-1">
                      {item?.title || 'Przedmiot'}
                    </h3>
                    {order.variant_size && <p>Rozmiar {order.variant_size} · {order.variant_unit_price.toLocaleString('pl-PL')} zł/szt.</p>}
                    <p className="text-lg font-bold text-[#c4a77d]">
                      {(order.total_amount ?? order.amount)?.toLocaleString('pl-PL')} zł
                    </p>
                    <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full mt-2 ${status.bg}`}>
                      <StatusIcon className={`w-3 h-3 ${status.color}`} />
                      <span className={`text-xs font-medium ${status.color}`}>{order.status === 'confirmed' ? confirmedOrderLabel(order) : status.label}</span>
                    </div>
                  </div>
                </div>

                {['confirmed', 'shipped', 'delivered'].includes(order.status) && <div className="text-sm space-y-1">
                  {order.basket?.map(line=><p className="text-sm" key={line.item_id}>{line.title} {line.size} · {Number(line.price).toLocaleString('pl-PL')} zł</p>)}
                  <p>W tym dostawa {Number(order.shipping_cost).toLocaleString('pl-PL')} zł</p>
                  {order.payment_status === 'paid' && <p>Wpłata potwierdzona.</p>}
                  {order.status==='confirmed' && order.payment_status==='pending' && ['blik','transfer'].includes(order.payment_method) && <p>{order.reservation_due_at && <>Termin rezerwacji · {new Date(order.reservation_due_at).toLocaleString('pl-PL')}. </>}Jeśli przelew już wysłano, nie ponawiaj płatności.</p>}
                  {order.checkout_url && <a className="underline" href={order.checkout_url}>Dokończ płatność w Stripe</a>}
                  {order.payment_status === 'pending' && order.payment_method !== 'stripe' && <p>{order.payment_method === 'arrange' ? 'Sprzedawca prześle dane do wpłaty.' : 'Oczekuje na wpłatę.'} {order.guest
                    ? 'Dane do płatności otrzymasz e-mailem.'
                    : <Link className="underline" to={`/Messages?item_id=${encodeURIComponent(order.item_id)}&seller=${encodeURIComponent(order.seller_email)}`}>Wiadomości od sprzedawcy</Link>}</p>}
                </div>}

                <TrackingLinks order={order} />

                {/* Review button or badge */}
                {alreadyReviewed ? (
                  <div className="flex items-center gap-2 px-3 py-2 bg-[#1a1a1a] rounded-lg">
                    <Star className="w-4 h-4 fill-[#c4a77d] text-[#c4a77d]" />
                    <span className="text-xs text-[#8b8580]">Ocena wystawiona</span>
                  </div>
                ) : reviewable ? (
                  <Button
                    size="sm"
                    onClick={() => setReviewTarget({ order, item })}
                    className="w-full bg-[#2d4a2d] hover:bg-[#3d5a3d] text-[#7cb587] border border-[#5a6650] font-medium"
                  >
                    <Star className="w-4 h-4 mr-2" />
                    Oceń sprzedającego
                  </Button>
                ) : null}
              </div>
            );
          })
        )}
      </div>

      {reviewTarget && (
        <ReviewModal
          open={!!reviewTarget}
          onClose={(submitted) => {
            if (submitted) queryClient.invalidateQueries({queryKey:['myBuyerReviews', user?.email]});
            setReviewTarget(null);
          }}
          order={reviewTarget.order}
          item={reviewTarget.item}
          currentUser={user}
          role="buyer_reviews_seller"
        />
      )}
    </div>
  );
}
