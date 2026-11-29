-- ===== shared helpers =====
create function public._cust() returns uuid language plpgsql security definer set search_path=public as $$
declare s text;
begin
  select account_status into s from customers where id=auth.uid();
  if s is null then raise exception 'NOT_CUSTOMER'; end if;
  if s<>'Active' then raise exception 'ACCOUNT_DEACTIVATED'; end if;
  return auth.uid();
end $$;

create function public._need(roles text[]) returns uuid language plpgsql security definer set search_path=public as $$
declare r text;
begin
  select role into r from admins where id=auth.uid() and status='Active';
  if r is null then raise exception 'FORBIDDEN'; end if;
  if r='SuperAdmin' or r=any(roles) then return auth.uid(); end if;
  raise exception 'FORBIDDEN';
end $$;

create function public._pw_ok(p text) returns boolean language sql immutable as
$$ select coalesce(length(p)>=8 and p ~ '[A-Za-z]' and p ~ '[0-9]', false) $$;

create function public._notify_customer(cid uuid, t text, msg text, oid bigint default null) returns void
language sql security definer set search_path=public as
$$ insert into notifications(customer_id,type,message,related_order_id) values (cid,t,msg,oid) $$;

create function public._notify_admins(roles text[], t text, msg text, oid bigint default null, bid bigint default null) returns void
language sql security definer set search_path=public as
$$ insert into notifications(admin_id,type,message,related_order_id,related_book_id)
   select id,t,msg,oid,bid from admins where status='Active' and (role='SuperAdmin' or role=any(roles)) $$;

create function public._set_order_status(oid bigint, new text, aid uuid) returns void
language plpgsql security definer set search_path=public as $$
declare old text;
begin
  select status into old from orders where id=oid;
  update orders set status=new, updated_at=now() where id=oid;
  insert into order_status_history(order_id,from_status,to_status,changed_by_admin_id) values (oid,old,new,aid);
end $$;

-- ===== session / account =====
create function public.whoami() returns jsonb language plpgsql stable security definer set search_path=public as $$
declare c customers; a admins;
begin
  select * into c from customers where id=auth.uid();
  if found then
    return jsonb_build_object('kind','customer','id',c.id,'name',c.name,'email',c.email,'phone',c.phone,'status',c.account_status,'registration_date',c.registration_date);
  end if;
  select * into a from admins where id=auth.uid();
  if found then
    return jsonb_build_object('kind','admin','id',a.id,'name',a.name,'email',a.email,'role',a.role,'status',a.status);
  end if;
  return jsonb_build_object('kind',null);
end $$;

create function public.session_check() returns boolean language plpgsql security definer set search_path=public as $$
declare cs text; ads text;
begin
  select account_status into cs from customers where id=auth.uid();
  if cs is not null then
    if cs<>'Active' then raise exception 'ACCOUNT_DEACTIVATED'; end if;
    return true;
  end if;
  select status into ads from admins where id=auth.uid();
  if ads is null then raise exception 'NOT_SIGNED_IN'; end if;
  if ads<>'Active' then raise exception 'ADMIN_DEACTIVATED'; end if;
  return true;
end $$;

create function public.update_profile(p_name text, p_phone text) returns void language plpgsql security definer set search_path=public as $$
begin
  perform _cust();
  if length(trim(coalesce(p_name,'')))=0 or length(trim(coalesce(p_phone,'')))=0 then raise exception 'VALIDATION'; end if;
  update customers set name=trim(p_name), phone=trim(p_phone) where id=auth.uid();
end $$;

create function public.change_password(p_current text, p_new text) returns void language plpgsql security definer set search_path=public, extensions as $$
declare h text;
begin
  perform session_check();
  select encrypted_password into h from auth.users where id=auth.uid();
  if h is null or crypt(p_current,h)<>h then raise exception 'CURRENT_PASSWORD_WRONG'; end if;
  if not _pw_ok(p_new) then raise exception 'PW_RULE'; end if;
  update auth.users set encrypted_password=crypt(p_new,gen_salt('bf')), updated_at=now() where id=auth.uid();
end $$;

create function public.request_password_reset(p_email text) returns jsonb language plpgsql security definer set search_path=public, extensions as $$
declare c uuid; tok text;
begin
  select id into c from customers where lower(email)=lower(trim(p_email));
  if c is null then return jsonb_build_object('token',null); end if;
  update password_reset_tokens set used_at=now() where customer_id=c and used_at is null;
  tok := encode(gen_random_bytes(16),'hex');
  insert into password_reset_tokens(customer_id,token_hash,expires_at) values (c, encode(digest(tok,'sha256'),'hex'), now()+interval '15 minutes');
  return jsonb_build_object('token',tok,'expires_in_minutes',15);
end $$;

create function public.reset_password(p_token text, p_new text) returns void language plpgsql security definer set search_path=public, extensions as $$
declare t password_reset_tokens;
begin
  select * into t from password_reset_tokens where token_hash=encode(digest(coalesce(p_token,''),'sha256'),'hex') order by id desc limit 1;
  if not found or t.used_at is not null or t.expires_at<now() then raise exception 'TOKEN_INVALID'; end if;
  if not _pw_ok(p_new) then raise exception 'PW_RULE'; end if;
  update auth.users set encrypted_password=crypt(p_new,gen_salt('bf')), updated_at=now() where id=t.customer_id;
  update password_reset_tokens set used_at=now() where id=t.id;
