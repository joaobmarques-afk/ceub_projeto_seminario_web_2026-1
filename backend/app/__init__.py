"""Fábrica da aplicação Flask - API de Eventos Acadêmicos do CEUB."""
import logging
import os
import secrets

from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.security import generate_password_hash

from .models import db
from .routes import eventos_bp
from .security import LimiteTentativas, aplicar_cabecalhos, auth_bp
from .seed import popular_exemplos

SENHA_PADRAO_DEV = "ceub2026"
ORIGENS_PADRAO = "http://localhost:5173,http://127.0.0.1:5173"


def _configuracao_padrao() -> dict:
    senha = os.getenv("ADMIN_PASSWORD")
    if not senha:
        logging.getLogger("ceub_eventos").warning(
            "ADMIN_PASSWORD não definida: usando a senha padrão de desenvolvimento. "
            "Defina ADMIN_PASSWORD (e SECRET_KEY) em produção."
        )
        senha = SENHA_PADRAO_DEV
    return {
        "SQLALCHEMY_DATABASE_URI": os.getenv("DATABASE_URL", "sqlite:///eventos.db"),
        "SQLALCHEMY_TRACK_MODIFICATIONS": False,
        "SEED_DEMO": os.getenv("SEED_DEMO") == "1",
        # Segredos vêm do ambiente; sem SECRET_KEY, gera uma aleatória a cada início
        "SECRET_KEY": os.getenv("SECRET_KEY") or secrets.token_hex(32),
        "ADMIN_USUARIO": os.getenv("ADMIN_USER", "admin"),
        "ADMIN_SENHA_HASH": generate_password_hash(senha),
        "TOKEN_VALIDADE": int(os.getenv("TOKEN_VALIDADE", "3600")),  # segundos
        "CORS_ORIGENS": os.getenv("CORS_ORIGINS", ORIGENS_PADRAO),
        "MAX_CONTENT_LENGTH": 16 * 1024,  # recusa corpos maiores que 16 KB
        "LOGIN_MAX_TENTATIVAS": 5,
        "LOGIN_JANELA": 300,
    }


def create_app(config: dict | None = None) -> Flask:
    app = Flask(__name__)
    app.config.update(_configuracao_padrao())
    if config:
        if "ADMIN_SENHA" in config:
            config = {**config, "ADMIN_SENHA_HASH": generate_password_hash(config["ADMIN_SENHA"])}
        app.config.update(config)

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    app.json.ensure_ascii = False  # acentos legíveis no JSON (ex.: "Computação")

    origens = [o.strip() for o in app.config["CORS_ORIGENS"].split(",") if o.strip()]
    CORS(app, origins=origens, allow_headers=["Content-Type", "Authorization"])

    app.extensions["limite_login"] = LimiteTentativas(
        app.config["LOGIN_MAX_TENTATIVAS"], app.config["LOGIN_JANELA"]
    )
    db.init_app(app)
    app.register_blueprint(eventos_bp, url_prefix="/api/eventos")
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.after_request(aplicar_cabecalhos)

    @app.get("/api/health")
    def health():
        return jsonify(status="ok")

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify(erro="Recurso não encontrado"), 404

    @app.errorhandler(405)
    def method_not_allowed(_err):
        return jsonify(erro="Método não permitido"), 405

    @app.errorhandler(413)
    def too_large(_err):
        return jsonify(erro="Requisição grande demais"), 413

    @app.errorhandler(500)
    def internal_error(_err):
        # Nunca expõe detalhes internos (stack trace) para o cliente
        return jsonify(erro="Erro interno do servidor"), 500

    with app.app_context():
        db.create_all()
        if app.config["SEED_DEMO"]:
            popular_exemplos()

    return app
