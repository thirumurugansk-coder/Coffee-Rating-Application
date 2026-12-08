import os
import sqlite3
from flask import Flask, jsonify, render_template

app = Flask(__name__)
DATABASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "coffee.db")

COFFEES = [
    ("Cappuccino",),
    ("Latte",),
    ("Espresso",),
    ("Mocha",),
    ("Americano",),
    ("Cold Brew",),
]


def get_db_connection():
    connection = sqlite3.connect(DATABASE, timeout=10)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    """Create the coffee table and add the starter coffees only once."""
    with get_db_connection() as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL UNIQUE,
                votes INTEGER NOT NULL DEFAULT 0 CHECK (votes >= 0)
            )
        """)
        count = connection.execute("SELECT COUNT(*) FROM items").fetchone()[0]
        if count == 0:
            connection.executemany(
                "INSERT INTO items (name, votes) VALUES (?, 0)", COFFEES
            )


def fetch_items():
    with get_db_connection() as connection:
        rows = connection.execute(
            "SELECT id, name, votes FROM items ORDER BY votes DESC, name ASC"
        ).fetchall()
    return [dict(row) for row in rows]


@app.route("/")
def home():
    return render_template("index.html")


@app.get("/items")
def get_items():
    """Return all coffees, sorted by vote count (highest first)."""
    return jsonify(fetch_items()), 200


@app.post("/items/<int:item_id>/vote")
def vote_for_item(item_id):
    """Add exactly one vote; an unknown item returns HTTP 404."""
    with get_db_connection() as connection:
        cursor = connection.execute(
            "UPDATE items SET votes = votes + 1 WHERE id = ?",
            (item_id,)
        )
        if cursor.rowcount == 0:
            return jsonify({"error": "Coffee item not found."}), 404

        row = connection.execute(
            "SELECT id, name, votes FROM items WHERE id = ?",
            (item_id,)
        ).fetchone()

    return jsonify(dict(row)), 200


@app.get("/health")
def health():
    return jsonify({"status": "ok"}), 200


initialize_database()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
