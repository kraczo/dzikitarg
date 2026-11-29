import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { studioIdentity, studioPath } from './studioPath';

export function useStudioIdentity(slug, emailFromLink) {
  const { id, itemId } = studioIdentity(slug);
  return useQuery({
    queryKey:['studioIdentity', id || null, itemId || null, emailFromLink || null],
    enabled:Boolean(id || itemId || emailFromLink),
    queryFn:async () => {
      let email = emailFromLink;
      if (itemId) {
        const [source] = await base44.entities.Item.filter({id:itemId}, undefined, 1);
        if (!source || !['available','sold','reserved'].includes(source.status)) return null;
        email = source.created_by;
        if (!email) return null;
      }
      const [seller] = await base44.entities.User.filter(id ? {id} : {email}, undefined, 1);
      if (seller?.email) return {seller, email:seller.email, path:studioPath(seller)};
      if (!email) return null;
      const [first] = await base44.entities.Item.filter({created_by:email,status:{$in:['available','sold','reserved']}}, 'created_date', 1);
      return first ? {seller:null, email, sourceTitle:first.title?.trim(), path:studioPath(null, first.id)} : null;
    },
  });
}
