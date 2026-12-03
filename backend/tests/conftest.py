import pytest

from app import create_app
from app.models import db


SENHA_TESTE = "senha-de-teste"


@pytest.fixture
def app():
    app = create_app({
        "TESTING": True,
        "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
        "SECRET_KEY": "chave-de-teste",
        "ADMIN_SENHA": SENHA_TESTE,
    })
    yield app
    with app.app_context():
        db.session.remove()
        db.drop_all()
        db.engine.dispose()


@pytest.fixture
def anonimo(app):
    """Cliente sem login."""
    return app.test_client()


@pytest.fixture
def client(app):
    """Cliente já autenticado como administrador."""
    c = app.test_client()
    token = c.post("/api/auth/login", json={"usuario": "admin", "senha": SENHA_TESTE}).get_json()["token"]
    c.environ_base["HTTP_AUTHORIZATION"] = f"Bearer {token}"
    return c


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
