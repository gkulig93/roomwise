import {sizes, rooms, rates, services, toteFees, extras} from '../public/home/pricing.mjs';

const topics=['Refer a client','Arrange a closing gift','Request marketing materials','Schedule services for an upcoming closing','Discuss an ongoing partnership'];
function check(ok){ if(!ok) throw Error('Invalid request') }
function field(s,max=120,optional=false){
  check(typeof s==='string' && s.length<=max && (optional||s.trim()) && !/[\x00-\x1f\x7f]/.test(s));
  return s.trim();
}
function count(n,max=10000){check(Number.isInteger(n)&&n>=0&&n<=max);return n}
function date(s){
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date());
  check(/^\d{4}-\d\d-\d\d$/.test(field(s)) && s>=today && new Date(s).toISOString().startsWith(s));
  return s;
}
function zip(s){check(/^\d{5}$/.test(field(s)));return s}
function list(a,max){check(Array.isArray(a)&&a.length<=max);return a}
function choices(a,options){
  check(new Set(list(a,options.length)).size===a.length);
  return a.map(i=>count(i,options.length-1));
}
export function prepare(data){
  const {kind,id,contact,rental,cleaning,notes}=data;
  check(!data.website && ['quote','realtor'].includes(kind) && /^[a-f0-9-]{36}$/.test(field(id)));
  const email=field(contact.email,254);
  check(/^[a-zA-Z0-9._%+'-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(email));
  const lines=['Name · '+field(contact.name),'Email · '+email];
  if(contact.phone) lines.push('Phone · '+field(contact.phone,50));
  check(typeof notes==='string' && notes.length<=3000);
  let total=0, custom=false, priced=false;
  function charge(name,cents){
    if(cents===null){custom=true;lines.push(name+' · Custom quote');return}
    priced=true;
    total+=cents;
    lines.push(name+' · $'+(cents/100).toFixed(2));
  }
  if(kind==='realtor'){
    if(data.brokerage) lines.push('Brokerage · '+field(data.brokerage,200));
    for(const i of choices(data.topics,topics)) lines.push('• '+topics[i]);
  }else{
    check(list(cleaning,2).length||rental);
    if(rental){
      const r=rental, pkg=sizes[count(r.tier,sizes.length-1)];
      check(count(r.books)+count(r.standard)===pkg.totes);
      const n=pkg.totes+count(r.moreStandard)+count(r.moreBooks);
      const duration=(Date.parse(date(r.pickup))-Date.parse(date(r.delivery)))/86400000;
      check(duration>0 && count(r.days)===Math.max(0,duration-14));
      const fees=toteFees(r.moreStandard,r.moreBooks,n,r.days);
      lines.push('','Tote rental', 'Delivery · '+r.delivery+' · '+zip(r.origin),'Pickup · '+r.pickup+' · '+zip(r.destination));
      charge(pkg.name+' · '+pkg.totes+' totes',pkg.rate*100);
      lines.push('Package bases · '+r.standard+' standard · '+r.books+' book');
      if(fees.added) charge('Additional totes · '+r.moreStandard+' standard · '+r.moreBooks+' book',fees.added);
      lines.push(n+' totes total · '+(r.standard+r.moreStandard)+' standard · '+(r.books+r.moreBooks)+' book');
      if(r.days) charge(r.days+' extra days',fees.extension);
      if(list(r.rooms,100).length) lines.push('','Requested lid colors');
      for(const room of r.rooms){
        check(rooms.some(([color])=>color===room.color));
        lines.push(field(room.name,60)+' · '+room.color);
      }
    }
    check(new Set(cleaning.map(c=>c.type)).size===cleaning.length);
    for(const c of cleaning){
      check(['in','out'].includes(c.type));
      const [size,rate]=rates[count(c.size,rates.length-1)];
      lines.push('', 'Move-'+c.type+' cleaning · '+date(c.date)+' · '+zip(c.zip));
      charge(size+' sq ft',rate===null?null:rate*100);
      for(const [name,price] of extras(choices(c.extras,services))) charge(name,price===null?null:price*100);
    }
    lines.push('',priced?(custom?'Estimated subtotal':'Estimated total')+' · $'+(total/100).toFixed(2):'Custom quote required',
      'Before applicable taxes and mileage. Dates and pricing pending approval.');
  }
  if(notes.trim()) lines.push('','Additional details',notes.trim());
  return {id,kind,email,details:lines.join('\n')};
}
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export default {
  async fetch(req,env){
    const url=new URL(req.url);
    if(url.pathname!=='/api/inquiries') return env.ASSETS.fetch(req);
    if(req.method!=='POST'||req.headers.get('Origin')!==url.origin||req.headers.get('Content-Type')!=='application/json') return json({},403);
    if(!env.EMAIL) return json({},503);
    if(!req.body || Number(req.headers.get('Content-Length'))>32768) return json({},413);
    const ip=req.headers.get('CF-Connecting-IP');
    if(!ip || !(await env.FORM_LIMIT.limit({key:'ip:'+ip})).success) return json({},429);
    let msg;
    try{
      let size=0;
      const chunks=[];
      for await(const chunk of req.body){
        size+=chunk.length;
        if(size>32768) return json({},413);
        chunks.push(chunk);
      }
      msg=prepare(JSON.parse(await new Blob(chunks).text()));
    }catch{return json({},400)}
    if(!(await env.FORM_LIMIT.limit({key:'to:'+msg.email.toLowerCase()})).success) return json({},429);
    const ref=msg.id.slice(0,8).toUpperCase();
    const title=msg.kind==='quote'?'Rental or cleaning request':'Realtor inquiry';
    try{
      const result=await env.EMAIL.send({
        from:'requests@forms.roomwisellc.com',
        to:'hello@roomwisellc.com',
        replyTo:msg.email,
        subject:title+' · '+ref,
        text:'New roomwise. website submission · '+ref+'\n\n'+msg.details
      });
      if(result?.messageId) return json({received:true});
    }catch(err){
      console.error('Website email failed',ref,err.code || 'send_failed');
    }
    return json({},502);
  }
};