end $$;

-- ===== cart =====
create function public._cart_id(c uuid) returns bigint language plpgsql security definer set search_path=public as $$
declare cid bigint;
begin
  select id into cid from carts where customer_id=c;
  if cid is null then insert into carts(customer_id) values (c) returning id into cid; end if;
  return cid;
end $$;

create function public.get_cart() returns jsonb language plpgsql security definer set search_path=public as $$
declare c uuid; r jsonb;
begin
  c := _cust();
  select coalesce(jsonb_agg(jsonb_build_object('book_id',b.id,'title',b.title,'author',b.author,'cover_image',b.cover_image,
     'price',b.price,'quantity',ci.quantity,'in_stock',b.in_stock,'archived',b.is_archived,
     'max_qty', case when b.is_archived then 0 else b.stock_quantity end) order by ci.id),'[]'::jsonb)
  into r from cart_items ci join carts ca on ca.id=ci.cart_id join books b on b.id=ci.book_id where ca.customer_id=c;
  return r;
end $$;

create function public.cart_set(p_book bigint, p_qty integer) returns jsonb language plpgsql security definer set search_path=public as $$
declare c uuid; cid bigint; b books; q int; capped boolean := false;
begin
  c := _cust(); cid := _cart_id(c);
  if p_qty is null or p_qty<=0 then
    delete from cart_items where cart_id=cid and book_id=p_book;
  else
    select * into b from books where id=p_book;
    if not found or b.is_archived then raise exception 'BOOK_UNAVAILABLE'; end if;
    if b.stock_quantity<=0 then raise exception 'OUT_OF_STOCK'; end if;
    q := least(p_qty, b.stock_quantity);
    if q<p_qty then capped := true; end if;
    insert into cart_items(cart_id,book_id,quantity) values (cid,p_book,q)
      on conflict (cart_id,book_id) do update set quantity=excluded.quantity;
  end if;
  return jsonb_build_object('capped',capped,'items',get_cart());
end $$;

create function public.merge_cart(p_items jsonb) returns jsonb language plpgsql security definer set search_path=public as $$
declare c uuid; cid bigint; it jsonb; b books; ex int; q int; capped jsonb := '[]'::jsonb;
begin
  c := _cust(); cid := _cart_id(c);
  for it in select * from jsonb_array_elements(coalesce(p_items,'[]'::jsonb)) loop
    select * into b from books where id=(it->>'book_id')::bigint;
    if not found or b.is_archived then continue; end if;
    select quantity into ex from cart_items where cart_id=cid and book_id=b.id;
    q := coalesce(ex,0) + greatest(coalesce((it->>'quantity')::int,0),0);
    if q>b.stock_quantity then
      q := b.stock_quantity;
      capped := capped || to_jsonb(b.title);
    end if;
    insert into cart_items(cart_id,book_id,quantity) values (cid,b.id,q)
      on conflict (cart_id,book_id) do update set quantity=excluded.quantity;
  end loop;
  return jsonb_build_object('capped',capped,'items',get_cart());
end $$;

-- ===== wishlist =====
create function public.get_wishlist() returns jsonb language plpgsql security definer set search_path=public as $$
declare c uuid; r jsonb;
begin
  c := _cust();
  select coalesce(jsonb_agg(jsonb_build_object('book_id',b.id,'title',b.title,'author',b.author,'cover_image',b.cover_image,
    'price',b.price,'in_stock',b.in_stock,'archived',b.is_archived) order by wi.added_at desc),'[]'::jsonb)
  into r from wishlist_items wi join wishlists w on w.id=wi.wishlist_id join books b on b.id=wi.book_id where w.customer_id=c;
  return r;
end $$;

create function public.wishlist_toggle(p_book bigint) returns boolean language plpgsql security definer set search_path=public as $$
declare c uuid; wid bigint; b books;
begin
  c := _cust();
  select id into wid from wishlists where customer_id=c;
  if wid is null then insert into wishlists(customer_id) values (c) returning id into wid; end if;
  if exists(select 1 from wishlist_items where wishlist_id=wid and book_id=p_book) then
    delete from wishlist_items where wishlist_id=wid and book_id=p_book; return false;
  end if;
  select * into b from books where id=p_book;
  if not found or b.is_archived then raise exception 'BOOK_UNAVAILABLE'; end if;
  insert into wishlist_items(wishlist_id,book_id) values (wid,p_book);
  return true;
end $$;

create function public.wishlist_ids() returns bigint[] language plpgsql stable security definer set search_path=public as $$
declare c uuid;
begin
  c := _cust();
  return coalesce((select array_agg(wi.book_id) from wishlist_items wi join wishlists w on w.id=wi.wishlist_id where w.customer_id=c), '{}');
end $$;

