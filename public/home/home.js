import {sizes,rooms,rates,services,toteFees,extras} from './pricing.mjs';

const byId = id => document.getElementById(id);
function packingCost(count){
  const boxes = Math.floor(count/20)*3980 + count%20*239;
  const rolls = Math.ceil(count/25);
  const tape = rolls*599;
  return {boxes, rolls, tape, total: Math.round((boxes+tape)/100)};
}
function illustration(i,color,id = i) {
  const stack = [
    [[17,37,1.14]],
    [[26,53,1],[26,3,1]],
    [[0,69,.77],[79,69,.77],[39,27,.77]],
    [[0,69,.77],[79,69,.77],[0,29,.77],[79,29,.77]],
    [[10,76,.68],[81,76,.68],[10,40,.68],[81,40,.68],[46,4,.68]],
    [[10,76,.68],[81,76,.68],[10,40,.68],[81,40,.68],[10,4,.68],[81,4,.68]]
  ][i];
  return `<svg viewBox="0 0 180 130" aria-hidden="true">
    <defs><g id="tote${id}">
      <path fill="#262a2c" d="M6 16L92 24L123 14L117 62L87 73L13 65Z"/>
      <path fill="#424649" d="M6 16L92 24L87 73L13 65Z"/>
      <path d="M13 27L86 34L82 68L18 61Z" fill="#33373a"/>
      <path stroke="#55595b" stroke-width="2" d="M19 31L23 59M79 37L76 64"/>
      <path fill="#202224" d="M39 30l24 2-2 5-20-2zM96 32l21-8-2 6-18 7z"/>
      <path fill="#faf8ed" d="M36 43l29 3-1 11-27-3z"/>
      <path fill="currentColor" d="M2 13L35 1L127 10L126 19L92 31L3 22Z"/>
      <path d="M2 13L92 22L127 10L126 19L92 31L3 22Z" opacity=".13"/>
      <path d="M92 22L127 10L126 19L92 31Z" opacity=".13"/>
      <path d="M14 12L36 5L114 12L92 19Z" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/>
    </g></defs>
    <ellipse cx="90" cy="119" rx="78" ry="5" fill="#202224" opacity=".09"/>
    ${stack.map(([x,y,s],k)=>`<use color="${i===5 ? sizes[k].color : color}" href="#tote${id}" transform="translate(${x} ${y}) scale(${s})"/>`).join('')}
  </svg>`;
}
let selected;
function select(i){
  selected = sizes[i];
  byId('bedrooms').value = String(i);
  tier.value = String(i);
  resizeKey(i+2);
  configureBases();
  [...byId('packages').children].forEach((btn,j)=>btn.setAttribute('aria-pressed',i===j));
  compare();
}
function compare(){
  const index = sizes.indexOf(selected);
  const low = Math.max(1, Math.min(index, 4))*20;
  const basis = index === 0 ? ' (1-bedroom estimate)' : index === 5 ? ' (4+ bedroom estimate)' : '';
  const high = low+20;
  const plus = low===80 ? '+' : '';
  const min = packingCost(low), max = packingCost(high);
  const range = (a,b) => (a===b ? a : a+'–'+b) + plus;
  const dollars = cents => '$'+(cents/100).toFixed(2);
  const costs = key => range(dollars(min[key]),dollars(max[key]));
  byId('breakdown').textContent = `Medium boxes: ${costs('boxes')}. Packing tape: ${costs('tape')}.`;
  byId('prices').innerHTML = `<div>Boxes + tape<strong>$${min.total}–$${max.total}${plus}</strong><small>${low}–${high}${plus} medium boxes${basis}<br>${range(min.rolls,max.rolls)} rolls of tape</small></div>
    <div>Rent from roomwise.<strong>$${selected.rate}</strong><small>${selected.name} · ${selected.totes} totes<br>${selected.home}</small></div>`;
}
sizes.forEach(({name,home,color,totes,rate},i)=>{
  const button = document.createElement('button');
  button.innerHTML = illustration(i,color) + `<span><b>${name}</b><small class="home-example">${home}</small><small>${totes} totes</small><strong>$${rate}</strong></span>`;
  button.onclick = ()=>select(i);
  byId('packages').append(button);
});
byId('spec-art').innerHTML = illustration(0,'#ffcb18','spec');
byId('bedrooms').onchange = event => select(Number(event.target.value));

