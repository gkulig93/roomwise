import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker,{prepare} from './worker.mjs';
const contact={name:'Test',email:'person@example.com'};
const quote={id:crypto.randomUUID(),kind:'quote',contact,notes:'test',
  rental:{tier:1,delivery:'2099-04-01',pickup:'2099-04-23',origin:'17401',destination:'17402',days:8,standard:32,books:8,moreStandard:3,moreBooks:2,rooms:[{name:'Office',color:'Navy'}]},
  cleaning:[{type:'in',size:0,date:'2099-04-12',zip:'17402',extras:[0,1]}]};
const realtor={kind:'realtor',id:crypto.randomUUID(),contact,notes:'details',brokerage:'Agency',topics:[0,4]};
test('server recomputes bundled pricing and reports room assignments',()=>{
 const {details}=prepare({...quote,price:1});
 assert.match(details,/Office · Navy/);
 assert.match(details,/Estimated total · \$661.50/);
 assert.match(details,/8 extra days · \$40.50/);
});
test('cleaning only and custom prices',()=>{
 const details=prepare({...quote,rental:null,cleaning:[{...quote.cleaning[0],size:6,extras:[3]}]}).details;
 assert.match(details,/Garage sweep · \$25.00/);
 assert.match(details,/Estimated subtotal · \$25.00/);
 assert.doesNotMatch(details,/tote/i);
});
test('garage and basement sweeps each add $25 per home',()=>{
 const cleaning=['in','out'].map(type=>({...quote.cleaning[0],type,extras:[3,4]}));
 const {details}=prepare({...quote,rental:null,cleaning});
 assert.equal(details.match(/Garage sweep · \$25\.00/g).length,2);
 assert.equal(details.match(/Basement sweep · \$25\.00/g).length,2);
 assert.match(details,/Estimated total · \$798\.00/);
});
test('invalid requests are rejected',()=>{
 for(const edit of [{website:'spam'},{contact:{...contact,email:'a@b.com\nb@a.com'}},{rental:{...quote.rental,books:70}},{rental:null,cleaning:[]},{rental:{...quote.rental,days:0}}])assert.throws(()=>prepare({...quote,...edit}));
});
test('both forms deliver only to the business with customer reply-to',async()=>{
 const mail=[];
 const env={EMAIL:{send:async m=>{mail.push(m);return {messageId:'example'}}},FORM_LIMIT:{limit:async()=>({success:true})}};
 const send=(body,opts={})=>worker.fetch(new Request('https://roomwisellc.com/api/inquiries',{method:'POST',headers:{Origin:'https://roomwisellc.com','Content-Type':'application/json','CF-Connecting-IP':'127.0.0.1'},body:JSON.stringify(body)}),{...env,...opts});
 assert.equal((await send(quote,{EMAIL:null})).status,503);
 assert.equal((await send(quote,{EMAIL:{send:async()=>({})}})).status,502);
 assert.equal((await send(quote,{FORM_LIMIT:{limit:async()=>({success:false})}})).status,429);
 assert.equal((await send({...quote,contact:{...contact,email:'a@b.com,b@c.net'}})).status,400);
 for(const form of [quote,realtor])assert.deepEqual(await (await send({...form,to:'elsewhere@example.com'})).json(),{received:true});
 assert.equal(mail.length,2);
 for(const m of mail){
   assert.equal(m.to,'hello@roomwisellc.com');
   assert.equal(m.replyTo,contact.email);
   assert.equal(m.from,'requests@forms.roomwisellc.com');
 }
 assert.match(mail[0].text,/Estimated total · \$661.50/);
 assert.match(mail[1].text,/Agency[\s\S]*Refer a client/);
});
