import os

from app import create_app

app = create_app()

if __name__ == "__main__":
    # Debug só quando pedido explicitamente (OWASP A05): FLASK_DEBUG=1
    app.run(debug=os.getenv("FLASK_DEBUG") == "1", port=5000)
