"""Segurança da API, alinhada ao OWASP Top 10 (2021).

- A01 Controle de acesso: rotas de escrita exigem login (decorator ``requer_login``).
- A02 Falhas criptográficas: senha guardada só como hash; token assinado (HMAC) com validade.
- A04 Design inseguro: limite de tentativas de login por IP.
- A05 Configuração incorreta: cabeçalhos de segurança em todas as respostas.
- A07 Falhas de autenticação: mensagem genérica no login, comparação em tempo constante.
- A09 Logs: tentativas de login com falha e alterações de dados são registradas.
"""
import hmac
import logging
import time
from functools import wraps

from flask import Blueprint, current_app, g, jsonify, request
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from werkzeug.security import check_password_hash

log = logging.getLogger("ceub_eventos")
auth_bp = Blueprint("auth", __name__)


class LimiteTentativas:
    """Bloqueia um IP depois de ``maximo`` falhas dentro de ``janela`` segundos."""

    def __init__(self, maximo: int = 5, janela: int = 300, relogio=time.monotonic):
        self.maximo = maximo
        self.janela = janela
        self.relogio = relogio
        self._falhas: dict[str, list[float]] = {}

    def _recentes(self, chave: str) -> list[float]:
        agora = self.relogio()
        recentes = [t for t in self._falhas.get(chave, []) if agora - t < self.janela]
        self._falhas[chave] = recentes
        return recentes

    def bloqueado(self, chave: str) -> bool:
        return len(self._recentes(chave)) >= self.maximo

    def registrar_falha(self, chave: str) -> None:
        self._recentes(chave).append(self.relogio())

    def limpar(self, chave: str) -> None:
        self._falhas.pop(chave, None)


def _serializador() -> URLSafeTimedSerializer:
    return URLSafeTimedSerializer(current_app.config["SECRET_KEY"], salt="ceub-eventos-auth")


def gerar_token(usuario: str) -> str:
    return _serializador().dumps({"usuario": usuario})


def ler_token(token: str) -> str | None:
    """Retorna o usuário do token, ou None se for inválido ou estiver expirado."""
    try:
        dados = _serializador().loads(token, max_age=current_app.config["TOKEN_VALIDADE"])
    except (SignatureExpired, BadSignature):
        return None
    return dados.get("usuario")


def requer_login(funcao):
    """Exige o cabeçalho ``Authorization: Bearer <token>`` válido."""

    @wraps(funcao)
    def protegida(*args, **kwargs):
        cabecalho = request.headers.get("Authorization", "")
        tipo, _, token = cabecalho.partition(" ")
        usuario = ler_token(token) if tipo == "Bearer" and token else None
        if usuario is None:
            return jsonify(erro="Faça login para continuar"), 401
        g.usuario = usuario
        return funcao(*args, **kwargs)

    return protegida


@auth_bp.post("/login")
def login():
    ip = request.remote_addr or "desconhecido"
    limite: LimiteTentativas = current_app.extensions["limite_login"]
    if limite.bloqueado(ip):
        log.warning("Login bloqueado por excesso de tentativas (ip=%s)", ip)
        return jsonify(erro="Muitas tentativas. Aguarde alguns minutos e tente de novo."), 429

    dados = request.get_json(silent=True)
    usuario = dados.get("usuario") if isinstance(dados, dict) else None
    senha = dados.get("senha") if isinstance(dados, dict) else None
    if not isinstance(usuario, str) or not isinstance(senha, str):
        return jsonify(erro="Informe usuário e senha"), 400

    usuario_ok = hmac.compare_digest(usuario.encode(), current_app.config["ADMIN_USUARIO"].encode())
    senha_ok = check_password_hash(current_app.config["ADMIN_SENHA_HASH"], senha)
    if not (usuario_ok and senha_ok):
        limite.registrar_falha(ip)
        log.warning("Falha de login (ip=%s)", ip)
        # Mensagem genérica: não revela se o erro foi no usuário ou na senha
        return jsonify(erro="Usuário ou senha inválidos"), 401

    limite.limpar(ip)
    log.info("Login realizado (usuario=%s, ip=%s)", usuario, ip)
    return jsonify(token=gerar_token(usuario), usuario=usuario,
                   expira_em=current_app.config["TOKEN_VALIDADE"])


CABECALHOS_SEGURANCA = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "Cache-Control": "no-store",
}


def aplicar_cabecalhos(resposta):
    for nome, valor in CABECALHOS_SEGURANCA.items():
        resposta.headers.setdefault(nome, valor)
    if request.is_secure:
        resposta.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return resposta
