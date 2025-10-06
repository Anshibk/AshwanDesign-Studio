from __future__ import annotations

import csv
from io import BytesIO, StringIO

from sqlalchemy.orm import joinedload

from flask import (
    Blueprint,
    current_app,
    jsonify,
    redirect,
    render_template,
    request,
    url_for,
)
from werkzeug.exceptions import BadRequest

from hermas_inventory.Backend.db import db
from hermas_inventory.Backend.models import Supplier, SupplierCategory
from openpyxl import load_workbook

bp = Blueprint(
    'suppliers', __name__,
    template_folder='templates',
    static_folder='static'
)


@bp.route('/')
def home():
    categories = SupplierCategory.query.order_by(SupplierCategory.name).all()
    suppliers = (
        Supplier.query.options(joinedload(Supplier.category))
        .order_by(Supplier.name)
        .all()
    )

    def serialize_supplier(s: Supplier) -> dict:
        category_name = s.category.name if s.category else None
        last_purchase = s.last_purchased_at.isoformat() if s.last_purchased_at else None
        return {
            'id': s.id,
            'name': s.name,
            'category': category_name or '',
            'phone': s.phone or '',
            'state': s.state or '',
            'last_purchased': last_purchase.split('T')[0] if last_purchase else '',
            'last_purchased_at': last_purchase,
            'contact': s.contact or '',
        }

    return render_template(
        'suppliers.html',
        suppliers=[serialize_supplier(s) for s in suppliers],
        categories=[c.name for c in categories],
    )


@bp.post('/add')
def add_supplier():
    form = request.form
    name = (form.get('name') or '').strip()
    if not name:
        raise BadRequest('Supplier name is required')

    category_name = (form.get('category') or '').strip()
    category = None
    if category_name:
        category = SupplierCategory.query.filter_by(name=category_name).first()
        if not category:
            category = SupplierCategory(name=category_name)
            db.session.add(category)
            db.session.flush()

    supplier = Supplier(
        name=name,
        phone=(form.get('phone') or '').strip() or None,
        state=(form.get('state') or '').strip() or None,
        contact=(form.get('contact') or '').strip() or None,
        category=category,
    )

    try:
        db.session.add(supplier)
        db.session.commit()
    except Exception:  # pragma: no cover - surfaces via redirect toast
        current_app.logger.exception('Failed to add supplier')
        db.session.rollback()
    return redirect(url_for('suppliers.home'))


@bp.post('/delete/<int:supplier_id>')
def delete_supplier(supplier_id: int):
    supplier = Supplier.query.get_or_404(supplier_id)
    try:
        db.session.delete(supplier)
        db.session.commit()
    except Exception:  # pragma: no cover
        current_app.logger.exception('Failed to delete supplier %s', supplier_id)
        db.session.rollback()
    return redirect(url_for('suppliers.home'))


@bp.post('/add_category')
def add_category():
    name = (request.form.get('category_name') or '').strip()
    if not name:
        raise BadRequest('Category name is required')

    if not SupplierCategory.query.filter_by(name=name).first():
        try:
            db.session.add(SupplierCategory(name=name))
            db.session.commit()
        except Exception:  # pragma: no cover
            db.session.rollback()
            current_app.logger.exception('Failed to add category %s', name)
    return redirect(url_for('suppliers.home'))


@bp.post('/delete_category/<name>')
def delete_category(name: str):
    category = SupplierCategory.query.filter_by(name=name).first_or_404()
    try:
        # Leave suppliers in place, just clear their category reference
        Supplier.query.filter_by(category_id=category.id).update({'category_id': None}, synchronize_session=False)
        db.session.delete(category)
        db.session.commit()
    except Exception:  # pragma: no cover
        db.session.rollback()
        current_app.logger.exception('Failed to delete category %s', name)
    return redirect(url_for('suppliers.home'))


@bp.post('/<int:supplier_id>/edit')
def edit_supplier(supplier_id: int):
    supplier = Supplier.query.get_or_404(supplier_id)

    form = request.form
    name = (form.get('name') or '').strip()
    if not name:
        raise BadRequest('Supplier name is required')

    category_name = (form.get('category') or '').strip()
    category = None
    if category_name:
        category = SupplierCategory.query.filter_by(name=category_name).first()
        if not category:
            category = SupplierCategory(name=category_name)
            db.session.add(category)
            db.session.flush()

    supplier.name = name
    supplier.phone = (form.get('phone') or '').strip() or None
    supplier.state = (form.get('state') or '').strip() or None
    supplier.contact = (form.get('contact') or '').strip() or None
    supplier.category = category
    try:
        db.session.commit()
    except Exception:  # pragma: no cover
        db.session.rollback()
        current_app.logger.exception('Failed to update supplier %s', supplier_id)
    return redirect(url_for('suppliers.home'))


@bp.post('/import')
def import_suppliers():
    upload = request.files.get('file')
    if not upload or not upload.filename:
        return jsonify({'success': False, 'error': 'No file provided'}), 400

    filename = upload.filename.lower()
    content = upload.read()
    if not content:
        return jsonify({'success': False, 'error': 'File is empty'}), 400

    try:
        if filename.endswith('.csv'):
            text_stream = StringIO(content.decode('utf-8-sig'))
            rows = list(csv.reader(text_stream))
        else:
            workbook = load_workbook(BytesIO(content), data_only=True)
            rows = list(workbook.active.iter_rows(values_only=True))
    except Exception as exc:  # pragma: no cover - parsing errors
        return jsonify({'success': False, 'error': f'Unable to read file: {exc}'}), 400

    if not rows:
        return jsonify({'success': False, 'error': 'File is empty'}), 400

    header = [str(cell).strip().lower() if cell is not None else '' for cell in rows[0]]
    header_map = {name: idx for idx, name in enumerate(header) if name}
    required = {'name', 'category', 'phone', 'state'}
    missing = sorted(required - set(header_map))
    if missing:
        return (
            jsonify({'success': False, 'error': f"Missing columns: {', '.join(missing)}"}),
            400,
        )

    created = 0
    try:
        for row in rows[1:]:
            if not any(row):
                continue  # skip blank lines

            def cell_value(column: str) -> str:
                idx = header_map[column]
                value = row[idx] if idx < len(row) else None
                return (str(value).strip() if value is not None else '')

            name = cell_value('name')
            if not name:
                continue

            category_name = cell_value('category')
            phone = cell_value('phone') or None
            state = cell_value('state') or None

            category = None
            if category_name:
                category = SupplierCategory.query.filter_by(name=category_name).first()
                if not category:
                    category = SupplierCategory(name=category_name)
                    db.session.add(category)
                    db.session.flush()

            existing = Supplier.query.filter_by(name=name).first()
            if existing:
                existing.category = category
                existing.state = state
                existing.phone = phone
                created += 1
                continue

            supplier = Supplier(
                name=name,
                phone=phone,
                state=state,
                category=category,
            )
            db.session.add(supplier)
            created += 1

        db.session.commit()
    except Exception as exc:  # pragma: no cover
        db.session.rollback()
        current_app.logger.exception('Supplier import failed')
        return jsonify({'success': False, 'error': str(exc)}), 500

    return jsonify({'success': True, 'count': created})
