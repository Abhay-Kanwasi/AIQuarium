-- Database + user setup for AIQuarium
-- Usage (run from project root):
-- 1) Create role and database (run as postgres superuser):
--    sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname='aiquarium'" | grep -q 1 || \
--      sudo -u postgres psql -c "CREATE ROLE aiquarium WITH LOGIN PASSWORD 'aiquarium';"
--    sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='aiquarium'" | grep -q 1 || \
--      sudo -u postgres psql -c "CREATE DATABASE aiquarium OWNER aiquarium;"
--
-- 2) Run this script connected to the `aiquarium` database:
--    sudo -u postgres psql -d aiquarium -f backend/db_init.sql
--
-- Notes:
--  - We avoid DO blocks and dblink because CREATE DATABASE/ROLE cannot be run inside
--    transactional DO blocks on many Postgres installations.
--  - The two shell commands above are idempotent checks and will only create the
--    role/database if they do not already exist.

-- ---------------------------
-- Schema / Table creation
-- ---------------------------
CREATE TABLE IF NOT EXISTS public.app_user (
    id SERIAL PRIMARY KEY,
    username VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(256) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Grants: if you created the database owned by `aiquarium`, that role already has
-- full rights. These statements ensure explicit privileges for the sample table.
GRANT ALL PRIVILEGES ON TABLE public.app_user TO aiquarium;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO aiquarium;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO aiquarium;

-- End of script
-- Database + user setup for AIQuarium
-- Run as the postgres superuser (example below):
-- sudo -u postgres psql -f backend/db_init.sql

-- 1) Create role (user) with password
DO
$do$
BEGIN
   IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'aiquarium') THEN
      CREATE ROLE aiquarium WITH LOGIN PASSWORD 'aiquarium';
   END IF;
END
$do$;

-- 2) Create database owned by that role
DO
$do$
BEGIN
   IF NOT EXISTS (SELECT FROM pg_database WHERE datname = 'aiquarium') THEN
      PERFORM dblink_exec('dbname=postgres', 'CREATE DATABASE aiquarium OWNER aiquarium');
   END IF;
END
$do$;

-- Note: The above uses dblink_exec for idempotence when run inside psql.
-- If you don't have dblink installed, run the two statements below manually as postgres superuser:
-- CREATE ROLE aiquarium WITH LOGIN PASSWORD 'aiquarium';
-- CREATE DATABASE aiquarium OWNER aiquarium;

-- 3) Connect to the new database and create a sample user table
\connect aiquarium

CREATE TABLE IF NOT EXISTS public.app_user (
    id SERIAL PRIMARY KEY,
    username VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(256) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 4) Ensure privileges (owner already has full rights; these ensure future objects are covered)
GRANT ALL PRIVILEGES ON TABLE public.app_user TO aiquarium;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO aiquarium;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO aiquarium;

-- End of script
