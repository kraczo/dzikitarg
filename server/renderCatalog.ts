import {roundRobin} from './roundRobin.js';
import { studioTrust } from './reviewTrust.js';
import { articles, guidesFor, aboutFacts, hub, readingPages } from './knowledge.js';
import { readFileSync } from 'node:fs';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { prisma } from './db.js';
import { serviceLogo } from './siteBrand.js';
import { hasStudioContent } from './studioContent.js';
import { guides, catalogHref, catalogMeta, categoryPages, giftPages, matchesGift, pageForParams, pageForPath, pageNumber, pageSize, productCategory } from './catalogSeo.js';
import { similarListings, cardSelect, escapeHtml as esc, getCatalog, inPage, maker, products, productUrl, publicListing, publishedStudios, studios, type Card } from './publicCatalog.js';
import { craftFacts, detailsOf, productTitle, photoAlt, absoluteImage, breadcrumbs, productDescription, productSchema } from './productSeo.js';
import { effectiveSize, formatGrosz, tariffs } from './shipping.js';
import type { SizeVariant } from './sizeVariants.js';

const origin = 'https://dzikitarg.pl';
type Page = {
  title:string; description:string; path:string; content:string;
  graph?:object[]; image?:string; product?:boolean; noindex?:boolean; status?:number;
};
const link = (path:string, label:string) => '<a href="' + esc(path) + '">' + esc(label) + '</a>';
const links = (pages:{path:string; name:string}[]) => pages.map(page => link(page.path,page.name)).join(' · ');
const nav = links([...categoryPages.filter(page => !page.section), ...giftPages, {path:'/pracownie/',name:'Pracownie'}]);

function html(template:string, page:Page) {
  const title = page.title + ' | dzikitarg.pl';
  const canonical = origin + page.path;
  const image = page.image || origin + serviceLogo;
  const fields: Record<string,string> = {
    description:page.description, robots:page.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large',
    'og:title':title, 'og:description':page.description, 'og:image':image, 'og:url':canonical,
    'og:type':page.product ? 'product' : 'website', 'twitter:title':title,
    'twitter:image':image, 'twitter:description':page.description,
  };
  const verification=process.env.PINTEREST_DOMAIN_VERIFY || '';
  const tags = [
    page.path==='/' && /^[a-zA-Z0-9_-]{10,120}$/.test(verification) && '<meta name="p:domain_verify" content="'+verification+'">',
    page.path==='/' && !page.noindex && '<link rel="preload" as="image" fetchpriority="high" href="/brand/pracownie/swiatlo.webp">',
    !page.noindex && '<link rel="canonical" href="' + esc(canonical) + '">',
    page.product && page.image && '<link rel="preload" as="image" href="' + esc(image) + '">',
    page.graph?.length && '<script id="catalog-schema" type="application/ld+json">' +
      JSON.stringify(page.graph).replace(/</g,'\\u003c') + '</script>',
  ].filter(Boolean).join('\n');
  const body = '<main class="catalog-preview"><header>' + link('/','Dziki Targ') + '</header>' +
    page.content + '<nav>' + nav + '</nav><footer>' + links([
      hub, {path:'/About',name:'O nas'}, {path:'/ForCreators',name:'Dla twórców'}, {path:'/Help',name:'Pomoc'},
      {path:'/ShippingPayments',name:'Wysyłka i płatności'}, {path:'/ReturnsComplaints',name:'Zwroty i reklamacje'},
    ]) + '</footer></main>';
  return template.replace(/<title>.*?<\/title>/, () => '<title>' + esc(title) + '</title>')
    .replace(/<meta (name|property)="([^"]+)" content="[^"]*"[^>]*>/g, (tag,attr,key) =>
      Object.hasOwn(fields,key) ? '<meta ' + attr + '="' + key + '" content="' + esc(fields[key]) + '">' : tag)
    .replace('</head>', () => tags + '</head>')
    .replace('<div id="root"></div>', () => '<div id="root">' + body + '</div>');
}

