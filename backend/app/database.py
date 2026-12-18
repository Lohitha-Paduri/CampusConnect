import os
import mysql.connector
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

DB_HOST = os.getenv("DB_HOST", "localhost")

DB_CONFIG = {
    "host": DB_HOST,
    "user": os.getenv("DB_USER", "root"),
    "password": os.getenv("DB_PASSWORD", "Lohitha@123#"),
    "database": os.getenv("DB_NAME", "campus_placement_db"),
    "port": int(os.getenv("DB_PORT", "3306")),
}

# Enable TLS for hosted databases such as TiDB Cloud
if DB_HOST not in ("localhost", "127.0.0.1"):
    ca_path = os.getenv("DB_SSL_CA")

    if not ca_path:
        raise RuntimeError("DB_SSL_CA must point to the TiDB CA certificate.")

    if not os.path.isabs(ca_path):
        ca_path = os.path.join(BASE_DIR, ca_path)

    DB_CONFIG.update({
        "ssl_ca": ca_path,
        "ssl_verify_cert": True,
        "ssl_verify_identity": True,
    })


def get_connection():
    return mysql.connector.connect(**DB_CONFIG)


def get_db():
    db = get_connection()
    try:
        yield db
    finally:
        db.close()