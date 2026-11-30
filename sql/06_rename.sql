update auth.users set email = replace(email,'@arcbooks.demo','@shelfy.demo') where email like '%@arcbooks.demo';
update auth.identities set identity_data = jsonb_set(identity_data,'{email}',to_jsonb(replace(identity_data->>'email','@arcbooks.demo','@shelfy.demo'))), provider_id = replace(provider_id,'@arcbooks.demo','@shelfy.demo') where identity_data->>'email' like '%@arcbooks.demo';
update public.customers set email = replace(email,'@arcbooks.demo','@shelfy.demo') where email like '%@arcbooks.demo';
update public.admins set email = replace(email,'@arcbooks.demo','@shelfy.demo') where email like '%@arcbooks.demo';
select (select count(*) from auth.users where email like '%@shelfy.demo') u, (select count(*) from auth.users where email like '%arcbooks%') old;