-- ===== addresses =====
create function public.address_save(p_id bigint, p_name text, p_phone text, p_line text, p_city text) returns bigint
language plpgsql security definer set search_path=public as $$
declare c uuid; rid bigint;
begin
  c := _cust();
  if length(trim(coalesce(p_name,'')))=0 or length(trim(coalesce(p_phone,'')))=0 or length(trim(coalesce(p_line,'')))=0 or length(trim(coalesce(p_city,'')))=0 then
    raise exception 'VALIDATION';
  end if;
  if p_id is null then
    insert into addresses(customer_id,recipient_name,phone,address_line,city) values (c,trim(p_name),trim(p_phone),trim(p_line),trim(p_city)) returning id into rid;
  else
    update addresses set recipient_name=trim(p_name), phone=trim(p_phone), address_line=trim(p_line), city=trim(p_city) where id=p_id and customer_id=c returning id into rid;
    if rid is null then raise exception 'NOT_FOUND'; end if;
  end if;
  return rid;
end $$;

create function public.address_delete(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  perform _cust();
  delete from addresses where id=p_id and customer_id=auth.uid();
end $$;

-- ===== checkout =====
create function public._stock_problems(c uuid) returns jsonb language sql security definer set search_path=public as $$
  select coalesce(jsonb_agg(b.title),'[]'::jsonb)
  from cart_items ci join carts ca on ca.id=ci.cart_id join books b on b.id=ci.book_id
  where ca.customer_id=c and (ci.quantity<=0 or b.is_archived or b.stock_quantity<ci.quantity)
$$;

create function public._cart_total(c uuid) returns numeric language sql security definer set search_path=public as $$
  select coalesce(sum(ci.quantity*b.price),0) from cart_items ci join carts ca on ca.id=ci.cart_id join books b on b.id=ci.book_id where ca.customer_id=c
$$;

create function public._create_order(c uuid, addr bigint, pay bigint) returns bigint language plpgsql security definer set search_path=public as $$
declare a addresses; oid bigint; total numeric; cid bigint; nm text;
begin
  select * into a from addresses where id=addr and customer_id=c;
  if not found then raise exception 'ADDRESS_REQUIRED'; end if;
  total := _cart_total(c);
  insert into orders(customer_id,subtotal,ship_recipient_name,ship_phone,ship_address_line,ship_city)
    values (c,total,a.recipient_name,a.phone,a.address_line,a.city) returning id into oid;
  cid := _cart_id(c);
  insert into order_items(order_id,book_id,book_title_snapshot,unit_price_snapshot,quantity)
    select oid,b.id,b.title,b.price,ci.quantity from cart_items ci join books b on b.id=ci.book_id where ci.cart_id=cid;
  delete from cart_items where cart_id=cid;
  update payments set order_id=oid, updated_at=now() where id=pay;
  insert into order_status_history(order_id,from_status,to_status) values (oid,null,'Pending');
  select name into nm from customers where id=c;
  perform _notify_admins(array['OrderAdmin'],'new_order','New order #'||oid||' from '||nm||' (EGP '||total||')',oid,null);
  return oid;
end $$;

create function public._pre_checkout(c uuid, addr bigint) returns jsonb language plpgsql security definer set search_path=public as $$
declare prob jsonb;
begin
  if not exists(select 1 from addresses where id=addr and customer_id=c) then raise exception 'ADDRESS_REQUIRED'; end if;
  if not exists(select 1 from cart_items ci join carts ca on ca.id=ci.cart_id where ca.customer_id=c) then raise exception 'CART_EMPTY'; end if;
  prob := _stock_problems(c);
  if jsonb_array_length(prob)>0 then return jsonb_build_object('ok',false,'code','STOCK_INSUFFICIENT','items',prob); end if;
  return null;
end $$;

create function public.checkout_cod(p_addr bigint, p_key text) returns jsonb language plpgsql security definer set search_path=public as $$
declare c uuid; ex payments; pre jsonb; amt numeric; pid bigint; oid bigint;
begin
  c := _cust();
  perform pg_advisory_xact_lock(hashtext(c::text));
  select * into ex from payments where idempotency_key=p_key and customer_id=c;
  if found then return jsonb_build_object('ok',true,'order_id',ex.order_id,'payment_status',ex.status,'replayed',true); end if;
  pre := _pre_checkout(c,p_addr);
  if pre is not null then return pre; end if;
  amt := _cart_total(c);
  insert into payments(customer_id,method,status,amount,idempotency_key,is_simulated) values (c,'COD','Pending',amt,p_key,false) returning id into pid;
  oid := _create_order(c,p_addr,pid);
  perform _notify_customer(c,'order_confirmation','Order #'||oid||' placed. Pay cash on delivery (EGP '||amt||').',oid);
  return jsonb_build_object('ok',true,'order_id',oid,'payment_status','Pending');
end $$;

create function public.checkout_online(p_addr bigint, p_key text, p_demo text) returns jsonb language plpgsql security definer set search_path=public as $$
declare c uuid; ex payments; pre jsonb; amt numeric; pid bigint; oid bigint; prob jsonb;
begin
  c := _cust();
  perform pg_advisory_xact_lock(hashtext(c::text));
  select * into ex from payments where idempotency_key=p_key and customer_id=c;
  if found then return jsonb_build_object('ok',ex.status in ('Paid'),'order_id',ex.order_id,'payment_status',ex.status,'replayed',true,'code',case when ex.status='Failed' then 'PAYMENT_FAILED' end); end if;
  pre := _pre_checkout(c,p_addr);            -- INV-03: stock check before payment
  if pre is not null then return pre; end if;
  amt := _cart_total(c);
  insert into payments(customer_id,method,status,amount,idempotency_key,is_simulated) values (c,'SimulatedOnline','Pending',amt,p_key,true) returning id into pid;
  if coalesce(p_demo,'')<>'success' then
    update payments set status='Failed', transaction_reference='SIM-'||lpad(pid::text,8,'0'), updated_at=now() where id=pid;
    perform _notify_customer(c,'payment_failed','Your simulated payment of EGP '||amt||' failed. Nothing was charged; you can try again.',null);
    return jsonb_build_object('ok',false,'code','PAYMENT_FAILED','payment_status','Failed');
  end if;
  update payments set status='Paid', transaction_reference='SIM-'||lpad(pid::text,8,'0'), updated_at=now() where id=pid;
  prob := _stock_problems(c);                -- INV-07: re-check after payment, no reservation
  if jsonb_array_length(prob)>0 then
    update payments set status='RefundPending', updated_at=now() where id=pid;
    update payments set status='Refunded', updated_at=now() where id=pid;
    perform _notify_customer(c,'refund','Stock changed while paying, so no order was created. A simulated refund of EGP '||amt||' was issued.',null);
    return jsonb_build_object('ok',false,'code','STOCK_AFTER_PAYMENT','payment_status','Refunded','items',prob);
  end if;
  oid := _create_order(c,p_addr,pid);
  perform _notify_customer(c,'payment_success','Simulated payment of EGP '||amt||' succeeded.',oid);
  perform _notify_customer(c,'order_confirmation','Order #'||oid||' placed and waiting for confirmation.',oid);
  return jsonb_build_object('ok',true,'order_id',oid,'payment_status','Paid');
end $$;

-- ===== orders =====
create function public._refund_or_void(oid bigint) returns void language plpgsql security definer set search_path=public as $$
declare p payments; cid uuid;
begin
  select * into p from payments where order_id=oid;
  if not found then return; end if;
  select customer_id into cid from orders where id=oid;
  if p.method='SimulatedOnline' and p.status='Paid' then
    update payments set status='RefundPending', updated_at=now() where id=p.id;
    update payments set status='Refunded', updated_at=now() where id=p.id;
    perform _notify_customer(cid,'refund','Simulated refund of EGP '||p.amount||' issued for order #'||oid||'.',oid);
  elsif p.method='COD' and p.status='Pending' then
    update payments set status='Voided', updated_at=now() where id=p.id;
  end if;
end $$;

create function public._restore_stock(oid bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  perform set_config('app.stock_op','on',true);
  update books b set stock_quantity=b.stock_quantity+oi.quantity from order_items oi where oi.order_id=oid and oi.book_id=b.id;
  perform set_config('app.stock_op','off',true);
end $$;

create function public._blocked(oid bigint) returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from order_items oi join books b on b.id=oi.book_id where oi.order_id=oid and b.stock_quantity<oi.quantity)
$$;

create function public.cancel_order(p_order bigint) returns void language plpgsql security definer set search_path=public as $$
declare c uuid; o orders;
begin
  c := _cust();
  select * into o from orders where id=p_order and customer_id=c for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if o.status<>'Pending' then raise exception 'CANCEL_NOT_ALLOWED'; end if;
  perform _set_order_status(p_order,'Cancelled',null);
  perform _refund_or_void(p_order);
  perform _notify_customer(c,'order_cancelled','Order #'||p_order||' was cancelled.',p_order);
end $$;

create function public.admin_cancel_order(p_order bigint) returns void language plpgsql security definer set search_path=public as $$
declare a uuid; o orders; owner_active boolean;
begin
  a := _need(array['OrderAdmin']);
  select * into o from orders where id=p_order for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if o.status='Pending' then
    select account_status='Active' into owner_active from customers where id=o.customer_id;
    if owner_active and not _blocked(p_order) then raise exception 'CANCEL_NOT_ALLOWED'; end if;
  elsif o.status='Confirmed' then
    perform _restore_stock(p_order);
  else
    raise exception 'CANCEL_NOT_ALLOWED';
  end if;
  perform _set_order_status(p_order,'Cancelled',a);
  perform _refund_or_void(p_order);
  perform _notify_customer(o.customer_id,'order_cancelled','Order #'||p_order||' was cancelled by the store.',p_order);
end $$;

create function public.admin_confirm_order(p_order bigint) returns jsonb language plpgsql security definer set search_path=public as $$
declare a uuid; o orders; r record; bad jsonb := '[]'::jsonb; newq int;
begin
  a := _need(array['OrderAdmin']);
  select * into o from orders where id=p_order for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if o.status<>'Pending' then raise exception 'INVALID_TRANSITION'; end if;
  perform 1 from books where id in (select book_id from order_items where order_id=p_order) order by id for update;
  for r in select oi.quantity, b.title, b.stock_quantity from order_items oi join books b on b.id=oi.book_id where oi.order_id=p_order and b.stock_quantity<oi.quantity loop
    bad := bad || to_jsonb(r.title);
  end loop;
  if jsonb_array_length(bad)>0 then
    perform _notify_admins(array['OrderAdmin'],'confirm_blocked','Confirm blocked for order #'||p_order||': not enough stock.',p_order,null);
    return jsonb_build_object('ok',false,'code','STOCK_INSUFFICIENT','items',bad);
  end if;
  perform set_config('app.stock_op','on',true);
  for r in select oi.book_id, oi.quantity, b.title, b.stock_quantity as oldq from order_items oi join books b on b.id=oi.book_id where oi.order_id=p_order loop
    newq := r.oldq - r.quantity;
    update books set stock_quantity=newq where id=r.book_id;
    if newq=0 then
      perform _notify_admins(array['InventoryAdmin'],'out_of_stock',r.title||' is out of stock.',null,r.book_id);
    elsif r.oldq>5 and newq<=5 then
      perform _notify_admins(array['InventoryAdmin'],'low_stock',r.title||' is low on stock ('||newq||' left).',null,r.book_id);
    end if;
  end loop;
  perform set_config('app.stock_op','off',true);
  perform _set_order_status(p_order,'Confirmed',a);
  perform _notify_customer(o.customer_id,'order_status','Order #'||p_order||' is confirmed.',p_order);
  return jsonb_build_object('ok',true);
end $$;

create function public.admin_ship_order(p_order bigint) returns void language plpgsql security definer set search_path=public as $$
declare a uuid; o orders;
begin
  a := _need(array['OrderAdmin']);
  select * into o from orders where id=p_order for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if o.status<>'Confirmed' then raise exception 'INVALID_TRANSITION'; end if;
  perform _set_order_status(p_order,'Shipped',a);
  perform _notify_customer(o.customer_id,'order_status','Order #'||p_order||' has shipped.',p_order);
end $$;

create function public.admin_deliver_order(p_order bigint, p_cash boolean default false) returns void language plpgsql security definer set search_path=public as $$
declare a uuid; o orders; p payments;
begin
  a := _need(array['OrderAdmin']);
  select * into o from orders where id=p_order for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if o.status<>'Shipped' then raise exception 'INVALID_TRANSITION'; end if;
  select * into p from payments where order_id=p_order;
  if found and p.method='COD' then
    if not coalesce(p_cash,false) then raise exception 'CASH_CONFIRMATION_REQUIRED'; end if;
    update payments set status='Paid', updated_at=now() where id=p.id;
  end if;
  perform _set_order_status(p_order,'Delivered',a);
  perform _notify_customer(o.customer_id,'order_status','Order #'||p_order||' was delivered. You can now review your books.',p_order);
end $$;

create function public.admin_orders() returns jsonb language plpgsql security definer set search_path=public as $$
begin
  perform _need(array['OrderAdmin']);
  return coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'status',o.status,'subtotal',o.subtotal,'created_at',o.created_at,
     'customer_name',c.name,'customer_email',c.email,'customer_status',c.account_status,
     'payment_method',p.method,'payment_status',p.status,
     'items_count',(select coalesce(sum(quantity),0) from order_items where order_id=o.id),
     'blocked', o.status='Pending' and _blocked(o.id)) order by o.id desc)
   from orders o join customers c on c.id=o.customer_id left join payments p on p.order_id=o.id),'[]'::jsonb);
