export const sizes = [
  {name:'2 rooms', home:'Studio or small apartment', totes:20, rate:95, color:'#dc3832'},
  {name:'3 rooms', home:'1 bedroom', totes:40, rate:139, color:'#ed81b5'},
  {name:'4 rooms', home:'2-bedroom apartment', totes:50, rate:159, color:'#ffcb18'},
  {name:'5 rooms', home:'3-bedroom home', totes:60, rate:189, color:'#76804c'},
  {name:'6 rooms', home:'4-bedroom home', totes:80, rate:239, color:'#00a8be'},
  {name:'7+ rooms', home:'Large home', totes:100, rate:289, color:'#dc3832'}
];
export const rooms = [
  ['Yellow', '#ffcb18', 'Kitchen'],
  ['Red', '#dc3832', 'Living room'],
  ['Orchid Pink', '#ed81b5', 'Bedroom 1'],
  ['Blue Atoll', '#00a8be', 'Bedroom 2'],
  ['Navy', '#233960', 'Office'],
  ['Versatile Green', '#65aa59', 'Bathrooms'],
  ['Army Green', '#76804c', 'Dining room']
];
export const rates = [
  ['Up to 1,000', 349], ['1,001–1,500', 399],
  ['1,501–2,000', 449], ['2,001–2,500', 519],
  ['2,501–3,000', 579], ['3,001–3,500', 649],
  ['Over 3,500', null]
];
export const services = [
  ['Single oven interior', 75], ['Refrigerator interior', 60],
  ['Standalone freezer interior', 40], ['Garage sweep', null],
  ['Basement sweep', null]
];
export function toteFees(plusRegular,plusSmall,total,d){
  return {added:300*plusRegular + 200*plusSmall, extension:total*(Math.floor(d/7)*75 + (d%7)*15)};
}
export function extras(indices){
  const bundle=indices.includes(0) && indices.includes(1);
  const items=bundle ? [['Oven and refrigerator together',120]] : [];
  return items.concat(indices.filter(i=>!bundle || i>=2).map(i=>services[i]));
}
