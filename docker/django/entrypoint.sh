#!/bin/sh
set -e

if [ -n "$DATABASE_URL" ]; then
  echo "Waiting for the database to accept connections..."
  python - <<'PYEOF'
import os
import sys
import time

import environ

env = environ.Env()
db_config = env.db("DATABASE_URL")

import psycopg2

for attempt in range(30):
    try:
        conn = psycopg2.connect(
            dbname=db_config["NAME"],
            user=db_config["USER"],
            password=db_config["PASSWORD"],
            host=db_config["HOST"],
            port=db_config["PORT"],
        )
        conn.close()
        break
    except psycopg2.OperationalError:
        time.sleep(1)
else:
    sys.exit("Database never became available.")
PYEOF
  echo "Database is up."
fi

python manage.py migrate --noinput
python manage.py collectstatic --noinput

exec "$@"