end $$;

create function public.admin_order(p_order bigint) returns jsonb language plpgsql security definer set search_path=public as $$
declare o orders; c customers;
begin
  perform _need(array['OrderAdmin']);
  select * into o from orders where id=p_order;
  if not found then raise exception 'NOT_FOUND'; end if;
  select * into c from customers where id=o.customer_id;
  return jsonb_build_object('order',to_jsonb(o),
    'customer',jsonb_build_object('id',c.id,'name',c.name,'email',c.email,'phone',c.phone,'status',c.account_status),
    'items',(select coalesce(jsonb_agg(to_jsonb(oi) order by oi.id),'[]'::jsonb) from order_items oi where order_id=p_order),
    'payment',(select to_jsonb(p) from payments p where p.order_id=p_order),
    'history',(select coalesce(jsonb_agg(jsonb_build_object('from_status',h.from_status,'to_status',h.to_status,'changed_at',h.changed_at) order by h.id),'[]'::jsonb) from order_status_history h where h.order_id=p_order),
    'blocked', o.status='Pending' and _blocked(p_order),
    'can_cancel', (o.status='Confirmed') or (o.status='Pending' and (c.account_status<>'Active' or _blocked(p_order))));
end $$;

-- ===== reviews =====
create function public.review_save(p_book bigint, p_rating int, p_comment text) returns bigint language plpgsql security definer set search_path=public as $$
declare c uuid; rid bigint;
begin
  c := _cust();
  if p_rating is null or p_rating<1 or p_rating>5 then raise exception 'VALIDATION'; end if;
  if not exists(select 1 from orders o join order_items oi on oi.order_id=o.id where o.customer_id=c and o.status='Delivered' and oi.book_id=p_book) then
    raise exception 'REVIEW_NOT_ELIGIBLE';
  end if;
  insert into reviews(customer_id,book_id,rating,comment) values (c,p_book,p_rating,nullif(trim(coalesce(p_comment,'')),''))
  on conflict (customer_id,book_id) do update set rating=excluded.rating, comment=excluded.comment, updated_at=now()
  returning id into rid;
  return rid;
