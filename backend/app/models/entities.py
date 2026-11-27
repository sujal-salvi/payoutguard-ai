import uuid
from datetime import datetime
from decimal import Decimal
from sqlalchemy import (
    Column, String, Boolean, Integer, Numeric, DateTime, 
    ForeignKey, Text, JSON, Date, UniqueConstraint
)
from sqlalchemy.orm import relationship
from app.core.database import Base

def generate_uuid() -> str:
    return str(uuid.uuid4())

class Profile(Base):
    __tablename__ = "profiles"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    email = Column(String(255), unique=True, nullable=False, index=True)
    full_name = Column(String(255), nullable=True)
    role = Column(String(50), default="owner") # owner, manager, auditor, viewer
    avatar_url = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    memberships = relationship("RestaurantMember", back_populates="user", cascade="all, delete-orphan")


class Restaurant(Base):
    __tablename__ = "restaurants"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(255), nullable=False)
    legal_entity = Column(String(255), nullable=True)
    currency = Column(String(8), default="INR")
    is_demo = Column(Boolean, default=False)
    settings = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    members = relationship("RestaurantMember", back_populates="restaurant", cascade="all, delete-orphan")
    outlets = relationship("Outlet", back_populates="restaurant", cascade="all, delete-orphan")
    commercial_terms = relationship("CommercialTerms", back_populates="restaurant", cascade="all, delete-orphan")
    audit_runs = relationship("AuditRun", back_populates="restaurant", cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="restaurant", cascade="all, delete-orphan")
    settlements = relationship("Settlement", back_populates="restaurant", cascade="all, delete-orphan")
    discrepancies = relationship("Discrepancy", back_populates="restaurant", cascade="all, delete-orphan")
    disputes = relationship("Dispute", back_populates="restaurant", cascade="all, delete-orphan")


class RestaurantMember(Base):
    __tablename__ = "restaurant_members"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    restaurant_id = Column(String(36), ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(String(50), default="owner") # owner, manager, auditor, viewer
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint("restaurant_id", "user_id", name="uq_restaurant_user"),
    )

    restaurant = relationship("Restaurant", back_populates="members")
    user = relationship("Profile", back_populates="memberships")


class Outlet(Base):
    __tablename__ = "outlets"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    restaurant_id = Column(String(36), ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    code = Column(String(64), nullable=True)
    outlet_code = Column(String(64), nullable=True)
    platform_outlet_ids = Column(JSON, default=dict) # {"zomato": "ZOM-001", "swiggy": "SWG-001"}
    platforms = Column(JSON, default=lambda: ["zomato", "swiggy"]) # ["zomato", "swiggy"]
    address = Column(Text, nullable=True)
    city = Column(String(100), nullable=True)
    state = Column(String(100), nullable=True)
    pincode = Column(String(20), nullable=True)
    contact_person = Column(String(100), nullable=True)
    contact_phone = Column(String(50), nullable=True)
    notes = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    restaurant = relationship("Restaurant", back_populates="outlets")
    orders = relationship("Order", back_populates="outlet")
    discrepancies = relationship("Discrepancy", back_populates="outlet")


class CommercialTerms(Base):
    __tablename__ = "commercial_terms"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    restaurant_id = Column(String(36), ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True)
    outlet_id = Column(String(36), ForeignKey("outlets.id", ondelete="SET NULL"), nullable=True)
    platform = Column(String(32), default="all") # zomato, swiggy, all
    name = Column(String(255), nullable=False)
    version = Column(Integer, default=1)
    effective_from = Column(Date, nullable=False)
    effective_to = Column(Date, nullable=True)
    
    # Financial contractual parameters (Stored as Python Decimal)
    commission_rate = Column(Numeric(6, 4, asdecimal=True), nullable=False, default=Decimal("0.2000"))
    commission_basis = Column(String(64), default="gross_order_value") # gross_order_value, net_merchandise_value
    fixed_fee_per_order = Column(Numeric(10, 2, asdecimal=True), default=Decimal("0.00"))
    payment_gateway_fee_rate = Column(Numeric(6, 4, asdecimal=True), default=Decimal("0.0200"))
    gst_rate = Column(Numeric(6, 4, asdecimal=True), default=Decimal("0.1800"))
    discount_funding_platform_share = Column(Numeric(6, 4, asdecimal=True), default=Decimal("0.0000"))
    discount_funding_restaurant_share = Column(Numeric(6, 4, asdecimal=True), default=Decimal("1.0000"))
    cancellation_refund_restaurant_burden = Column(Numeric(6, 4, asdecimal=True), default=Decimal("1.0000"))
    
    terms_metadata = Column(JSON, default=dict)
    is_active = Column(Boolean, default=True)
    created_by = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    restaurant = relationship("Restaurant", back_populates="commercial_terms")


class UploadedFile(Base):
    __tablename__ = "uploaded_files"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    restaurant_id = Column(String(36), ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True)
    outlet_id = Column(String(36), ForeignKey("outlets.id", ondelete="SET NULL"), nullable=True)
    file_type = Column(String(64), nullable=False) # order_report, settlement_report
    original_filename = Column(String(255), nullable=False)
    storage_path = Column(String(512), nullable=False)
    file_size_bytes = Column(Integer, default=0)
    row_count = Column(Integer, default=0)
    mime_type = Column(String(128), default="text/csv")
    status = Column(String(32), default="uploaded") # uploaded, validating, validated, failed
    validation_summary = Column(JSON, default=dict)
    uploaded_by = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)


