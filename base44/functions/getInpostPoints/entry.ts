Deno.serve(async (req) => {
  try {
    const { lat, lng } = await req.json();
    console.log('Fetching points for:', lat, lng);

    // InPost in OSM uses operator=InPost and amenity=parcel_locker
    const query = `[out:json][timeout:15];(node["operator"="InPost"](around:5000,${lat},${lng});node["operator"~"[Ii]n[Pp]ost"](around:5000,${lat},${lng}););out body;`;

    console.log('Query:', query);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    const res = await fetch('https://overpass.kumi.systems/api/interpreter', {
      method: 'POST',
      body: `data=${encodeURIComponent(query)}`,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    console.log('Status:', res.status);

    if (!res.ok) {
      console.error('Error:', await res.text().then(t => t.slice(0,200)));
      return Response.json({ items: [] });
    }

    const data = await res.json();
    console.log('Elements raw:', data.elements?.length || 0);

    // Log first element to see tags
    if (data.elements?.length > 0) {
      console.log('First element tags:', JSON.stringify(data.elements[0].tags));
    }

    const items = (data.elements || []).map(el => ({
      name: el.tags?.ref || el.tags?.name || el.tags?.['ref:inpost'] || `#${el.id}`,
      address: {
        line1: el.tags?.['addr:street'] ? `${el.tags['addr:street']} ${el.tags['addr:housenumber'] || ''}`.trim() : (el.tags?.name || ''),
        line2: `${el.tags?.['addr:postcode'] || ''} ${el.tags?.['addr:city'] || ''}`.trim(),
      },
      location: { latitude: el.lat, longitude: el.lon }
    }));

    return Response.json({ items });

  } catch (error) {
    console.error('Caught error:', error.message);
    return Response.json({ items: [], error: error.message });
  }
});