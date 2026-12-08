'use strict';
if (!window.L) {document.getElementById('loading').textContent='Leafletを読み込めません。インターネット接続を確認して再読み込みしてください。'; throw new Error('Leaflet unavailable');}
document.getElementById('loading').remove();
const $=id=>document.getElementById(id), bounds=L.latLngBounds(window.V69_BOUNDS), data=window.KINOSHITA_DATA;
const rotationAvailable=typeof L.Map.prototype.setBearing==='function';
const map=L.map('map',{maxZoom:19,minZoom:3,zoomSnap:0.25,rotate:rotationAvailable,bearing:0,pitch:0,rotateControl:false,boxZoom:false,shiftKeyRotate:false,touchRotate:rotationAvailable,touchPitch:false,pitchDrag:false,compassBearing:false}).fitBounds(bounds,{paddingTopLeft:[12,174],paddingBottomRight:[12,20]});
const gsi=L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png',{maxNativeZoom:18,maxZoom:19,attribution:'<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル（淡色地図）</a>'}).addTo(map);
const photo=L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg',{maxNativeZoom:18,maxZoom:19,attribution:'<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル（全国最新写真）</a>'});
// 木ノ下駅周辺マップは data/v69.png を z13-18 の256pxタイルに切り分けて表示(地理院タイルと同じ描画方式。ズレ・スマホでの巨大画像対策)
const image=L.tileLayer('data/tiles/{z}/{x}/{y}.png?v=20261208',{tileSize:256,bounds:bounds,noWrap:true,minNativeZoom:13,maxNativeZoom:18,maxZoom:19,zIndex:5,updateWhenZooming:false,keepBuffer:4,attribution:'木ノ下駅周辺マップ'}).addTo(map);
const markers=new Map(), listButtons=new Map(); let selected=null;
const circ=n=>String.fromCodePoint(0x245f+n);
function safeLink(parent,label,url){if(!url)return;try{const u=new URL(url);if(!['https:','http:'].includes(u.protocol))return;const a=document.createElement('a');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=label+' ↗';parent.append(a);}catch{}}
function popup(p){const div=document.createElement('div');div.className='popup';const h=document.createElement('h3');h.textContent=circ(p['順番'])+' '+p['参加事業者名'];div.append(h);for(const [key,cls] of [['種別','type'],['紹介文',''],['12/30に営業','']]){const value=p[key];if(key==='12/30に営業'&&(value==null||String(value).trim()===''||String(value).trim()==='記載なし'))continue;const el=document.createElement('p');el.className=cls;const label=key==='紹介文'?'コメント':key==='12/30に営業'?'12/30も営業':key;const displayValue=key==='12/30に営業'&&String(value).trim()==='★'?'〇':value;el.textContent=label+'：'+(displayValue??'記載なし');div.append(el);}safeLink(div,'Webサイト',p['Webサイト']);safeLink(div,'Googleマップ',p.GoogleMap);return div;}
function choose(n){const m=markers.get(n);if(!m)return;if(selected!==null)listButtons.get(selected)?.classList.remove('selected');selected=n;listButtons.get(n)?.classList.add('selected');m.openPopup();}
function markerIcon(n){const visible=!map.hasLayer(image);return L.divIcon({className:'point-hit'+(visible?' visible':''),html:visible?circ(n):'',iconSize:[26,26],iconAnchor:[13,13]});}
for(const f of [...data.features].sort((a,b)=>a.properties['順番']-b.properties['順番'])){const p=f.properties,n=Number(p['順番']),[lon,lat]=f.geometry.coordinates;const m=L.marker([lat,lon],{icon:markerIcon(n),title:circ(n)+' '+p['参加事業者名'],alt:circ(n)+' '+p['参加事業者名'],keyboard:true,riseOnHover:true}).addTo(map);m.bindPopup(()=>popup(p),{maxWidth:320,minWidth:190});m.on('click',()=>choose(n));markers.set(n,m);const b=document.createElement('button');b.className='facility';const num=document.createElement('span');num.className='n';num.textContent=circ(n);const name=document.createElement('span');name.textContent=p['参加事業者名'];b.append(num,name);b.addEventListener('click',()=>{setList(false);choose(n);});$('list').append(b);listButtons.set(n,b);}
function fitMap(){map.fitBounds(bounds,{paddingTopLeft:[12,174],paddingBottomRight:[12,20],animate:false});}
function selectMap(mode){
 if(mode==='photo'){
  if(map.hasLayer(image))map.removeLayer(image);
  if(map.hasLayer(gsi))map.removeLayer(gsi);
  if(!map.hasLayer(photo))photo.addTo(map);
 }else{
  if(map.hasLayer(photo))map.removeLayer(photo);
  if(!map.hasLayer(gsi))gsi.addTo(map);
  if(mode==='v69'){
   if(!map.hasLayer(image))image.addTo(map);
   image.bringToBack();
   if(rotationAvailable)map.setBearing(0);
   fitMap();
  }else if(map.hasLayer(image))map.removeLayer(image);
 }
 for(const [n,m] of markers)m.setIcon(markerIcon(n));
}
for(const mode of ['v69','gsi','photo'])$(mode).addEventListener('change',()=>{if($(mode).checked)selectMap(mode);});
// Shift+左ドラッグ、または右ドラッグで連続回転。通常の左ドラッグは移動。
if(rotationAvailable){
 const el=map.getContainer();let drag=null;
 function showBearing(){$('north-arrow').style.transform=`rotate(${map.getBearing()}deg)`;}
 map.on('rotate',showBearing);showBearing();$('north').onclick=()=>map.setBearing(0);
 el.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse'||!(e.button===2||(e.button===0&&e.shiftKey))||e.target.closest('.leaflet-control,.leaflet-popup'))return;
  e.preventDefault();e.stopImmediatePropagation();drag={id:e.pointerId,x:e.clientX,bearing:map.getBearing()};el.setPointerCapture(e.pointerId);map.dragging.disable();el.style.cursor='grabbing';
 },true);
 el.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;e.preventDefault();e.stopImmediatePropagation();map.setBearing(drag.bearing+(e.clientX-drag.x)*0.5);},true);
 function end(e){if(!drag||e.pointerId!==drag.id)return;drag=null;map.dragging.enable();el.style.cursor='';}
 el.addEventListener('pointerup',end,true);el.addEventListener('pointercancel',end,true);el.addEventListener('lostpointercapture',end,true);
 el.addEventListener('contextmenu',e=>e.preventDefault());
}else{$('north').disabled=true;$('north').title='回転ライブラリを読み込めませんでした';}
function setList(open){$('facilities').hidden=!open;$('list-open').setAttribute('aria-expanded',String(open));if(open)$('list-close').focus();}
$('list-open').onclick=()=>setList(true);$('list-close').onclick=()=>{setList(false);$('list-open').focus();};
// 印刷版に描かれた施設一覧もクリック可能。V69画像内の座標をWeb Mercator上で計算する。
const nw=L.CRS.EPSG3857.project(bounds.getNorthWest()),se=L.CRS.EPSG3857.project(bounds.getSouthEast());
function listHit(ll){if(!map.hasLayer(image))return null;const p=L.CRS.EPSG3857.project(ll),x=(p.x-nw.x)/(se.x-nw.x)*650,y=(p.y-nw.y)/(se.y-nw.y)*869;const col=x>=26&&x<=165?0:x>=166&&x<=358?1:-1;const row=Math.floor((y-759.5)/11.2);return col>=0&&row>=0&&row<9?col*9+row+1:null;}
map.on('click',e=>{const n=listHit(e.latlng);if(n)choose(n);});map.on('mousemove',e=>{if(map.getContainer().style.cursor!=='grabbing')map.getContainer().style.cursor=listHit(e.latlng)?'pointer':'';});
// GPSは起動時から監視。位置を端末外に送信・保存しない。
map.createPane('gpsPane',map.getPane('markerPane'));map.getPane('gpsPane').style.zIndex=620;map.getPane('gpsPane').style.pointerEvents='none';
const trail=L.polyline([],{pane:'overlayPane',color:'#1976d2',weight:3,dashArray:'2 8',lineCap:'round',interactive:false}).addTo(map);let gps=null,last=null,watch=null,pendingCenter=false;
function center(){if(last){map.setView(last,Math.max(map.getZoom(),17));pendingCenter=false;}else{pendingCenter=true;showStatus('現在位置を取得しています…');startWatch();}}
function update(pos){const c=pos.coords,ll=L.latLng(c.latitude,c.longitude);if(!Number.isFinite(c.latitude)||!Number.isFinite(c.longitude))return;if(!gps){gps=L.marker(ll,{pane:'gpsPane',interactive:false,keyboard:false,icon:L.divIcon({className:'gps-walker',html:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><circle cx="16" cy="16" r="14.5" fill="white" stroke="#1976d2" stroke-width="1.5"/><circle cx="18" cy="7.5" r="2.6" fill="#1976d2"/><path d="M17 12 L14 19 L20 22 L23 27 M14 19 L9 26 M17 12 L12 14 L9 18 M17 12 L21 17 L25 17" fill="none" stroke="#1976d2" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',iconSize:[32,32],iconAnchor:[16,16]})}).addTo(map);}else{gps.setLatLng(ll);}last=ll;const pts=trail.getLatLngs();if(!pts.length||pts[pts.length-1].distanceTo(ll)>=3)trail.addLatLng(ll);$('status').hidden=true;if(pendingCenter)center();}
function error(e){const msg={1:'位置情報の利用が許可されていません。ブラウザーの設定を確認してください。',2:'現在位置を取得できません。端末の位置情報設定を確認してください。',3:'位置情報の取得に時間がかかっています。'};showStatus(msg[e.code]||'位置情報を取得できません。');if(e.code===1&&watch!==null){navigator.geolocation.clearWatch(watch);watch=null;pendingCenter=false;}}
function startWatch(){if(!window.isSecureContext||!navigator.geolocation){showStatus('位置情報には localhost または HTTPS と対応ブラウザーが必要です。');return;}if(watch===null)watch=navigator.geolocation.watchPosition(update,error,{enableHighAccuracy:true,maximumAge:0,timeout:20000});}
let statusTimer;function showStatus(msg){$('status').textContent=msg;$('status').hidden=false;clearTimeout(statusTimer);statusTimer=setTimeout(()=>$('status').hidden=true,6500);}
$('locate').onclick=center;startWatch();