end $$;

create function public.review_delete(p_book bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  perform _cust();
  delete from reviews where customer_id=auth.uid() and book_id=p_book;
end $$;

create function public.my_review(p_book bigint) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare c uuid; r reviews; elig boolean;
begin
  c := _cust();
  elig := exists(select 1 from orders o join order_items oi on oi.order_id=o.id where o.customer_id=c and o.status='Delivered' and oi.book_id=p_book);
  select * into r from reviews where customer_id=c and book_id=p_book;
  return jsonb_build_object('eligible',elig,'review',case when found then jsonb_build_object('rating',r.rating,'comment',r.comment,'is_hidden',r.is_hidden) end);
end $$;

create function public.admin_reviews() returns jsonb language plpgsql security definer set search_path=public as $$
begin
  perform _need(array[]::text[]);
  if _role()<>'SuperAdmin' then raise exception 'FORBIDDEN'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'book_id',r.book_id,'book_title',b.title,'customer_name',c.name,'rating',r.rating,'comment',r.comment,'is_hidden',r.is_hidden,'created_at',r.created_at) order by r.created_at desc)
    from reviews r join books b on b.id=r.book_id join customers c on c.id=r.customer_id),'[]'::jsonb);
end $$;

create function public.admin_hide_review(p_id bigint, p_hide boolean) returns void language plpgsql security definer set search_path=public as $$
declare a uuid;
begin
  a := _need(array[]::text[]);
  if _role()<>'SuperAdmin' then raise exception 'FORBIDDEN'; end if;
  update reviews set is_hidden=p_hide, hidden_by_admin_id=case when p_hide then a end, hidden_at=case when p_hide then now() end where id=p_id;
