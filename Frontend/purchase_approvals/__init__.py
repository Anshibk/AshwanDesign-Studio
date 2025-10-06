from __future__ import annotations

from flask import Blueprint, render_template
from sqlalchemy.orm import joinedload

from hermas_inventory.Backend.models import PurchaseApproval, PurchaseOrder, Supplier

bp = Blueprint(
    'purchase_approvals', __name__,
    template_folder='templates',
    static_folder='static'
)


def latest_status(po: PurchaseOrder) -> str:
    if po.approvals:
        latest = max(
            (a for a in po.approvals if a.created_at),
            key=lambda a: a.created_at,
            default=None,
        )
        if latest and latest.status:
            return latest.status
    return po.status or 'Order Pending'


@bp.route('/')
def home():
    orders = (
        PurchaseOrder.query
        .options(
            joinedload(PurchaseOrder.supplier),
            joinedload(PurchaseOrder.approvals).joinedload(PurchaseApproval.supplier),
        )
        .outerjoin(PurchaseApproval)
        .order_by(PurchaseOrder.created_at.desc())
        .all()
    )
    supplier_rows = Supplier.query.order_by(Supplier.name.asc()).all()

    def serialize(po: PurchaseOrder) -> dict:
        status = latest_status(po)
        approval = None
        if po.approvals:
            approval = max(
                po.approvals,
                key=lambda a: a.created_at or a.decision_at or a.id,
            )
        supplier_name = po.supplier.name if po.supplier else ''
        supplier_id = po.supplier.id if po.supplier else None
        return {
            'id': po.po_number,
            'date': po.order_date.isoformat() if po.order_date else '',
            'created_at': po.created_at.isoformat() if po.created_at else '',
            'item': po.item,
            'qty': po.quantity,
             'metric': po.metric,
            'status': status,
            'supplier': {
                'id': supplier_id,
                'name': supplier_name,
            },
            'user': {
                'name': po.requested_by_name or '',
                'role': po.requested_by_role or '',
            },
            'approval': {
                'approver': approval.approver_name if approval else '',
                'role': approval.approver_role if approval else '',
                'decision_at': (approval.decision_at.isoformat() if approval and approval.decision_at else ''),
                'comments': approval.comments if approval else '',
            } if approval else None,
        }

    return render_template(
        'purchase_approvals.html',
        purchase_orders=[serialize(po) for po in orders],
        suppliers=[{'id': s.id, 'name': s.name} for s in supplier_rows],
    )
