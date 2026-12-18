import os

import mysql.connector
from dotenv import load_dotenv

load_dotenv()

DB_CONFIG = {
    "host": os.getenv("DB_HOST", "localhost"),
    "user": os.getenv("DB_USER", "root"),
    "password": os.getenv("DB_PASSWORD", "Lohitha@123#"),
    "database": os.getenv("DB_NAME", "campus_placement_db"),
}


def get_connection():
    return mysql.connector.connect(**DB_CONFIG)


def get_db():
    db = get_connection()
    try:
        yield db
    finally:
        db.close()
