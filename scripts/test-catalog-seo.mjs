// node --env-file=.env --import tsx scripts/test-catalog-seo.mjs
import assert from 'node:assert/strict';
import {resultSchema} from '../server/offerSuggestions.ts';
import {catalogHref,catalogParams,matchesGift,giftPages} from '../server/catalogSeo.ts';
import {workshopDetails} from '../server/workshopFields.ts';
import {photoAlt,productTitle,productDescription,productSchema} from '../server/productSeo.ts';
import {emptyWorkshop,workshopForImages} from '../src/lib/workshop.js';
import {normalizeWords,shingles,similarCopy} from '../src/lib/catalogSimilarity.js';
const images=['/api/media/a','/api/media/b'];
const ai=resultSchema.parse({title:'Kubek w paski',description:'Drobne zielone pasy na jasnym tle.',categoryId:'handmade_ceramics_mug',
  alts:['Kubek z przodu','Widok z góry'],phrases:['kubek w paski']});
const workshop=workshopDetails({...emptyWorkshop,material:'kamionka',dimensions:'250 ml',technique:'toczenie',
  story:'Powstał na kole',question:'Czy ma ucho?',answer:'Tak.',photos:images.map((src,i)=>({src,alt:ai.alts[i],process:i===1}))});
const item={workshop,title:ai.title,description:ai.description,price:120,quantity:1,status:'available',type:'listing',category:'handmade',subcategory:ai.categoryId,images};
assert.equal(photoAlt(item,images[1],0),ai.alts[1]);
assert.equal(workshopForImages(workshop,images.slice(1)).photos.length,1);
assert.equal(workshopDetails(emptyWorkshop).mode,'');
assert.throws(()=>workshopDetails({...workshop,material:'a'.repeat(121)}));
assert.equal(productTitle(item),'Kubek w paski – 250 ml');
assert.match(productDescription(item),/120 zł.*kamionka/);
assert.equal(productSchema(item,'https://dzikitarg.pl','/produkt/kubek/')[1].material,'kamionka');
assert.equal(productTitle({title:'Ozdoba',description:'Średnica ok. 8 cm.'}),'Ozdoba – Średnica ok. 8 cm');
for(const page of giftPages){
  const q=catalogParams(page.path,new URLSearchParams('sort=rosnaco'));
  assert.equal(q.get('kolekcja'),page.id);
  assert.equal(catalogHref(q),page.path+'?sort=rosnaco');
}
assert.ok(matchesGift(item,'dla-mamy'));
for(const [price,inLow,inHigh] of [[0,false,false],[100,true,false],[100.01,false,true],[150,false,true],[151,false,false]]){
  assert.equal(matchesGift({...item,price},'prezenty'),inLow);
  assert.equal(matchesGift({...item,price},'od-100-do-150'),inHigh);
}
const text='Kubek z uszkiem z zielonej gliny w pionowe paski i kropki';
assert.equal(normalizeWords('  ŁÓDŹ!'),'łódź');
assert.ok(similarCopy(shingles(text),shingles(text+' białe')));
assert.ok(!similarCopy(shingles(text),shingles('Inny opis')));
console.log('Catalog SEO, metadata, suggestions, photo order, similarity and prices passed');
