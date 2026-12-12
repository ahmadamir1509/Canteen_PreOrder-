"""Flask entry point for the University Canteen Pre-Order Management System."""

from pathlib import Path
import sys

# Ensure project root is on sys.path when executed as `python backend/app.py`
ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS

from backend.config import Config
from backend.mongo_db import get_mongo_db
from backend.oracle_db import query_one
from backend.routes.auth_routes import auth_bp
from backend.routes.feedback_routes import feedback_bp
from backend.routes.menu_routes import menu_bp
from backend.routes.order_routes import order_bp
from backend.routes.report_routes import report_bp


def create_app():
    """Application factory creating and configuring the Flask instance."""
    app = Flask(
        __name__,
        static_folder=str(Config.FRONTEND_DIR),
        static_url_path="",
    )
    app.config["SECRET_KEY"] = Config.SECRET_KEY

    # Allow credentials from localhost/127.0.0.1 dev servers (e.g., http.server :8000)
    CORS(
        app,
        resources={r"/api/*": {"origins": r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$"}},
        supports_credentials=True,
    )

    # Register API blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(menu_bp)
    app.register_blueprint(order_bp)
    app.register_blueprint(feedback_bp)
    app.register_blueprint(report_bp)

    @app.get("/api/health")
    def health_check():
        """Report connectivity status for Oracle Database and MongoDB."""
        status = {"flask": "ok", "oracle": "error", "mongodb": "error"}
        try:
            row = query_one("SELECT 1 AS ok FROM DUAL")
            if row and row.get("ok") == 1:
                status["oracle"] = "ok"
        except Exception as exc:
            status["oracle"] = f"error: {exc}"

        try:
            mongo_db = get_mongo_db()
            mongo_db.command("ping")
            status["mongodb"] = "ok"
        except Exception as exc:
            status["mongodb"] = f"error: {exc}"

        code = 200 if status["oracle"] == "ok" and status["mongodb"] == "ok" else 503
        return jsonify(status), code

    # Serve frontend pages cleanly when opening http://127.0.0.1:5000/
    @app.get("/")
    def serve_index():
        return send_from_directory(app.static_folder, "index.html")

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "Endpoint or resource not found."}), 404

    @app.errorhandler(405)
    def method_not_allowed(_err):
        return jsonify({"error": "HTTP method not allowed."}), 405

    @app.errorhandler(500)
    def internal_error(_err):
        return jsonify({"error": "Internal server error."}), 500

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
