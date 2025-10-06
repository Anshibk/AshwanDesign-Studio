from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate

# Shared database objects
db = SQLAlchemy()
migrate = Migrate()


def init_app(app):
    """Attach database and migration handlers to the Flask app."""
    db.init_app(app)
    migrate.init_app(app, db)
