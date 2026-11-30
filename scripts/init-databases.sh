#!/bin/sh
set -eu

# AegisAI PostgreSQL Initialization Script
# Creates least-privilege application roles and isolated databases for all 5 PostgreSQL services.
# Reads passwords from environment variables; never prints secrets; does not overwrite existing roles.

require_env() {
  var_name="$1"
  eval "var_val=\${$var_name:-}"
  if [ -z "$var_val" ]; then
    echo "ERROR: Required environment variable $var_name is not set." >&2
    exit 1
  fi
}

require_env "POSTGRES_IDENTITY_PASSWORD"
require_env "POSTGRES_GATEWAY_PASSWORD"
require_env "POSTGRES_PRIVACY_PASSWORD"
require_env "POSTGRES_POLICY_PASSWORD"
require_env "POSTGRES_MODEL_PASSWORD"

create_role_and_db() {
  role_name="$1"
  db_name="$2"
  role_pass="$3"

  role_exists=$(psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "postgres" -tAc \
    "SELECT 1 FROM pg_roles WHERE rolname = '$role_name'")

  if [ "$role_exists" != "1" ]; then
    psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "postgres" \
      -v rname="$role_name" -v rpass="$role_pass" <<'EOSQL'
SELECT format('CREATE ROLE %I WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT PASSWORD %L', :'rname', :'rpass')
\gexec
EOSQL
    echo "Created role: $role_name"
  else
    echo "Role already exists, preserving credentials: $role_name"
  fi

  db_exists=$(psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "postgres" -tAc \
    "SELECT 1 FROM pg_database WHERE datname = '$db_name'")

  if [ "$db_exists" != "1" ]; then
    psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "postgres" \
      -v dname="$db_name" -v rname="$role_name" <<'EOSQL'
SELECT format('CREATE DATABASE %I OWNER %I', :'dname', :'rname')
\gexec
EOSQL
    echo "Created database: $db_name (owner: $role_name)"
  else
    echo "Database already exists: $db_name"
  fi

  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$db_name" \
    -v rname="$role_name" -v dname="$db_name" <<'EOSQL'
SELECT format('REVOKE ALL ON DATABASE %I FROM PUBLIC', :'dname')
\gexec
SELECT format('GRANT CONNECT, TEMPORARY ON DATABASE %I TO %I', :'dname', :'rname')
\gexec
SELECT format('GRANT ALL ON SCHEMA public TO %I', :'rname')
\gexec
EOSQL
}

create_role_and_db "aegis_identity_user" "aegis_identity" "$POSTGRES_IDENTITY_PASSWORD"
create_role_and_db "aegis_gateway_user"  "aegis_gateway"  "$POSTGRES_GATEWAY_PASSWORD"
create_role_and_db "aegis_privacy_user"  "aegis_privacy"  "$POSTGRES_PRIVACY_PASSWORD"
create_role_and_db "aegis_policy_user"   "aegis_policy"   "$POSTGRES_POLICY_PASSWORD"
create_role_and_db "aegis_model_user"    "aegis_model"    "$POSTGRES_MODEL_PASSWORD"

echo "PostgreSQL initialization completed successfully."

