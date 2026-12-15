import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import RatingStars from './RatingStars';

export default function ReviewModal({ open, onClose, order, item, role }) {
  // role: 'buyer_reviews_seller' | 'seller_reviews_buyer'
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [photo,setPhoto]=useState(null);
  const [uploaded,setUploaded]=useState(null);
  const queryClient = useQueryClient();

  const reviewedName = role === 'buyer_reviews_seller' ? (item?.created_by || 'Sprzedający') : (order?.buyer_name || 'Kupujący');

  const submitReview = useMutation({
    mutationFn: async () => {
      let url=uploaded;
      if(photo && !url){
        url=(await base44.integrations.Core.UploadFile({file:photo})).file_url;
        setUploaded(url);
      }
      await base44.entities.UserReview.create({
        order_id: order.id,
        photo:url||undefined,
        role,
        rating,
        comment: comment.trim()
      });
    },
    onSuccess: () => {
      for(const key of ['reviews','sellerReviews','studioTrust','allReviews']) queryClient.invalidateQueries({queryKey:[key]});
      onClose(true);
    }
  });

  const handleClose = () => {
    if(submitReview.isPending) return;
    setRating(0);
    setComment('');
    onClose(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-[#1a1a1a] border-[#3d3a35] max-w-sm max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[#f5f0e8]">Oceń transakcję</DialogTitle>
        </DialogHeader>
        <div className="space-y-5 pt-2">
          {/* Item preview */}
          {item && (
            <div className="flex items-center gap-3 bg-[#2d2a26] rounded-xl p-3">
              <img
                src={item.images?.[0] || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=100'}
                alt={item.title}
                className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-[#8b8580]">
                  {role === 'buyer_reviews_seller' ? 'Sprzedający' : 'Kupujący'}
                </p>
                <p className="text-sm font-semibold text-[#f5f0e8] truncate">{reviewedName}</p>
                <p className="text-xs text-[#c4a77d] truncate">{item.title}</p>
              </div>
            </div>
          )}

          {/* Stars */}
          <div className="flex flex-col items-center gap-2">
            <RatingStars label="Twoja ocena" value={rating} onChange={setRating} />
            {rating > 0 && (
              <p className="text-xs text-[#c4a77d] font-medium">
                {['', 'Bardzo źle', 'Źle', 'Średnio', 'Dobrze', 'Świetnie!'][rating]}
              </p>
            )}
          </div>

          {/* Comment */}
          {role==='buyer_reviews_seller' && <label className="block text-sm text-[#f5f0e8]">
            Zdjęcie pracy (opcjonalne)
            <input disabled={submitReview.isPending} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif" className="block w-full mt-2" onChange={e=>{setPhoto(e.target.files?.[0]||null);setUploaded(null);}}/>
            <span className="block mt-2">Ocena sprzedawcy, komentarz i zdjęcie będą publiczne. Pomiń dane osobowe i etykietę adresową.</span>
          </label>}
          {submitReview.isError && <p role="alert" className="text-sm text-red-300">{submitReview.error.status===409?'To zamówienie ma już ocenę.':'Nie zapisano opinii. Sprawdź status zamówienia i rozmiar zdjęcia (do 10 MB).'}</p>}
          <Textarea maxLength={1200}
            aria-label="Komentarz (opcjonalnie)"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Napisz krótki komentarz (opcjonalnie)..."
            rows={3}
            className="bg-[#2d2a26] border-none text-[#f5f0e8] resize-none placeholder:text-[#6b6560]"
          />

          <div className="flex gap-2">
            <Button
              variant="ghost"
              onClick={handleClose}
              className="flex-1 text-[#8b8580] hover:text-[#f5f0e8]"
            >
              Anuluj
            </Button>
            <Button
              onClick={() => submitReview.mutate()}
              disabled={rating === 0 || submitReview.isPending}
              className="flex-1 bg-[#c4a77d] hover:bg-[#d4b78d] text-[#1a1a1a] font-bold"
            >
              {submitReview.isPending ? (
                <div className="w-4 h-4 border-2 border-[#1a1a1a] border-t-transparent rounded-full animate-spin" />
              ) : 'Wystaw ocenę'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
