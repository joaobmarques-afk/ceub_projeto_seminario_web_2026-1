"""Rotas REST do CRUD de eventos."""
from flask import Blueprint, jsonify, request

from .models import Evento, db
from .validators import validar_evento

eventos_bp = Blueprint("eventos", __name__)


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
def criar():
    dados, erros = validar_evento(request.get_json(silent=True))
    if erros:
        return jsonify(erros=erros), 400
    evento = Evento()
    evento.aplicar(dados)
    db.session.add(evento)
    db.session.commit()
    return jsonify(evento.to_dict()), 201


@eventos_bp.put("/<int:evento_id>")
def atualizar(evento_id: int):
    evento, erro = _buscar_ou_404(evento_id)
    if erro:
        return erro
    dados, erros = validar_evento(request.get_json(silent=True), parcial=True)
    if erros:
        return jsonify(erros=erros), 400
    evento.aplicar(dados)
    db.session.commit()
    return jsonify(evento.to_dict())


@eventos_bp.delete("/<int:evento_id>")
def remover(evento_id: int):
    evento, erro = _buscar_ou_404(evento_id)
    if erro:
        return erro
    db.session.delete(evento)
    db.session.commit()
    return "", 204
