import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { image_url, item_title, item_category, item_style, item_era } = await req.json();

    if (!image_url) {
      return Response.json({ error: 'image_url is required' }, { status: 400 });
    }

    const context = [
      item_title && `Product title: "${item_title}"`,
      item_category && `Category: ${item_category}`,
      item_style && `Style: ${item_style}`,
      item_era && `Era: ${item_era}`,
    ].filter(Boolean).join(', ');

    const prompt = `You are an expert in SEO copywriting and visual object recognition for a Polish vintage & handmade marketplace called dzikitarg.pl.

Analyze this product image and generate ALT text descriptions optimized for Google Images SEO.

${context ? `Context about the item: ${context}` : ''}

Requirements:
- Describe the main object, its style, material, color, and setting/background if visible
- Be specific and descriptive (not generic like "old item" or "vintage product")
- Optimize for search engines — include relevant adjectives and nouns
- Keep each alt text between 8-15 words
- Polish version should read naturally in Polish
- English version should read naturally in English

Respond ONLY with a JSON object in this exact format:
{
  "pl": "Polish alt text here",
  "en": "English alt text here"
}`;

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      file_urls: [image_url],
      response_json_schema: {
        type: 'object',
        properties: {
          pl: { type: 'string' },
          en: { type: 'string' },
        },
        required: ['pl', 'en'],
      },
    });

    return Response.json({ pl: result.pl, en: result.en });
  } catch (error) {
    console.error('generateAltText error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});