class AuditRun(Base):
    __tablename__ = "audit_runs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    restaurant_id = Column(String(36), ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True)
    outlet_id = Column(String(36), ForeignKey("outlets.id", ondelete="SET NULL"), nullable=True)
    run_number = Column(Integer, default=1)
    name = Column(String(255), nullable=False)
    status = Column(String(32), default="pending") # pending, running, completed, failed
    commercial_terms_id = Column(String(36), ForeignKey("commercial_terms.id", ondelete="SET NULL"), nullable=True)
    order_file_id = Column(String(36), ForeignKey("uploaded_files.id", ondelete="SET NULL"), nullable=True)
    settlement_file_id = Column(String(36), ForeignKey("uploaded_files.id", ondelete="SET NULL"), nullable=True)
    
    total_orders_audited = Column(Integer, default=0)
    total_settlements_processed = Column(Integer, default=0)
    total_gross_order_amount = Column(Numeric(14, 2, asdecimal=True), default=Decimal("0.00"))
    total_expected_payout = Column(Numeric(14, 2, asdecimal=True), default=Decimal("0.00"))
    total_actual_payout = Column(Numeric(14, 2, asdecimal=True), default=Decimal("0.00"))
    total_discrepancy_amount = Column(Numeric(14, 2, asdecimal=True), default=Decimal("0.00"))
    total_reconciled_orders = Column(Integer, default=0)
    total_discrepant_orders = Column(Integer, default=0)
    total_missing_settlement_orders = Column(Integer, default=0)
    total_delayed_settlement_orders = Column(Integer, default=0)
    tolerance_amount = Column(Numeric(8, 2, asdecimal=True), default=Decimal("1.00"))
    
    run_metadata = Column(JSON, default=dict)
    created_by = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    restaurant = relationship("Restaurant", back_populates="audit_runs")
    discrepancies = relationship("Discrepancy", back_populates="audit_run", cascade="all, delete-orphan")


class Order(Base):
    __tablename__ = "orders"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    restaurant_id = Column(String(36), ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True)
    outlet_id = Column(String(36), ForeignKey("outlets.id", ondelete="CASCADE"), nullable=False, index=True)
    audit_run_id = Column(String(36), ForeignKey("audit_runs.id", ondelete="SET NULL"), nullable=True)
    platform = Column(String(32), default="zomato") # zomato, swiggy
    platform_order_id = Column(String(128), nullable=False, index=True)
    order_date = Column(DateTime(timezone=True), nullable=False)
    order_status = Column(String(32), default="delivered") # delivered, cancelled, refunded
    
    customer_payable = Column(Numeric(12, 2, asdecimal=True), default=Decimal("0.00"))
    gross_amount = Column(Numeric(12, 2, asdecimal=True), nullable=False)
    restaurant_discount = Column(Numeric(12, 2, asdecimal=True), default=Decimal("0.00"))
    platform_discount = Column(Numeric(12, 2, asdecimal=True), default=Decimal("0.00"))
    packaging_charge = Column(Numeric(12, 2, asdecimal=True), default=Decimal("0.00"))
    delivery_charge = Column(Numeric(12, 2, asdecimal=True), default=Decimal("0.00"))
    taxes = Column(Numeric(12, 2, asdecimal=True), default=Decimal("0.00"))
    
    expected_commission = Column(Numeric(12, 2, asdecimal=True), default=Decimal("0.00"))
    expected_tax_on_commission = Column(Numeric(12, 2, asdecimal=True), default=Decimal("0.00"))
    expected_fixed_fees = Column(Numeric(12, 2, asdecimal=True), default=Decimal("0.00"))
    expected_payout = Column(Numeric(12, 2, asdecimal=True), nullable=False)
    
    raw_data = Column(JSON, default=dict)
    source_file_id = Column(String(36), ForeignKey("uploaded_files.id", ondelete="SET NULL"), nullable=True)
    source_row_number = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint("restaurant_id", "platform", "platform_order_id", name="uq_order_platform_id"),
    )

    restaurant = relationship("Restaurant", back_populates="orders")
    outlet = relationship("Outlet", back_populates="orders")


