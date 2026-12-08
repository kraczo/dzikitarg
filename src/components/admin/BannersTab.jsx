import AdminSort from './AdminSort';
import {adminList,adminSortField,adminDate} from '@/lib/adminLists';
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Plus, Trash2, Edit2, Check, X, ImageIcon, ExternalLink } from 'lucide-react';

const POSITIONS = [
  { value: 'home_top', label: 'Góra strony głównej' },
  { value: 'home_middle', label: 'Środek (po 12 kafelkach)' },
  { value: 'home_bottom', label: 'Dół strony głównej' },
];

function BannerForm({ initial, onSave, onCancel }) {
  const [name, setName] = useState(initial?.name || '');
  const [imageUrl, setImageUrl] = useState(initial?.image_url || '');
  const [linkUrl, setLinkUrl] = useState(initial?.link_url || '');
  const [position, setPosition] = useState(initial?.position || 'home_top');
  const [uploading, setUploading] = useState(false);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setImageUrl(file_url);
    setUploading(false);
  };

  return (
    <div className="bg-[#1a1a1a] rounded-xl p-4 space-y-3 border border-[#c4a77d]/30">
      <div>
        <label className="text-xs text-[#8b8580] mb-1 block">Nazwa bannera</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="np. Banner główny"
          className="w-full px-3 py-2 bg-[#2d2a26] border border-[#3d3a35] rounded-lg text-[#f5f0e8] text-sm focus:outline-none focus:border-[#c4a77d]"
        />
      </div>
      <div>
        <label className="text-xs text-[#8b8580] mb-1 block">Zdjęcie bannera</label>
        {imageUrl && (
          <img src={imageUrl} alt="" className="w-full h-28 object-cover rounded-lg mb-2" />
        )}
        <label className="flex items-center gap-2 px-3 py-2 bg-[#2d2a26] border border-dashed border-[#3d3a35] rounded-lg text-sm text-[#c4a77d] cursor-pointer hover:border-[#c4a77d] transition-colors">
          <ImageIcon className="w-4 h-4" />
          {uploading ? 'Wczytywanie...' : 'Wybierz zdjęcie'}
          <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploading} />
        </label>
        <p className="text-xs text-[#6b6560] mt-1">lub wklej URL:</p>
        <input
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="https://..."
          className="w-full px-3 py-2 bg-[#2d2a26] border border-[#3d3a35] rounded-lg text-[#f5f0e8] text-sm focus:outline-none focus:border-[#c4a77d] mt-1"
        />
      </div>
      <div>
        <label className="text-xs text-[#8b8580] mb-1 block">Link (opcjonalny)</label>
        <input
          value={linkUrl}
          onChange={(e) => setLinkUrl(e.target.value)}
          placeholder="https://..."
          className="w-full px-3 py-2 bg-[#2d2a26] border border-[#3d3a35] rounded-lg text-[#f5f0e8] text-sm focus:outline-none focus:border-[#c4a77d]"
        />
      </div>
      <div>
        <label className="text-xs text-[#8b8580] mb-1 block">Pozycja</label>
        <select
          value={position}
          onChange={(e) => setPosition(e.target.value)}
          className="w-full px-3 py-2 bg-[#2d2a26] border border-[#3d3a35] rounded-lg text-[#f5f0e8] text-sm focus:outline-none"
        >
          {POSITIONS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>
      </div>
      <div className="flex gap-2 pt-1">
        <button
          onClick={() => onSave({ name, image_url: imageUrl, link_url: linkUrl, position, active: initial?.active ?? true })}
          disabled={!name || !imageUrl}
          className="flex-1 py-2.5 bg-[#c4a77d] text-[#1a1a1a] font-bold rounded-xl text-sm disabled:opacity-50 hover:bg-[#d4b78d] transition-colors"
        >
          <Check className="w-4 h-4 inline mr-1" />
          Zapisz
        </button>
        <button onClick={onCancel} className="px-4 py-2.5 bg-[#2d2a26] text-[#8b8580] rounded-xl text-sm hover:bg-[#3d3a35] transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function BannersTab() {
  const [sort,setSort]=useState('sort_order');
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const { data: banners = [] } = useQuery({
    queryKey: ['siteBanners',sort],
    queryFn: () => adminList(base44.entities.SiteBanner,adminSortField(sort,'name')),
  });

  const createBanner = useMutation({
    mutationFn: (data) => base44.entities.SiteBanner.create(data),
    onSuccess: () => { queryClient.invalidateQueries(['siteBanners']); setAdding(false); }
  });

  const updateBanner = useMutation({
    mutationFn: ({ id, data }) => base44.entities.SiteBanner.update(id, data),
    onSuccess: () => { queryClient.invalidateQueries(['siteBanners']); setEditingId(null); }
  });

  const deleteBanner = useMutation({
    mutationFn: (id) => base44.entities.SiteBanner.delete(id),
    onSuccess: () => queryClient.invalidateQueries(['siteBanners'])
  });

  const toggleActive = (banner) => {
    updateBanner.mutate({ id: banner.id, data: { active: !banner.active } });
  };

  return (
    <div className="space-y-3">
      <AdminSort value={sort} onChange={setSort} position/>
      {banners.map(banner => (
        <div key={banner.id}>
          {editingId === banner.id ? (
            <BannerForm
              initial={banner}
              onSave={(data) => updateBanner.mutate({ id: banner.id, data })}
              onCancel={() => setEditingId(null)}
            />
          ) : (
            <div className={`bg-[#2d2a26] rounded-xl overflow-hidden border ${banner.active ? 'border-[#3d3a35]' : 'border-[#3d3a35] opacity-50'}`}>
              <img src={banner.image_url} alt={banner.name} className="w-full h-24 object-cover" />
              <div className="p-3 flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#f5f0e8] truncate">{banner.name}</p><p className="text-xs mt-1">Utworzono: {adminDate(banner.created_date)}</p>
                  <p className="text-xs text-[#8b8580]">
                    {POSITIONS.find(p => p.value === banner.position)?.label}
                    {banner.link_url && <span className="ml-2 text-[#c4a77d]"><ExternalLink className="w-3 h-3 inline" /></span>}
                  </p>
                </div>
                <button onClick={() => toggleActive(banner)} className={`text-xs px-2 py-1 rounded-lg font-bold transition-colors ${banner.active ? 'bg-[#5a6650]/30 text-[#7cb587]' : 'bg-[#3d3a35] text-[#6b6560]'}`}>
                  {banner.active ? 'Aktywny' : 'Nieaktywny'}
                </button>
                <button onClick={() => setEditingId(banner.id)} className="p-2 rounded-lg bg-[#3d3a35] text-[#c4a77d] hover:bg-[#4d4a45] transition-colors">
                  <Edit2 className="w-4 h-4" />
                </button>
                <button onClick={() => deleteBanner.mutate(banner.id)} className="p-2 rounded-lg bg-[#c23a3a]/10 text-[#c23a3a] hover:bg-[#c23a3a]/20 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      ))}

      {adding ? (
        <BannerForm
          onSave={(data) => createBanner.mutate(data)}
          onCancel={() => setAdding(false)}
        />
      ) : (
        <button
          onClick={() => setAdding(true)}
          className="w-full py-3 border-2 border-dashed border-[#3d3a35] text-[#6b6560] hover:border-[#c4a77d] hover:text-[#c4a77d] rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Dodaj nowy baner
        </button>
      )}

      {banners.length === 0 && !adding && (
        <p className="text-center text-[#8b8580] py-4 text-sm">Brak banerów. Dodaj pierwszy!</p>
      )}
    </div>
  );
}