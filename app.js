const db=supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
let S,cats,prods,me,cat=0,q='',oid=crypto.randomUUID(),cart={};
try{cart=JSON.parse(localStorage.cart||'{}')}catch(_){}
const $=i=>document.getElementById(i), v=i=>$(i).value.trim();
const e=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const som=n=>Number(n).toLocaleString('ru-RU')+' so‘m';
const when=d=>new Date(d).toLocaleString('ru-RU',{timeZone:'Asia/Tashkent',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
async function ok(p){const r=await p;if(r.error){alert(r.error.message);throw r.error}return r.data}
async function load(){
 const {data:{user}}=await db.auth.getUser();
 me=user&&await ok(db.from('profiles').select().eq('id',user.id).single());
 S=(await ok(db.from('settings').select().single())).data;
 cats=await ok(db.from('categories').select().order('id'));
 prods=await ok(db.from('products').select().order('id',{ascending:false}));
 $('h').innerHTML=`<b>${e(S.name)}</b>${S.instagram.startsWith('https://')?`<a href="${e(S.instagram)}" target="_blank">Instagram</a>`:''}<div>${e(S.address)} ${S.phones.split(',').slice(0,2).map(p=>`<a data-p="${e(p)}" onclick="navigator.clipboard.writeText(this.dataset.p)">${e(p)}</a>`).join('')}</div>`;
 $('n').innerHTML=`<button onclick="home()">Do‘kon</button><button class="o" onclick="basket()">Savat</button><button class="o" onclick="account()">${me?'Buyurtmalarim':'Kirish'}</button>${me?.role=='admin'?'<button onclick="admin()">Admin</button>':''}`;
 home();
}
function home(){
 $('m').innerHTML=`<div class="v">${S.videos.filter(Boolean).map(u=>`<video src="${e(u)}" controls muted playsinline preload="metadata"></video>`).join('')}</div>
 <input placeholder="Mahsulot qidirish" oninput="q=this.value.toLowerCase();grid()"><nav>${[{id:0,name:'Hammasi'},...cats].map(c=>`<button class="o" onclick="cat=${c.id};grid()">${e(c.name)}</button>`).join('')}</nav><div class="g" id="g"></div>`;
 grid();
}
function grid(){$('g').innerHTML=prods.filter(p=>p.active&&(!cat||p.category_id==cat)&&p.name.toLowerCase().includes(q)).map(p=>`<div class="c">${p.image?`<img src="${e(p.image)}">`:''}<div>${e(p.name)}</div><b>${som(p.price)}</b><br><button ${p.stock?'':'disabled'} onclick="add(${p.id},1)">${p.stock?'Savatga':'Tugagan'}</button></div>`).join('')||'Mahsulot topilmadi'}
function add(id,d){const p=prods.find(x=>x.id==id);cart[id]=Math.min(p.stock,(cart[id]||0)+d);if(cart[id]<1)delete cart[id];localStorage.cart=JSON.stringify(cart);if(d&&$('b'))basket()}
function basket(){
 const L=Object.entries(cart).map(([id,n])=>[prods.find(p=>p.id==id&&p.active),n]).filter(x=>x[0]);
 const t=L.reduce((s,[p,n])=>s+p.price*n,0);
 $('m').innerHTML=`<div id="b"><h2>Savat</h2>${L.map(([p,n])=>`<div class="c">${e(p.name)}, ${som(p.price)}<br><button class="o" onclick="add(${p.id},-1)">−</button> ${n} <button class="o" onclick="add(${p.id},1)">+</button> <button class="o" onclick="add(${p.id},-999)">O‘chirish</button></div>`).join('')||'Savat bo‘sh'}
 <h3>Jami: ${som(t)}</h3><p class="m">Minimal buyurtma summasi: ${som(S.min)}</p>${!L.length?'':t<S.min?`Yana ${som(S.min-t)} lik mahsulot qo‘shing.`:`<input id="ph" placeholder="Telefon" value="${e(me?.phone)}"><textarea id="ad" placeholder="Yetkazish manzili va izoh"></textarea><button onclick="order()">Buyurtma berish</button>`}</div>`;
}
async function order(){
 if(!me)return account();
 if(!v('ph')||!v('ad'))return alert('Telefon va manzilni kiriting');
 await ok(db.rpc('place_order',{p_id:oid,p_items:Object.entries(cart).map(([id,q])=>({id:+id,q})),p_phone:v('ph'),p_address:v('ad')}));
 cart={};localStorage.cart='{}';oid=crypto.randomUUID();await load();account();
}
async function account(){
 if(!me){$('m').innerHTML=`<h2>Kirish</h2><input id="nm" placeholder="Ism familiya (ro‘yxatdan o‘tish uchun)"><input id="lg" placeholder="Telefon raqam"><input id="pw" type="password" placeholder="Parol"><button onclick="auth(0)">Kirish</button> <button class="o" onclick="auth(1)">Ro‘yxatdan o‘tish</button>`;return}
 const os=await ok(db.from('orders').select('*,receipts(*)').eq('user_id',me.id).order('no',{ascending:false}));
 $('m').innerHTML=os.map(o=>{const r=o.receipts.sort((a,b)=>b.id-a.id)[0];return `<div class="c"><b>№${o.no}, ${som(o.total)}</b><br>${e(o.status)}<br>Kuryer: ${e(S.courier)}${!r||r.status=='Rad etildi'?`<p>${r?'Chek rad etildi: '+e(r.reason):''}</p>Karta: <b>${e(S.card)}</b> (${e(S.holder)}) <button class="o" onclick="navigator.clipboard.writeText(S.card)">Nusxalash</button><input type="file" accept="image/*" onchange="pay('${o.id}',this.files[0])">To‘lov chekini yuklang`:`<br>Chek: ${r.status}`}</div>`}).join('')+'<button class="o" onclick="db.auth.signOut().then(()=>load())">Chiqish</button>';
}
async function auth(isNew){
 const l=v('lg'),email=(l.replace(/\W/g,'').toLowerCase())+'@assortimarket.uz',password=v('pw');
 await ok(isNew?db.auth.signUp({email,password,options:{data:{full_name:v('nm'),phone:l}}}):db.auth.signInWithPassword({email,password}));
 load();
}
async function up(bucket,path,f){await ok(db.storage.from(bucket).upload(path,f));return path}
async function media(f){const p=await up('media',crypto.randomUUID()+'.'+f.name.split('.').pop(),f);return db.storage.from('media').getPublicUrl(p).data.publicUrl}
async function pay(id,f){const p=await up('receipts',`${me.id}/${crypto.randomUUID()}`,f);await ok(db.rpc('submit_receipt',{p_order:id,p_path:p}));account()}

async function admin(filter=''){
 const rs=await ok(db.from('receipts').select('*,orders(*,profiles(full_name))').order('created_at',{ascending:false}));
 const n=s=>rs.filter(r=>r.status==s).length;
 const sum=rs.filter(r=>r.status=='Tasdiqlandi').reduce((a,r)=>a+r.orders.total,0);
 const list=rs.filter(r=>!filter||r.status==filter);
 for(const r of list)r.url=(await db.storage.from('receipts').createSignedUrl(r.path,600)).data?.signedUrl;
 $('m').innerHTML=`<button onclick="orders()">Barcha buyurtmalar</button><h2>To‘lov cheklari</h2><p>Jami: ${rs.length}. Kutilmoqda: ${n('Tekshirilmoqda')}. Tasdiqlangan: ${n('Tasdiqlandi')}. Rad etilgan: ${n('Rad etildi')}. Summa: ${som(sum)}</p>
 <select onchange="admin(this.value)">${['','Tekshirilmoqda','Tasdiqlandi','Rad etildi'].map(s=>`<option value="${s}" ${s==filter?'selected':''}>${s||'Barchasi'}</option>`).join('')}</select>
 ${list.map(r=>{const o=r.orders;return `<div class="c"><a href="${e(r.url)}" target="_blank"><img width="120" src="${e(r.url)}"></a><br><b>№${o.no} ${e(o.profiles.full_name)}</b><br>${e(o.phone)}, ${som(o.total)}<br>${e(o.address)}<br>${when(r.created_at)}, ${r.status}<br>${o.items.map(i=>e(i.name)+' × '+i.q).join(', ')}<br><button onclick="review(${r.id},'Tasdiqlandi')">Tasdiqlash</button> <button class="o" onclick="review(${r.id},'Rad etildi')">Rad etish</button> <button class="o" onclick="review(${r.id},'Tekshirilmoqda')">Tekshirilmoqda</button></div>`}).join('')}
 <h2>Mahsulot qo‘shish</h2><input id="pn" placeholder="Nomi"><input id="pp" type="number" placeholder="Narxi"><input id="ps" type="number" placeholder="Soni"><select id="pc">${cats.map(c=>`<option value="${c.id}">${e(c.name)}</option>`).join('')}</select><input id="pf" type="file" accept="image/*"><button onclick="addP()">Saqlash</button>
 ${prods.map(p=>`<div>${e(p.name)} <button class="o" onclick="toggle(${p.id},${!p.active})">${p.active?'Yashirish':'Ko‘rsatish'}</button></div>`).join('')}
 <h2>Yangi kategoriya</h2><input id="cn"><button onclick="addC()">Qo‘shish</button>
 <h2>Sozlamalar</h2>${Object.entries({name:'Brend nomi',min:'Minimal summa',card:'Karta raqami',holder:'Karta egasi',courier:'Kuryer raqami',phones:'Telefonlar (vergul bilan, 2 tagacha)',address:'Do‘kon manzili',instagram:'Instagram havolasi'}).map(([k,l])=>`<label>${l}<input id="s_${k}" value="${e(S[k])}"></label>`).join('')}${[0,1,2,3].map(i=>`<label>Video ${i+1}<input type="file" accept="video/*" onchange="video(${i},this.files[0])"></label><button class="o" onclick="video(${i})">O‘chirish</button>`).join('')}<p><button onclick="save()">Sozlamalarni saqlash</button></p>`;
}
async function review(id,s){const why=s=='Rad etildi'?prompt('Rad etish sababi'):'';if(why===null)return;await ok(db.rpc('review_receipt',{p_id:id,p_status:s,p_reason:why}));admin()}
async function redo(){await load();admin()}
async function addP(){const f=$('pf').files[0];await ok(db.from('products').insert({name:v('pn'),price:+v('pp'),stock:+v('ps'),category_id:+v('pc'),image:f?await media(f):null}));redo()}
async function toggle(id,active){await ok(db.from('products').update({active}).eq('id',id));redo()}
async function addC(){await ok(db.from('categories').insert({name:v('cn')}));redo()}
async function put(){await ok(db.from('settings').update({data:S}).eq('id',1));redo()}
function save(){for(const k of ['name','card','holder','courier','phones','address','instagram'])S[k]=v('s_'+k);S.min=+v('s_min');put()}
async function video(i,f){S.videos[i]=f?await media(f):'';put()}
function theme(){const d=document.documentElement.classList.toggle('dark');try{localStorage.dark=d?'1':''}catch(_){}}
try{if(localStorage.dark)document.documentElement.classList.add('dark')}catch(_){}
async function orders(){
 const os=await ok(db.from('orders').select('*,profiles(full_name)').order('no',{ascending:false}));
 const st=['Yangi buyurtma','To‘lov tekshirilmoqda','To‘lov tasdiqlandi','Tayyorlanmoqda','Kuryerga topshirildi','Yetkazib berildi','Bekor qilindi'];
 $('m').innerHTML='<h2>Buyurtmalar</h2>'+os.map(o=>`<div class="c"><b>№${o.no} ${e(o.profiles.full_name)}</b><br>${e(o.phone)}, ${som(o.total)}<br>${e(o.address)}<br>${when(o.created_at)}<br>${o.items.map(i=>e(i.name)+' × '+i.q).join(', ')}<select onchange="setStatus('${o.id}',this.value)">${st.map(x=>`<option ${x==o.status?'selected':''}>${x}</option>`).join('')}</select></div>`).join('');
}
async function setStatus(id,status){await ok(db.from('orders').update({status}).eq('id',id));orders()}
load();
