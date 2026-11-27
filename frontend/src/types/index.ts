export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: string;
  avatar_url?: string;
}

export interface Outlet {
  id: string;
  restaurant_id: string;
  name: string;
  code?: string;
  outlet_code?: string;
  platform_outlet_ids?: Record<string, string>;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  contact_person?: string;
  contact_phone?: string;
  notes?: string;
  platforms?: string[];
  is_active: boolean;
  orders_count?: number;
  discrepancies_count?: number;
  total_difference_amount?: number;
  created_at?: string;
  updated_at?: string;
}

export interface CommercialTerms {
  id: string;
  restaurant_id: string;
  outlet_id?: string;
  platform: string;
  name: string;
  version: number;
  effective_from: string;
  effective_to?: string;
  commission_rate: number | string;
  commission_basis: string;
  fixed_fee_per_order: number | string;
  payment_gateway_fee_rate: number | string;
  gst_rate: number | string;
  discount_funding_platform_share: number | string;
  discount_funding_restaurant_share: number | string;
  terms_metadata?: Record<string, any>;
  is_active: boolean;
}

export interface MoneyTrailStep {
  step_number: number;
  step_name: string;
  amount?: number | string;
  formula_or_rule: string;
  evidence_reference: string;
  status: 'matched' | 'mismatch' | 'missing' | 'informational';
  explanation: string;
}

export interface DiscrepancyEvidence {
  id: string;
  evidence_type: string;
  title: string;
  description: string;
  source_reference: string;
  metadata_json?: Record<string, any>;
}

export interface Discrepancy {
  id: string;
  restaurant_id: string;
  outlet_id: string;
  audit_run_id: string;
  order_id?: string;
  platform_order_id: string;
  platform: string;
  classification: 'reconciled' | 'verified_mismatch' | 'potential_discrepancy' | 'insufficient_evidence' | 'pending_settlement';
  category: string;
  gross_amount: number;
  expected_payout: number;
  actual_payout: number;
  difference_amount: number;
  priority_score: number;
  priority_level: 'low' | 'medium' | 'high' | 'critical';
  priority_reasons: string[];
  dispute_deadline?: string;
  is_resolved: boolean;
  resolution_notes?: string;
  money_trail_steps: MoneyTrailStep[];
  created_at: string;
}

export interface DisputeStatusHistory {
  id: string;
  previous_status?: string;
  new_status: string;
  change_notes?: string;
  created_at: string;
}

export interface Dispute {
  id: string;
  restaurant_id: string;
  outlet_id: string;
  discrepancy_id?: string;
  dispute_reference: string;
  platform: string;
  category: string;
  amount_under_dispute: number;
  status: 'draft' | 'ready_for_submission' | 'submitted' | 'under_review' | 'accepted' | 'rejected' | 'resolved' | 'closed';
  claim_title: string;
  claim_body: string;
  supporting_evidence_summary?: string;
  suggested_resolution?: string;
  submission_channel: string;
  external_ticket_id?: string;
  created_at: string;
  updated_at: string;
  status_history?: DisputeStatusHistory[];
}

export interface AnalyticsSummary {
  total_orders_audited: number;
  total_gross_volume: number | string;
  total_expected_payout: number | string;
  total_actual_payout: number | string;
  net_reconciliation_gap: number | string;
  total_flagged_discrepancies: number;
  potential_recoverable_amount: number | string;
  confirmed_mismatches_amount: number | string;
  verified_mismatches_count: number;
  reconciliation_rate: number | string;
  open_disputes_count: number;
  open_disputes_amount: number | string;
  discrepancy_categories_breakdown: Record<string, number>;
  classification_breakdown: Record<string, number>;
  monthly_trends: Array<{
    period: string;
    expected: number;
    actual: number;
    discrepancies: number;
  }>;
  daily_trends: Array<{
    date: string;
    expected: number;
    actual: number;
    variance: number;
    orders_count: number;
  }>;
  deductions_breakdown: Record<string, number | string>;
  audit_health: {
    last_run_at: string | null;
    status: string;
    run_number: number;
    total_audited: number;
    reconciled_orders: number;
    discrepant_orders: number;
    missing_settlements: number;
    delayed_settlements: number;
    coverage_percentage: number;
  };
  dispute_summary: {
    total_count: number;
    open_count: number;
    won_count: number;
    recovered_amount: number;
    pending_amount: number;
  };
  effective_deduction_rate: number | string;
}

export interface ValidationIssue {
  row_number: number;
  column_name: string;
  issue_type: 'error' | 'warning';
  message: string;
  raw_value?: string;
}

export interface AuditRunOut {
  id: string;
  restaurant_id: string;
  outlet_id?: string;
  run_number: number;
  name: string;
  status: string;
  total_orders_audited: number;
  total_settlements_processed: number;
  total_gross_order_amount: number | string;
  total_expected_payout: number | string;
  total_actual_payout: number | string;
  total_discrepancy_amount: number | string;
  total_reconciled_orders: number;
  total_discrepant_orders: number;
  total_missing_settlement_orders: number;
  total_delayed_settlement_orders: number;
  tolerance_amount: number | string;
  created_at: string;
  completed_at?: string;
}

export interface FileValidationResult {

  filename: string;
  file_type: string;
  total_rows: number;
  valid_rows: number;
  invalid_rows: number;
  detected_platform: string;
  columns_detected: string[];
  column_mapping_preview: Record<string, string>;
  sample_rows: Record<string, any>[];
  issues: ValidationIssue[];
  is_valid: boolean;
}
