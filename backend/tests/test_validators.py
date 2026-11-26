"""Testes unitários da validação."""
from datetime import date

import pytest

from app.validators import validar_evento

BASE = {"titulo": "X", "data": "2026-12-10", "local": "Bloco 1", "curso": "ADS", "vagas": 10}


def test_dados_validos():
    limpos, erros = validar_evento({**BASE, "titulo": "  Palestra  "})
    assert erros == {}
    assert limpos["titulo"] == "Palestra"
    assert limpos["data"] == date(2026, 12, 10)


def test_nao_dicionario():
    _, erros = validar_evento(["lista"])
    assert erros == {"geral": "O corpo da requisição deve ser um objeto JSON"}


@pytest.mark.parametrize(
    "campo, valor, mensagem",
    [
        ("titulo", 123, "Deve ser um texto"),
        ("titulo", "   ", "Campo obrigatório"),
        ("titulo", "a" * 121, "Máximo de 120 caracteres"),
        ("curso", "c" * 81, "Máximo de 80 caracteres"),
        ("data", "10/12/2026", "Data inválida (use AAAA-MM-DD)"),
        ("vagas", "10", "Deve ser um número inteiro"),
        ("vagas", True, "Deve ser um número inteiro"),
        ("vagas", 0, "Deve ser maior que zero"),
    ],
)
def test_campos_invalidos(campo, valor, mensagem):
    _, erros = validar_evento({**BASE, campo: valor})
    assert erros[campo] == mensagem


def test_descricao_pode_ser_vazia():
    limpos, erros = validar_evento({**BASE, "descricao": ""})
    assert erros == {}
    assert limpos["descricao"] == ""


def test_parcial_ignora_ausentes():
    limpos, erros = validar_evento({"local": "Bloco 9"}, parcial=True)
    assert erros == {}
    assert limpos == {"local": "Bloco 9"}


def test_campos_desconhecidos_sao_ignorados():
    limpos, _ = validar_evento({**BASE, "id": 99, "admin": True})
    assert "id" not in limpos and "admin" not in limpos
