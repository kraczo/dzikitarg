import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { ImagePool } from 'npm:@squoosh/lib@0.4.0';
import { cpus } from 'node:os';

const MAX_WIDTH = 800;

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const items = await base44.asServiceRole.entities.Item.list('-created_date', 200);
    let processed = 0, skipped = 0, errors = 0;

    const imagePool = new ImagePool(cpus().length);

    for (const item of items) {
      if (!item.images || item.images.length === 0) continue;
      const newImages = [];
      let changed = false;

      for (const imgUrl of item.images) {
        try {
          const res = await fetch(imgUrl);
          if (!res.ok) { newImages.push(imgUrl); skipped++; continue; }
          const arrayBuffer = await res.arrayBuffer();

          const image = imagePool.ingestImage(new Uint8Array(arrayBuffer));
          await image.decoded;

          const { bitmap } = await image.decoded;
          if (bitmap.width <= MAX_WIDTH) {
            newImages.push(imgUrl);
            skipped++;
            continue;
          }

          const newHeight = Math.round((bitmap.height * MAX_WIDTH) / bitmap.width);
          await image.preprocess({ resize: { width: MAX_WIDTH, height: newHeight } });
          await image.encode({ mozjpeg: { quality: 72 } });

          const { binary } = await image.encodedWith.mozjpeg;
          const blob = new Blob([binary], { type: 'image/jpeg' });
          const file = new File([blob], 'image.jpg', { type: 'image/jpeg' });

          const { file_url } = await base44.asServiceRole.integrations.Core.UploadFile({ file });
          newImages.push(file_url);
          changed = true;
          processed++;
          console.log(`OK item ${item.id}: ${bitmap.width}px -> ${MAX_WIDTH}px`);
        } catch (err) {
          console.error(`Error ${imgUrl}: ${err.message}`);
          newImages.push(imgUrl);
          errors++;
        }
      }

      if (changed) {
        await base44.asServiceRole.entities.Item.update(item.id, { images: newImages });
      }
    }

    await imagePool.close();
    return Response.json({ success: true, processed, skipped, errors, total: items.length });
  } catch (error) {
    console.error('Error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});