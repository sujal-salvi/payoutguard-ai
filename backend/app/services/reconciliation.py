from datetime import datetime, date, timedelta
from decimal import Decimal, ROUND_HALF_UP
from typing import Dict, Any, List, Optional, Tuple
from app.models.entities import CommercialTerms
from app.schemas.audit import MoneyTrailStep

TWO_PLACES = Decimal("0.01")

def quantize_money(amount: Decimal) -> Decimal:
    """Consistently rounds to standard currency units (2 decimal places) using Banker's/Commercial standard."""
    return amount.quantize(TWO_PLACES, rounding=ROUND_HALF_UP)

def calculate_expected_payout(
    gross_amount: Decimal,
    restaurant_discount: Decimal,
    platform_discount: Decimal,
    packaging_charge: Decimal,
    taxes: Decimal,
    terms: Optional[CommercialTerms]
) -> Dict[str, Decimal]:
    """
    Deterministic calculation of expected payout using applicable commercial contract terms.
    All arithmetic strictly using Python Decimal.
    """
    if not terms:
        # Without commercial terms, cannot calculate with certainty
        return {
            "expected_commission": Decimal("0.00"),
            "expected_pg_fee": Decimal("0.00"),
            "expected_tax_on_commission": Decimal("0.00"),
            "expected_fixed_fees": Decimal("0.00"),
            "expected_payout": Decimal("0.00"),
            "has_terms": False
        }

    comm_rate = terms.commission_rate
    pg_rate = terms.payment_gateway_fee_rate
    gst_rate = terms.gst_rate
    fixed_fee = terms.fixed_fee_per_order

    # Commission calculation basis
    if terms.commission_basis == "net_merchandise_value":
        commissionable_base = max(Decimal("0.00"), gross_amount - restaurant_discount)
    else: # gross_order_value
        commissionable_base = gross_amount

    expected_commission = quantize_money(commissionable_base * comm_rate)
    
    # Payment Gateway fee (typically on customer payable: gross - restaurant_discount - platform_discount + packaging + taxes)
    customer_payable = max(Decimal("0.00"), gross_amount - restaurant_discount - platform_discount + packaging_charge + taxes)
    expected_pg_fee = quantize_money(customer_payable * pg_rate)

    # GST on aggregator services (18% on platform commission + payment gateway charges)
    service_charges_total = expected_commission + expected_pg_fee + fixed_fee
    expected_gst = quantize_money(service_charges_total * gst_rate)

    # Net Expected Payout to Restaurant
    # Formula: Gross - (Restaurant Funded Discount) + Packaging Charge - Commission - PG Fee - GST on Services - Fixed Fee
    expected_payout = quantize_money(
        gross_amount - restaurant_discount + packaging_charge - expected_commission - expected_pg_fee - expected_gst - fixed_fee
    )

    return {
        "expected_commission": expected_commission,
        "expected_pg_fee": expected_pg_fee,
        "expected_tax_on_commission": expected_gst,
        "expected_fixed_fees": fixed_fee,
        "expected_payout": expected_payout,
        "has_terms": True
    }

def calculate_priority(
    difference_amount: Decimal,
    classification: str,
    evidence_count: int,
    order_date: Optional[datetime],
    settlement_date: Optional[date]
) -> Tuple[Decimal, str, List[str]]:
    """
    Section 14.A: Investigation Prioritization Engine
    Ranks discrepancies using transparent factors:
    - Amount requiring investigation (weight: 40%)
    - Evidence strength and completeness (weight: 30%)
    - Age of the discrepancy (weight: 20%)
    - Urgency / dispute submission window (weight: 10%)
    """
    abs_diff = abs(difference_amount)
    reasons = []

    # 1. Amount Score (0 to 40)
    if abs_diff >= Decimal("500.00"):
        amt_score = Decimal("40.00")
        reasons.append(f"Significant financial impact: ₹{abs_diff} under dispute")
    elif abs_diff >= Decimal("100.00"):
        amt_score = Decimal("25.00")
        reasons.append(f"Material variance: ₹{abs_diff}")
    else:
        amt_score = Decimal("10.00")

    # 2. Classification / Evidence Score (0 to 30)
    if classification == "verified_mismatch":
        ev_score = Decimal("30.00")
        reasons.append(f"High evidentiary confidence ({evidence_count} source records matched)")
    elif classification == "potential_discrepancy":
        ev_score = Decimal("18.00")
        reasons.append("Partial records matched, awaiting additional breakdown")
    elif classification == "pending_settlement":
        ev_score = Decimal("5.00")
        reasons.append("Within standard settlement cycle (T+3 to T+7 window)")
    else:
        ev_score = Decimal("10.00")
        reasons.append("Insufficient commercial contract clauses")

    # 3. Age & Urgency Score (0 to 30)
    age_days = 0
    if order_date:
        ref_dt = datetime.combine(settlement_date, datetime.min.time()) if settlement_date else datetime.utcnow()
        age_days = max(0, (ref_dt.date() - order_date.date()).days)

    if age_days > 45:
        urgency_score = Decimal("30.00")
        reasons.append(f"Aging case ({age_days} days old, near 60-day platform dispute cutoff)")
    elif age_days > 20:
        urgency_score = Decimal("20.00")
        reasons.append(f"Moderately aged case ({age_days} days since order)")
    else:
        urgency_score = Decimal("10.00")

    total_score = quantize_money(amt_score + ev_score + urgency_score)

    if total_score >= Decimal("75.00"):
        level = "critical"
    elif total_score >= Decimal("50.00"):
        level = "high"
    elif total_score >= Decimal("25.00"):
        level = "medium"
    else:
        level = "low"

    return total_score, level, reasons

