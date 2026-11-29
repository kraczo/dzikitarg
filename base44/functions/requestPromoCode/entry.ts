import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { item_id, item_title } = await req.json();

    await base44.asServiceRole.integrations.Core.SendEmail({
      to: 'rouzez81@gmail.com',
      subject: `Prośba o kod wyróżnienia – ${item_title || item_id}`,
      body: `Użytkownik prosi o kod wyróżnienia ogłoszenia.\n\nEmail: ${user.email}\nNazwa: ${user.display_name || user.full_name || user.email}\nID ogłoszenia: ${item_id}\nTytuł: ${item_title || '—'}\n\nProszę o wysłanie kodu aktywacyjnego na adres: ${user.email}`
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error('requestPromoCode error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});