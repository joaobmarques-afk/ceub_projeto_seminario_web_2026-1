import pytest

from app import create_app
from app.models import db


@pytest.fixture
def app():
    app = create_app({"TESTING": True, "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:"})
    yield app
    with app.app_context():
        db.session.remove()
        db.drop_all()
        db.engine.dispose()


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def evento_valido():
    return {
        "titulo": "Semana de Tecnologia",
        "descricao": "Palestras e oficinas",
        "data": "2026-12-10",
        "local": "Auditório Bloco 3",
        "curso": "Ciência da Computação",
        "vagas": 150,
    }


@pytest.fixture
def evento_criado(client, evento_valido):
    return client.post("/api/eventos", json=evento_valido).get_json()