function missing(status = 404): Page {
  const title = status === 410 ? 'Oferta wycofana' : 'Nie znaleziono strony';
  return { status, noindex:true, title, description:title, path:'/',
    content:'<h1>' + title + '</h1>' + link('/','Wróć do katalogu') };
}

function cards(items:Card[]) {
  return '<ul>' + items.map(item => {
    const image = absoluteImage(item.images[0] || '',origin);
    const photo = image ? '<img loading="lazy" src="' + esc(image + (image.startsWith(origin + '/api/media/') && !image.includes('?') ? '?preview=card' : '')) + '" alt="' + esc(item.title) + '">' : '';
    const price = (Array.isArray(item.sizeVariants) && item.sizeVariants.length ? 'od ' : '') + formatGrosz(Number(item.price) * 100);
    return '<li><a href="' + esc(productUrl(item)) + '">' + photo + esc(item.title) + '</a> ' + price + '</li>';
  }).join('') + '</ul>';
}
function itemList(items:Card[]) {
  return { '@context':'https://schema.org', '@type':'ItemList', itemListElement:items.map((item,i) => ({
    '@type':'ListItem', position:i+1, url:origin + productUrl(item), name:item.title,
  })) };
}

async function catalog(path:string, params:URLSearchParams):Promise<Page> {
  const page = pageForPath(path);
  const number = pageNumber(params);
  const { title, description, canonicalPath } = catalogMeta(page,number);
  const items = await getCatalog();
  const filtered = page ? items.filter(item => inPage(item,page)) : items.filter(item =>
    ['handmade','art'].includes(item.category) || /^(handmade|art)_/.test(item.subcategory || ''));
  const start = (number - 1) * pageSize;
  if (number > 1 && (page || start >= filtered.length)) return missing();
  const shown = page ? filtered : roundRobin(filtered,i=>i.sellerId).slice(start,start + pageSize);
  const subpages = page?.group ? categoryPages.filter(p => p.group === page.group &&
    (page.section ? !p.section : p.section && filtered.some(i => inPage(i,p)))) : [];
  const pageLink = (n:number) => n === 1 ? '/' : '/?strona=' + n;
  const studiosOnHome = !page && number === 1 ? (await publishedStudios()).sort((a,b)=>a.path.localeCompare(b.path)).slice(0,12) : [];
  const tips = page ? guides[page.id] || [] : [];
  const graph: object[] = [itemList(shown)];
  if (page) graph.push(breadcrumbs(origin,[...subpages.filter(p => !p.section),page]));
  else if (number === 1) graph.push({
    '@context':'https://schema.org', '@type':'Organization', name:'Dziki Targ', url:origin + '/',
    logo:origin + '/brand/dzikitarg/icon.png', description,
  }, { '@context':'https://schema.org', '@type':'WebSite', name:'Dziki Targ', url:origin + '/' });
  return { title, description, path:canonicalPath, graph, noindex:!shown.length,
    content:'<h1>' + esc(page?.name || title) + '</h1><p>' + esc(description) + '</p>' +
      '<nav>' + links(subpages) + '</nav>' + cards(shown) +
      (page?links(guidesFor(page.path)):'') +
      (studiosOnHome.length ? '<nav>'+links(studiosOnHome)+'</nav>' : '') +
      tips.map(tip => '<h2>' + esc(tip.heading) + '</h2><p>' + esc(tip.text) + '</p>').join('') +
      (number > 1 ? link(pageLink(number - 1),'Poprzednia strona') : '') +
      (start + shown.length < filtered.length ? link(pageLink(number + 1),'Następna strona') : '') };
}

