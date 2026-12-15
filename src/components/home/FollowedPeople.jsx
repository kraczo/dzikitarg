import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Star, Undo2, Users } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';

const empty = [];

export default function FollowedPeople({user, visible}) {
  const client = useQueryClient();
  const key = ['follows', user.email];
  const [removed,setRemoved] = useState([]);
  const list = useQuery({queryKey:key, queryFn:()=>base44.entities.UserFollow.filter({follower_email:user.email}, '-created_date', 1000), enabled:visible});
  const follows = list.data ?? empty;
  const {data:profiles = empty} = useQuery({
    queryKey:['followedUserProfiles',user.id], queryFn:()=>base44.entities.User.list(), enabled:visible && follows.length>0,
  });
  const {data:reviews = empty} = useQuery({
    queryKey:['allReviews'], queryFn:()=>base44.entities.UserReview.list(), enabled:visible && follows.length>0,
  });

  useEffect(()=>{
    setRemoved(previous=>{
      const remaining = previous.filter(entry=>!follows.some(f=>f.followed_email===entry.email));
      return remaining.length === previous.length ? previous : remaining;
    });
  }, [follows]);

  const change = useMutation({
    mutationFn: async ({email, follow})=>{
      if (!follow) return base44.entities.UserFollow.create({follower_email:user.email,followed_email:email});
      await base44.entities.UserFollow.delete(follow.id);
      return null;
    },
    onSuccess: async (record,{email,position})=>{
      await client.cancelQueries({queryKey:key,exact:true});
      if (!record) setRemoved(previous=>[...previous.filter(entry=>entry.email!==email),{email,position}]);
      client.setQueryData(key,(current=[])=>{
        const next = current.filter(f=>f.followed_email!==email);
        if (record) next.splice(position,0,record);
        return next;
      });
      await Promise.all([
        key, ['followedOffers',user.id], ['follow',user.email,email], ['sellerFollow',user.email,email], ['followersCount',email],
      ].map(queryKey=>client.invalidateQueries({queryKey,exact:true})));
    },
  });

  if (!visible) return null;
  if (list.isLoading) return <p role="status">Wczytywanie obserwowanych osób…</p>;
  if (!list.data && list.isError) return <p role="alert">Nie udało się wczytać obserwowanych osób. <button onClick={()=>list.refetch()}>Spróbuj ponownie</button></p>;

  const rows = follows.map(follow=>({email:follow.followed_email, follow}));
  for (const entry of [...removed].sort((a,b)=>a.position-b.position)) {
    if (!follows.some(f=>f.followed_email===entry.email)) rows.splice(entry.position,0,entry);
  }
  if (!rows.length) return <div className="text-center py-12">
    <Users className="w-16 h-16 text-[#3d3a35] mx-auto mb-4"/>
    <p className="text-[#8b8580]">Nie obserwujesz jeszcze nikogo</p>
  </div>;

  return <div className="followed-people space-y-3">{rows.map(({email,follow},position)=>{
    const profile = profiles.find(p=>p.email===email);
    const name = profile?.full_name || 'Twórca';
    const Identity = profile?.has_public_studio ? Link : 'div';
    const ratings = reviews.filter(r=>r.verified && r.seller_email===email);
    const average = ratings.length ? ratings.reduce((sum,r)=>sum+r.rating,0)/ratings.length : 0;
    return <article key={email} className={'bg-[#2d2a26] rounded-xl p-4 flex flex-wrap items-center gap-3' + (follow ? '' : ' removed-creator')}>
      {follow ? <Identity {...(profile?.has_public_studio ? {to:createPageUrl('SellerProfile?email=' + encodeURIComponent(email))} : {})} className="flex items-center gap-3 flex-1 min-w-0">
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#c4a77d] to-[#8b8580] flex items-center justify-center overflow-hidden flex-shrink-0">
          {profile?.avatar_url ? <img src={profile.avatar_url} alt="" className="w-full h-full object-cover"/> :
            <span className="text-[#1a1a1a] font-bold text-lg">{name[0].toUpperCase()}</span>}
        </div>
        <div className="min-w-0"><p className="font-semibold text-[#f5f0e8] truncate">{name}</p>
          {ratings.length>0 && <div className="flex items-center gap-1 mt-0.5">
            {[1,2,3,4,5].map(s=><Star key={s} className={'w-3 h-3 '+(s<=Math.round(average) ? 'fill-[#c4a77d] text-[#c4a77d]' : 'text-[#3d3a35]')}/>)}
            <span className="text-xs text-[#8b8580]">({ratings.length})</span>
          </div>}
        </div>
      </Identity> : <div className="flex-1 min-w-0"><strong>{name}</strong><p>Przerwano obserwowanie.</p></div>}
      <button type="button" aria-disabled={change.isPending} onClick={()=>{if (!change.isPending) change.mutate({email,follow,position});}}
        aria-label={(follow ? 'Przestań obserwować' : 'Cofnij przerwanie obserwowania') + ' · ' + name}
        className="px-3 py-1.5 text-xs rounded-lg bg-[#3d3a35] text-[#8b8580] hover:bg-[#c23a3a]/20 hover:text-[#c23a3a] transition-colors">
        {follow ? 'Przestań obserwować' : <><Undo2 size={16} aria-hidden="true"/> Cofnij</>}
      </button>
      {change.isError && change.variables.email===email && <p role="alert" className="w-full">Nie udało się {follow ? 'przerwać' : 'przywrócić'} obserwowania. Spróbuj ponownie.</p>}
    </article>;
  })}</div>;
}