const assignments = byId('assignments');
function addRoom(){
  const row = document.createElement('div');
  row.className = 'assignment';
  row.innerHTML = `<label><span></span><input maxlength="60" autocomplete="off"></label>
    <label>Lid color<span class="lid-choice"><select><option value="">Choose color</option></select></span></label>
    <button type="button">×</button>`;
  const input = row.querySelector('input'), lid = row.querySelector('select');
  for(const [name] of rooms) lid.add(new Option(name,name));
  function update(){
    row.style.setProperty('--lid',rooms[lid.selectedIndex-1]?.[1] || 'transparent');
    lid.required = !!input.value.trim();
    input.setCustomValidity(lid.value && !input.value.trim() ? 'Enter a room name for this lid color.' : '');
  }
  input.oninput = lid.onchange = update;
  row.querySelector('button').onclick = ()=>{
    row.remove();
    numberRooms();
    byId('add-room').focus();
  };
  assignments.append(row);
  numberRooms();
  return input;
}
function numberRooms(){
  [...assignments.children].forEach((row,i)=>{
    row.querySelector('span').textContent = 'Room '+(i+1);
    row.querySelector('input').placeholder = 'e.g. '+(rooms[i]?.[2] || 'Garage');
    row.querySelector('select').setAttribute('aria-label','Lid color for room '+(i+1));
    row.querySelector('button').setAttribute('aria-label','Remove room '+(i+1));
  });
}
function resizeKey(count){
  for(const row of [...assignments.children].reverse()){
    if(assignments.childElementCount <= count) break;
    if(!row.querySelector('input').value.trim() && !row.querySelector('select').value) row.remove();
  }
  while(assignments.childElementCount < count) addRoom();
  numberRooms();
}
byId('add-room').onclick = ()=>addRoom().focus();
rooms.forEach(([color,hex,room],i)=>{
  const item = document.createElement('li');
  item.innerHTML = illustration(0,hex,'guide'+i) + `<b>${room}</b><small>${color} lids</small>`;
  byId('rooms').append(item);
});
byId('lineup').innerHTML = rooms.map(([,color],i)=>illustration(0,color,'hero'+i)).join('');
const tier = byId('tier'), extra = byId('extra'), clean = byId('clean');
sizes.forEach(({name,home,totes,rate},i)=>tier.add(new Option(`${name} · ${totes} totes · $${rate} (${home})`,i)));

tier.onchange = ()=>{if(tier.value) select(Number(tier.value)); syncCleaning()};

