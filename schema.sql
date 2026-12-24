create table profiles(id uuid primary key references auth.users on delete cascade, full_name text, phone text, role text not null default 'customer');
create table categories(id serial primary key, name text not null);
create table products(id serial primary key, name text not null, price int not null check(price>0), stock int not null default 0 check(stock>=0), category_id int references categories on delete set null, image text, active boolean not null default true);
create table settings(id int primary key check(id=1), data jsonb not null);
create table orders(id uuid primary key, no serial, user_id uuid not null references profiles, items jsonb not null, total int not null, phone text not null, address text not null, status text not null default 'Yangi buyurtma', created_at timestamptz default now());
create table receipts(id serial primary key, order_id uuid not null references orders, path text not null, status text not null default 'Tekshirilmoqda', reason text, created_at timestamptz default now());
create table receipt_log(id serial primary key, receipt_id int references receipts, admin_id uuid, status text, reason text, at timestamptz default now());

insert into settings values(1,'{"name":"ASSORTIMARKET","min":50000,"card":"","holder":"","courier":"","phones":"","address":"","instagram":"","videos":["","","",""]}');
insert into categories(name) values('Ichimliklar'),('Oziq-ovqat'),('Sut mahsulotlari'),('Yog‘li mahsulotlar');

create function is_admin() returns boolean language sql security definer set search_path=public as
$$select exists(select 1 from profiles where id=auth.uid() and role='admin')$$;

create function new_user() returns trigger language plpgsql security definer set search_path=public as
$$begin insert into profiles(id,full_name,phone) values(new.id,new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'phone'); return new; end$$;
create trigger on_user after insert on auth.users for each row execute function new_user();

alter table profiles enable row level security;
alter table categories enable row level security;
alter table products enable row level security;
alter table settings enable row level security;
alter table orders enable row level security;
alter table receipts enable row level security;
alter table receipt_log enable row level security;

create policy r on profiles for select using(id=auth.uid() or is_admin());
create policy r on categories for select using(true);
create policy w on categories for all using(is_admin());
create policy r on products for select using(active or is_admin());
create policy w on products for all using(is_admin());
create policy r on settings for select using(true);
create policy w on settings for update using(is_admin());
create policy r on orders for select using(user_id=auth.uid() or is_admin());
create policy w on orders for update using(is_admin());
create policy r on receipts for select using(is_admin() or exists(select 1 from orders o where o.id=order_id and o.user_id=auth.uid()));
create policy r on receipt_log for select using(is_admin());

-- Narx va jami summa serverda hisoblanadi
create function place_order(p_id uuid, p_items jsonb, p_phone text, p_address text) returns void language plpgsql security definer set search_path=public as
$$declare i jsonb; p products; t int:=0; q int; list jsonb:='[]';
begin
 if auth.uid() is null then raise 'Avval tizimga kiring'; end if;
 if exists(select 1 from orders where id=p_id) then return; end if;
 for i in select * from jsonb_array_elements(p_items) loop
  q:=(i->>'q')::int;
  update products set stock=stock-q where id=(i->>'id')::int and active and q>0 and stock>=q returning * into p;
  if not found then raise 'Mahsulot yetarli emas'; end if;
  t:=t+p.price*q; list:=list||jsonb_build_object('name',p.name,'price',p.price,'q',q);
 end loop;
 if t<(select (data->>'min')::int from settings) then raise 'Minimal summaga yetmadi'; end if;
 insert into orders(id,user_id,items,total,phone,address) values(p_id,auth.uid(),list,t,p_phone,p_address);
end$$;

create function submit_receipt(p_order uuid, p_path text) returns void language plpgsql security definer set search_path=public as
$$begin
 perform 1 from orders where id=p_order and user_id=auth.uid() for update;
 if not found or split_part(p_path,'/',1)<>auth.uid()::text then raise 'Ruxsat yo‘q'; end if;
 if exists(select 1 from receipts where order_id=p_order and status<>'Rad etildi') then raise 'Chek allaqachon yuborilgan'; end if;
 insert into receipts(order_id,path) values(p_order,p_path);
 update orders set status='To‘lov tekshirilmoqda' where id=p_order;
end$$;

create function review_receipt(p_id int, p_status text, p_reason text) returns void language plpgsql security definer set search_path=public as
$$declare o uuid;
begin
 if not is_admin() then raise 'Ruxsat yo‘q'; end if;
 update receipts set status=p_status, reason=p_reason where id=p_id returning order_id into o;
 update orders set status=case when p_status='Tasdiqlandi' then 'To‘lov tasdiqlandi' else 'To‘lov tekshirilmoqda' end where id=o;
 insert into receipt_log(receipt_id,admin_id,status,reason) values(p_id,auth.uid(),p_status,p_reason);
end$$;

insert into storage.buckets(id,name,public) values('media','media',true),('receipts','receipts',false);
create policy media_w on storage.objects for insert with check(bucket_id='media' and public.is_admin());
create policy rc_w on storage.objects for insert with check(bucket_id='receipts' and (storage.foldername(name))[1]=auth.uid()::text);
create policy rc_r on storage.objects for select using(bucket_id='receipts' and public.is_admin());
