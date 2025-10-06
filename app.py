from flask import Flask, redirect, url_for, request, session
import os
import sys
from datetime import datetime
from dotenv import load_dotenv

# Ensure absolute imports like `hermas_inventory.*` work when running `python app.py`
# by adding the repository root (parent of this file) to sys.path BEFORE such imports.
if __package__ in (None, ""):
    current_dir = os.path.dirname(__file__)
    parent_dir = os.path.dirname(current_dir)
    if parent_dir not in sys.path:
        sys.path.insert(0, parent_dir)

from hermas_inventory.Backend.db import db, init_app as init_db

load_dotenv()

app = Flask(__name__)
default_db_path = os.path.join(os.path.dirname(__file__), 'app.db')
fallback_db_url = f"sqlite:///{default_db_path.replace(os.sep, '/')}"
db_url = os.getenv('DATABASE_URL', fallback_db_url)
if db_url.startswith('postgresql://'):
    # Default SQLAlchemy driver for 'postgresql://' is psycopg2; we use psycopg 3
    db_url = db_url.replace('postgresql://', 'postgresql+psycopg://', 1)
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'change-me-in-prod')
app.config['SEND_FILE_MAX_AGE_DEFAULT'] = 31536000  # 1 year for versioned static
app.config['MAX_CONTENT_LENGTH'] = int(os.getenv('MAX_CONTENT_LENGTH', 10 * 1024 * 1024))  # 10MB default
app.config['SQLALCHEMY_DATABASE_URI'] = db_url
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

init_db(app)

# Ensure models are registered so Flask-Migrate can autogenerate migrations
with app.app_context():
    import hermas_inventory.Backend.models  # noqa: F401

app.secret_key = app.config['SECRET_KEY']
if os.getenv('FLASK_DEBUG', '0') == '1':
    # Disable static caching in debug so CSS/JS changes show immediately
    app.config['SEND_FILE_MAX_AGE_DEFAULT'] = 0

# Global template variables (user name, year)
@app.context_processor
def inject_globals():
    return {
        'user_name': 'Ashwan',
        'year': datetime.now().year,
    }


# Register blueprints (feature modules)
from hermas_inventory.Frontend.dashboard import bp as dashboard_bp
from hermas_inventory.Frontend.suppliers import bp as suppliers_bp
from hermas_inventory.Frontend.purchase_order import bp as purchase_order_bp
from hermas_inventory.Frontend.purchase_approvals import bp as purchase_approvals_bp

app.register_blueprint(dashboard_bp, url_prefix='/dashboard')
app.register_blueprint(suppliers_bp, url_prefix='/suppliers')
app.register_blueprint(purchase_order_bp, url_prefix='/purchase-order')
app.register_blueprint(purchase_approvals_bp, url_prefix='/purchase-approvals')


@app.route('/')
def root_redirect():
    return redirect(url_for('dashboard.index'))


@app.route('/login-redirect')
def login_redirect():
    server_ip = request.host.split(':')[0]
    return redirect(f'http://{server_ip}:5000/login')


@app.route('/logout')
def logout():
    try:
        session.clear()
    except Exception:
        pass
    server_ip = request.host.split(':')[0]
    return redirect(f'http://{server_ip}:5000/login')


if __name__ == '__main__':
    debug = os.getenv('FLASK_DEBUG', '0') == '1'
    app.run(host='0.0.0.0', port=5001, debug=debug)

