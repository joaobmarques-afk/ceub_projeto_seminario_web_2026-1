"""Modelos do banco de dados."""
from datetime import date

from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


class Evento(db.Model):
    __tablename__ = "eventos"

    id = db.Column(db.Integer, primary_key=True)
    titulo = db.Column(db.String(120), nullable=False)
    descricao = db.Column(db.Text, nullable=False, default="")
    data = db.Column(db.Date, nullable=False)
    local = db.Column(db.String(120), nullable=False)
    curso = db.Column(db.String(80), nullable=False)
    vagas = db.Column(db.Integer, nullable=False)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "titulo": self.titulo,
            "descricao": self.descricao,
            "data": self.data.isoformat(),
            "local": self.local,
            "curso": self.curso,
            "vagas": self.vagas,
        }

    def aplicar(self, dados: dict) -> None:
        """Copia os campos validados para o modelo."""
        for campo, valor in dados.items():
            if campo == "data" and isinstance(valor, str):
                valor = date.fromisoformat(valor)
            setattr(self, campo, valor)
