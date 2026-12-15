import {z} from 'zod';
import {prisma} from './db.js';
import {OrderFlowError} from './orderPayments.js';

const inputSchema=z.object({
  role:z.enum(['buyer_reviews_seller','seller_reviews_buyer']),
  order_id:z.string().min(1).max(128),rating:z.number().int().min(1).max(5),
  comment:z.string().trim().max(1200).optional(),photo:z.string().regex(/^\/api\/media\/c[a-z0-9]{20,35}$/).optional()
});

export function writeReview(userId:string,input:unknown){
  const payload=inputSchema.parse(input);
  const buyer=payload.role==='buyer_reviews_seller';
  return prisma.$transaction(async tx=>{
    const locked=await tx.$queryRaw<{id:string}[]>`SELECT id FROM orders WHERE id=${payload.order_id} OR legacy_id=${payload.order_id} FOR UPDATE`;
    if(locked.length!==1) throw new OrderFlowError(403,'review_not_allowed');
    const order=await tx.order.findUniqueOrThrow({where:{id:locked[0].id},include:{item:{select:{sellerId:true}}}});
    const {buyerId,item:{sellerId}}=order;
    if(!buyerId || sellerId===buyerId || userId!==(buyer?buyerId:sellerId) || order.status!=='DELIVERED' || order.paymentStatus!=='PAID')
      throw new OrderFlowError(403,'review_not_allowed');
    if(await tx.userReview.findFirst({where:{orderId:order.id,role:payload.role},select:{id:true}}))
      throw new OrderFlowError(409,'already_reviewed');
    const photoId=payload.photo?.split('/').pop();
    if(photoId && (!buyer || !await tx.storedFile.findFirst({where:{id:photoId,ownerId:userId,isPrivate:false,mimeType:'image/webp'},select:{id:true}})))
      throw new OrderFlowError(400,'invalid_photo');
    return tx.userReview.create({data:{orderId:order.id,buyerId,sellerId,reviewerId:userId,subjectId:buyer?sellerId:buyerId,
      role:payload.role,rating:payload.rating,comment:payload.comment||null,photoId},include:{order:true,reviewer:true}});
  });
}

export const publicReviewSelect={
  id:true,legacyId:true,comment:true,rating:true,createdAt:true,role:true,subjectId:true,reviewerId:true,buyerId:true,sellerId:true,
  order:{select:{id:true,legacyId:true,status:true,paymentStatus:true,buyerId:true,item:{select:{sellerId:true}}}},
  photo:{select:{id:true,isPrivate:true,ownerId:true,mimeType:true}}
} as const;
type Review=import('@prisma/client').Prisma.UserReviewGetPayload<{select:typeof publicReviewSelect}>;
export function displayReview(r:Review){
  const o=r.order;
  const verified=!!(r.role==='buyer_reviews_seller' && r.buyerId && r.sellerId && r.buyerId!==r.sellerId &&
    r.buyerId===r.reviewerId && r.sellerId===r.subjectId && o?.buyerId===r.buyerId && o.item.sellerId===r.sellerId &&
    o.status==='DELIVERED' && o.paymentStatus==='PAID' && r.rating>=1 && r.rating<=5);
  const f=r.photo;
  return {id:r.legacyId??r.id,verified,rating:r.rating,comment:r.comment,date:r.createdAt.toISOString().slice(0,10),
    photo:verified && f && f.ownerId===r.reviewerId && !f.isPrivate && f.mimeType==='image/webp'?'/api/media/'+f.id:null};
}
const warsaw=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'});
export function withinLead(paid:Date,sent:Date,lead:string) {
  const limits:Record<string,number>={'1d':1,'2d':2,'3d':3,'5d':5,'1w':7,'1-2w':14,'2-3w':21,'4-6w':42};
  if(!Object.hasOwn(limits,lead) || paid>sent) return null;
  const due=new Date(warsaw.format(paid));
  for(let n=limits[lead];n>0;){
    due.setUTCDate(due.getUTCDate()+1);
    if(!lead.endsWith('d') || ![0,6].includes(due.getUTCDay())) n--;
  }
  return warsaw.format(sent)<=due.toISOString().slice(0,10);
}
export async function studioTrust(id:string){
  const [rows,orders]=await Promise.all([
    prisma.userReview.findMany({where:{sellerId:id,role:'buyer_reviews_seller'},select:publicReviewSelect,orderBy:{createdAt:'desc'}}),
    prisma.order.findMany({where:{item:{sellerId:id},paymentStatus:'PAID',status:{in:['CONFIRMED','SHIPPED','DELIVERED']}},
      select:{status:true,paymentConfirmedAt:true,markedShippedAt:true,promisedLead:true,shippingMethod:true}})
  ]);
  const seen=new Set<string>();
  const reviews=rows.map(row=>{
    const r=displayReview(row);
    if(r.verified && row.order){
      if(seen.has(row.order.id)) r.verified=false;
      seen.add(row.order.id);
    }
    return r;
  });
  const verified=reviews.filter(r=>r.verified);
  const average=verified.length?Number((verified.reduce((s,r)=>s+r.rating,0)/verified.length).toFixed(1)):null;
  const results=orders.flatMap(o=>{
    if(!o.paymentConfirmedAt || !o.promisedLead || o.shippingMethod==='PICKUP') return [];
    const result=withinLead(o.paymentConfirmedAt,o.markedShippedAt??new Date(),o.promisedLead);
    return result===null || (!o.markedShippedAt && result)?[]:[result];
  });
  const timing=results.length>=5?{count:results.length,percent:Math.round(results.filter(Boolean).length*100/results.length)}:null;
  return {reviews,average,rated:verified.length,completed:orders.some(o=>o.status==='DELIVERED'),timing};
}
