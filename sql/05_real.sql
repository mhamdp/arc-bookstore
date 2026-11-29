update public.order_items oi set book_title_snapshot=b.title from public.books b where b.id=oi.book_id;
create index if not exists books_title_idx on public.books (lower(title));
create index if not exists books_cat_idx on public.books (category_id);
create or replace function public.admin_books_page(p_q text, p_filter text, p_offset int, p_limit int) returns jsonb language plpgsql security definer set search_path=public as $$
declare tot int; rows jsonb; q text := '%'||lower(coalesce(trim(p_q),''))||'%';
begin
  perform _need(array['InventoryAdmin']);
  select count(*) into tot from books b where
    (lower(b.title) like q or lower(b.author) like q or coalesce(b.isbn,'') like q) and
    (case coalesce(p_filter,'active') when 'all' then true when 'active' then not b.is_archived when 'archived' then b.is_archived
      when 'low' then not b.is_archived and b.stock_quantity between 1 and 5 when 'out' then not b.is_archived and b.stock_quantity=0 else true end);
  select coalesce(jsonb_agg(x),'[]'::jsonb) into rows from (
    select jsonb_build_object('id',b.id,'title',b.title,'author',b.author,'description',b.description,'cover_image',b.cover_image,
      'category_id',b.category_id,'category_name',c.name,'price',b.price,'stock_quantity',b.stock_quantity,'isbn',b.isbn,'publication_date',b.publication_date,'is_archived',b.is_archived) x
    from books b join categories c on c.id=b.category_id where
    (lower(b.title) like q or lower(b.author) like q or coalesce(b.isbn,'') like q) and
    (case coalesce(p_filter,'active') when 'all' then true when 'active' then not b.is_archived when 'archived' then b.is_archived
      when 'low' then not b.is_archived and b.stock_quantity between 1 and 5 when 'out' then not b.is_archived and b.stock_quantity=0 else true end)
    order by (case when p_filter in ('low','out') then b.stock_quantity else 0 end), b.id desc offset greatest(p_offset,0) limit least(greatest(p_limit,1),100)) s;
  return jsonb_build_object('total',tot,'rows',rows);
end $$;
grant execute on function public.admin_books_page(text,text,int,int) to authenticated;
select (select count(*) from books) b, (select count(*) from categories) c, (select count(*) from public.order_items where book_title_snapshot is null) n;