const bookSize = byId('book-size'), bookOut = byId('book-out');
for (const field of [bookSize,bookOut]) {
  field.add(new Option('Select home size',''));
  rates.forEach(([area,rate],i)=>field.add(new Option(`${area} sq ft · ${rate===null?'Custom quote':'$'+rate}`,i)));
}
rates.forEach(([area,rate])=>{
  const row = byId('rate-list').insertRow();
  row.innerHTML = `<th scope="row">${area} sq ft</th><td>${rate===null?'Custom quote':'$'+rate}</td>`;
});
const delivery=byId('delivery'), pickup=byId('pickup');
function dateString(date){
  return date.toISOString().slice(0,10);
}
function refreshMinimum(){
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date());
  for(const field of document.querySelectorAll('#request input[type=date]')) field.min=today;
  if(delivery.value) pickup.min=dateString(new Date(delivery.valueAsNumber+86400000));
}
const days = byId('days'), standard = byId('standard'), books = byId('books');
const moreStandard = byId('more-standard'), moreBooks = byId('more-books');
const quantities = [standard,books,moreStandard,moreBooks,days];
const dayMs = 86400000;
function configureBases(){
  standard.max = books.max = selected.totes;
  byId('base-guide').textContent = `Split your ${selected.totes} totes between the two sizes. Change either quantity and we’ll adjust the other. Book bases are shorter for heavier items.`;
  books.value = Math.min(selected.totes, Number(books.value) || 0);
  standard.value = selected.totes - books.value;
  updateTotes();
}
function toteCharges(){
  if(quantities.some(field=>!field.validity.valid || !Number.isSafeInteger(field.valueAsNumber))){
    return null;
  }
  const [regular,small,plusRegular,plusSmall,d] = quantities.map(field=>field.valueAsNumber);
  const total = regular + small + plusRegular + plusSmall;
  const {added,extension}=toteFees(plusRegular,plusSmall,total,d);
  const lines = [`${total} totes total · ${regular+plusRegular} standard · ${small+plusSmall} book`];
  if(added) lines.push(`Additional totes · ${plusRegular} standard + ${plusSmall} book · ${money(added)}`);
  if(d) lines.push(`${d} extra ${d===1?'day':'days'} · ${money(extension)}`);
  return {lines,added,extension};
}
function updateTotes(){
  const charges=toteCharges();
  byId('tote-summary').textContent=charges ? charges.lines.join('\n') : 'Enter whole numbers within the allowed range.';
  updateEstimate();
}
for(const [field,other] of [[standard,books],[books,standard]]){
  field.oninput=()=>{
    if(field.validity.valid) other.value=selected.totes-field.valueAsNumber;
    updateTotes();
  };
}
moreStandard.oninput=moreBooks.oninput=updateTotes;
function setPickup(){
  const end = new Date(delivery.valueAsNumber+(14+days.valueAsNumber)*dayMs);
  pickup.value = days.validity.valid && Number.isFinite(end.getTime()) ? dateString(end) : '';
  updateTotes();
}
delivery.onchange=()=>{refreshMinimum();setPickup()};
days.oninput=setPickup;
pickup.onchange=()=>{
  if(delivery.value && pickup.value) days.value=Math.max(0,(pickup.valueAsNumber-delivery.valueAsNumber)/dayMs-14);
  updateTotes();
};

