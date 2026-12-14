"""Migrate a fresh hosted database and grant the application a limited role."""

import os
from alembic import command
from alembic.config import Config
import psycopg
from psycopg import sql
from sqlalchemy.engine import make_url


def main():
    admin = os.environ["DATABASE_ADMIN_URL"]
    password = os.environ["APP_DATABASE_PASSWORD"]
    url = make_url(admin)
    if url.get_backend_name() not in ("postgresql", "postgres"):
        raise RuntimeError("PostgreSQL required")
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", admin.replace("%", "%%"))
    command.upgrade(config, "head")
    with psycopg.connect(
        host=url.host, port=url.port or 5432, user=url.username,
        password=url.password, dbname=url.database,
    ) as connection:
        exists = connection.execute(
            "SELECT 1 FROM pg_roles WHERE rolname = %s", ("fitvision_app",),
        ).fetchone()
        if not exists:
            connection.execute(sql.SQL("CREATE ROLE fitvision_app LOGIN PASSWORD {}").format(sql.Literal(password)))
        connection.execute(sql.SQL("GRANT CONNECT ON DATABASE {} TO fitvision_app").format(sql.Identifier(url.database)))
        connection.execute("GRANT USAGE ON SCHEMA public TO fitvision_app")
        connection.execute("GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO fitvision_app")
        connection.execute("GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO fitvision_app")
        connection.execute("REVOKE ALL ON alembic_version FROM fitvision_app")
    print("Migrations and application grants complete")


if __name__ == "__main__":
    main()
