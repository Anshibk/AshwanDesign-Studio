from __future__ import annotations

from datetime import datetime

from hermas_inventory.Backend.db import db


class SupplierCategory(db.Model):
    __tablename__ = "supplier_category"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), unique=True, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    updated_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False,
    )

    suppliers = db.relationship(
        "Supplier",
        back_populates="category",
        passive_deletes=True,
    )

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<SupplierCategory {self.name!r}>"


class Supplier(db.Model):
    __tablename__ = "supplier"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    phone = db.Column(db.String(32))
    state = db.Column(db.String(64))
    contact = db.Column(db.String(128))

    category_id = db.Column(
        db.Integer,
        db.ForeignKey("supplier_category.id", ondelete="SET NULL"),
        nullable=True,
    )

    last_purchased_at = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    updated_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False,
    )

    category = db.relationship("SupplierCategory", back_populates="suppliers")

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<Supplier {self.name!r}>"


class PurchaseOrder(db.Model):
    __tablename__ = "purchase_order"

    id = db.Column(db.Integer, primary_key=True)
    po_number = db.Column(db.String(32), unique=True, nullable=False)
    supplier_id = db.Column(
        db.Integer,
        db.ForeignKey("supplier.id", ondelete="SET NULL"),
        nullable=True,
    )
    item = db.Column(db.String(255), nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    metric = db.Column(db.String(32), nullable=False)
    status = db.Column(db.String(32), nullable=False, default="Order Pending")
    requested_by_name = db.Column(db.String(120))
    requested_by_role = db.Column(db.String(120))
    order_date = db.Column(db.Date, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    updated_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False,
    )

    approvals = db.relationship(
        "PurchaseApproval",
        back_populates="purchase_order",
        cascade="all, delete-orphan",
    )
    supplier = db.relationship(
        "Supplier",
        backref=db.backref("purchase_orders", lazy="dynamic"),
    )

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<PurchaseOrder {self.po_number!r}>"


class PurchaseApproval(db.Model):
    __tablename__ = "purchase_approval"

    id = db.Column(db.Integer, primary_key=True)
    purchase_order_id = db.Column(
        db.Integer,
        db.ForeignKey("purchase_order.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    supplier_id = db.Column(
        db.Integer,
        db.ForeignKey("supplier.id", ondelete="SET NULL"),
        nullable=True,
    )
    approver_name = db.Column(db.String(120))
    approver_role = db.Column(db.String(120))
    status = db.Column(db.String(32), nullable=False, default="Pending")
    decision_at = db.Column(db.DateTime)
    comments = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    purchase_order = db.relationship("PurchaseOrder", back_populates="approvals")
    supplier = db.relationship("Supplier")

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<PurchaseApproval po={self.purchase_order_id} status={self.status!r}>"
