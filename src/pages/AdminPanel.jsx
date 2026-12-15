import AdminSort from '../components/admin/AdminSort';
import {adminList, adminSortField, adminDate} from '@/lib/adminLists';
import AdminOrdersTab from '../components/admin/AdminOrdersTab';
import AiUsageTab from '../components/admin/AiUsageTab';
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Activity, ArrowLeft, Users, Package, Trash2, Search,
  Shield, AlertTriangle, Gavel, Tag, Star, Zap, CreditCard, X, Image, RefreshCw, LayoutDashboard
} from 'lucide-react';
import { useNoIndex } from '@/lib/useSeoMeta';
import { compressImage } from '@/lib/compressImage';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import SeoTab from '../components/admin/SeoTab';
import ActivityTab from '../components/admin/ActivityTab';
import BannersTab from '../components/admin/BannersTab';
import PromoCodesTab from '../components/admin/PromoCodesTab';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function AdminPanel() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab');
  const currentTab = ['users', 'orders', 'ai', 'seo', 'activity', 'items', 'payments', 'images', 'banners', 'codes'].includes(tab) ? tab : 'users';
  const queryClient = useQueryClient();
  const [sorts,setSorts] = useState({users:'-created_date',items:'-created_date',payments:'-created_date'});
  const setSort=value=>setSorts(s=>({...s,[currentTab]:value}));
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteType, setDeleteType] = useState(null);
  const [compressStatus, setCompressStatus] = useState(null); // null | 'running' | 'done'
  const [compressStats, setCompressStats] = useState({ processed: 0, skipped: 0, errors: 0, total: 0 });

  const { data: currentUser, isLoading: loadingUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me().catch(() => null)
  });

  const { data: users = [] } = useQuery({
    queryKey: ['allUsers',sorts.users],
    queryFn: () => adminList(base44.entities.User, adminSortField(sorts.users,'full_name')),
    enabled: currentUser?.role === 'admin'
  });

  const { data: items = [] } = useQuery({
    queryKey: ['allItems',sorts.items],
    queryFn: () => adminList(base44.entities.Item, adminSortField(sorts.items,'title')),
    enabled: currentUser?.role === 'admin'
  });

  const { data: auctions = [] } = useQuery({
    queryKey: ['allAuctions'],
    queryFn: () => base44.entities.Auction.list('-created_date', 100),
    enabled: currentUser?.role === 'admin'
  });

  const deleteUser = useMutation({
    mutationFn: async (userId) => {
      await base44.entities.User.delete(userId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['allUsers']);
      setDeleteTarget(null);
    }
  });

  const togglePromote = useMutation({
    mutationFn: async ({ itemId, promoted }) => {
      await base44.entities.Item.update(itemId, { promoted: !promoted });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['allItems']);
    }
  });

  const toggleFeatured = useMutation({
    mutationFn: async ({ itemId, featured }) => {
      await base44.entities.Item.update(itemId, { featured: !featured });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['allItems']);
    }
  });

  const { data: payments = [] } = useQuery({
    queryKey: ['promotePayments',sorts.payments],
    queryFn: () => adminList(base44.entities.PromotePayment, adminSortField(sorts.payments,'item_title')),
    enabled: currentUser?.role === 'admin'
  });

  const activatePayment = useMutation({
    mutationFn: async ({ payment, promoteType }) => {
      await base44.entities.Item.update(payment.item_id, { [promoteType]: true });
      await base44.entities.PromotePayment.update(payment.id, { status: 'activated' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['promotePayments']);
      queryClient.invalidateQueries(['allItems']);
    }
  });

  const rejectPayment = useMutation({
    mutationFn: async (paymentId) => {
      await base44.entities.PromotePayment.update(paymentId, { status: 'rejected' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['promotePayments']);
    }
  });

  const deleteItem = useMutation({
    mutationFn: async (itemId) => {
      const item = items.find(i => i.id === itemId);
      if (item?.type === 'auction') {
        const auction = auctions.find(a => a.item_id === itemId);
        if (auction) await base44.entities.Auction.delete(auction.id);
      }
      await base44.entities.Item.delete(itemId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['allItems']);
      queryClient.invalidateQueries(['allAuctions']);
      setDeleteTarget(null);
    }
  });

  const handleRecompressAll = async () => {
    setCompressStatus('running');
    setCompressStats({ processed: 0, skipped: 0, errors: 0, total: 0 });

    const allItems = await base44.entities.Item.list('-created_date', 500);
    const allImages = allItems.flatMap(i => (i.images || []).map(url => ({ url, itemId: i.id, item: i })));
    const total = allImages.length;
    let processed = 0, skipped = 0, errors = 0;

    for (const item of allItems) {
      if (!item.images || item.images.length === 0) continue;
      const newImages = [];
      let changed = false;

      for (const imgUrl of item.images) {
        try {
          // Fetch original image
          const res = await fetch(imgUrl);
          if (!res.ok) { newImages.push(imgUrl); skipped++; continue; }
          const blob = await res.blob();
          const file = new File([blob], 'image.jpg', { type: blob.type || 'image/jpeg' });

          // Check if image needs compression (>800px wide)
          const imgEl = await new Promise((resolve) => {
            const img = new window.Image();
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = URL.createObjectURL(blob);
          });

          if (!imgEl || imgEl.naturalWidth <= 800) {
            newImages.push(imgUrl);
            skipped++;
            URL.revokeObjectURL(imgEl?.src || '');
            continue;
          }
          URL.revokeObjectURL(imgEl.src);

          const compressed = await compressImage(file, 800, 0.72);
          const { file_url } = await base44.integrations.Core.UploadFile({ file: compressed });
          newImages.push(file_url);
          changed = true;
          processed++;
        } catch (err) {
          console.error('Compress error:', err.message);
          newImages.push(imgUrl);
          errors++;
        }
        setCompressStats({ processed, skipped, errors, total });
      }

      if (changed) {
        await base44.entities.Item.update(item.id, { images: newImages });
      }
    }

    setCompressStatus('done');
    setCompressStats({ processed, skipped, errors, total });
    queryClient.invalidateQueries(['allItems']);
  };

  const handleDelete = () => {
    if (deleteType === 'user') {
      deleteUser.mutate(deleteTarget.id);
    } else if (deleteType === 'item') {
      deleteItem.mutate(deleteTarget.id);
    }
  };

  const filteredUsers = users.filter(u => 
    u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredItems = items.filter(i => 
    i.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    i.created_by?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useNoIndex();
  if (loadingUser) return <p role="status">Ładowanie panelu…</p>;
  if (!currentUser) {
    const returnTo = '/dashboard/admin' + (params.size ? '?' + params.toString() : '');
    return <Navigate replace to={'/login?' + new URLSearchParams({ returnTo })} />;
  }
  if (currentUser.role !== 'admin') return <Navigate replace to="/Profile" />;

  return (
    <div className="min-h-screen pb-8">
      <header className="sticky top-0 z-40 bg-[#1a1a1a]/95 backdrop-blur-lg border-b border-[#3d3a35] px-4 py-3">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2">
            <ArrowLeft className="w-5 h-5 text-[#f5f0e8]" />
          </button>
          <div className="flex-1">
            <h1 className="text-lg font-bold text-[#f5f0e8]">Panel Administratora</h1>
            <p className="text-xs text-[#c4a77d]">Zarządzaj użytkownikami i ogłoszeniami</p>
          </div>
          <Shield className="w-6 h-6 text-[#c4a77d]" />
        </div>
      </header>

      <div className="px-4 py-4">
        {['users','items'].includes(currentTab) && <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6b6560]" />
          <Input
            placeholder="Szukaj..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-[#2d2a26] border-none text-[#f5f0e8] placeholder:text-[#6b6560]"
          />
        </div>}

        <Tabs value={currentTab} onValueChange={value => {
          const next = new URLSearchParams(params);
          next.set('tab', value);
          setParams(next, {replace:true});
        }} className="w-full">
          <TabsList className="w-full bg-[#2d2a26] mb-4 flex-wrap h-auto gap-1 p-1">
            <TabsTrigger value="users" className="flex-1 data-[state=active]:bg-[#c4a77d] data-[state=active]:text-[#1a1a1a]">
              <Users className="w-4 h-4 mr-1" />
              Użytkownicy
            </TabsTrigger>
            <TabsTrigger value="seo" className="flex-1 data-[state=active]:bg-[#c4a77d] data-[state=active]:text-[#1a1a1a]">SEO i AI</TabsTrigger>
            <TabsTrigger value="activity" className="flex-1 data-[state=active]:bg-[#c4a77d] data-[state=active]:text-[#1a1a1a]">
              <Activity className="w-4 h-4 mr-1" />
              Aktywność
            </TabsTrigger>
            <TabsTrigger value="orders" className="flex-1 data-[state=active]:bg-[#c4a77d] data-[state=active]:text-[#1a1a1a]">Zamówienia i sprzedaż</TabsTrigger>
            <TabsTrigger value="ai" className="flex-1 data-[state=active]:bg-[#c4a77d] data-[state=active]:text-[#1a1a1a]">Zużycie AI</TabsTrigger>
            <TabsTrigger value="items" className="flex-1 data-[state=active]:bg-[#c4a77d] data-[state=active]:text-[#1a1a1a]">
              <Package className="w-4 h-4 mr-1" />
              Ogłoszenia
            </TabsTrigger>
            <TabsTrigger value="payments" className="flex-1 data-[state=active]:bg-[#c4a77d] data-[state=active]:text-[#1a1a1a] relative">
              <CreditCard className="w-4 h-4 mr-1" />
              Płatności
              {payments.filter(p => p.status === 'paid').length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#c23a3a] rounded-full text-[10px] text-white flex items-center justify-center">
                  {payments.filter(p => p.status === 'paid').length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="images" className="flex-1 data-[state=active]:bg-[#c4a77d] data-[state=active]:text-[#1a1a1a]">
              <Image className="w-4 h-4 mr-1" />
              Zdjęcia
            </TabsTrigger>
            <TabsTrigger value="banners" className="flex-1 data-[state=active]:bg-[#c4a77d] data-[state=active]:text-[#1a1a1a]">
              <LayoutDashboard className="w-4 h-4 mr-1" />
              Banery
            </TabsTrigger>
            <TabsTrigger value="codes" className="flex-1 data-[state=active]:bg-[#c4a77d] data-[state=active]:text-[#1a1a1a]">
              <Tag className="w-4 h-4 mr-1" />
              Kody
            </TabsTrigger>
          </TabsList>

          {['users','items','payments'].includes(currentTab) && <AdminSort value={sorts[currentTab]} onChange={setSort} count={currentTab==='users'}/>}
          <TabsContent value="orders"><AdminOrdersTab /></TabsContent>
          <TabsContent value="ai"><AiUsageTab /></TabsContent>
          <TabsContent value="seo"><SeoTab /></TabsContent>
          <TabsContent value="activity"><ActivityTab /></TabsContent>

          <TabsContent value="users" className="space-y-2">
            {filteredUsers.map(user => (
              <div key={user.id} className="bg-[#2d2a26] rounded-xl p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#c4a77d] to-[#8b7355] flex items-center justify-center">
                  <span className="text-[#1a1a1a] font-bold">
                    {user.full_name?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || '?'}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-[#f5f0e8] truncate">{user.full_name || 'Brak nazwy'}</p>
                  <p className="text-xs text-[#8b8580] truncate">{user.email}</p><p className="text-xs mt-1">Konto utworzone: {adminDate(user.created_date)}</p><p className="text-xs mt-1">Aktywne ogłoszenia: {user.listing_count ?? 0}</p>
                  <div className="flex gap-2 mt-1">
                    {user.role === 'admin' && (
                      <span className="px-2 py-0.5 bg-[#c4a77d] text-[#1a1a1a] text-[10px] font-bold rounded">
                        ADMIN
                      </span>
                    )}
                  </div>
                </div>
                {user.id !== currentUser.id && (
                  <button
                    onClick={() => {
                      setDeleteTarget(user);
                      setDeleteType('user');
                    }}
                    className="p-2 rounded-lg bg-[#c23a3a]/10 text-[#c23a3a] hover:bg-[#c23a3a]/20"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
            {filteredUsers.length === 0 && (
              <p className="text-center text-[#8b8580] py-8">Brak użytkowników</p>
            )}
          </TabsContent>

          <TabsContent value="items" className="space-y-2">
            {filteredItems.map(item => (
              <div key={item.id} className="bg-[#2d2a26] rounded-xl p-4 flex items-center gap-3">
                <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#3d3a35]">
                  <img 
                    src={item.images?.[0] || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=100'} 
                    alt="" 
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-[#f5f0e8] truncate">{item.title}</p>
                  <p className="text-xs text-[#8b8580] truncate">{item.created_by}</p>
                  <div className="text-xs mt-1 space-y-1">
                    <p>Wystawiono: {adminDate(item.created_date)}</p>
                    {item.paid_orders_count > 0 ? <>
                      <p>Ostatni opłacony zakup: {adminDate(item.last_paid_order_date)}</p>
                      <p>Potwierdzenie płatności: {adminDate(item.last_payment_date)}</p>
                      <p>Opłacone zamówienia: {item.paid_orders_count}</p>
                    </> : <p>{item.sale_stage === 'reserved' ? 'Zarezerwowane — oczekuje na potwierdzenie' : item.sale_stage === 'awaiting_payment' ? 'Oczekuje na płatność' : item.status === 'sold' ? 'Sprzedane — brak zapisanej daty opłaconego zakupu' : 'Brak opłaconej sprzedaży'}</p>}
                  </div>
                  <div className="flex gap-2 mt-1 flex-wrap">
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded flex items-center gap-1 ${
                      item.type === 'auction' 
                        ? 'bg-[#7cb587] text-[#1a1a1a]' 
                        : 'bg-[#d4c46a] text-[#1a1a1a]'
                    }`}>
                      {item.type === 'auction' ? <Gavel className="w-3 h-3" /> : <Tag className="w-3 h-3" />}
                      {item.type === 'auction' ? 'AUKCJA' : 'OGŁOSZENIE'}
                    </span>
                    {item.promoted && (
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-[#c4a77d] text-[#1a1a1a] flex items-center gap-1">
                        <Star className="w-3 h-3" /> PROMOWANE
                      </span>
                    )}
                    {item.featured && (
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-[#c23a3a] text-white flex items-center gap-1">
                        <Zap className="w-3 h-3" /> WYRÓŻNIONE
                      </span>
                    )}
                    <span className="text-[#c4a77d] text-xs font-bold">
                      {item.price?.toLocaleString('pl-PL')} zł
                    </span>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button
                    onClick={() => toggleFeatured.mutate({ itemId: item.id, featured: item.featured })}
                    className={`p-2 rounded-lg transition-colors ${item.featured ? 'bg-[#c23a3a]/20 text-[#c23a3a]' : 'bg-[#2d2a26] text-[#6b6560] hover:text-[#c23a3a]'}`}
                    title={item.featured ? 'Odznacz wyróżnienie' : 'Wyróżnij na górę'}
                  >
                    <Zap className={`w-4 h-4 ${item.featured ? 'fill-[#c23a3a]' : ''}`} />
                  </button>
                  <button
                    onClick={() => togglePromote.mutate({ itemId: item.id, promoted: item.promoted })}
                    className={`p-2 rounded-lg transition-colors ${item.promoted ? 'bg-[#c4a77d]/20 text-[#c4a77d]' : 'bg-[#2d2a26] text-[#6b6560] hover:text-[#c4a77d]'}`}
                    title={item.promoted ? 'Odznacz promowane' : 'Oznacz jako promowane'}
                  >
                    <Star className={`w-4 h-4 ${item.promoted ? 'fill-[#c4a77d]' : ''}`} />
                  </button>
                  <button
                    onClick={() => {
                      setDeleteTarget(item);
                      setDeleteType('item');
                    }}
                    className="p-2 rounded-lg bg-[#c23a3a]/10 text-[#c23a3a] hover:bg-[#c23a3a]/20"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {filteredItems.length === 0 && (
              <p className="text-center text-[#8b8580] py-8">Brak ogłoszeń</p>
            )}
          </TabsContent>

          <TabsContent value="images" className="space-y-4">
            <div className="bg-[#2d2a26] rounded-xl p-5">
              <div className="flex items-start gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-[#c4a77d]/20 flex items-center justify-center flex-shrink-0">
                  <Image className="w-5 h-5 text-[#c4a77d]" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#f5f0e8]">Kompresja wszystkich zdjęć</h3>
                  <p className="text-xs text-[#8b8580] mt-1">
                    Zmniejsza rozdzielczość wszystkich zdjęć do max. 800px szerokości i kompresuje do JPEG 72%. Przyspiesza ładowanie strony.
                  </p>
                </div>
              </div>

              {compressStatus === 'running' && (
                <div className="mb-4 p-3 bg-[#1a1a1a] rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <RefreshCw className="w-4 h-4 text-[#c4a77d] animate-spin" />
                    <span className="text-sm text-[#c4a77d] font-medium">Trwa kompresja...</span>
                  </div>
                  <div className="text-xs text-[#8b8580] space-y-0.5">
                    <div>✅ Skompresowane: {compressStats.processed}</div>
                    <div>⏭ Pominięte (już małe): {compressStats.skipped}</div>
                    <div>❌ Błędy: {compressStats.errors}</div>
                  </div>
                  {compressStats.total > 0 && (
                    <div className="mt-2 h-1.5 bg-[#3d3a35] rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-[#c4a77d] transition-all"
                        style={{ width: `${Math.round(((compressStats.processed + compressStats.skipped + compressStats.errors) / compressStats.total) * 100)}%` }}
                      />
                    </div>
                  )}
                </div>
              )}

              {compressStatus === 'done' && (
                <div className="mb-4 p-3 bg-[#5a6650]/20 rounded-lg border border-[#5a6650]/40">
                  <p className="text-sm text-[#7cb587] font-semibold mb-1">✅ Zakończono!</p>
                  <div className="text-xs text-[#8b8580] space-y-0.5">
                    <div>Skompresowane: <span className="text-[#f5f0e8]">{compressStats.processed}</span></div>
                    <div>Pominięte: <span className="text-[#f5f0e8]">{compressStats.skipped}</span></div>
                    <div>Błędy: <span className="text-[#f5f0e8]">{compressStats.errors}</span></div>
                  </div>
                </div>
              )}

              <button
                onClick={handleRecompressAll}
                disabled={compressStatus === 'running'}
                className="w-full py-3 bg-[#c4a77d] hover:bg-[#d4b78d] disabled:opacity-50 disabled:cursor-not-allowed text-[#1a1a1a] font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${compressStatus === 'running' ? 'animate-spin' : ''}`} />
                {compressStatus === 'running' ? 'Trwa kompresja...' : 'Skompresuj wszystkie zdjęcia'}
              </button>
            </div>
          </TabsContent>

          <TabsContent value="banners">
            <BannersTab />
          </TabsContent>

          <TabsContent value="codes">
            <PromoCodesTab />
          </TabsContent>

          <TabsContent value="payments" className="space-y-3">
            {payments.length === 0 && (
              <p className="text-center text-[#8b8580] py-8">Brak płatności</p>
            )}
            {payments.filter(p => p.status === 'paid').length > 0 && (
              <p className="text-xs text-[#c23a3a] font-semibold px-1">
                ⚡ Oczekujące na aktywację ({payments.filter(p => p.status === 'paid').length})
              </p>
            )}
            {payments.map(payment => {
              const item = items.find(i => i.id === payment.item_id);
              return (
                <div key={payment.id} className={`bg-[#2d2a26] rounded-xl p-4 border ${
                  payment.status === 'paid' ? 'border-[#c23a3a]/40' : 
                  payment.status === 'activated' ? 'border-[#5a6650]/40' : 'border-[#3d3a35]'
                }`}>
                  <div className="flex items-start gap-3">
                    {item?.images?.[0] && (
                      <img src={item.images[0]} alt="" className="w-12 h-12 rounded-lg object-cover flex-shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-[#f5f0e8] truncate">{payment.item_title || item?.title}</p>
                      <p className="text-xs text-[#8b8580] truncate">{payment.seller_email}</p>
                      <div className="flex gap-2 mt-1 flex-wrap items-center">
                        <span className="text-[#c4a77d] text-xs font-bold">{payment.amount} zł</span>
                        <span className="text-[10px] text-[#6b6560]">
                          Utworzono: {adminDate(payment.created_date)}
                        </span>
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                          payment.status === 'paid' ? 'bg-[#c23a3a]/20 text-[#c23a3a]' :
                          payment.status === 'activated' ? 'bg-[#5a6650]/30 text-[#7cb587]' :
                          'bg-[#3d3a35] text-[#6b6560]'
                        }`}>
                          {payment.status === 'paid' ? 'OCZEKUJE' : payment.status === 'activated' ? 'AKTYWOWANE' : 'ODRZUCONE'}
                        </span>
                      </div>
                    </div>
                  </div>
                  {payment.status === 'paid' && (
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={() => activatePayment.mutate({ payment, promoteType: 'promoted' })}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-[#5a6650] hover:bg-[#6a7660] text-white text-xs font-bold rounded-lg transition-colors"
                      >
                        <Star className="w-3.5 h-3.5" /> Promuj
                      </button>
                      <button
                        onClick={() => activatePayment.mutate({ payment, promoteType: 'featured' })}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-[#c23a3a] hover:bg-[#d44a4a] text-white text-xs font-bold rounded-lg transition-colors"
                      >
                        <Zap className="w-3.5 h-3.5" /> Wyróżnij
                      </button>
                      <button
                        onClick={() => rejectPayment.mutate(payment.id)}
                        className="px-3 py-2 bg-[#3d3a35] hover:bg-[#4d4a45] text-[#8b8580] text-xs rounded-lg transition-colors"
                        title="Odrzuć"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </TabsContent>
        </Tabs>
      </div>

      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent className="bg-[#1a1a1a] border-[#3d3a35]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#f5f0e8] flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-[#c23a3a]" />
              Potwierdź usunięcie
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[#8b8580]">
              {deleteType === 'user' 
                ? `Czy na pewno chcesz usunąć użytkownika "${deleteTarget?.full_name || deleteTarget?.email}"? Tej operacji nie można cofnąć.`
                : `Czy na pewno chcesz usunąć ogłoszenie "${deleteTarget?.title}"? Tej operacji nie można cofnąć.`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-[#2d2a26] border-none text-[#f5f0e8] hover:bg-[#3d3a35]">
              Anuluj
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              className="bg-[#c23a3a] hover:bg-[#d44a4a] text-white"
            >
              Usuń
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
