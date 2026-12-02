"""Eventos de exemplo para a versão publicada não abrir vazia.

O plano gratuito do Render não guarda arquivos entre reinícios, então o banco
SQLite volta ao estado inicial quando o servidor "dorme". Com SEED_DEMO=1, a API
recria estes exemplos sempre que encontra o banco vazio.
"""
from datetime import date, timedelta

from .models import Evento, db

EXEMPLOS = [
    ("Semana Acadêmica de Computação", "Palestras sobre IA, dados e mercado de tecnologia.",
     10, "Auditório Bloco 3", "Ciência da Computação", 200),
    ("Júri Simulado", "Simulação de tribunal do júri com professores convidados.",
     17, "Sala de Audiências", "Direito", 60),
    ("Hackathon UniCEUB", "24 horas de desenvolvimento em equipes.",
     30, "Laboratório 5", "Análise e Desenvolvimento de Sistemas", 80),
    ("Jornada de Psicologia", "Mesa-redonda sobre saúde mental na universidade.",
     45, "Bloco 9", "Psicologia", 120),
]


def popular_exemplos(hoje: date | None = None) -> int:
    """Cria os eventos de exemplo se o banco estiver vazio. Retorna quantos criou."""
    if db.session.query(Evento.id).first() is not None:
        return 0
    hoje = hoje or date.today()
    for titulo, descricao, dias, local, curso, vagas in EXEMPLOS:
        db.session.add(Evento(titulo=titulo, descricao=descricao, data=hoje + timedelta(days=dias),
                              local=local, curso=curso, vagas=vagas))
    db.session.commit()
    return len(EXEMPLOS)