async function product(id:string, params:URLSearchParams):Promise<Page> {
  const item = await prisma.item.findFirst({
    where:{OR:[{id},{legacyId:id}]},
    select:{...cardSelect, status:true, quantity:true, description:true, type:true, condition:true, workshop:true,
      auction:{select:{status:true,endTime:true}},
      seller:{select:{id:true, legacyId:true, fullName:true, status:true, shippingSize:true,
        portfolio:{select:{bio:true, images:true}}}}},
  });
  if (!item || item.seller.status !== 'ACTIVE') return missing();
  if (item.status === 'ARCHIVED') return missing(410);
  const path = productUrl(item);
  const seller = maker(item.seller);
  const published = hasStudioContent(item.seller.portfolio);
  const trail = productCategory(item);
  const sizes:SizeVariant[] = Array.isArray(item.sizeVariants) ? item.sizeVariants as SizeVariant[] : [];
  const selected = sizes.find(row => row.size === params.get('rozmiar'));
  const size = effectiveSize((item.workshop as {shipping_size?:string} | null)?.shipping_size,item.seller.shippingSize);
  const data = {...item, shipping_size:size, price:Number(item.price), size_variants:sizes,
    type:item.type.toLowerCase(), status:item.status.toLowerCase()};
  const image = absoluteImage(item.images[0] || '',origin);
  const d = detailsOf(item);
  const photos = item.images.map((src,i)=>{
    const href=absoluteImage(src,origin);
    return href ? '<img '+(i?'loading="lazy" class="cover"':'class="cover"')+' src="'+esc(href)+'" alt="'+esc(photoAlt(item,src,i))+'">' : '';
  });
  const photo = (photos[0] || '') + (photos.length>1?'<details><summary>Pozostałe zdjęcia</summary>'+photos.slice(1).join('')+'</details>':'');
  const facts = craftFacts(item).map(([label,value])=>'<dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd>').join('');
  const story = (facts?'<dl>'+facts+'</dl>':'')+(d.story?'<h2>Jak powstała ta praca</h2><p>'+esc(d.story)+'</p>':'')+
    (d.question && d.answer?'<h2>'+esc(d.question)+'</h2><p>'+esc(d.answer)+'</p>':'');
  const more = [...trail,...giftPages.filter(p=>item.type==='LISTING' && matchesGift(item,p.id))];
  const variants = sizes.map(row => '<li>' + esc(row.size) + ' · ' + formatGrosz(row.price * 100) + '</li>').join('');
  const price = (selected ? esc(selected.size) + ' · ' : sizes.length ? 'od ' : '') + formatGrosz((selected?.price ?? data.price) * 100);
  const fees = tariffs[size];
  const shipping = [fees.paczkomat !== null && 'Paczkomat ' + formatGrosz(fees.paczkomat),
    fees.courier !== null && 'Kurier ' + formatGrosz(fees.courier)].filter(Boolean).join(' · ') || 'Odbiór osobisty';
  const available = item.status === 'AVAILABLE' && item.quantity > 0;
  const activeAuction = item.auction?.status === 'ACTIVE' && item.auction.endTime > new Date();
  const sale = item.type === 'AUCTION' ? (activeAuction ? 'Aukcja' : 'Aukcja zakończona') :
    price + ' · ' + (available ? 'Dostępne: ' + item.quantity + ' szt. · ' + shipping : item.status === 'SOLD' ? 'Sprzedane' : 'Niedostępne');
  const related = await similarListings(item);
  return { title:productTitle(item), path, product:true, image, description:productDescription(data),
    noindex:item.type === 'AUCTION' && !activeAuction,
    graph:productSchema(data,origin,path,{name:seller.name,url:published ? origin + seller.path : undefined}),
    content:'<nav>' + links(trail) + '</nav><h1>' + esc(item.title) + '</h1>' + photo +
      '<p>' + sale + '</p><p>' + (published ? link(seller.path,seller.name) : esc(seller.name)) + '</p>' +
      '<p>' + esc(item.description || '') + '</p>' + (variants ? '<ul>' + variants + '</ul>' : '') +
      story + '<nav>' + links(more) + (published?' · '+link(seller.path,'Więcej prac tego twórcy'):'') + '</nav>' +
      (related.length ? '<h2>W podobnym stylu</h2>' + cards(related) : '') };
}

