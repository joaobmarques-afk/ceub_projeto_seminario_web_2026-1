"""Rotas REST do CRUD de eventos.

Leitura (GET) é pública; criar, editar e excluir exigem login (OWASP A01).
As consultas usam o ORM, que gera SQL parametrizado (OWASP A03 - Injeção).
"""
import logging

from flask import Blueprint, g, jsonify, request

from .models import Evento, db
from .security import requer_login
from .validators import validar_evento

eventos_bp = Blueprint("eventos", __name__)
log = logging.getLogger("ceub_eventos")
LIMITE_BUSCA = 120


def _buscar_ou_404(evento_id: int):
    evento = db.session.get(Evento, evento_id)
    if evento is None:
        return None, (jsonify(erro="Evento não encontrado"), 404)
    return evento, None


@eventos_bp.get("")
def listar():
    consulta = Evento.query
    curso = request.args.get("curso")
    busca = request.args.get("busca")
    if curso:
        consulta = consulta.filter(Evento.curso == curso)
    if busca:
        busca = busca[:LIMITE_BUSCA]
        consulta = consulta.filter(Evento.titulo.ilike(f"%{busca}%"))
    eventos = consulta.order_by(Evento.data.asc()).all()
    return jsonify([e.to_dict() for e in eventos])


@eventos_bp.get("/<int:evento_id>")
def detalhar(evento_id: int):
    evento, erro = _buscar_ou_404(evento_id)
    if erro:
        return erro
    return jsonify(evento.to_dict())


@eventos_bp.post("")
@requer_login
def criar():
    dados, erros = validar_evento(request.get_json(silent=True))
    if erros:
        return jsonify(erros=erros), 400
    evento = Evento()
    evento.aplicar(dados)
    db.session.add(evento)
    db.session.commit()
    log.info("Evento criado (id=%s, usuario=%s)", evento.id, g.usuario)
    return jsonify(evento.to_dict()), 201


@eventos_bp.put("/<int:evento_id>")
@requer_login
def atualizar(evento_id: int):
    evento, erro = _buscar_ou_404(evento_id)
    if erro:
        return erro
    dados, erros = validar_evento(request.get_json(silent=True), parcial=True)
    if erros:
        return jsonify(erros=erros), 400
    evento.aplicar(dados)
    db.session.commit()
    log.info("Evento atualizado (id=%s, usuario=%s)", evento.id, g.usuario)
    return jsonify(evento.to_dict())


@eventos_bp.delete("/<int:evento_id>")
@requer_login
def remover(evento_id: int):
    evento, erro = _buscar_ou_404(evento_id)
    if erro:
        return erro
    db.session.delete(evento)
    db.session.commit()
    log.info("Evento excluído (id=%s, usuario=%s)", evento_id, g.usuario)
    return "", 204
