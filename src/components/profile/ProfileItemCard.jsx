import { soldItemLabel } from '@/lib/saleStatus';
import { productPath, prototypeSite } from '@/lib/productPath';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '../../utils';
import { Gavel, Tag, Pencil, Trash2, Star, RefreshCw } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PromoteModal from './PromoteModal';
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

export default function ProfileItemCard({ item, onDelete, hasPendingOrder }) {
  const navigate = useNavigate();
  const isAuction = item.type === 'auction';
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showPromoteModal, setShowPromoteModal] = useState(false);
  const [promoted, setPromoted] = useState(item.promoted);
  const itemStatus = item.status;
  const [relisting, setRelisting] = useState(false);

  const handleRelist = async () => {
    setRelisting(true);
    await base44.entities.Item.update(item.id, { status: 'available' });
    setRelisting(false);
    if (onDelete) onDelete(item.id); // refresh parent
  };

  const handleDelete = async () => {
    setDeleting(true);
    await base44.entities.Item.delete(item.id);
    if (isAuction) {
      const auctions = await base44.entities.Auction.filter({ item_id: item.id });
      if (auctions[0]) {
        await base44.entities.Auction.delete(auctions[0].id);
      }
    }
    setDeleting(false);
    setShowDeleteDialog(false);
    if (onDelete) onDelete(item.id);
  };

  return (
    <>
      <div className="block group relative">
        <Link to={productPath(item)}>
          <div className="relative aspect-square rounded-xl overflow-hidden bg-[#2d2a26]">
            <img
              src={item.images?.[0] || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400'}
              alt={item.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            
            {/* Type Badge */}
            <div className={`absolute top-2 left-2 flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold ${
              isAuction 
                ? 'bg-[#7cb587] text-[#1a1a1a]' 
                : 'bg-[#c4a77d] text-[#1a1a1a]'
            }`}>
              {isAuction ? (
                <>
                  <Gavel className="w-3 h-3" />
                  AUKCJA
                </>
              ) : (
                <>
                  <Tag className="w-3 h-3" />
                  OGŁOSZENIE
                </>
              )}
            </div>

            {hasPendingOrder && (
              <div className="absolute top-2 right-2 z-10">
                <div className="flex items-center gap-1 px-2 py-1 bg-[#2d4a2d] border border-[#5a6650] rounded-lg">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#7cb587] animate-pulse" />
                  <span className="text-[#7cb587] text-[10px] font-bold">ZAMÓWIENIE</span>
                </div>
              </div>
            )}

            {itemStatus === 'sold' && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                <span className="block text-center mx-2 px-4 py-2 bg-[#c23a3a] text-white font-bold text-sm rounded-lg transform">
                  {soldItemLabel(item)}
                </span>
              </div>
            )}
            {itemStatus === 'reserved' && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                <span className="px-4 py-2 bg-[#8b7355] text-white font-bold text-sm rounded-lg transform -rotate-12">
                  ZAREZERWOWANE
                </span>
              </div>
            )}
          </div>
        </Link>



        <div className="mt-2 space-y-1">
          <h3 className="font-medium text-[#f5f0e8] text-sm line-clamp-1 group-hover:text-[#c4a77d] transition-colors">
            {item.title}
          </h3>
          <span className="text-[#c4a77d] font-bold text-sm">
            {item.price?.toLocaleString('pl-PL')} zł
          </span>
        </div>

        {prototypeSite && <Link className="similar-offer-link" to={'/CreateItem?podobna=' + encodeURIComponent(item.id)}>Dodaj podobną</Link>}
        {/* Action buttons - icon only */}
        <div className="flex gap-1.5 mt-2">
          {(itemStatus === 'sold' || itemStatus === 'reserved') && (
            <button
              onClick={handleRelist}
              disabled={relisting}
              className="flex-1 flex items-center justify-center py-1.5 rounded-lg bg-[#2d4a2d] text-[#7cb587] hover:bg-[#3d5a3d] transition-colors"
              title="Wystaw ponownie"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${relisting ? 'animate-spin' : ''}`} />
            </button>
          )}
          <button
            onClick={() => navigate(createPageUrl(`EditItem?id=${item.id}`))}
            className="flex-1 flex items-center justify-center py-1.5 rounded-lg bg-[#2d2a26] text-[#c4a77d] hover:bg-[#3d3a35] transition-colors"
            title="Edytuj"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          {!isAuction && itemStatus === 'available' && (!promoted ? (
            <button
              onClick={() => setShowPromoteModal(true)}
              className="flex-1 flex items-center justify-center py-1.5 rounded-lg bg-[#2d2a26] text-[#f5c842] hover:bg-[#3d3a35] transition-colors"
              title="Promuj"
            >
              <Star className="w-3.5 h-3.5" />
            </button>
          ) : (
            <div className="flex-1 flex items-center justify-center py-1.5 rounded-lg bg-[#c4a77d]/20 text-[#c4a77d]" title="Promowane">
              <Star className="w-3.5 h-3.5 fill-[#c4a77d]" />
            </div>
          ))}
          <button
            onClick={() => setShowDeleteDialog(true)}
            className="flex-1 flex items-center justify-center py-1.5 rounded-lg bg-[#2d2a26] text-[#c23a3a] hover:bg-[#3d3a35] transition-colors"
            title="Usuń"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <PromoteModal
        item={item}
        open={showPromoteModal}
        onOpenChange={setShowPromoteModal}
        onSuccess={() => setPromoted(true)}
      />

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-[#1a1a1a] border-[#3d3a35]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#f5f0e8]">Usuń {isAuction ? 'aukcję' : 'ogłoszenie'}</AlertDialogTitle>
            <AlertDialogDescription className="text-[#8b8580]">
              Czy na pewno chcesz usunąć "{item.title}"? Tej operacji nie można cofnąć.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-[#2d2a26] border-none text-[#f5f0e8] hover:bg-[#3d3a35]">
              Anuluj
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              disabled={deleting}
              className="bg-[#c23a3a] hover:bg-[#d44a4a] text-white"
            >
              {deleting ? 'Usuwanie...' : 'Usuń'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}