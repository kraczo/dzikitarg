import React, { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { productPath } from '@/lib/productPath';
import WorkshopOfferForm from './WorkshopOfferForm';
import { supportsSizes } from '../../../server/sizeVariants';
import { formVariants, categoriesWithOriginal, categoryFields, conditions, mainCategories, uploadPhoto } from './offerFields';

import { emptyWorkshop, workshopForImages } from '@/lib/workshop';
import { OfferDraft, useOfferAutosave } from './OfferDraft';

function initialFields(item) {
  return {
    ...categoryFields(item),
    workshop:{...emptyWorkshop,...item.workshop},
    title: item.title || '',
    description: item.description || '',
    size_variants: item.size_variants || [],
    price: String(item.price ?? ''),
    negotiable: item.negotiable ?? false,
    quantity: String(item.quantity ?? 1),
    condition: item.condition || '',
    allowEmptyGallery: !item.images?.length,
    allowZeroStock: item.quantity === 0,
    allowZeroPrice: item.price === 0,
  };
}

function Editor({ item, auction, session, account }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const [original] = useState(() => ({ fields: initialFields(item), images: item.images || [] }));
  const [data, setData] = useState(() => {
    const fields = { ...original.fields, ...session.restored };
    return fields.category ? { ...fields, ...categoryFields(fields) } : fields;
  });
  const [images, setImages] = useState(session.restored?.images ?? original.images);
  const [uploading, setUploading] = useState(false);
  const categories = categoriesWithOriginal(original.fields.category);
  useOfferAutosave(session, { ...original.fields, images: original.images }, { ...data, images }, data.title);

  const save = useMutation({
    mutationFn: () => {
      const patch = {};
      const before = original.fields;
      const details = workshopForImages(data.workshop,images);
      if (JSON.stringify(before.workshop) !== JSON.stringify(details)) patch.workshop = details;
      for (const key of ['title', 'description', 'condition']) {
        if (before[key] !== data[key]) patch[key] = data[key];
      }
      if (item.type !== 'auction') {
        const sizes = supportsSizes(data.subcategory) ? formVariants(data) : [];
        if (JSON.stringify(sizes) !== JSON.stringify(before.size_variants)) patch.size_variants = sizes;
        if (Number(before.price) !== Number(data.price) || before.price === '' && data.price !== '') patch.price = Number(data.price);
        if (before.quantity !== data.quantity) patch.quantity = Number(data.quantity);
        if (before.negotiable !== data.negotiable) patch.negotiable = data.negotiable;
      }
      if (data.category !== before.category || data.subcategory !== before.subcategory) {
        patch.category = mainCategories.find(c => c.id === data.category).parent;
        patch.subcategory = data.subcategory || data.category;
      }
      if (images.length !== original.images.length || images.some((src, i) => src !== original.images[i])) {
        patch.images = images;
      }
      return Object.keys(patch).length ? base44.entities.Item.update(item.id, patch) : item;
    },
    onSuccess: updated => {
      session.complete();
      client.setQueryData(['item', item.id], updated);
      for (const key of ['items', 'myListings', 'sellerItems', 'studioDirectory', 'similar', 'favorites']) {
        client.invalidateQueries({ queryKey: [key] });
      }
      navigate(productPath(updated), { replace: true });
    },
  });

  return <WorkshopOfferForm itemId={item.id} account={account} draftSaved={session.saved} editing data={data} setData={setData} type={item.type}
    auctionPrice={auction?.current_bid || auction?.starting_price || item.price}
    images={images} setImages={setImages} upload={uploadPhoto} categories={categories}
    busy={uploading} setBusy={setUploading} publish={save.mutate} pending={save.isPending} publishError={save.isError}>
    <label className="offer-field">Stan przedmiotu
      <select value={data.condition} onChange={event => setData({ ...data, condition: event.target.value })}>
        <option value="">Wybierz stan</option>
        {data.condition && !conditions.some(c => c.id === data.condition) && <option value={data.condition}>{data.condition}</option>}
        {conditions.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
      </select>
    </label>
  </WorkshopOfferForm>;
}

export default function WorkshopEditItem() {
  const [params] = useSearchParams();
  const id = params.get('id');
  const user = useQuery({ queryKey: ['currentUser'], queryFn: () => base44.auth.me().catch(() => null) });
  const item = useQuery({
    queryKey: ['item', id],
    queryFn: () => base44.entities.Item.filter({ id }).then(rows => rows[0] || null),
    enabled: !!id && !!user.data,
  });
  const auction = useQuery({
    queryKey: ['auction', id],
    queryFn: () => base44.entities.Auction.filter({ item_id: id }).then(rows => rows[0] || null),
    enabled: item.data?.type === 'auction',
  });
  if (!id) return <p>Wybierz ofertę do edycji na stronie <Link to="/Profile">Moje konto</Link>.</p>;
  if (user.isLoading || item.isLoading || auction.isLoading) return <p role="status">Wczytywanie oferty…</p>;
  if (!user.data) return <Navigate replace to={'/login?returnTo=' + encodeURIComponent('/EditItem?id=' + encodeURIComponent(id))}/>;
  if (item.isError || auction.isError) return <p role="alert">Nie udało się wczytać oferty. <button onClick={() => (item.isError ? item : auction).refetch()}>Spróbuj ponownie</button></p>;
  if (!item.data) return <p>Nie znaleziono tej oferty. <Link to="/Profile">Moje konto</Link></p>;
  if (item.data.created_by !== user.data.email && user.data.role !== 'admin') {
    return <p>Możesz edytować oferty ze swojego konta. <Link to="/Profile">Moje konto</Link></p>;
  }
  return <OfferDraft key={user.data.id + '/' + id} account={user.data.id || user.data.email} offerId={id}>
    {session => <Editor account={user.data.id} item={item.data} auction={auction.data} session={session}/>}
  </OfferDraft>;
}
