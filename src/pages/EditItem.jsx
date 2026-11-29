import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { compressImage } from '@/lib/compressImage';
import { ArrowLeft, Camera, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { conditions, mainCategories } from '@/components/create/offerFields';
import { prototypeSite } from '@/lib/productPath';
import WorkshopEditItem from '@/components/create/WorkshopEditItem';

export default function EditItem() {
  return prototypeSite ? <WorkshopEditItem/> : <LegacyEditItem/>;
}

function LegacyEditItem() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const params = new URLSearchParams(window.location.search);
  const itemId = params.get('id');

  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    category: '',
    subcategory: '',
    condition: '',
    negotiable: true,
  });

  const { data: item, isLoading } = useQuery({
    queryKey: ['item', itemId],
    queryFn: () => base44.entities.Item.filter({ id: itemId }).then(res => res[0]),
    enabled: !!itemId
  });

  useEffect(() => {
    if (item) {
      const sub = item.subcategory || '';
      const mainCat = mainCategories.find(c => c.id === sub) ||
        mainCategories.find(c => c.subcategories.some(s => s.id === sub));
      const formCategory = mainCat ? mainCat.id : '';
      const formSubcategory = mainCat && mainCat.id !== sub ? sub : '';
      setFormData({
        title: item.title || '',
        description: item.description || '',
        price: item.price?.toString() || '',
        category: formCategory,
        subcategory: formSubcategory,
        condition: item.condition || '',
        negotiable: item.negotiable ?? true,
      });
      setImages(item.images || []);
    }
  }, [item]);

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    setUploading(true);
    for (const file of files) {
      const compressed = await compressImage(file);
      const { file_url } = await base44.integrations.Core.UploadFile({ file: compressed });
      setImages(prev => [...prev, file_url]);
    }
    setUploading(false);
  };

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const updateItem = useMutation({
    mutationFn: async () => {
      await base44.entities.Item.update(itemId, {
        title: formData.title,
        description: formData.description,
        price: parseFloat(formData.price),
        category: mainCategories.find(c => c.id === formData.category)?.parent || 'handmade',
        subcategory: formData.subcategory || formData.category || undefined,
        condition: formData.condition,
        negotiable: formData.negotiable,
        images,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['item', itemId]);
      queryClient.invalidateQueries(['myListings']);
      navigate(createPageUrl(`ItemDetail?id=${itemId}`), { replace: true });
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    updateItem.mutate();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#c4a77d] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-8">
      <header className="sticky top-0 z-40 bg-[#1a1a1a]/95 backdrop-blur-lg border-b border-[#3d3a35] px-4 py-3">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2">
            <ArrowLeft className="w-5 h-5 text-[#f5f0e8]" />
          </button>
          <h1 className="text-lg font-bold text-[#f5f0e8]">Edytuj {item?.type === 'auction' ? 'aukcję' : 'ogłoszenie'}</h1>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="px-4 py-4 space-y-6">
        {/* Images */}
        <div>
          <Label className="text-[#8b8580] mb-2 block">Zdjęcia</Label>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {images.map((img, idx) => (
              <div key={idx} className="relative min-w-[100px] w-[100px] h-[100px] rounded-xl overflow-hidden">
                <img src={img} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(idx)}
                  className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 flex items-center justify-center"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
              </div>
            ))}
            <label className="min-w-[100px] w-[100px] h-[100px] rounded-xl border-2 border-dashed border-[#3d3a35] flex flex-col items-center justify-center cursor-pointer hover:border-[#c4a77d] transition-colors">
              <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
              {uploading ? (
                <div className="w-6 h-6 border-2 border-[#c4a77d] border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Camera className="w-6 h-6 text-[#6b6560]" />
                  <span className="text-[10px] text-[#6b6560] mt-1">Dodaj</span>
                </>
              )}
            </label>
          </div>
        </div>

        {/* Title */}
        <div>
          <Label htmlFor="title" className="text-[#8b8580] mb-2 block">Nazwa przedmiotu</Label>
          <Input
            id="title"
            value={formData.title}
            onChange={(e) => setFormData(f => ({ ...f, title: e.target.value }))}
            className="bg-[#2d2a26] border-none text-[#f5f0e8]"
            required
          />
        </div>

        {/* Category */}
        <div>
          <Label className="text-[#8b8580] mb-2 block">Kategoria</Label>
          <div className="flex flex-wrap gap-2">
            {mainCategories.map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFormData(f => ({ ...f, category: f.category === cat.id ? '' : cat.id, subcategory: '' }))}
                className={`px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                  formData.category === cat.id
                    ? 'bg-[#c4a77d] text-[#1a1a1a]'
                    : 'bg-[#2d2a26] text-[#8b8580] hover:bg-[#3d3a35]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
          {formData.category && mainCategories.find(c => c.id === formData.category)?.subcategories?.length > 0 && (
            <>
              <Label className="text-[#8b8580] mt-4 mb-2 block">Podkategoria</Label>
              <div className="flex flex-wrap gap-2">
                {mainCategories.find(c => c.id === formData.category).subcategories.map(sub => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setFormData(f => ({ ...f, subcategory: f.subcategory === sub.id ? '' : sub.id }))}
                    className={`px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                      formData.subcategory === sub.id
                        ? 'bg-[#c4a77d] text-[#1a1a1a]'
                        : 'bg-[#2d2a26] text-[#8b8580] hover:bg-[#3d3a35]'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Condition */}
        <div>
          <Label className="text-[#8b8580] mb-2 block">Stan przedmiotu</Label>
          <Select value={formData.condition} onValueChange={(v) => setFormData(f => ({ ...f, condition: v }))}>
            <SelectTrigger className="bg-[#2d2a26] border-none text-[#f5f0e8]">
              <SelectValue placeholder="Wybierz stan" />
            </SelectTrigger>
            <SelectContent className="bg-[#2d2a26] border-[#3d3a35]">
              {conditions.map(cond => (
                <SelectItem key={cond.id} value={cond.id} className="text-[#f5f0e8]">{cond.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Price */}
        {item?.type !== 'auction' && (
          <div>
            <Label className="text-[#8b8580] mb-2 block">Cena (zł)</Label>
            <Input
              type="number"
              value={formData.price}
              onChange={(e) => setFormData(f => ({ ...f, price: e.target.value }))}
              className="bg-[#2d2a26] border-none text-[#f5f0e8]"
              required
            />
            <div className="flex items-center gap-3 mt-3">
              <Switch
                checked={formData.negotiable}
                onCheckedChange={(v) => setFormData(f => ({ ...f, negotiable: v }))}
              />
              <span className="text-sm text-[#8b8580]">Cena do negocjacji</span>
            </div>
          </div>
        )}

        {/* Description */}
        <div>
          <Label className="text-[#8b8580] mb-2 block">Opis</Label>
          <Textarea
            value={formData.description}
            onChange={(e) => setFormData(f => ({ ...f, description: e.target.value }))}
            rows={4}
            className="bg-[#2d2a26] border-none text-[#f5f0e8] resize-none"
          />
        </div>

        <Button
          type="submit"
          disabled={updateItem.isPending}
          className="w-full h-12 bg-[#c4a77d] hover:bg-[#d4b78d] text-[#1a1a1a] font-bold"
        >
          {updateItem.isPending ? (
            <div className="w-5 h-5 border-2 border-[#1a1a1a] border-t-transparent rounded-full animate-spin" />
          ) : (
            'Zapisz zmiany'
          )}
        </Button>
      </form>
    </div>
  );
}