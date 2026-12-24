# ASSORTIMARKET
1. supabase.com’da loyiha oching, SQL Editor’da schema.sql faylini ishga tushiring.
2. Authentication sozlamalarida "Confirm email"ni o‘chiring.
3. config.js ichida SUPABASE_URL va SUPABASE_ANON_KEY qiymatlari o‘rniga loyihangiz manzili va anon kalitini yozing (service_role kalitini hech qachon yozmang).
4. Papkani Netlify yoki Vercel’ga joylang.
5. Saytda "Kirish" bo‘limida telefon o‘rniga admin yozib ro‘yxatdan o‘ting, keyin SQL Editor’da:
   update profiles set role='admin' where phone='admin';
6. Qayta kiring: "Admin" tugmasi chiqadi. Karta, kuryer raqami, minimal summa va mahsulotlarni kiriting.
7. Sinov buyurtmasi bering va chekni tasdiqlab ko‘ring.
