CREATE TABLE IF NOT EXISTS public.suppliers (
 supplier_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 supplier_name varchar(150) NOT NULL,
 contact_person varchar(100), phone varchar(20), email varchar(150), address text,
 status varchar(20) DEFAULT 'Active',
 created_at timestamptz DEFAULT CURRENT_TIMESTAMP
);
