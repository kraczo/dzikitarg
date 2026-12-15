import { productPath } from '@/lib/productPath';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { ArrowLeft, Send, MessageCircle, ImagePlus, X, Paperclip, FileText, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import AdBanner from '@/components/home/AdBanner';

function MessageText({text, item}) {
  if (!item || !text.startsWith('Zapytanie o podobną pracę')) return text;
  const lines = text.split('\n');
  if (!lines[1]?.startsWith(window.location.origin + '/produkt/')) return text;
  return <span style={{whiteSpace:'pre-wrap'}}>{lines[0]}{'\n'}<Link className="underline" to={productPath(item)}>Zobacz oryginalną pracę</Link>{'\n'}{lines.slice(2).join('\n')}</span>;
}

export default function Messages() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const params = new URLSearchParams(window.location.search);
  const itemId = params.get('item_id');
  const sellerEmail = params.get('seller');
  const [newMessage, setNewMessage] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [attachedFile, setAttachedFile] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const attachInputRef = useRef(null);

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachedFile(file);
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const clearFile = () => {
    setAttachedFile(null);
    if (attachInputRef.current) attachInputRef.current.value = '';
  };

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me().catch(() => null)
  });

  // All messages for current user
  const { data: allMessages = [] } = useQuery({
    queryKey: ['messages', user?.email],
    queryFn: async () => {
      if (!user) return [];
      const sent = await base44.entities.Message.filter({ sender_email: user.email }, '-created_date');
      const received = await base44.entities.Message.filter({ receiver_email: user.email }, '-created_date');
      const combined = [...sent, ...received];
      // Dedupe by id (in case of overlap) and by content signature (genuine duplicate records)
      const seen = new Set();
      const deduped = [];
      for (const msg of combined.sort((a, b) => new Date(a.created_date) - new Date(b.created_date))) {
        if (seen.has(msg.id)) continue;
        const sig = `${msg.sender_email}|${msg.receiver_email}|${msg.message || ''}|${msg.image_url || ''}|${msg.file_url || ''}|${Math.floor(new Date(msg.created_date).getTime() / 5000)}`;
        if (seen.has(sig)) continue;
        seen.add(msg.id);
        seen.add(sig);
        deduped.push(msg);
      }
      return deduped;
    },
    enabled: !!user,
    refetchInterval: 5000
  });

  const { data: item } = useQuery({
    queryKey: ['item', itemId],
    queryFn: () => base44.entities.Item.filter({ id: itemId }).then(r => r[0]),
    enabled: !!itemId
  });

  // Fetch partner user info for thread header
  const { data: partnerInfo } = useQuery({
    queryKey: ['userInfo', sellerEmail],
    queryFn: () => base44.entities.User.filter({ email: sellerEmail }).then(r => r[0]),
    enabled: !!sellerEmail
  });

  // Group conversations by item_id + partner
  const conversations = useMemo(() => {
    if (!user) return [];
    const map = {};
    allMessages.forEach(msg => {
      const partner = msg.sender_email === user.email ? msg.receiver_email : msg.sender_email;
      const key = `${msg.item_id}__${partner}`;
      if (!map[key]) {
        map[key] = { item_id: msg.item_id, partner, messages: [], lastMsg: msg };
      }
      map[key].messages.push(msg);
      if (new Date(msg.created_date) > new Date(map[key].lastMsg.created_date)) {
        map[key].lastMsg = msg;
      }
    });
    return Object.values(map).sort((a, b) => new Date(b.lastMsg.created_date) - new Date(a.lastMsg.created_date));
  }, [allMessages, user]);

  // Fetch all unique partner infos for inbox
  const partnerEmails = useMemo(() => [...new Set(conversations.map(c => c.partner))], [conversations]);
  const { data: partnerUsers = [] } = useQuery({
    queryKey: ['partnerUsers', partnerEmails.join(',')],
    queryFn: async () => {
      const results = await Promise.all(partnerEmails.map(email => base44.entities.User.filter({ email }).then(r => r[0])));
      return results.filter(Boolean);
    },
    enabled: partnerEmails.length > 0
  });
  const partnerMap = useMemo(() => {
    const map = {};
    partnerUsers.forEach(u => { map[u.email] = u; });
    return map;
  }, [partnerUsers]);

  const getDisplayName = (email, senderName) => {
    const u = partnerMap[email];
    const label=email?.startsWith('u_') && !email.includes('@') ? 'Użytkownik' : email;
    if (u) return u.display_name || u.full_name || label;
    return senderName || label;
  };

  // Current conversation thread
  const threadMessages = useMemo(() => {
    if (!itemId || !sellerEmail || !user) return [];
    return allMessages.filter(msg =>
      msg.item_id === itemId &&
      (
        (msg.sender_email === user.email && msg.receiver_email === sellerEmail) ||
        (msg.sender_email === sellerEmail && msg.receiver_email === user.email)
      )
    );
  }, [allMessages, itemId, sellerEmail, user]);

  const prevMsgCountRef = useRef(0);
  const hasInitRef = useRef(false);
  useEffect(() => {
    if (!hasInitRef.current) {
      hasInitRef.current = true;
      prevMsgCountRef.current = threadMessages.length;
      return;
    }
    if (threadMessages.length > prevMsgCountRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    prevMsgCountRef.current = threadMessages.length;
  }, [threadMessages]);

  const [deletingConv, setDeletingConv] = useState(null);
  const [deletingMsg, setDeletingMsg] = useState(null);

  const deleteMessage = useMutation({
    mutationFn: async (msgId) => {
      await base44.entities.Message.delete(msgId);
    },
    onSuccess: () => {
      setDeletingMsg(null);
      queryClient.invalidateQueries(['messages', user?.email]);
    }
  });

  const deleteConversation = useMutation({
    mutationFn: async ({ item_id, partner }) => {
      const toDelete = allMessages.filter(msg =>
        msg.item_id === item_id &&
        (msg.sender_email === partner || msg.receiver_email === partner)
      );
      await Promise.all(toDelete.map(msg => base44.entities.Message.delete(msg.id)));
    },
    onSuccess: () => {
      setDeletingConv(null);
      queryClient.invalidateQueries(['messages', user?.email]);
    }
  });

  const sendingRef = useRef(false);
  const handleSend = () => {
    if (sendingRef.current) return;
    if (!newMessage.trim() && !imageFile && !attachedFile) return;
    sendingRef.current = true;
    sendMessage.mutate();
  };
  const sendMessage = useMutation({
    mutationFn: async () => {
      let imageUrl = null;
      let fileUrl = null;
      let fileName = null;
      setUploadingImage(true);
      if (imageFile) {
        const res = await base44.integrations.Core.UploadFile({ file: imageFile, private: true });
        imageUrl = res.file_url;
      }
      if (attachedFile) {
        const res = await base44.integrations.Core.UploadFile({ file: attachedFile, private: true });
        fileUrl = res.file_url;
        fileName = attachedFile.name;
      }
      setUploadingImage(false);
      await base44.entities.Message.create({
        item_id: itemId,
        sender_email: user.email,
        sender_name: user.full_name,
        receiver_email: sellerEmail,
        message: newMessage || (imageUrl ? '📷 Zdjęcie' : fileUrl ? `📎 ${fileName}` : ''),
        image_url: imageUrl,
        file_url: fileUrl,
        file_name: fileName,
        type: 'message'
      });
    },
    onSuccess: () => {
      setNewMessage('');
      clearImage();
      clearFile();
      sendingRef.current = false;
      queryClient.invalidateQueries(['messages', user?.email]);
    },
    onError: () => {
      sendingRef.current = false;
    }
  });

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-[#8b8580]">Zaloguj się, aby zobaczyć wiadomości</p>
      </div>
    );
  }

  // Thread view
  if (itemId && sellerEmail) {
    return (
      <div className="h-screen flex flex-col">
        <div className="px-4 pt-3">
          <AdBanner position="home_top" />
        </div>
        <header className="sticky top-0 z-40 bg-[#1a1a1a]/95 backdrop-blur-lg border-b border-[#3d3a35] px-4 py-3">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="p-1">
              <ArrowLeft className="w-5 h-5 text-[#f5f0e8]" />
            </button>
            <div className="flex-1 min-w-0">
              <p className="text-[#f5f0e8] font-semibold text-sm truncate">
                {partnerInfo?.display_name || partnerInfo?.full_name || sellerEmail}
              </p>
              {item && <Link className="text-xs underline truncate" to={productPath(item)}>{item.title}</Link>}
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 pb-24">
          {threadMessages.length === 0 && (
            <div className="text-center py-2">
              <MessageCircle className="w-8 h-8 text-[#3d3a35] mx-auto mb-1.5" />
              <p className="text-[#8b8580] text-sm">Zacznij rozmowę ze sprzedającym</p>
            </div>
          )}
          {threadMessages.map(msg => {
            const isMe = msg.sender_email === user.email;
            const isDeleting = deletingMsg === msg.id;
            return (
              <div key={msg.id} className={`flex items-end gap-1 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm ${
                  isMe
                    ? 'bg-[#c4a77d] text-[#1a1a1a] rounded-br-sm'
                    : 'bg-[#2d2a26] text-[#f5f0e8] rounded-bl-sm'
                }`}>
                  {msg.proposed_price && (
                    <p className="font-bold text-xs mb-1 opacity-70">
                      💰 Oferta: {msg.proposed_price} zł
                    </p>
                  )}
                  {msg.image_url && (
                    <img
                      src={msg.image_url}
                      alt="zdjęcie"
                      className="rounded-xl max-w-[220px] mb-1 cursor-pointer"
                      onClick={() => window.open(msg.image_url, '_blank')}
                    />
                  )}
                  {msg.file_url && (
                    <a
                      href={msg.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 mb-1 underline opacity-90"
                    >
                      <FileText className="w-4 h-4 flex-shrink-0" />
                      <span className="text-xs truncate max-w-[180px]">{msg.file_name || 'Pobierz plik'}</span>
                    </a>
                  )}
                  {msg.message && !msg.message.startsWith('📷') && !msg.message.startsWith('📎') && <MessageText text={msg.message} item={item}/>}
                </div>
                {isDeleting ? (
                  <div className="flex flex-col gap-1">
                    <button
                      onClick={() => deleteMessage.mutate(msg.id)}
                      className="text-[10px] px-2 py-0.5 bg-[#c23a3a] text-white rounded-full whitespace-nowrap"
                    >
                      Usuń
                    </button>
                    <button
                      onClick={() => setDeletingMsg(null)}
                      className="text-[10px] px-2 py-0.5 bg-[#3d3a35] text-[#8b8580] rounded-full"
                    >
                      Anuluj
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setDeletingMsg(msg.id)}
                    className="flex-shrink-0 p-1 text-[#6b6560] hover:text-[#c23a3a] transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        <div className="fixed bottom-20 left-0 right-0 px-4 py-3 bg-[#1a1a1a]/95 backdrop-blur-lg border-t border-[#3d3a35]">
          {(imagePreview || attachedFile) && (
            <div className="flex gap-2 mb-2 flex-wrap">
              {imagePreview && (
                <div className="relative inline-block">
                  <img src={imagePreview} alt="podgląd" className="h-20 w-20 object-cover rounded-xl border border-[#3d3a35]" />
                  <button onClick={clearImage} className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-[#c23a3a] rounded-full flex items-center justify-center">
                    <X className="w-3 h-3 text-white" />
                  </button>
                </div>
              )}
              {attachedFile && (
                <div className="relative flex items-center gap-2 bg-[#2d2a26] border border-[#3d3a35] rounded-xl px-3 py-2">
                  <FileText className="w-5 h-5 text-[#c4a77d] flex-shrink-0" />
                  <span className="text-xs text-[#f5f0e8] max-w-[140px] truncate">{attachedFile.name}</span>
                  <button onClick={clearFile} className="ml-1 w-4 h-4 flex items-center justify-center text-[#c23a3a]">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          )}
          <div className="flex gap-2 items-end">
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
            <input ref={attachInputRef} type="file" className="hidden" onChange={handleFileSelect} />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex-shrink-0 w-11 h-11 flex items-center justify-center rounded-xl bg-[#2d2a26] text-[#8b8580] hover:text-[#c4a77d] transition-colors"
            >
              <ImagePlus className="w-5 h-5" />
            </button>
            <button
              onClick={() => attachInputRef.current?.click()}
              className="flex-shrink-0 w-11 h-11 flex items-center justify-center rounded-xl bg-[#2d2a26] text-[#8b8580] hover:text-[#c4a77d] transition-colors"
            >
              <Paperclip className="w-5 h-5" />
            </button>
            <Textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Napisz wiadomość..."
              rows={1}
              className="flex-1 bg-[#2d2a26] border-none text-[#f5f0e8] resize-none min-h-[44px] max-h-32"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (uploadingImage) return;
                  handleSend();
                }
              }}
            />
            <Button
              onClick={handleSend}
              disabled={(!newMessage.trim() && !imageFile && !attachedFile) || sendMessage.isPending || uploadingImage}
              className="h-11 w-11 p-0 bg-[#c4a77d] hover:bg-[#d4b78d] text-[#1a1a1a] flex-shrink-0"
            >
              {uploadingImage || sendMessage.isPending
                ? <div className="w-4 h-4 border-2 border-[#1a1a1a] border-t-transparent rounded-full animate-spin" />
                : <Send className="w-5 h-5" />}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Inbox view
  return (
    <div className="min-h-screen">
      <div className="px-4 pt-3">
        <AdBanner position="home_top" />
      </div>
      <header className="sticky top-0 z-40 bg-[#1a1a1a]/95 backdrop-blur-lg border-b border-[#3d3a35] px-4 py-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-1">
            <ArrowLeft className="w-5 h-5 text-[#f5f0e8]" />
          </button>
          <h1 className="text-lg font-bold text-[#f5f0e8]">Wiadomości</h1>
        </div>
      </header>

      <div className="px-4 py-4 space-y-2">
        {conversations.length === 0 && (
          <div className="text-center py-16">
            <MessageCircle className="w-16 h-16 text-[#3d3a35] mx-auto mb-4" />
            <p className="text-[#8b8580]">Brak wiadomości</p>
          </div>
        )}
        {conversations.map(conv => {
          const isMe = conv.lastMsg.sender_email === user.email;
          const convKey = `${conv.item_id}__${conv.partner}`;
          const isConfirming = deletingConv === convKey;
          return (
            <div
              key={convKey}
              className="w-full flex items-center gap-3 p-4 bg-[#2d2a26] rounded-xl"
            >
              <button
                onClick={() => navigate(createPageUrl(`Messages?item_id=${conv.item_id}&seller=${conv.partner}`))}
                className="flex items-center gap-3 flex-1 min-w-0 text-left"
              >
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#c4a77d] to-[#8b7355] flex items-center justify-center flex-shrink-0">
                  <span className="text-[#1a1a1a] font-bold text-lg">
                    {(partnerMap[conv.partner]?.display_name || partnerMap[conv.partner]?.full_name || conv.partner)[0]?.toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[#f5f0e8] font-medium text-sm truncate">
                    {partnerMap[conv.partner]?.display_name || partnerMap[conv.partner]?.full_name || conv.partner}
                  </p>
                  <p className="text-xs text-[#8b8580] truncate mt-0.5">
                    {isMe ? 'Ty: ' : ''}{conv.lastMsg.message}
                  </p>
                </div>
              </button>
              {isConfirming ? (
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => deleteConversation.mutate({ item_id: conv.item_id, partner: conv.partner })}
                    className="text-xs px-2 py-1 bg-[#c23a3a] text-white rounded-lg font-semibold"
                  >
                    Usuń
                  </button>
                  <button
                    onClick={() => setDeletingConv(null)}
                    className="text-xs px-2 py-1 bg-[#3d3a35] text-[#8b8580] rounded-lg"
                  >
                    Anuluj
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setDeletingConv(convKey)}
                  className="flex-shrink-0 w-9 h-9 flex items-center justify-center rounded-xl text-[#6b6560] hover:text-[#c23a3a] hover:bg-[#3d3a35] transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