for(const type of ['in','out']){
  const panel=document.createElement('div');
  panel.className='clean-extras';
  panel.innerHTML='<h3>Additional cleaning services</h3>';
  for(const [name,price] of services){
    const label=document.createElement('label');
    label.innerHTML=`<input type="checkbox" value="${name}"><span>${name}</span><b>${price===null?'Quote':'$'+price}</b>`;
    panel.append(label);
  }
  const note=document.createElement('small');
  note.setAttribute('aria-live','polite');
  panel.append(note);
  const [oven,fridge]=panel.querySelectorAll('input');
  panel.onchange=()=>{
    const bundle=oven.checked && fridge.checked;
    panel.classList.toggle('bundled',bundle);
    note.textContent=bundle?'Oven and refrigerator together · $120':'Choose both the oven and refrigerator for $120.';
  };
  panel.onchange();
  byId('move-'+type).append(panel);
}
function selectedExtras(type){
  return [...byId('move-'+type).querySelectorAll('.clean-extras input')].flatMap((box,i)=>box.checked?[i]:[]);
}
function cleaningExtras(type){
  return extras(selectedExtras(type));
}
const currency = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
function money(cents){return currency.format(cents/100)}
function updateEstimate(){
  const estimate=byId('estimate');
  const rows=[], pending=[], quoted=[];
  if(tier.value){
    const charges=toteCharges();
    rows.push(['Tote package',selected.rate*100]);
    if(!charges) pending.push('Check your tote quantities and extra days.');
    else {
      if(charges.added) rows.push(['Additional totes',charges.added]);
      if(charges.extension) rows.push(['Rental extension',charges.extension]);
    }
  }
  for(const [type,field] of [['in',bookSize],['out',bookOut]]){
    if(byId('move-'+type).disabled) continue;
    const label='Move-'+type;
    if(!field.value) pending.push(`Select a home size for move-${type} cleaning.`);
    else {
      const rate=rates[field.value][1];
      if(rate===null) quoted.push(label+' cleaning');
      else rows.push([label+' cleaning',rate*100]);
    }
    for(const [name,price] of cleaningExtras(type)){
      if(price===null) quoted.push(label+' · '+name);
      else rows.push([label+' · '+name,price*100]);
    }
  }
  const total=rows.reduce((sum,[,cost])=>sum+cost,0);
  const title=quoted.length || pending.length ? 'Estimated subtotal' : 'Estimated total';
  const amount=rows.length ? money(total) : quoted.length ? 'Custom quote' : '—';
  estimate.hidden=!tier.value && !extra.selectedIndex;
  estimate.innerHTML=rows.map(([label,cost])=>`<div><span>${label}</span><span>${money(cost)}</span></div>`).join('')
    + `<strong><span>${title}</span><span>${amount}</span></strong>`
    + pending.map(message=>`<small>${message}</small>`).join('')
    + (quoted.length ? `<small>Quoted separately — ${quoted.join(', ')}</small>` : '')
    + (rows.length ? `<small>Before any applicable taxes${tier.value?' and out-of-area mileage fees':''}. No payment is due today.</small>` : '');
}
for(const field of [bookSize,bookOut,...document.querySelectorAll('.clean-extras')]){
  field.addEventListener('change',updateEstimate);
}
select(1);
function syncCleaning(){
  clean.checked=extra.selectedIndex>0;
  const sections={'rental-dates':!!tier.value,'room-key':!!tier.value,'base-options':!!tier.value,'move-in':[1,3].includes(extra.selectedIndex),'move-out':[2,3].includes(extra.selectedIndex)};
  for(const [id,enabled] of Object.entries(sections)){
    const group=byId(id);
    group.hidden=group.disabled=!enabled;
  }
  updateEstimate();
  tier.setCustomValidity(!tier.value&&!clean.checked?'Choose a tote rental, cleaning, or both.':'');
}
clean.onchange = ()=>{
  extra.selectedIndex = clean.checked ? 1 : 0;
  syncCleaning();
};
extra.onchange = syncCleaning;
syncCleaning();
byId('realtor-contact').onsubmit = event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const lines = ['fullName','brokerage','email','phone'].map(key=>data.get(key).trim());
  const topics = data.getAll('help');
  if(topics.length) lines.push('\n'+topics.map(topic=>'• '+topic).join('\n'));
  if(data.get('details').trim()) lines.push('\n'+data.get('details').trim());
  byId('inquiry-text').textContent = lines.filter(Boolean).join('\n');
  review('realtor',{
    contact:{name:data.get('fullName'),email:data.get('email'),phone:data.get('phone')},
    brokerage:data.get('brokerage'),notes:data.get('details'),website:data.get('website'),
    topics:[...event.currentTarget.querySelectorAll('[name=help]')].flatMap((box,i)=>box.checked?[i]:[])
  });
};
byId('request').onsubmit = event=>{
  event.preventDefault();
  refreshMinimum();
  if(!event.currentTarget.reportValidity()) return;
  const date = input=>input.valueAsDate.toLocaleDateString('en-US',{dateStyle:'medium',timeZone:'UTC'});
  const lines=[];
  if(tier.value){
    lines.push(tier.selectedOptions[0].text,
      'Delivery · '+date(delivery)+' · '+byId('origin').value,
      'Pickup · '+date(pickup)+' · '+byId('destination').value);
    lines.push(`Package bases · ${standard.value} standard · ${books.value} book`,byId('tote-summary').textContent);
    const key = [...assignments.children].map(row=>{
      const color = row.querySelector('select').value;
      return color && row.querySelector('input').value.trim()+' · '+color;
    }).filter(Boolean);
    if(key.length) lines.push('', 'Requested lid colors', ...key);
  }
  for(const [type,field] of [['in',bookSize],['out',bookOut]]){
    if(!byId('move-'+type).disabled){
      lines.push('','Move-'+type+' cleaning · '+field.selectedOptions[0].text,
        date(byId(type+'-date'))+' · '+byId(type+'-zip').value, ...cleaningExtras(type).map(([name,price])=>name+' · '+(price===null?'Quote':'$'+price)));
    }
  }
  lines.push('',byId('contact-name').value,byId('contact-email').value);
  for(const id of ['contact-phone','notes']) if(byId(id).value.trim()) lines.push(byId(id).value.trim());
  byId('summary').textContent=lines.join('\n').trim();
  updateEstimate();
  byId('review-estimate').innerHTML=byId('estimate').innerHTML;
  const value=id=>byId(id).value.trim();
  review('quote',{
    contact:{name:value('contact-name'),email:value('contact-email'),phone:value('contact-phone')},
    notes:value('notes'),website:event.currentTarget.elements.website.value,
    rental:tier.value ? {
      tier:Number(tier.value),delivery:delivery.value,pickup:pickup.value,origin:value('origin'),destination:value('destination'),
      standard:+standard.value,books:+books.value,moreStandard:+moreStandard.value,moreBooks:+moreBooks.value,days:+days.value,
      rooms:[...assignments.children].map(row=>({name:row.querySelector('input').value.trim(),color:row.querySelector('select').value})).filter(r=>r.color)
    }:null,
    cleaning:[['in',bookSize],['out',bookOut]].filter(([type])=>!byId('move-'+type).disabled)
      .map(([type,field])=>({type,size:Number(field.value),date:value(type+'-date'),zip:value(type+'-zip'),extras:selectedExtras(type)}))
  });
};
const nav=byId('nav'), menu=byId('menu');
function toggleMenu(open){
  nav.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.textContent=open?'Close':'Menu';
}
menu.onclick=()=>toggleMenu(!nav.classList.contains('open'));
nav.onclick=()=>toggleMenu(false);
function navigate(){
  const links=[...nav.querySelectorAll('a')];
  const topic = document.getElementById(location.hash.slice(1))?.closest('.faq-group h3');
  const active=links.find(link=>link.hash===(topic ? '#faqs' : location.hash))||links[0];
  for(const link of links){
    const panel=byId(link.hash.slice(1));
    panel.hidden=link!==active;
    if(link===active) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  if(active.hash==='#rentals' && !tier.value) tier.value=sizes.indexOf(selected);
  if(active.hash==='#book'){refreshMinimum();syncCleaning()}
  toggleMenu(false);
  document.title='roomwise. | '+active.textContent;
  if(topic){
    topic.focus({preventScroll:true});
    topic.scrollIntoView();
  } else window.scrollTo(0,0);
}
window.addEventListener('hashchange',navigate);
navigate();

const submissions = new Map();
function review(kind,data){
  const dialog=byId(kind+'-review');
  const send=dialog.querySelector('.send'), edit=dialog.querySelector('.edit'), status=dialog.querySelector('.send-status');
  const body=JSON.stringify(data);
  const previous=submissions.get(kind);
  const entry=previous?.body===body ? previous : {id:crypto.randomUUID(),body};
  submissions.set(kind,entry);
  const label=kind==='quote'?'request':'inquiry';
  function display(){
    status.classList.remove('error');
    status.textContent=entry.message || 'We’ll send your '+label+' to hello@roomwisellc.com. Dates and services are subject to approval.';
    send.hidden=!!entry.message;
    edit.textContent=entry.message?'Close':'Edit '+label;
  }
  display();
  edit.onclick=()=>dialog.close();
  dialog.oncancel=event=>{if(send.disabled) event.preventDefault()};
  send.onclick=async()=>{
    if(entry.message||send.disabled) return;
    send.disabled=edit.disabled=true;
    status.classList.remove('error');
    status.textContent='Sending your '+label+'…';
    try{
      const response=await fetch('/api/inquiries',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...data,kind,id:entry.id}),signal:AbortSignal.timeout(35000)});
      if(response.status===400) throw Error('Please check your contact details, dates and quantities.');
      if(response.status===429) throw Error('Please wait a minute before trying again.');
      const reply=await response.json().catch(()=>null);
      if(!response.ok || !reply?.received) throw Error();
      entry.message='Thank you! We received your '+label+'. We’ll follow up personally. No dates are reserved. Reference '+entry.id.slice(0,8).toUpperCase()+'.';
      display();
    }catch(err){
      status.classList.add('error');
      status.textContent=(err.message?.startsWith('Please ')?err.message:'We couldn’t confirm delivery. Please try again or email hello@roomwisellc.com.')+' Your details are still here.';
    }finally{
      send.disabled=edit.disabled=false;
      status.scrollIntoView({block:'nearest'});
    }
  };
  dialog.showModal();
}
