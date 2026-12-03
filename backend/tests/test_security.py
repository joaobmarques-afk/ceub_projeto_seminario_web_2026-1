"""Testes de segurança (OWASP Top 10)."""
import logging

import pytest
from itsdangerous import URLSafeTimedSerializer

from app import SENHA_PADRAO_DEV, create_app
from app.models import Evento, db
from app.security import LimiteTentativas

from .conftest import SENHA_TESTE


# ---------- A01: controle de acesso ----------

@pytest.mark.parametrize("metodo, url", [
    ("post", "/api/eventos"),
    ("put", "/api/eventos/1"),
    ("delete", "/api/eventos/1"),
])
def test_escrita_sem_login_e_bloqueada(anonimo, metodo, url):
    resp = getattr(anonimo, metodo)(url, json={"titulo": "x"})
    assert resp.status_code == 401
    assert resp.get_json()["erro"] == "Faça login para continuar"


def test_leitura_e_publica(anonimo):
    assert anonimo.get("/api/eventos").status_code == 200


@pytest.mark.parametrize("cabecalho", ["Bearer token-falso", "Basic abc", "Bearer", ""])
def test_token_invalido_e_recusado(anonimo, cabecalho):
    resp = anonimo.post("/api/eventos", json={}, headers={"Authorization": cabecalho})
    assert resp.status_code == 401