async function studio(id:string):Promise<Page> {
  const seller = await prisma.user.findFirst({
    where:{OR:[{id},{legacyId:id}],status:'ACTIVE'},
    select:{id:true, legacyId:true, fullName:true, portfolio:{select:{bio:true,images:true}},
      items:{where:{status:'AVAILABLE',quantity:{gt:0},type:'LISTING'},select:cardSelect,orderBy:{createdAt:'desc'}}},
  });
  if (!seller) return missing();
  const { name, path } = maker(seller);
  const trust=await studioTrust(seller.id);
  const subject={'@type':'Person',name,url:origin+path};
  const ratings=trust.rated ? [{'@context':'https://schema.org','@type':'AggregateRating',itemReviewed:subject,
    ratingValue:trust.average,ratingCount:trust.rated,bestRating:5,worstRating:1}] : [];
  const feedback=(trust.completed?'<p>Potwierdzona sprzedaż</p>':'')+
    (trust.rated?'<p>Ocena twórcy '+trust.average+'/5 · potwierdzone zakupy: '+trust.rated+'</p>':'')+
    trust.reviews.map(r=>'<p>'+r.rating+'/5 · '+(r.verified?'Potwierdzony zakup':'Opinia archiwalna bez potwierdzenia')+' · '+r.date+' '+esc(r.comment||'')+'</p>'+
      (r.photo?'<img loading="lazy" width="160" src="'+esc(r.photo)+'" alt="Zdjęcie pracy od kupującego">':'')).join('');
  const published = hasStudioContent(seller.portfolio);
  const bio = seller.portfolio?.bio?.trim() || '';
  return { title:name + ' – profil sprzedawcy', path, noindex:!published, description:bio.slice(0,160) || 'Prace twórcy ' + name,
    image:absoluteImage(seller.portfolio?.images[0] || '',origin),
    graph:[...ratings,itemList(seller.items),breadcrumbs(origin,[{name:'Pracownie',path:'/pracownie/'},{name,path}]),
      {'@context':'https://schema.org','@type':'ProfilePage',url:origin+path,
        mainEntity:{'@type':'Person',name,url:origin+path,description:bio || undefined,
          image:seller.portfolio?.images.map(src=>absoluteImage(src,origin)).filter(Boolean)}}],
    content:link('/pracownie/','Pracownie') + '<h1>' + esc(name) + '</h1><p>' + esc(bio) + '</p>' + cards(seller.items) + feedback };
}

const infoPages:Record<string,[string,string]> = {
  '/About':['O Dzikim Targu','Dziki Targ to marketplace polskiego rękodzieła i sztuki. Odkrywaj autorskie prace i kupuj bezpośrednio u twórców.'],
  '/ForCreators':['Jak sprzedawać rękodzieło na Dzikim Targu','Załóż konto, dodaj zdjęcia i opisz swoje prace. Ustal cenę, czas realizacji i sposób dostawy. W profilu możesz opublikować swoją pracownię.'],
  '/Help':['Pomoc dla kupujących i sprzedawców','Sprawdź, jak kupować i sprzedawać na Dzikim Targu, skontaktować się z twórcą i śledzić zamówienie.'],
  '/ShippingPayments':['Wysyłka i płatności','Sprawdź cenę dostawy i termin realizacji na stronie przedmiotu. Dostępne metody zależą od oferty i sprzedawcy.'],
  '/ReturnsComplaints':['Zwroty i reklamacje','W sprawie zwrotu lub reklamacji skontaktuj się ze sprzedawcą. Przed zakupem sprawdź zasady dotyczące wybranego przedmiotu.'],
};
const appRoute = /^\/(login|register|forgot-password|reset-password|ResetPassword|Archive|koszyk|Checkout|CreateItem|EditItem|EditProfile|Favorites|LiveStream|MyOrders|MySales|Profile|Search|Messages|SellerProfile|ArtistPortfolio(?:\/podglad)?|Cennik|Terms|Stats|CookiePolicy|SellerTerms|PrivacyPolicy|Polecane|dashboard\/admin|inspiracje\/[^/]+)\/?$/i;