end $$;

-- ===== notifications =====
create function public.notif_mark_read(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  perform session_check();
  update notifications set is_read=true where id=p_id and (customer_id=auth.uid() or admin_id=auth.uid());
end $$;
create function public.notif_mark_all() returns void language plpgsql security definer set search_path=public as $$
begin
  perform session_check();
  update notifications set is_read=true where (customer_id=auth.uid() or admin_id=auth.uid()) and not is_read;
end $$;

-- ===== inventory / books / categories =====
create function public.admin_books() returns jsonb language plpgsql security definer set search_path=public as $$
begin
  perform _need(array['InventoryAdmin']);
  return coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'title',b.title,'author',b.author,'description',b.description,'cover_image',b.cover_image,
     'category_id',b.category_id,'category_name',c.name,'price',b.price,'stock_quantity',b.stock_quantity,'isbn',b.isbn,'publication_date',b.publication_date,'is_archived',b.is_archived) order by b.id desc)
     from books b join categories c on c.id=b.category_id),'[]'::jsonb);
end $$;

create function public.admin_save_book(p jsonb) returns bigint language plpgsql security definer set search_path=public as $$
declare bid bigint := nullif(p->>'id','')::bigint; pr numeric; st int; pd date; isb text; rid bigint;
begin
  perform _need(array['InventoryAdmin']);
  if length(trim(coalesce(p->>'title','')))=0 or length(trim(coalesce(p->>'author','')))=0 then raise exception 'VALIDATION'; end if;
  if not exists(select 1 from categories where id=nullif(p->>'category_id','')::bigint) then raise exception 'CATEGORY_REQUIRED'; end if;
  begin pr := (p->>'price')::numeric; exception when others then raise exception 'PRICE_INVALID'; end;
  if pr is null or pr<=0 then raise exception 'PRICE_INVALID'; end if;
  begin pd := nullif(p->>'publication_date','')::date; exception when others then raise exception 'DATE_INVALID'; end;
  isb := nullif(trim(coalesce(p->>'isbn','')),'');
  if bid is null then
    begin st := (p->>'stock_quantity')::int; exception when others then raise exception 'STOCK_INVALID'; end;
    if st is null or st<0 or (p->>'stock_quantity') !~ '^[0-9]+$' then raise exception 'STOCK_INVALID'; end if;
    begin
      insert into books(title,author,description,cover_image,category_id,price,stock_quantity,isbn,publication_date)
      values (trim(p->>'title'),trim(p->>'author'),nullif(trim(coalesce(p->>'description','')),''),nullif(trim(coalesce(p->>'cover_image','')),''),(p->>'category_id')::bigint,pr,st,isb,pd) returning books.id into rid;
    exception when unique_violation then raise exception 'ISBN_DUPLICATE'; end;
  else
    begin
      update books set title=trim(p->>'title'), author=trim(p->>'author'), description=nullif(trim(coalesce(p->>'description','')),''),
        cover_image=nullif(trim(coalesce(p->>'cover_image','')),''), category_id=(p->>'category_id')::bigint, price=pr, isbn=isb, publication_date=pd
      where books.id=bid returning books.id into rid;
    exception when unique_violation then raise exception 'ISBN_DUPLICATE'; end;
    if rid is null then raise exception 'NOT_FOUND'; end if;
  end if;
  return rid;