class Settlement(Base):
    __tablename__ = "settlements"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    restaurant_id = Column(String(36), ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True)
    outlet_id = Column(String(36), ForeignKey("outlets.id", ondelete="SET NULL"), nullable=True)
    audit_run_id = Column(String(36), ForeignKey("audit_runs.id", ondelete="SET NULL"), nullable=True)
    platform = Column(String(32), default="zomato")
    settlement_reference = Column(String(128), nullable=False)
    settlement_date = Column(Date, nullable=False)
    period_start = Column(Date, nullable=True)
    period_end = Column(Date, nullable=True)
    
    gross_settlement_amount = Column(Numeric(14, 2, asdecimal=True), default=Decimal("0.00"))
    net_payout_amount = Column(Numeric(14, 2, asdecimal=True), nullable=False)
    deductions_amount = Column(Numeric(14, 2, asdecimal=True), default=Decimal("0.00"))
    currency = Column(String(8), default="INR")
    
    raw_data = Column(JSON, default=dict)
    source_file_id = Column(String(36), ForeignKey("uploaded_files.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    lines = relationship("SettlementLine", back_populates="settlement", cascade="all, delete-orphan")
    restaurant = relationship("Restaurant", back_populates="settlements")


class SettlementLine(Base):
    __tablename__ = "settlement_lines"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    settlement_id = Column(String(36), ForeignKey("settlements.id", ondelete="CASCADE"), nullable=False, index=True)
    restaurant_id = Column(String(36), ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False)
    outlet_id = Column(String(36), ForeignKey("outlets.id", ondelete="SET NULL"), nullable=True)
    platform_order_id = Column(String(128), nullable=True, index=True)
    line_type = Column(String(64), default="order_payout")
    order_date = Column(DateTime(timezone=True), nullable=True)
    
    gross_amount = Column(Numeric(12, 2, asdecimal=True), default=Decimal("0.00"))
    commission_deducted = Column(Numeric(12, 2, asdecimal=True), default=Decimal("0.00"))
    gst_deducted = Column(Numeric(12, 2, asdecimal=True), default=Decimal("0.00"))
    pg_fee_deducted = Column(Numeric(12, 2, asdecimal=True), default=Decimal("0.00"))
    customer_discount = Column(Numeric(12, 2, asdecimal=True), default=Decimal("0.00"))
    refunds_deducted = Column(Numeric(12, 2, asdecimal=True), default=Decimal("0.00"))
    other_deductions = Column(Numeric(12, 2, asdecimal=True), default=Decimal("0.00"))
    net_allocated_payout = Column(Numeric(12, 2, asdecimal=True), nullable=False)
    
    raw_data = Column(JSON, default=dict)
    source_file_id = Column(String(36), ForeignKey("uploaded_files.id", ondelete="SET NULL"), nullable=True)
    source_row_number = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    settlement = relationship("Settlement", back_populates="lines")


class Discrepancy(Base):
    __tablename__ = "discrepancies"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    restaurant_id = Column(String(36), ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True)
    outlet_id = Column(String(36), ForeignKey("outlets.id", ondelete="CASCADE"), nullable=False, index=True)
    audit_run_id = Column(String(36), ForeignKey("audit_runs.id", ondelete="CASCADE"), nullable=False, index=True)
    order_id = Column(String(36), ForeignKey("orders.id", ondelete="SET NULL"), nullable=True)
    settlement_line_id = Column(String(36), ForeignKey("settlement_lines.id", ondelete="SET NULL"), nullable=True)
    
    platform_order_id = Column(String(128), nullable=False, index=True)
    platform = Column(String(32), default="zomato")
    
    # 5 Mandatory Classifications
    classification = Column(String(64), nullable=False, index=True) 
    # 'reconciled', 'verified_mismatch', 'potential_discrepancy', 'insufficient_evidence', 'pending_settlement'
    
    category = Column(String(64), nullable=False)
    # 'reconciled_exact', 'commission_overcharge', 'unauthorized_deduction', 'missing_settlement',
    # 'duplicate_deduction', 'incorrect_discount_funding', 'delayed_settlement', 'tax_mismatch', 'unmatched_adjustment', 'cross_period_resolved'

    gross_amount = Column(Numeric(12, 2, asdecimal=True), default=Decimal("0.00"))
    expected_payout = Column(Numeric(12, 2, asdecimal=True), default=Decimal("0.00"))
    actual_payout = Column(Numeric(12, 2, asdecimal=True), default=Decimal("0.00"))
    difference_amount = Column(Numeric(12, 2, asdecimal=True), default=Decimal("0.00"))
    
    # Investigation Prioritization Engine
    priority_score = Column(Numeric(5, 2, asdecimal=True), default=Decimal("0.00"))
    priority_level = Column(String(32), default="medium") # low, medium, high, critical
    priority_reasons = Column(JSON, default=list)
    dispute_deadline = Column(Date, nullable=True)
    
    is_resolved = Column(Boolean, default=False)
    resolution_notes = Column(Text, nullable=True)
    money_trail_steps = Column(JSON, default=list) # Serialized 10-step Money Trail
    
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    restaurant = relationship("Restaurant", back_populates="discrepancies")
    outlet = relationship("Outlet", back_populates="discrepancies")
    audit_run = relationship("AuditRun", back_populates="discrepancies")
    evidence_items = relationship("DiscrepancyEvidence", back_populates="discrepancy", cascade="all, delete-orphan")


class DiscrepancyEvidence(Base):
    __tablename__ = "discrepancy_evidence"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    discrepancy_id = Column(String(36), ForeignKey("discrepancies.id", ondelete="CASCADE"), nullable=False, index=True)
    evidence_type = Column(String(64), nullable=False)
    # 'order_row', 'settlement_row', 'commercial_term_clause', 'cross_period_settlement', 'calculated_proof'
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    source_reference = Column(String(255), nullable=False)
    metadata_json = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    discrepancy = relationship("Discrepancy", back_populates="evidence_items")


class Dispute(Base):
    __tablename__ = "disputes"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    restaurant_id = Column(String(36), ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True)
    outlet_id = Column(String(36), ForeignKey("outlets.id", ondelete="CASCADE"), nullable=False, index=True)
    discrepancy_id = Column(String(36), ForeignKey("discrepancies.id", ondelete="SET NULL"), nullable=True)
    dispute_reference = Column(String(64), unique=True, nullable=False)
    platform = Column(String(32), default="zomato")
    category = Column(String(64), nullable=False)
    amount_under_dispute = Column(Numeric(12, 2, asdecimal=True), nullable=False)
    
    # Dispute Statuses:
    # draft, ready_for_submission, submitted, under_review, accepted, rejected, resolved, closed
    status = Column(String(32), default="draft")
    claim_title = Column(String(255), nullable=False)
    claim_body = Column(Text, nullable=False)
    supporting_evidence_summary = Column(Text, nullable=True)
    suggested_resolution = Column(Text, nullable=True)
    submission_channel = Column(String(64), default="manual_portal")
    external_ticket_id = Column(String(128), nullable=True)
    dispute_metadata = Column(JSON, default=dict)
    
    created_by = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    restaurant = relationship("Restaurant", back_populates="disputes")
    status_history = relationship("DisputeStatusHistory", back_populates="dispute", cascade="all, delete-orphan")


class DisputeStatusHistory(Base):
    __tablename__ = "dispute_status_history"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    dispute_id = Column(String(36), ForeignKey("disputes.id", ondelete="CASCADE"), nullable=False, index=True)
    previous_status = Column(String(32), nullable=True)
    new_status = Column(String(32), nullable=False)
    change_notes = Column(Text, nullable=True)
    changed_by = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    dispute = relationship("Dispute", back_populates="status_history")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    restaurant_id = Column(String(36), ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True)
    action = Column(String(64), nullable=False)
    entity_type = Column(String(64), nullable=False)
    entity_id = Column(String(36), nullable=True)
    details = Column(JSON, default=dict)
    ip_address = Column(String(64), nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    restaurant_id = Column(String(36), ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=True)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    severity = Column(String(32), default="info") # info, warning, urgent
    link_url = Column(String(255), nullable=True)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
