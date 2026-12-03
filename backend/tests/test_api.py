"""Testes de integração das rotas da API."""


def test_health(client):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.get_json() == {"status": "ok"}


def test_listar_vazio(client):
    resp = client.get("/api/eventos")
    assert resp.status_code == 200
    assert resp.get_json() == []


def test_criar_evento(client, evento_valido):
    resp = client.post("/api/eventos", json=evento_valido)
    assert resp.status_code == 201
    corpo = resp.get_json()
    assert corpo["id"] == 1
    assert corpo["titulo"] == "Semana de Tecnologia"
    assert corpo["data"] == "2026-12-10"


def test_criar_evento_invalido(client):
    resp = client.post("/api/eventos", json={"titulo": ""})
    assert resp.status_code == 400
    erros = resp.get_json()["erros"]
    assert set(erros) == {"titulo", "data", "local", "curso", "vagas"}


def test_criar_sem_json(client):
    resp = client.post("/api/eventos", data="texto", content_type="text/plain")
    assert resp.status_code == 400
    assert "geral" in resp.get_json()["erros"]


def test_detalhar(client, evento_criado):
    resp = client.get(f"/api/eventos/{evento_criado['id']}")
    assert resp.status_code == 200
    assert resp.get_json()["local"] == "Auditório Bloco 3"


def test_detalhar_inexistente(client):
    resp = client.get("/api/eventos/999")
    assert resp.status_code == 404
    assert resp.get_json()["erro"] == "Evento não encontrado"


def test_atualizar(client, evento_criado):
    resp = client.put(f"/api/eventos/{evento_criado['id']}", json={"vagas": 200, "data": "2027-01-05"})
    assert resp.status_code == 200
    corpo = resp.get_json()
    assert corpo["vagas"] == 200
    assert corpo["data"] == "2027-01-05"
    assert corpo["titulo"] == "Semana de Tecnologia"


def test_atualizar_invalido(client, evento_criado):
    resp = client.put(f"/api/eventos/{evento_criado['id']}", json={"vagas": -1})
    assert resp.status_code == 400
    assert resp.get_json()["erros"]["vagas"] == "Deve ser maior que zero"


def test_atualizar_inexistente(client):
    resp = client.put("/api/eventos/999", json={"vagas": 10})
    assert resp.status_code == 404


def test_remover(client, evento_criado):
    resp = client.delete(f"/api/eventos/{evento_criado['id']}")
    assert resp.status_code == 204
    assert client.get(f"/api/eventos/{evento_criado['id']}").status_code == 404


def test_remover_inexistente(client):
    assert client.delete("/api/eventos/999").status_code == 404


def test_listar_ordenado_e_filtrado(client, evento_valido):
    client.post("/api/eventos", json={**evento_valido, "titulo": "Hackathon", "data": "2026-12-20"})
    client.post("/api/eventos", json={**evento_valido, "titulo": "Feira de Direito",
                                       "curso": "Direito", "data": "2026-12-01"})
    client.post("/api/eventos", json=evento_valido)

    todos = client.get("/api/eventos").get_json()
    assert [e["data"] for e in todos] == ["2026-12-01", "2026-12-10", "2026-12-20"]

    por_curso = client.get("/api/eventos?curso=Direito").get_json()
    assert [e["titulo"] for e in por_curso] == ["Feira de Direito"]

    por_busca = client.get("/api/eventos?busca=hack").get_json()
    assert [e["titulo"] for e in por_busca] == ["Hackathon"]


def test_rota_inexistente(client):
    resp = client.get("/api/nada")
    assert resp.status_code == 404
    assert resp.get_json()["erro"] == "Recurso não encontrado"


def test_metodo_nao_permitido(client):
    resp = client.patch("/api/eventos")
    assert resp.status_code == 405
    assert resp.get_json()["erro"] == "Método não permitido"


def test_json_mantem_acentos(client, evento_valido):
    client.post("/api/eventos", json={**evento_valido, "local": "Auditório"})
    assert "Auditório" in client.get("/api/eventos").get_data(as_text=True)
