from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime, date
from decimal import Decimal

# --- File Validation & Upload Schemas ---
class ValidationIssue(BaseModel):
    row_number: int
    column_name: str
    issue_type: str # 'error' or 'warning'
    message: str
    raw_value: Optional[str] = None

class FileValidationResult(BaseModel):
    filename: str
    file_type: str # 'order_report' or 'settlement_report'
    total_rows: int
    valid_rows: int
    invalid_rows: int
    detected_platform: str # 'zomato', 'swiggy', 'custom'
    columns_detected: List[str]
    column_mapping_preview: Dict[str, str] # e.g. {"Order ID": "order_id", "Subtotal": "gross_amount"}
    sample_rows: List[Dict[str, Any]]
    issues: List[ValidationIssue]
    is_valid: bool

class ValidateUploadRequest(BaseModel):
    restaurant_id: str
    outlet_id: Optional[str] = None
    file_type: str
    custom_column_mapping: Optional[Dict[str, str]] = None

# --- Reconciliation & Audit Run Schemas ---
class AuditRunRequest(BaseModel):
    restaurant_id: str
    outlet_id: Optional[str] = None
    commercial_terms_id: Optional[str] = None
    order_file_id: Optional[str] = None
    settlement_file_id: Optional[str] = None
    tolerance_amount: Decimal = Field(default=Decimal("1.00"), ge=0)
    use_sample_data: bool = False

class AuditRunOut(BaseModel):
    id: str
    restaurant_id: str
    outlet_id: Optional[str] = None
    run_number: int
    name: str
    status: str
    total_orders_audited: int
    total_settlements_processed: int
    total_gross_order_amount: Decimal
    total_expected_payout: Decimal
    total_actual_payout: Decimal
    total_discrepancy_amount: Decimal
    total_reconciled_orders: int
    total_discrepant_orders: int
    total_missing_settlement_orders: int
    total_delayed_settlement_orders: int
    tolerance_amount: Decimal
    created_at: datetime
    completed_at: Optional[datetime] = None

    model_config = {"from_attributes": True}

# --- Money Trail & Discrepancy Schemas ---
class MoneyTrailStep(BaseModel):
    step_number: int
    step_name: str
    amount: Optional[Decimal] = None
    formula_or_rule: str
    evidence_reference: str
    status: str # 'matched', 'mismatch', 'missing', 'informational'
    explanation: str

class DiscrepancyOut(BaseModel):
    id: str
    restaurant_id: str
    outlet_id: str
    audit_run_id: str
    order_id: Optional[str] = None
    platform_order_id: str
    platform: str
    classification: str
    category: str
    gross_amount: Decimal
    expected_payout: Decimal
    actual_payout: Decimal
    difference_amount: Decimal
    priority_score: Decimal
    priority_level: str
    priority_reasons: List[str]
    dispute_deadline: Optional[date] = None
    is_resolved: bool
    resolution_notes: Optional[str] = None
    money_trail_steps: List[MoneyTrailStep] = []
    created_at: datetime

    model_config = {"from_attributes": True}

# --- Dispute Schemas ---
class DisputeCreate(BaseModel):
    restaurant_id: str
    outlet_id: str
    discrepancy_id: Optional[str] = None
    platform: str
    category: str
    amount_under_dispute: Decimal
    claim_title: str
    claim_body: str
    supporting_evidence_summary: Optional[str] = None
    suggested_resolution: Optional[str] = None
    submission_channel: str = "manual_portal"

class DisputeUpdate(BaseModel):
    status: Optional[str] = None
    claim_title: Optional[str] = None
    claim_body: Optional[str] = None
    suggested_resolution: Optional[str] = None
    external_ticket_id: Optional[str] = None
    change_notes: Optional[str] = None

class DisputeStatusHistoryOut(BaseModel):
    id: str
    previous_status: Optional[str] = None
    new_status: str
    change_notes: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}

class DisputeOut(BaseModel):
    id: str
    restaurant_id: str
    outlet_id: str
    discrepancy_id: Optional[str] = None
    dispute_reference: str
    platform: str
    category: str
    amount_under_dispute: Decimal
    status: str
    claim_title: str
    claim_body: str
    supporting_evidence_summary: Optional[str] = None
    suggested_resolution: Optional[str] = None
    submission_channel: str
    external_ticket_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    status_history: List[DisputeStatusHistoryOut] = []

    class Config:
        from_attributes = True

class AnalyticsSummary(BaseModel):
    total_orders_audited: int
    total_gross_volume: Decimal
    total_expected_payout: Decimal
    total_actual_payout: Decimal
    net_reconciliation_gap: Decimal
    total_flagged_discrepancies: int
    potential_recoverable_amount: Decimal
    confirmed_mismatches_amount: Decimal
    verified_mismatches_count: int = 0
    reconciliation_rate: Decimal = Decimal("0.00")
    open_disputes_count: int
    open_disputes_amount: Decimal
    discrepancy_categories_breakdown: Dict[str, int]
    classification_breakdown: Dict[str, int]
    monthly_trends: List[Dict[str, Any]]
    daily_trends: List[Dict[str, Any]] = []
    deductions_breakdown: Dict[str, Decimal] = {}
    audit_health: Dict[str, Any] = {}
    dispute_summary: Dict[str, Any] = {}
    effective_deduction_rate: Decimal # e.g. 24.5% total platform deductions


# --- AI Copilot Schemas ---
class ChatHistoryItem(BaseModel):
    role: str # 'user' or 'assistant'
    content: str
    referenced_order_ids: Optional[List[str]] = None

class CopilotQueryRequest(BaseModel):
    restaurant_id: str
    outlet_id: Optional[str] = None
    query: str
    order_id: Optional[str] = None
    discrepancy_id: Optional[str] = None
    conversation_history: Optional[List[ChatHistoryItem]] = None
    lang: Optional[str] = "en"

class CopilotQueryResponse(BaseModel):
    query: str
    response: str
    referenced_order_ids: List[str] = []
    referenced_discrepancies: List[str] = []
    evidence_trail: List[str] = []
    suggested_actions: List[str] = []
    action_buttons: List[Dict[str, str]] = []
    generated_dispute_draft: Optional[Dict[str, Any]] = None
    source: str = "grounded_assistant" # 'grounded_assistant' or 'llm_grounded'

