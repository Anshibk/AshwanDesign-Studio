from __future__ import annotations

from flask import Blueprint, render_template
from sqlalchemy.orm import joinedload

from hermas_inventory.Backend.models import PurchaseOrder, Supplier

bp = Blueprint(
    'purchase_order', __name__,
    template_folder='templates',
    static_folder='static'
)


@bp.route('/')
def home():
    orders = (
        PurchaseOrder.query
        .options(joinedload(PurchaseOrder.supplier))
        .order_by(PurchaseOrder.created_at.desc())
        .all()
    )
    supplier_rows = Supplier.query.order_by(Supplier.name.asc()).all()

    def serialize(po: PurchaseOrder) -> dict:
        return {
            'id': po.po_number,
            'date': po.order_date.isoformat() if po.order_date else '',
            'created_at': po.created_at.isoformat() if po.created_at else '',
            'item': po.item,
            'qty': po.quantity,
            'metric': po.metric,
            'status': po.status,
            'supplier': {
                'id': po.supplier.id if po.supplier else None,
                'name': po.supplier.name if po.supplier else '',
            },
            'user': {
                'name': po.requested_by_name or '',
                'role': po.requested_by_role or '',
            },
        }

    return render_template(
        'purchase_orders.html',
        purchase_orders=[serialize(po) for po in orders],
        suppliers=[{'id': s.id, 'name': s.name} for s in supplier_rows],
    )
