import AdminSort from './AdminSort';
import {adminList,adminSortField,adminDate} from '@/lib/adminLists';
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Plus, Trash2, Check, X, Tag, Copy } from 'lucide-react';

function randomCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export default function PromoCodesTab() {
  const [sort,setSort]=useState('-created_date');
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newUses, setNewUses] = useState('');
  const [copied, setCopied] = useState(null);

  const { data: codes = [] } = useQuery({
    queryKey: ['promoCodes',sort],
    queryFn: () => adminList(base44.entities.PromoCode,adminSortField(sort,'code')),
  });

  const createCode = useMutation({
    mutationFn: (data) => base44.entities.PromoCode.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['promoCodes']);
      setAdding(false);
      setNewCode('');
      setNewDesc('');
      setNewUses('');
    }
  });

  const deleteCode = useMutation({
    mutationFn: (id) => base44.entities.PromoCode.delete(id),
    onSuccess: () => queryClient.invalidateQueries(['promoCodes'])
  });

  const toggleActive = (code) => {
    base44.entities.PromoCode.update(code.id, { active: !code.active })
      .then(() => queryClient.invalidateQueries(['promoCodes']));
  };

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 1500);
  };

  const handleCreate = () => {
    if (!newCode.trim()) return;
    createCode.mutate({
      code: newCode.trim().toUpperCase(),
      description: newDesc,
      active: true,
      uses_left: newUses ? parseInt(newUses) : null,
      total_uses: 0
    });
  };

  return (
    <div className="space-y-3">
      <AdminSort value={sort} onChange={setSort} />
      {codes.map(c => (
        <div key={c.id} className={`bg-[#2d2a26] rounded-xl p-4 flex items-center gap-3 ${!c.active ? 'opacity-50' : ''}`}>
          <div className="w-10 h-10 rounded-full bg-[#c4a77d]/20 flex items-center justify-center flex-shrink-0">
            <Tag className="w-5 h-5 text-[#c4a77d]" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-[#f5f0e8] text-sm tracking-widest">{c.code}</span>
              <button onClick={() => handleCopy(c.code, c.id)} className="text-[#6b6560] hover:text-[#c4a77d] transition-colors">
                {copied === c.id ? <Check className="w-3.5 h-3.5 text-[#7cb587]" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <p className="text-xs text-[#8b8580] truncate">{c.description || '—'}</p><p className="text-xs mt-1">Utworzono: {adminDate(c.created_date)}</p>
            <div className="flex gap-2 mt-1 text-[10px] text-[#6b6560]">
              <span>Użyć: {c.uses_left !== null && c.uses_left !== undefined ? c.uses_left : '∞'}</span>
              <span>·</span>
              <span>Użyto: {c.total_uses || 0}</span>
            </div>
          </div>
          <button
            onClick={() => toggleActive(c)}
            className={`text-xs px-2 py-1 rounded-lg font-bold transition-colors whitespace-nowrap ${c.active ? 'bg-[#5a6650]/30 text-[#7cb587]' : 'bg-[#3d3a35] text-[#6b6560]'}`}
          >
            {c.active ? 'Aktywny' : 'Nieaktywny'}
          </button>
          <button onClick={() => deleteCode.mutate(c.id)} className="p-2 rounded-lg bg-[#c23a3a]/10 text-[#c23a3a] hover:bg-[#c23a3a]/20 transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}

      {adding ? (
        <div className="bg-[#1a1a1a] rounded-xl p-4 border border-[#c4a77d]/30 space-y-3">
          <div className="flex gap-2">
            <input
              value={newCode}
              onChange={(e) => setNewCode(e.target.value.toUpperCase())}
              placeholder="KOD"
              className="flex-1 px-3 py-2 bg-[#2d2a26] border border-[#3d3a35] rounded-lg text-[#f5f0e8] font-mono text-sm tracking-widest focus:outline-none focus:border-[#c4a77d] uppercase"
            />
            <button
              onClick={() => setNewCode(randomCode())}
              className="px-3 py-2 bg-[#2d2a26] text-[#c4a77d] rounded-lg text-xs hover:bg-[#3d3a35] transition-colors whitespace-nowrap"
            >
              Losuj
            </button>
          </div>
          <input
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Opis (opcjonalny)"
            className="w-full px-3 py-2 bg-[#2d2a26] border border-[#3d3a35] rounded-lg text-[#f5f0e8] text-sm focus:outline-none focus:border-[#c4a77d]"
          />
          <div>
            <label className="text-xs text-[#8b8580] mb-1 block">Limit użyć (puste = nieograniczone)</label>
            <input
              type="number"
              value={newUses}
              onChange={(e) => setNewUses(e.target.value)}
              placeholder="np. 1"
              className="w-full px-3 py-2 bg-[#2d2a26] border border-[#3d3a35] rounded-lg text-[#f5f0e8] text-sm focus:outline-none focus:border-[#c4a77d]"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleCreate}
              disabled={!newCode.trim() || createCode.isPending}
              className="flex-1 py-2.5 bg-[#c4a77d] text-[#1a1a1a] font-bold rounded-xl text-sm disabled:opacity-50 hover:bg-[#d4b78d] transition-colors"
            >
              <Check className="w-4 h-4 inline mr-1" />
              Utwórz kod
            </button>
            <button onClick={() => setAdding(false)} className="px-4 py-2.5 bg-[#2d2a26] text-[#8b8580] rounded-xl hover:bg-[#3d3a35] transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setAdding(true)}
          className="w-full py-3 border-2 border-dashed border-[#3d3a35] text-[#6b6560] hover:border-[#c4a77d] hover:text-[#c4a77d] rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Dodaj nowy kod
        </button>
      )}

      {codes.length === 0 && !adding && (
        <p className="text-center text-[#8b8580] py-4 text-sm">Brak kodów. Dodaj pierwszy!</p>
      )}
    </div>
  );
}