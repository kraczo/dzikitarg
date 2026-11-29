import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { code, item_id } = await req.json();

    if (!code || !item_id) {
      return Response.json({ error: 'Brak wymaganych parametrów' }, { status: 400 });
    }

    const MASTER_CODE = '1122';

    if (code.trim() === MASTER_CODE) {
      // Master code — always valid, just activate
      const promotedUntil = new Date();
      promotedUntil.setDate(promotedUntil.getDate() + 30);
      await base44.asServiceRole.entities.Item.update(item_id, {
        promoted: true,
        promoted_until: promotedUntil.toISOString()
      });
      return Response.json({ success: true });
    }

    // Fall back to DB promo codes
    const codes = await base44.asServiceRole.entities.PromoCode.filter({ code: code.trim().toUpperCase(), active: true });
    if (!codes || codes.length === 0) {
      return Response.json({ error: 'Nieprawidłowy lub nieaktywny kod.' }, { status: 400 });
    }

    const promoCode = codes[0];

    if (promoCode.uses_left !== null && promoCode.uses_left !== undefined && promoCode.uses_left <= 0) {
      return Response.json({ error: 'Ten kod został już wykorzystany.' }, { status: 400 });
    }

    // Activate promotion on item
    const promotedUntil = new Date();
    promotedUntil.setDate(promotedUntil.getDate() + 30);
    await base44.asServiceRole.entities.Item.update(item_id, {
      promoted: true,
      promoted_until: promotedUntil.toISOString()
    });

    // Update code usage count
    const updates = { total_uses: (promoCode.total_uses || 0) + 1 };
    if (promoCode.uses_left !== null && promoCode.uses_left !== undefined) {
      updates.uses_left = promoCode.uses_left - 1;
      if (updates.uses_left <= 0) updates.active = false;
    }
    await base44.asServiceRole.entities.PromoCode.update(promoCode.id, updates);

    return Response.json({ success: true });
  } catch (error) {
    console.error('redeemPromoCode error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});