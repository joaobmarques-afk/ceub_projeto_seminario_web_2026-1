"""Testes dos eventos de exemplo (usados na versão publicada)."""
from datetime import date

from app import create_app
from app.models import Evento, db
from app.seed import EXEMPLOS, popular_exemplos


def test_seed_popula_banco_vazio_uma_vez(app):
    with app.app_context():
        assert popular_exemplos(hoje=date(2027, 1, 1)) == len(EXEMPLOS)
        assert popular_exemplos() == 0  # não duplica
        primeiro = Evento.query.order_by(Evento.data).first()
        assert primeiro.data == date(2027, 1, 11)


def test_sem_seed_demo_banco_comeca_vazio(app):
    with app.app_context():
        assert Evento.query.count() == 0


def test_seed_pela_variavel_de_ambiente(monkeypatch):
    monkeypatch.setenv("SEED_DEMO", "1")
    monkeypatch.setenv("DATABASE_URL", "sqlite:///:memory:")
    app = create_app()
    with app.app_context():
        assert Evento.query.count() == len(EXEMPLOS)
        db.session.remove()
        db.engine.dispose()
