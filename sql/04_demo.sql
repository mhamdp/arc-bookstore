
do $$
declare
  sa uuid; ia uuid; oa uuid; cu uuid[] := '{}'; u uuid; i int; j int; oid bigint; pid bigint; cust uuid; st text; b record; n int; q int; tot numeric; d timestamptz; pm text; rv int;
  names text[] := array['Demo Customer','Laila Fawzy','Karim Nassar','Salma Wexler','Omar Hartwell','Nadine Brandt','Youssef Zahran'];
  comments text[] := array['Loved it, could not put it down.','Beautifully written and well paced.','Good, but the ending felt rushed.','A pleasant surprise. Highly recommended.','Exactly what I was looking for.','Great gift idea, arrived in perfect condition.','Thoughtful and warm. I will read it again.','Solid read with a few memorable moments.','Not for me, but well made.','Clear, practical and easy to follow.'];
begin
  sa := public._make_user('super@arcbooks.demo','Is0stC3TMfCo',jsonb_build_object('kind','admin'));
  insert into public.admins(id,name,email,role) values (sa,'Nadia Super Admin','super@arcbooks.demo','SuperAdmin');
  ia := public._make_user('inventory@arcbooks.demo','ImdAoD3pmwS2',jsonb_build_object('kind','admin'));
  insert into public.admins(id,name,email,role) values (ia,'Ibrahim Inventory','inventory@arcbooks.demo','InventoryAdmin');
  oa := public._make_user('orders@arcbooks.demo','WbTe8A75tnzM',jsonb_build_object('kind','admin'));
  insert into public.admins(id,name,email,role) values (oa,'Olivia Orders','orders@arcbooks.demo','OrderAdmin');
  for i in 1..array_length(names,1) loop
    u := public._make_user(case when i=1 then 'customer@arcbooks.demo' else 'reader'||i||'@arcbooks.demo' end, case when i=1 then 'uykIPD8PKrhS' else 'Reader2026x'||i end,
          jsonb_build_object('kind','customer','name',names[i],'phone','+2010'||(10000000+i*1234567)::text));
    cu := cu || u;
    insert into public.addresses(customer_id,recipient_name,phone,address_line,city) values (u,names[i],'+2010'||(10000000+i*1234567)::text,(10+i)||' Garden Street, Apt '||(i*3),(array['Cairo','Alexandria','Giza','Mansoura','Assiut','Luxor','Tanta'])[i]);
  end loop;
  for i in 1..46 loop
    cust := cu[1 + (i % array_length(cu,1))];
    d := now() - ((46-i)*0.45 || ' days')::interval;
    st := case when i<=24 then 'Delivered' when i<=30 then 'Shipped' when i<=36 then 'Confirmed' when i<=42 then 'Pending' else 'Cancelled' end;
    pm := case when random()<0.5 then 'COD' else 'SimulatedOnline' end;
    insert into public.orders(customer_id,status,subtotal,ship_recipient_name,ship_phone,ship_address_line,ship_city,created_at,updated_at)
      select cust,st,0,a.recipient_name,a.phone,a.address_line,a.city,d,d from public.addresses a where a.customer_id=cust limit 1 returning id into oid;
    tot := 0;
    for b in select id,title,price from public.books where not is_archived and stock_quantity>=12 order by random() limit (1+floor(random()*3))::int loop
      q := 1+floor(random()*2)::int;
      insert into public.order_items(order_id,book_id,book_title_snapshot,unit_price_snapshot,quantity) values (oid,b.id,b.title,b.price,q);
      tot := tot + b.price*q;
      if st in ('Confirmed','Shipped','Delivered') then
        perform set_config('app.stock_op','on',true);
        update public.books set stock_quantity=stock_quantity-q where id=b.id;
        perform set_config('app.stock_op','off',true);
      end if;
    end loop;
    update public.orders set subtotal=tot where id=oid;
    insert into public.payments(customer_id,order_id,method,status,amount,idempotency_key,transaction_reference,is_simulated,created_at,updated_at)
      values (cust,oid,pm,
        case when st='Cancelled' then (case when pm='COD' then 'Voided' else 'Refunded' end)
             when pm='COD' then (case when st='Delivered' then 'Paid' else 'Pending' end) else 'Paid' end,
        tot,'seed-'||oid,case when pm='SimulatedOnline' then 'SIM-'||lpad(oid::text,8,'0') end,pm='SimulatedOnline',d,d);
    insert into public.order_status_history(order_id,from_status,to_status,changed_at) values (oid,null,'Pending',d);
    if st in ('Confirmed','Shipped','Delivered') then insert into public.order_status_history(order_id,from_status,to_status,changed_by_admin_id,changed_at) values (oid,'Pending','Confirmed',oa,d+interval '3 hours'); end if;
    if st in ('Shipped','Delivered') then insert into public.order_status_history(order_id,from_status,to_status,changed_by_admin_id,changed_at) values (oid,'Confirmed','Shipped',oa,d+interval '1 day'); end if;
    if st='Delivered' then insert into public.order_status_history(order_id,from_status,to_status,changed_by_admin_id,changed_at) values (oid,'Shipped','Delivered',oa,d+interval '3 days'); end if;
    if st='Cancelled' then insert into public.order_status_history(order_id,from_status,to_status,changed_by_admin_id,changed_at) values (oid,'Pending','Cancelled',null,d+interval '2 hours'); end if;
    if st='Pending' then
      insert into public.notifications(admin_id,type,message,related_order_id,created_at) values (oa,'new_order','New order #'||oid||' (EGP '||tot||')',oid,d);
      insert into public.notifications(admin_id,type,message,related_order_id,created_at) values (sa,'new_order','New order #'||oid||' (EGP '||tot||')',oid,d);
    end if;
    insert into public.notifications(customer_id,type,message,related_order_id,is_read,created_at) values (cust,'order_status','Order #'||oid||' is '||lower(st)||'.',oid,st in ('Delivered','Cancelled'),d+interval '1 hour');
    if st='Delivered' then
      for b in select book_id from public.order_items where order_id=oid loop
        if random()<0.8 then
          rv := (array[5,5,5,4,4,4,3,2])[1+floor(random()*8)::int];
          insert into public.reviews(customer_id,book_id,rating,comment,created_at,updated_at) values (cust,b.book_id,rv,case when random()<0.85 then comments[1+floor(random()*array_length(comments,1))::int] end,d+interval '5 days',d+interval '5 days') on conflict do nothing;
        end if;
      end loop;
    end if;
  end loop;
  insert into public.notifications(admin_id,type,message,created_at) select ia,'low_stock',title||' is low on stock ('||stock_quantity||' left).',now() from public.books where stock_quantity between 1 and 5 and not is_archived limit 4;
end $$;