end $$;

create function public.admin_set_archived(p_id bigint, p_archived boolean) returns void language plpgsql security definer set search_path=public as $$
declare cur boolean;
begin
  perform _need(array['InventoryAdmin']);
  select is_archived into cur from books where id=p_id;
  if cur is null then raise exception 'NOT_FOUND'; end if;
  if cur=p_archived then raise exception 'INVALID_TRANSITION'; end if;
  update books set is_archived=p_archived where id=p_id;
end $$;

create function public.admin_adjust_stock(p_id bigint, p_new int) returns void language plpgsql security definer set search_path=public as $$
declare b books;
begin
  perform _need(array['InventoryAdmin']);
  if p_new is null or p_new<0 then raise exception 'STOCK_INVALID'; end if;
  select * into b from books where id=p_id for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  perform set_config('app.stock_op','on',true);
  update books set stock_quantity=p_new where id=p_id;
  perform set_config('app.stock_op','off',true);
  if p_new=0 and b.stock_quantity>0 then
    perform _notify_admins(array['InventoryAdmin'],'out_of_stock',b.title||' is out of stock.',null,p_id);
  elsif b.stock_quantity>5 and p_new<=5 and p_new>0 then
    perform _notify_admins(array['InventoryAdmin'],'low_stock',b.title||' is low on stock ('||p_new||' left).',null,p_id);
  end if;
end $$;

create function public.admin_categories() returns jsonb language plpgsql security definer set search_path=public as $$
begin
  perform _need(array['InventoryAdmin']);
  return coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'book_count',(select count(*) from books b where b.category_id=c.id)) order by lower(c.name)) from categories c),'[]'::jsonb);
end $$;

create function public.admin_category_save(p_id bigint, p_name text) returns bigint language plpgsql security definer set search_path=public as $$
declare rid bigint;
begin
  perform _need(array['InventoryAdmin']);
  if length(trim(coalesce(p_name,'')))=0 then raise exception 'VALIDATION'; end if;
  begin
    if p_id is null then insert into categories(name) values (trim(p_name)) returning id into rid;
    else update categories set name=trim(p_name) where id=p_id returning id into rid; end if;
  exception when unique_violation then raise exception 'CATEGORY_DUPLICATE'; end;
  if rid is null then raise exception 'NOT_FOUND'; end if;
  return rid;
end $$;

create function public.admin_category_delete(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  perform _need(array['InventoryAdmin']);
  if exists(select 1 from books where category_id=p_id) then raise exception 'CATEGORY_IN_USE'; end if;
  delete from categories where id=p_id;
end $$;

-- ===== admin / customer management =====
create function public.admin_customers() returns jsonb language plpgsql security definer set search_path=public as $$
begin
  perform _need(array['InventoryAdmin','OrderAdmin']);
  return coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'email',c.email,'phone',c.phone,'account_status',c.account_status,'registration_date',c.registration_date,
    'order_count',(select count(*) from orders o where o.customer_id=c.id)) order by c.registration_date desc) from customers c),'[]'::jsonb);
end $$;

create function public.admin_set_customer_status(p_id uuid, p_status text) returns void language plpgsql security definer set search_path=public as $$
begin
  perform _need(array[]::text[]);
  if _role()<>'SuperAdmin' then raise exception 'FORBIDDEN'; end if;
  if p_status not in ('Active','Deactivated') then raise exception 'VALIDATION'; end if;
  update customers set account_status=p_status where id=p_id;
end $$;

create function public.admin_list() returns jsonb language plpgsql security definer set search_path=public as $$
begin
  perform _need(array[]::text[]);
  if _role()<>'SuperAdmin' then raise exception 'FORBIDDEN'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'email',email,'role',role,'status',status,'created_at',created_at) order by created_at) from admins),'[]'::jsonb);
end $$;

create function public._make_user(p_email text, p_password text, p_meta jsonb) returns uuid language plpgsql security definer set search_path=public, extensions as $$
declare uid uuid := gen_random_uuid();
begin
  insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,
     confirmation_token,recovery_token,email_change_token_new,email_change,email_change_token_current,phone_change,phone_change_token,reauthentication_token)
  values ('00000000-0000-0000-0000-000000000000',uid,'authenticated','authenticated',lower(p_email),crypt(p_password,gen_salt('bf')),now(),
     '{"provider":"email","providers":["email"]}'::jsonb,p_meta,now(),now(),'','','','','','','','');
  insert into auth.identities(id,user_id,provider_id,provider,identity_data,last_sign_in_at,created_at,updated_at)
  values (gen_random_uuid(),uid,uid::text,'email',jsonb_build_object('sub',uid::text,'email',lower(p_email),'email_verified',true),now(),now(),now());
  return uid;
end $$;

