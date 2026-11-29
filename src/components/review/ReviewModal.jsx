import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import RatingStars from './RatingStars';

export default function ReviewModal({ open, onClose, order, item, currentUser, role }) {
  // role: 'buyer_reviews_seller' | 'seller_reviews_buyer'
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const queryClient = useQueryClient();

  const reviewedEmail = role === 'buyer_reviews_seller' ? item?.created_by : order?.buyer_email;
  const reviewedName = role === 'buyer_reviews_seller' ? (item?.created_by || 'Sprzedający') : (order?.buyer_name || 'Kupujący');

  const submitReview = useMutation({
    mutationFn: async () => {
      await base44.entities.UserReview.create({
        order_id: order.id,
        seller_email: role === 'buyer_reviews_seller' ? reviewedEmail : currentUser.email,
        buyer_email: role === 'seller_reviews_buyer' ? reviewedEmail : currentUser.email,
        reviewer_email: currentUser.email,
        reviewer_name: currentUser.full_name,
        role,
        rating,
        comment: comment.trim()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['reviews']);
      queryClient.invalidateQueries(['sellerReviews']);
      onClose(true);
    }
  });

  const handleClose = () => {
    setRating(0);
    setComment('');
    onClose(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-[#1a1a1a] border-[#3d3a35] max-w-sm">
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
          <Textarea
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