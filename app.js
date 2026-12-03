(function(){
'use strict';
var COLORS=['#e63946','#ff8c00','#f4c20d','#2bb673','#2d7dd2','#8e44ad','#ff5d8f','#00a8a8'];
var $=function(i){return document.getElementById(i)};
var map=L.map('map',{zoomControl:true}).setView(window.MAP_CENTER||[31.77,35.21],11);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
var R=window.ROUTE||{};
if(R.points&&R.points.length){var line=L.polyline(R.points,{color:'#ff5d8f',weight:6,opacity:.85}).addTo(map);map.fitBounds(line.getBounds(),{padding:[20,20]});}
(R.stops||[]).forEach(function(s){L.marker([s.lat,s.lng]).addTo(map).bindPopup(s.name||'')});
var color=COLORS[4];
var cb=$('colors');
COLORS.forEach(function(c,i){var b=document.createElement('button');b.type='button';b.style.background=c;b.setAttribute('role','radio');b.setAttribute('aria-checked',i===4);b.setAttribute('aria-label','צבע '+(i+1));
 b.onclick=function(){color=c;[].forEach.call(cb.children,function(x){x.setAttribute('aria-checked',x===b)})};cb.appendChild(b)});
var saved={};try{saved=JSON.parse(sessionStorage.getItem('cv')||'{}')}catch(e){}
if(saved.name)$('name').value=saved.name;
var markers={};
function icon(c,mine){return L.divIcon({className:'',iconSize:[0,0],html:'<div class="car'+(mine?' me':'')+(c.stuck?' stuck':'')+'"><div class="fig">'+CAR.replace('#fff',esc(c.color||'#2d7dd2'))+'</div><div class="nm" style="background:'+esc(c.color||'#2d7dd2')+'">'+esc(c.name||'')+'</div></div>'})}
function esc(s){return String(s).replace(/[&<>"']/g,function(m){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]})}
var cars={},myId=null;
var CAR='<svg viewBox="0 0 64 36" width="44" height="25"><path d="M6 24l4-9c1-2 3-3 5-3h8l6-7h14c2 0 4 1 5 3l4 7h6c2 0 4 2 4 4v5H2v-4c0-2 1-4 4-4z" fill="#fff" stroke="#2b2350" stroke-width="2.5" stroke-linejoin="round"/><circle cx="17" cy="30" r="5" fill="#2b2350"/><circle cx="48" cy="30" r="5" fill="#2b2350"/><path d="M32 9v7M27 11l5 5 5-5" stroke="#ffb703" stroke-width="2.5" fill="none"/></svg>';
function render(){
 var ids=Object.keys(cars);var now=Date.now();var n=0;
 ids.forEach(function(id){var c=cars[id];
  if(!c||typeof c.lat!=='number'||typeof c.lng!=='number'||now-(c.t||0)>120000){if(markers[id]){map.removeLayer(markers[id]);delete markers[id]}return}
  n++;var m=markers[id];var ll=[c.lat,c.lng];
  if(m){m.setLatLng(ll);m.setIcon(icon(c,id===myId))}else{markers[id]=L.marker(ll,{icon:icon(c,id===myId),interactive:false,zIndexOffset:id===myId?1000:0}).addTo(map)}});
 Object.keys(markers).forEach(function(id){if(!cars[id]){map.removeLayer(markers[id]);delete markers[id]}});
 $('count').textContent=n+(n===1?' רכב':' רכבים');
}
setInterval(render,10000);
function fit(){var pts=Object.keys(markers).map(function(k){return markers[k].getLatLng()});if(R.points&&R.points.length)pts=pts.concat(R.points.map(function(p){return L.latLng(p[0],p[1])}));if(pts.length)map.fitBounds(L.latLngBounds(pts),{padding:[40,40],maxZoom:16})}
$('fit').onclick=fit;
// backend: Firebase Realtime DB, or demo
var db=null,ref=null;
var approved=false,canTalk=false,authed=false,uid=null;
if(window.FIREBASE_CONFIG&&window.firebase){firebase.initializeApp(window.FIREBASE_CONFIG);db=firebase.database();ref=db.ref('cars');
 ref.on('value',function(s){cars=s.val()||{};render()});
 firebase.auth().onAuthStateChanged(function(u){if(!u){firebase.auth().signInAnonymously().catch(function(){});return}
  uid=u.uid;authed=true;myId=uid;
  db.ref('approved/'+uid).on('value',function(s){approved=s.val()===true;stat()});
  db.ref('talk/'+uid).on('value',function(s){canTalk=s.val()===true;$('pttBox').hidden=!canTalk;if(unlocked){$('play').hidden=!canTalk;$('pause').hidden=!canTalk}stat()})});
 $('pttBox').hidden=true;}
else{$('demo').hidden=false;demo();}
function demo(){
 var base=window.MAP_CENTER||[31.77,35.21];var names=['דוד','שרה','יוסי','רחל'];
 names.forEach(function(n,i){cars['d'+i]={name:n,color:COLORS[i],lat:base[0]+i*.004,lng:base[1]+i*.004,t:Date.now()}});
 setInterval(function(){Object.keys(cars).forEach(function(k){if(k[0]!=='d')return;cars[k].lat+=.0004;cars[k].lng+=.0003;cars[k].t=Date.now()});render()},2000);render();
}
// sharing
var watch=null,wl=null,me={stuck:false};
function stat(){if(!watch&&watch!==0&&!me.name)return;if(db&&!approved)$('status').textContent='⏳ נרשמת. ממתין לאישור של יחזקאל, המיקום יופיע אחרי האישור';else if(me.lat)$('status').textContent='✅ משתף מיקום כ"'+me.name+'"'}
function put(){if(!myId)return;if(db&&!approved)return;me.t=Date.now();if(ref){ref.child(myId).set(me);ref.child(myId).onDisconnect().remove()}else{cars[myId]=Object.assign({},me);render()}}
function startWatch(){
 $('help').hidden=true;$('retry').hidden=true;if(watch!==null){navigator.geolocation.clearWatch(watch);watch=null}
 watch=navigator.geolocation.watchPosition(function(p){me.lat=p.coords.latitude;me.lng=p.coords.longitude;put();$('help').hidden=true;$('retry').hidden=true;
   stat();if(!db)$('status').textContent='✅ משתף מיקום כ"'+me.name+'"';if(!window.__fitted){window.__fitted=true;map.setView([me.lat,me.lng],15)}},
  function(e){$('status').textContent=e.code===1?'❌ אין הרשאת מיקום':'❌ לא מצליח לאתר מיקום';$('help').hidden=false;$('retry').hidden=false;
   if(e.code!==1)$('help').textContent='ודאו ש-GPS דלוק ושאתם בשטח פתוח, ואז לחצו "נסה שוב". אפשר גם לחזור לעמוד הראשי.'},
  {enableHighAccuracy:true,maximumAge:3000,timeout:20000});
}
$('retry').onclick=startWatch;
$('join').onclick=function(){
 var name=$('name').value.trim();if(!name){$('name').focus();$('name').style.borderColor='#e63946';return}
 if(!navigator.geolocation){alert('הדפדפן לא תומך במיקום');return}
 try{sessionStorage.setItem('cv',JSON.stringify({name:name}))}catch(e){}
 if(db){if(!authed){alert('מתחבר... נסו שוב בעוד רגע');return}myId=uid}else myId=saved.id||('c'+Math.random().toString(36).slice(2,9));
 me={name:name,color:color,stuck:false};
 if(db)db.ref('pending/'+uid).set({name:name,color:color,t:firebase.database.ServerValue.TIMESTAMP});
 $('joinBox').hidden=true;$('liveBox').hidden=false;$('status').textContent='מחפש מיקום... אשרו גישה למיקום בחלון שנפתח';
 startWatch();
 if(navigator.wakeLock){navigator.wakeLock.request('screen').then(function(l){wl=l}).catch(function(){})}
};
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'&&watch!==null&&navigator.wakeLock)navigator.wakeLock.request('screen').then(function(l){wl=l}).catch(function(){})});
$('home').onclick=function(){$('stop').onclick()};
var stuckConfirm=false;
$('stuck').onclick=function(){var b=$('stuck');
 if(!me.stuck&&!stuckConfirm){stuckConfirm=true;b.textContent='לחצו שוב לאישור: אני תקוע';setTimeout(function(){stuckConfirm=false;if(!me.stuck)b.textContent='🆘 אני תקוע / צריך עזרה'},4000);return}
 stuckConfirm=false;me.stuck=!me.stuck;b.textContent=me.stuck?'✅ הכול בסדר, ביטול הקריאה':'🆘 אני תקוע / צריך עזרה';put()};
$('stop').onclick=function(){if(watch!==null)navigator.geolocation.clearWatch(watch);watch=null;if(wl){try{wl.release()}catch(e){}}
 if(ref&&myId)ref.child(myId).remove();else if(myId){delete cars[myId];render()}
 if(db){myId=uid;}else myId=null;me={stuck:false};$('liveBox').hidden=true;$('joinBox').hidden=false;$('stuck').textContent='🆘 אני תקוע / צריך עזרה'};

// ---- stage 2: shared play + push-to-talk (recorded) ----
var offset=0,audio=new Audio(),songs=window.SONGS||[],playState=null,unlocked=false,lastClip=0;
audio.preload='auto';
function now(){return Date.now()+offset}
if(db){db.ref('.info/serverTimeOffset').on('value',function(s){offset=s.val()||0})}
function songAt(){ // returns {idx,pos} from shared state
 if(!playState||!playState.on||!songs.length)return null;
 var el=(now()-playState.start)/1000;if(el<0)return{idx:playState.idx,pos:0,wait:-el};
 return{idx:playState.idx,pos:el}}
function sync(){
 var s=songAt();var st=$('musicStatus');
 if(!songs.length){$('musicBox').hidden=true;return}
 if(!s){audio.pause();st.textContent='🎵 מוזיקה משותפת: כבויה';return}
 if(!unlocked){st.textContent='🎵 מנגן אצל כולם. לחצו "אני מוכן לשמוע"';return}
 var sg=songs[s.idx%songs.length];
 if(audio.getAttribute('data-src')!==sg.src){audio.src=sg.src;audio.setAttribute('data-src',sg.src)}
 st.textContent='🎵 '+sg.title;
 if(s.wait){audio.pause();return}
 if(audio.paused)audio.play().catch(function(){});
 if(audio.duration&&s.pos>audio.duration){playState.idx++;playState.start=now();return}
 if(Math.abs(audio.currentTime-s.pos)>0.4)audio.currentTime=s.pos; // re-correct drift
}
setInterval(sync,2000);
$('enableAudio').onclick=function(){unlocked=true;audio.play().catch(function(){});audio.pause();$('enableAudio').hidden=true;$('play').hidden=!(canTalk||!db);$('pause').hidden=!(canTalk||!db);sync()};
function setPlay(on){var st={on:on,idx:(playState&&playState.idx)||0,start:now()+3000};playState=st;if(db)db.ref('play').set(st);sync()}
$('play').onclick=function(){setPlay(true)};$('pause').onclick=function(){setPlay(false)};
if(db){db.ref('play').on('value',function(s){playState=s.val();sync()})}
// push-to-talk: record while held, broadcast short clip (max 8s)
var rec=null,chunks=[],stream=null,t0=0,btn=$('ptt');
function startRec(e){e.preventDefault();if(rec)return;
 navigator.mediaDevices.getUserMedia({audio:true}).then(function(s){stream=s;chunks=[];rec=new MediaRecorder(s,{audioBitsPerSecond:16000});
  rec.ondataavailable=function(ev){chunks.push(ev.data)};rec.onstop=send;rec.start();t0=Date.now();btn.classList.add('rec');btn.textContent='🔴 מקליט... שחרר לשליחה';
  setTimeout(function(){if(rec&&rec.state==='recording')rec.stop()},8000)}).catch(function(){var p=$('pttStatus');p.hidden=false;p.textContent='❌ אין הרשאת מיקרופון'})}
function stopRec(e){e.preventDefault();if(rec&&rec.state==='recording')rec.stop()}
function send(){btn.classList.remove('rec');btn.textContent='🎙 לחץ והחזק כדי לדבר לכולם';if(stream)stream.getTracks().forEach(function(t){t.stop()});
 var r=rec;rec=null;if(Date.now()-t0<400)return;var b=new Blob(chunks,{type:r.mimeType||'audio/webm'});
 var fr=new FileReader();fr.onload=function(){var clip={cid:myId,from:(me&&me.name)||'',data:fr.result,t:now(),id:Math.random().toString(36).slice(2)};
  myClipId=clip.id;if(db)db.ref("ptt").set(clip);else playClip(clip)};fr.readAsDataURL(b)}
function playClip(c){if(!unlocked&&!$('enableAudio').hidden){$('pttStatus').hidden=false;$('pttStatus').textContent='לחצו "אני מוכן לשמוע" כדי לשמוע הודעות';return}
 var p=$('pttStatus');p.hidden=false;p.textContent='🎙 '+(c.from||'משתתף')+' מדבר';var a=new Audio(c.data);var was=!audio.paused;if(was)audio.volume=.25;
 a.onended=function(){audio.volume=1;p.hidden=true};a.play().catch(function(){p.hidden=true;audio.volume=1})}
btn.addEventListener('pointerdown',startRec);btn.addEventListener('pointerup',stopRec);btn.addEventListener('pointercancel',stopRec);btn.addEventListener('contextmenu',function(e){e.preventDefault()});
if(db){db.ref('ptt').on('value',function(s){var c=s.val();if(!c||c.t<=lastClip||now()-c.t>10000)return;lastClip=c.t;if(c.id&&myClipId===c.id)return;playClip(c)})}
var myClipId=null;
})();