create function public.admin_create(p_name text, p_email text, p_password text, p_role text) returns uuid language plpgsql security definer set search_path=public as $$
declare uid uuid;
begin
  perform _need(array[]::text[]);
  if _role()<>'SuperAdmin' then raise exception 'FORBIDDEN'; end if;
  if length(trim(coalesce(p_name,'')))=0 or coalesce(p_email,'') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'VALIDATION'; end if;
  if p_role not in ('SuperAdmin','InventoryAdmin','OrderAdmin') then raise exception 'VALIDATION'; end if;
  if not _pw_ok(p_password) then raise exception 'PW_RULE'; end if;
  if exists(select 1 from auth.users where lower(email)=lower(trim(p_email))) then raise exception 'EMAIL_TAKEN'; end if;
  uid := _make_user(trim(p_email),p_password,jsonb_build_object('kind','admin'));
  insert into admins(id,name,email,role) values (uid,trim(p_name),lower(trim(p_email)),p_role);
  return uid;
end $$;

create function public._active_sa_count(except_id uuid) returns int language sql stable security definer set search_path=public as $$
  select count(*)::int from admins where role='SuperAdmin' and status='Active' and id<>coalesce(except_id,'00000000-0000-0000-0000-000000000000')
$$;

create function public.admin_update(p_id uuid, p_name text, p_email text, p_role text) returns void language plpgsql security definer set search_path=public as $$
declare cur admins; em text;
begin
  perform _need(array[]::text[]);
  if _role()<>'SuperAdmin' then raise exception 'FORBIDDEN'; end if;
  select * into cur from admins where id=p_id;
  if not found then raise exception 'NOT_FOUND'; end if;
  if length(trim(coalesce(p_name,'')))=0 or coalesce(p_email,'') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or p_role not in ('SuperAdmin','InventoryAdmin','OrderAdmin') then raise exception 'VALIDATION'; end if;
  if cur.role='SuperAdmin' and p_role<>'SuperAdmin' and cur.status='Active' and _active_sa_count(p_id)=0 then raise exception 'LAST_SUPER_ADMIN'; end if;
  em := lower(trim(p_email));
  if em<>cur.email then
    if exists(select 1 from auth.users where lower(email)=em) then raise exception 'EMAIL_TAKEN'; end if;
    update auth.users set email=em, updated_at=now() where id=p_id;
    update auth.identities set identity_data=jsonb_set(identity_data,'{email}',to_jsonb(em)), updated_at=now() where user_id=p_id and provider='email';
  end if;
  update admins set name=trim(p_name), email=em, role=p_role where id=p_id;
end $$;

create function public.admin_set_status(p_id uuid, p_status text) returns void language plpgsql security definer set search_path=public as $$
declare cur admins;
begin
  perform _need(array[]::text[]);
  if _role()<>'SuperAdmin' then raise exception 'FORBIDDEN'; end if;
  if p_status not in ('Active','Deactivated') then raise exception 'VALIDATION'; end if;
  select * into cur from admins where id=p_id;
  if not found then raise exception 'NOT_FOUND'; end if;
  if p_status='Deactivated' and cur.role='SuperAdmin' and cur.status='Active' and _active_sa_count(p_id)=0 then raise exception 'LAST_SUPER_ADMIN'; end if;
  update admins set status=p_status where id=p_id;
end $$;

create function public.admin_stats() returns jsonb language plpgsql security definer set search_path=public as $$
declare r text;
begin
  perform _need(array['InventoryAdmin','OrderAdmin']);
  r := _role();
  return jsonb_build_object(
    'orders_by_status',(select coalesce(jsonb_object_agg(status,n),'{}'::jsonb) from (select status,count(*) n from orders group by status) s),
    'revenue',(select coalesce(sum(subtotal),0) from orders where status in ('Confirmed','Shipped','Delivered')),
    'customers',(select count(*) from customers),
    'books',(select count(*) from books where not is_archived),
    'archived_books',(select count(*) from books where is_archived),
    'low_stock',(select count(*) from books where not is_archived and stock_quantity>0 and stock_quantity<=5),
    'out_of_stock',(select count(*) from books where not is_archived and stock_quantity=0),
    'daily',(select coalesce(jsonb_agg(jsonb_build_object('day',d,'orders',coalesce(n,0),'total',coalesce(t,0)) order by d),'[]'::jsonb)
             from generate_series(current_date-13,current_date,'1 day') d left join (select created_at::date dd,count(*) n,sum(subtotal) t from orders group by 1) x on x.dd=d::date),
    'top_books',(select coalesce(jsonb_agg(jsonb_build_object('title',title,'qty',q) order by q desc),'[]'::jsonb)
             from (select oi.book_title_snapshot title,sum(oi.quantity) q from order_items oi join orders o on o.id=oi.order_id where o.status<>'Cancelled' group by 1 order by 2 desc limit 5) t));
end $$;

-- ===== grants =====
grant execute on function public._role(), public._is_active_customer() to anon, authenticated;
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
           where n.nspname='public' and p.proname not like '\_%' loop
    execute format('grant execute on function %s to authenticated', f.sig);
  end loop;
end $$;
grant execute on function public.request_password_reset(text), public.reset_password(text,text) to anon, authenticated;
