import { createContext, useContext } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

const Membership = createContext(undefined);

export function inspirationListsQuery(userId) {
  return {
    queryKey: ['inspirationLists', userId],
    queryFn: base44.workshop.lists,
    enabled: Boolean(userId),
    staleTime: 30_000,
  };
}

export function withListMembership(lists, listId, item, included) {
  return lists?.map(list=>{
    if (list.id !== listId || list.items.some(saved=>saved.id===item.id) === included) return list;
    return {...list, items:included ? [...list.items, item] : list.items.filter(saved=>saved.id!==item.id)};
  });
}

function countMemberships(lists) {
  const counts = new Map();
  for (const list of lists) {
    for (const item of list.items) counts.set(item.id, (counts.get(item.id) ?? 0) + 1);
  }
  return counts;
}

export function InspirationMembership({ user, children }) {
  const { data } = useQuery({ ...inspirationListsQuery(user?.id), select: countMemberships });
  return <Membership.Provider value={data}>{children}</Membership.Provider>;
}

export function useMembershipCount(itemId) {
  const counts = useContext(Membership);
  return counts && (counts.get(itemId) ?? 0);
}