export function catalogRenderer(file:string) {
  const template = readFileSync(file,'utf8');
  return async (request:FastifyRequest, reply:FastifyReply) => {
    const url = new URL(origin + request.url);
    const path = url.pathname;
    const params = url.searchParams;
    const productMatch = /^\/produkt\/([^/]+)\/?$/i.exec(path);
    const studioMatch = /^\/pracownia\/([^/]+)\/?$/i.exec(path);
    const guide=readingPages.find(p=>p.path===path.toLowerCase().replace(/\/?$/,'/'));
    const sections=(rows:string[][])=>rows.map(([h,p])=>'<h2>'+esc(h)+'</h2><p>'+esc(p)+'</p>').join('');
    const legacyItem = /^\/ItemDetail\/?$/i.test(path);
    const redirect = (target:string) => reply.code(301).redirect(target);
    const appOnly = () => reply.header('X-Robots-Tag','noindex, follow').type('text/html').send(template);
    let page:Page;
    if (guide) {
      const overview=guide===hub;
      page={title:guide.name,description:guide.description,path:guide.path,
        graph:[breadcrumbs(origin,overview?[hub]:[hub,guide]),{'@context':'https://schema.org','@type':overview?'CollectionPage':'Article',
          headline:guide.name,url:origin+guide.path,description:guide.description,inLanguage:'pl-PL',
          author:{'@type':'Organization',name:'Dziki Targ',url:origin+'/About'}}],
        content:(overview?'':link(hub.path,hub.name))+'<h1>'+esc(guide.name)+'</h1><p>'+esc(guide.description)+'</p>'+
          (overview?articles.map(a=>'<h2>'+link(a.path,a.name)+'</h2><p>'+esc(a.description)+'</p>').join(''):sections(guide.sections))+
          '<nav>'+links(guide.related)+'</nav>'};
    } else if (productMatch || legacyItem) {
      const id = productMatch ? products.id(productMatch[1]) : params.get('id');
      page = id ? await product(id,params) : missing();
      if (legacyItem) params.delete('id');
    } else if (studioMatch) {
      if (/^(autor-oferty-|z-oferty---)/.test(studioMatch[1])) return appOnly();
      const id = studios.id(studioMatch[1]);
      page = id ? await studio(id) : missing();
    } else if (/^\/pracownie\/?$/i.test(path)) {
      const list = await publishedStudios();
      page = { title:'Pracownie twórców', path:'/pracownie/', description:'Poznaj pracownie i ich autorów na Dzikim Targu.',
        content:'<h1>Pracownie twórców</h1><nav>' + links(list) + '</nav>'+link(hub.path,hub.name) };
    } else if (path === '/' || /^\/(Home|index\.html)\/?$/i.test(path) || pageForPath(path)) {
      if (path !== '/' && !pageForPath(path)) return redirect('/' + url.search);
      if (path === '/' && pageForParams(params)) return redirect(catalogHref(params));
      if (params.has('q') || params.has('kolekcja') || params.has('kategoria') || params.has('typ')) return appOnly();
      page = await catalog(path,params);
    } else {
      const info = Object.keys(infoPages).find(key => key.toLowerCase() === path.replace(/\/$/,'').toLowerCase());
      if (info) {
        const [title,description] = infoPages[info];
        page = {title,description,path:info,content:'<h1>' + esc(title) + '</h1><p>' + esc(description) + '</p>'+(info==='/About'?sections(aboutFacts):'')};
      } else if (appRoute.test(path)) return appOnly();
      else page = missing();
    }
    const canonicalPath = page.path.split('?')[0];
    if (!page.status && path !== canonicalPath) return redirect(canonicalPath + url.search);
    if (page.noindex) reply.header('X-Robots-Tag','noindex, follow');
    return reply.code(page.status || 200).header('Cache-Control','no-cache').type('text/html').send(html(template,page));
  };
}