def test_token_expirado_e_recusado(app, anonimo):
    app.config["TOKEN_VALIDADE"] = -1  # qualquer token já nasce vencido
    token = anonimo.post("/api/auth/login", json={"usuario": "admin", "senha": SENHA_TESTE}).get_json()["token"]
    resp = anonimo.delete("/api/eventos/1", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 401


def test_token_assinado_com_outra_chave_e_recusado(anonimo):
    falso = URLSafeTimedSerializer("chave-do-atacante", salt="ceub-eventos-auth").dumps({"usuario": "admin"})
    resp = anonimo.post("/api/eventos", json={}, headers={"Authorization": f"Bearer {falso}"})
    assert resp.status_code == 401


# ---------- A07: autenticação ----------

def test_login_correto_devolve_token(anonimo):
    resp = anonimo.post("/api/auth/login", json={"usuario": "admin", "senha": SENHA_TESTE})
    assert resp.status_code == 200
    corpo = resp.get_json()
    assert corpo["usuario"] == "admin" and corpo["token"] and corpo["expira_em"] == 3600


@pytest.mark.parametrize("credenciais", [
    {"usuario": "admin", "senha": "errada"},
    {"usuario": "outro", "senha": SENHA_TESTE},
])
def test_login_errado_tem_mensagem_generica(anonimo, credenciais, caplog):
    with caplog.at_level(logging.WARNING, logger="ceub_eventos"):
        resp = anonimo.post("/api/auth/login", json=credenciais)
    assert resp.status_code == 401
    assert resp.get_json()["erro"] == "Usuário ou senha inválidos"
    assert "Falha de login" in caplog.text  # A09: falha registrada no log


@pytest.mark.parametrize("corpo", [None, ["lista"], {"usuario": 1, "senha": 2}, {"usuario": "admin"}])
def test_login_com_corpo_invalido(anonimo, corpo):
    resp = anonimo.post("/api/auth/login", json=corpo) if corpo is not None else anonimo.post("/api/auth/login")
    assert resp.status_code == 400


def test_senha_nao_fica_em_texto_puro(app):
    assert SENHA_TESTE not in app.config["ADMIN_SENHA_HASH"]


# ---------- A04: limite de tentativas ----------

def test_login_bloqueado_apos_5_falhas(anonimo):
    for _ in range(5):
        assert anonimo.post("/api/auth/login", json={"usuario": "admin", "senha": "x"}).status_code == 401
    bloqueado = anonimo.post("/api/auth/login", json={"usuario": "admin", "senha": SENHA_TESTE})
    assert bloqueado.status_code == 429


def test_limite_libera_depois_da_janela_e_apos_sucesso():
    agora = [0.0]
    limite = LimiteTentativas(maximo=2, janela=60, relogio=lambda: agora[0])
    limite.registrar_falha("ip")
    limite.registrar_falha("ip")
    assert limite.bloqueado("ip")
    agora[0] = 61
    assert not limite.bloqueado("ip")
    limite.registrar_falha("ip")
    limite.limpar("ip")
    assert not limite.bloqueado("ip")


# ---------- A03: injeção ----------

def test_busca_com_sql_injection_nao_afeta_o_banco(app, client, evento_criado):
    resp = client.get("/api/eventos?busca=' OR 1=1; DROP TABLE eventos; --")
    assert resp.status_code == 200 and resp.get_json() == []
    with app.app_context():
        assert Evento.query.count() == 1  # tabela intacta


def test_html_e_guardado_como_texto(client, evento_valido):
    xss = "<script>alert('x')</script>"
    criado = client.post("/api/eventos", json={**evento_valido, "titulo": xss}).get_json()
    assert criado["titulo"] == xss
    resp = client.get(f"/api/eventos/{criado['id']}")
    assert resp.content_type == "application/json"  # navegador não interpreta como HTML


def test_busca_muito_longa_e_truncada(client):
    assert client.get("/api/eventos?busca=" + "a" * 5000).status_code == 200


# ---------- A05: configuração ----------

def test_cabecalhos_de_seguranca(anonimo):
    resp = anonimo.get("/api/health")
    assert resp.headers["X-Content-Type-Options"] == "nosniff"
    assert resp.headers["X-Frame-Options"] == "DENY"
    assert resp.headers["Referrer-Policy"] == "no-referrer"
    assert "default-src 'none'" in resp.headers["Content-Security-Policy"]
    assert "Strict-Transport-Security" not in resp.headers


def test_hsts_em_https(anonimo):
    resp = anonimo.get("/api/health", base_url="https://localhost")
    assert resp.headers["Strict-Transport-Security"].startswith("max-age=")


def test_cors_so_libera_origens_configuradas(anonimo):
    ok = anonimo.get("/api/eventos", headers={"Origin": "http://localhost:5173"})
    assert ok.headers.get("Access-Control-Allow-Origin") == "http://localhost:5173"
    estranho = anonimo.get("/api/eventos", headers={"Origin": "https://site-malicioso.com"})
    assert "Access-Control-Allow-Origin" not in estranho.headers


def test_corpo_grande_demais_e_recusado(client):
    resp = client.post("/api/eventos", data="x" * (20 * 1024), content_type="application/json")
    assert resp.status_code == 413
    assert resp.get_json()["erro"] == "Requisição grande demais"


def test_erro_interno_nao_expoe_detalhes(app):
    app.config["PROPAGATE_EXCEPTIONS"] = False

    @app.get("/api/quebra")
    def quebra():
        raise RuntimeError("segredo interno")

    resp = app.test_client().get("/api/quebra")
    assert resp.status_code == 500
    assert resp.get_json() == {"erro": "Erro interno do servidor"}
    assert "segredo" not in resp.get_data(as_text=True)


def test_senha_padrao_so_sem_variavel_de_ambiente(monkeypatch, caplog):
    monkeypatch.delenv("ADMIN_PASSWORD", raising=False)
    monkeypatch.setenv("DATABASE_URL", "sqlite:///:memory:")
    with caplog.at_level(logging.WARNING, logger="ceub_eventos"):
        app = create_app()
    assert "ADMIN_PASSWORD não definida" in caplog.text
    resp = app.test_client().post("/api/auth/login", json={"usuario": "admin", "senha": SENHA_PADRAO_DEV})
    assert resp.status_code == 200
    with app.app_context():
        db.session.remove()
        db.engine.dispose()


def test_senha_vem_da_variavel_de_ambiente(monkeypatch):
    monkeypatch.setenv("ADMIN_PASSWORD", "senha-forte-do-ambiente")
    monkeypatch.setenv("DATABASE_URL", "sqlite:///:memory:")
    app = create_app()
    c = app.test_client()
    assert c.post("/api/auth/login", json={"usuario": "admin", "senha": SENHA_PADRAO_DEV}).status_code == 401
    assert c.post("/api/auth/login", json={"usuario": "admin", "senha": "senha-forte-do-ambiente"}).status_code == 200
    with app.app_context():
        db.session.remove()
        db.engine.dispose()


def test_alteracoes_sao_registradas_no_log(client, evento_valido, caplog):
    with caplog.at_level(logging.INFO, logger="ceub_eventos"):
        criado = client.post("/api/eventos", json=evento_valido).get_json()
        client.put(f"/api/eventos/{criado['id']}", json={"vagas": 10})
        client.delete(f"/api/eventos/{criado['id']}")
    for acao in ("criado", "atualizado", "excluído"):
        assert f"Evento {acao}" in caplog.text
