"""Fábrica da aplicação Flask - API de Eventos Acadêmicos do CEUB."""
import os

from flask import Flask, jsonify
from flask_cors import CORS

from .models import db
from .routes import eventos_bp
from .seed import popular_exemplos


def create_app(config: dict | None = None) -> Flask:
    app = Flask(__name__)
    app.config.update(
        SQLALCHEMY_DATABASE_URI=os.getenv("DATABASE_URL", "sqlite:///eventos.db"),
        SQLALCHEMY_TRACK_MODIFICATIONS=False,
        JSON_AS_ASCII=False,
        SEED_DEMO=os.getenv("SEED_DEMO") == "1",
    )
    if config:
        app.config.update(config)

    CORS(app)
    db.init_app(app)
    app.register_blueprint(eventos_bp, url_prefix="/api/eventos")

    @app.get("/api/health")
    def health():
        return jsonify(status="ok")

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify(erro="Recurso não encontrado"), 404

    @app.errorhandler(405)
    def method_not_allowed(_err):
        return jsonify(erro="Método não permitido"), 405

    with app.app_context():
        db.create_all()
        if app.config["SEED_DEMO"]:
            popular_exemplos()

    return app