def build_money_trail(
    order_id: str,
    source_file_order: str,
    source_row_order: int,
    source_file_settlement: str,
    source_rows_settlement: List[int],
    terms: Optional[CommercialTerms],
    gross_amount: Decimal,
    restaurant_discount: Decimal,
    expected_calc: Dict[str, Decimal],
    settlement_lines: List[Dict[str, Any]],
    tolerance: Decimal
) -> Tuple[List[MoneyTrailStep], str, str, Decimal, Decimal, Decimal]:
    """
    Section 4.E: Money Trail — Signature Feature
    Constructs an evidence-backed, 10-step step-by-step financial calculation.
    """
    steps: List[MoneyTrailStep] = []
    
    # Step 1: Source Order and Order ID
    steps.append(MoneyTrailStep(
        step_number=1,
        step_name="Source Order Identification",
        amount=None,
        formula_or_rule=f"Platform Order ID: {order_id}",
        evidence_reference=f"File: {source_file_order}, Row #{source_row_order}",
        status="matched",
        explanation=f"Order {order_id} identified in restaurant order records."
    ))

    # Step 2: Commercial Terms Applied
    terms_desc = f"{terms.name} (v{terms.version})" if terms else "No Applicable Contract Found"
    steps.append(MoneyTrailStep(
        step_number=2,
        step_name="Commercial Terms Verification",
        amount=None,
        formula_or_rule=f"Commission: {terms.commission_rate * 100}% | PG Fee: {terms.payment_gateway_fee_rate * 100}% | Fixed: ₹{terms.fixed_fee_per_order}" if terms else "Terms Missing",
        evidence_reference=f"Contract Ref: {terms.terms_metadata.get('contract_ref', 'N/A')}" if terms else "N/A",
        status="matched" if terms else "missing",
        explanation="Verified commercial terms effective on order date." if terms else "Commercial terms missing; cannot compute official payout."
    ))

    # Step 3: Gross Order Value
    steps.append(MoneyTrailStep(
        step_number=3,
        step_name="Gross Order Value",
        amount=gross_amount,
        formula_or_rule="Base item total excluding customer delivery fees",
        evidence_reference=f"Order Record Row #{source_row_order}",
        status="matched",
        explanation=f"Gross food bill entered as ₹{gross_amount}."
    ))

    # Step 4: Restaurant Funded Discounts
    steps.append(MoneyTrailStep(
        step_number=4,
        step_name="Discount Deductions",
        amount=restaurant_discount,
        formula_or_rule="Restaurant Funded Share (100%)",
        evidence_reference=f"Order Record Row #{source_row_order}",
        status="matched",
        explanation=f"Merchant coupon / discount funded by restaurant: ₹{restaurant_discount}."
    ))

    # Step 5: Contractual Commission & Fees
    expected_commission = expected_calc.get("expected_commission", Decimal("0.00"))
    expected_pg = expected_calc.get("expected_pg_fee", Decimal("0.00"))
    expected_gst = expected_calc.get("expected_tax_on_commission", Decimal("0.00"))
    expected_fixed = expected_calc.get("expected_fixed_fees", Decimal("0.00"))
    total_expected_deductions = expected_commission + expected_pg + expected_gst + expected_fixed

    steps.append(MoneyTrailStep(
        step_number=5,
        step_name="Calculated Contractual Deductions",
        amount=total_expected_deductions,
        formula_or_rule=f"Commission (₹{expected_commission}) + PG (₹{expected_pg}) + GST (₹{expected_gst}) + Fixed (₹{expected_fixed})",
        evidence_reference="Formula applied deterministically",
        status="matched" if terms else "missing",
        explanation=f"Total contractual service deductions calculated as ₹{total_expected_deductions}."
    ))

    # Step 6: Expected Net Payout
    expected_payout = expected_calc.get("expected_payout", Decimal("0.00"))
    steps.append(MoneyTrailStep(
        step_number=6,
        step_name="Expected Payout Calculation",
        amount=expected_payout,
        formula_or_rule="Gross - Discounts - Contractual Deductions",
        evidence_reference="PayoutGuard Deterministic Engine",
        status="matched" if terms else "missing",
        explanation=f"The restaurant should receive ₹{expected_payout} into its bank account."
    ))

    # Step 7: Actual Settlement Allocation
    total_actual_payout = sum([clean_decimal_val(line.get("net_allocated_payout")) for line in settlement_lines])
    settlement_refs = ", ".join([str(line.get("settlement_reference", "N/A")) for line in settlement_lines])
    rows_str = ", ".join([f"#{r}" for r in source_rows_settlement]) or "None"

    if settlement_lines:
        steps.append(MoneyTrailStep(
            step_number=7,
            step_name="Actual Settlement Allocation",
            amount=total_actual_payout,
            formula_or_rule=f"Sum of {len(settlement_lines)} settlement lines (UTR: {settlement_refs})",
            evidence_reference=f"File: {source_file_settlement}, Rows: {rows_str}",
            status="matched",
            explanation=f"Platform credited ₹{total_actual_payout} across {len(settlement_lines)} settlement records."
        ))
    else:
        steps.append(MoneyTrailStep(
            step_number=7,
            step_name="Actual Settlement Allocation",
            amount=Decimal("0.00"),
            formula_or_rule="No settlement line matched with this Order ID",
            evidence_reference="Settlement Statement",
            status="missing",
            explanation="Platform settlement report contains ₹0.00 allocated for this transaction."
        ))

    # Step 8: Variance / Discrepancy
    difference = quantize_money(expected_payout - total_actual_payout)
    is_exact = abs(difference) <= tolerance

    steps.append(MoneyTrailStep(
        step_number=8,
        step_name="Variance Calculation",
        amount=difference,
        formula_or_rule="Expected Payout - Actual Payout Allocated",
        evidence_reference="Reconciliation Result",
        status="matched" if is_exact else "mismatch",
        explanation=f"Variance is within ₹{tolerance} tolerance." if is_exact else f"Unreconciled discrepancy of ₹{difference} requiring review."
    ))

    # Step 9: Classification & Finding
    if not terms:
        classification = "insufficient_evidence"
        category = "insufficient_evidence"
        expl = "Missing contractual terms prevents verified determination."
        rec_action = "Upload or configure valid commercial terms for this period."
    elif not settlement_lines:
        classification = "verified_mismatch"
        category = "missing_settlement"
        expl = f"Order was fulfilled but omitted from platform settlement report."
        rec_action = "File a Missing Order Payout claim referencing platform order ID."
    elif len(settlement_lines) > 1 and any(l.get("line_type") == "cross_period_credit" for l in settlement_lines):
        classification = "reconciled"
        category = "cross_period_resolved"
        expl = "Initial deduction was offset and resolved by a later cross-period credit adjustment."
        rec_action = "No action required. Cross-settlement verified."
    elif len(settlement_lines) > 1 and is_exact:
        classification = "reconciled"
        category = "reconciled_exact"
        expl = "Multiple partial settlement entries match the expected total."
        rec_action = "No action required. Transaction reconciled."
    elif len(settlement_lines) > 1 and not is_exact and any(l.get("source_row_number") for l in settlement_lines):
        classification = "verified_mismatch"
        category = "duplicate_deduction"
        expl = "Order ID appears multiple times in settlement lines with duplicate deductions."
        rec_action = "Submit dispute for duplicate deduction reversal."
    elif is_exact:
        classification = "reconciled"
        category = "reconciled_exact"
        expl = "All arithmetic and deductions strictly agree with commercial terms."
        rec_action = "None. Verified accurate."
    else:
        # Check if commission overcharge
        actual_comm = sum([clean_decimal_val(l.get("commission_deducted")) for l in settlement_lines])
        if actual_comm > expected_commission + tolerance:
            classification = "verified_mismatch"
            category = "commission_overcharge"
            expl = f"Commission deducted (₹{actual_comm}) exceeds contractual rate (₹{expected_commission})."
            rec_action = f"Generate dispute draft for commission overcharge of ₹{actual_comm - expected_commission}."
        else:
            classification = "potential_discrepancy"
            category = "unauthorized_deduction"
            expl = f"Unexplained deduction of ₹{difference} in settlement lines."
            rec_action = "Draft dispute requesting deduction itemization from platform."

    steps.append(MoneyTrailStep(
        step_number=9,
        step_name="Audit Classification & Evidence",
        amount=None,
        formula_or_rule=f"Category: {category}",
        evidence_reference=f"Status: {classification}",
        status="matched",
        explanation=expl
    ))

    # Step 10: Recommended Next Action
    steps.append(MoneyTrailStep(
        step_number=10,
        step_name="Recommended Action",
        amount=None,
        formula_or_rule=rec_action,
        evidence_reference="Dispute Workflow",
        status="matched",
        explanation=rec_action
    ))

    return steps, classification, category, expected_payout, total_actual_payout, difference

def clean_decimal_val(val: Any) -> Decimal:
    if val is None:
        return Decimal("0.00")
    if isinstance(val, Decimal):
        return val
    try:
        return Decimal(str(val))
    except Exception:
        return Decimal("0.00")
