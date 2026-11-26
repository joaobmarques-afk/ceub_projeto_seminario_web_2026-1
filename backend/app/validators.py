"""Validação dos dados de entrada de um evento."""
from datetime import date

CAMPOS_OBRIGATORIOS = ("titulo", "data", "local", "curso", "vagas")
CAMPOS_PERMITIDOS = CAMPOS_OBRIGATORIOS + ("descricao",)


def validar_evento(dados, parcial: bool = False) -> tuple[dict, dict]:
    """Retorna (dados_limpos, erros). Com parcial=True, campos ausentes são ignorados."""
    if not isinstance(dados, dict):
        return {}, {"geral": "O corpo da requisição deve ser um objeto JSON"}

    erros: dict[str, str] = {}
    limpos: dict = {}

    if not parcial:
        for campo in CAMPOS_OBRIGATORIOS:
            if dados.get(campo) in (None, ""):
                erros[campo] = "Campo obrigatório"

    for campo in CAMPOS_PERMITIDOS:
        if campo not in dados or campo in erros:
            continue
        valor = dados[campo]

        if campo in ("titulo", "local", "curso", "descricao"):
            if not isinstance(valor, str):
                erros[campo] = "Deve ser um texto"
                continue
            valor = valor.strip()
            limite = {"titulo": 120, "local": 120, "curso": 80}.get(campo)
            if campo != "descricao" and not valor:
                erros[campo] = "Campo obrigatório"
            elif limite and len(valor) > limite:
                erros[campo] = f"Máximo de {limite} caracteres"
            else:
                limpos[campo] = valor

        elif campo == "data":
            try:
                limpos["data"] = date.fromisoformat(str(valor))
            except ValueError:
                erros["data"] = "Data inválida (use AAAA-MM-DD)"

        elif campo == "vagas":
            if isinstance(valor, bool) or not isinstance(valor, int):
                erros["vagas"] = "Deve ser um número inteiro"
            elif valor < 1:
                erros["vagas"] = "Deve ser maior que zero"
            else:
                limpos["vagas"] = valor

    return limpos, erros
