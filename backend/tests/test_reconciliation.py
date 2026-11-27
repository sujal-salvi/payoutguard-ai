import pytest
from datetime import datetime, date
from decimal import Decimal
from app.models.entities import CommercialTerms
from app.services.reconciliation import (
    calculate_expected_payout, build_money_trail, calculate_priority, quantize_money
)

@pytest.fixture
def standard_terms():
    terms = CommercialTerms(
        id="test-terms-01",
        restaurant_id="test-rest-01",
        platform="zomato",
        name="Standard 20% Contract",
        version=1,
        effective_from=date(2026, 1, 1),
        commission_rate=Decimal("0.2000"), # 20%
        commission_basis="gross_order_value",
        fixed_fee_per_order=Decimal("0.00"),
        payment_gateway_fee_rate=Decimal("0.0200"), # 2%
        gst_rate=Decimal("0.1800"), # 18%
        discount_funding_platform_share=Decimal("0.0000"),
        discount_funding_restaurant_share=Decimal("1.0000"),
        terms_metadata={"contract_ref": "REF-TEST-01"}
    )
    return terms

def test_payout_arithmetic_precision(standard_terms):
    """Verifies deterministic Decimal arithmetic without floating point drift."""
    gross = Decimal("1000.00")
    discount = Decimal("100.00")
    
    result = calculate_expected_payout(
        gross_amount=gross,
        restaurant_discount=discount,
        platform_discount=Decimal("0.00"),
        packaging_charge=Decimal("0.00"),
        taxes=Decimal("0.00"),
        terms=standard_terms
    )
    
    # Commission = 20% of 1000 = 200.00
    assert result["expected_commission"] == Decimal("200.00")
    # Customer Payable = 1000 - 100 = 900.00
    # PG Fee = 2% of 900.00 = 18.00
    assert result["expected_pg_fee"] == Decimal("18.00")
    # GST on (200 + 18) = 18% of 218 = 39.24
    assert result["expected_tax_on_commission"] == Decimal("39.24")
    # Expected Payout = 1000 - 100 - 200 - 18 - 39.24 = 642.76
    assert result["expected_payout"] == Decimal("642.76")
    assert isinstance(result["expected_payout"], Decimal)

def test_fixed_fee_and_net_merchandise_basis():
    """Tests fixed tech fee per order and net merchandise value commission basis."""
    terms = CommercialTerms(
        id="test-terms-02",
        restaurant_id="test-rest-01",
        platform="swiggy",
        name="Swiggy 22% Net Basis",
        version=1,
        effective_from=date(2026, 1, 1),
        commission_rate=Decimal("0.2200"), # 22%
        commission_basis="net_merchandise_value", # Commission on (Gross - Discount)
        fixed_fee_per_order=Decimal("5.00"), # Rs. 5 fixed tech fee
        payment_gateway_fee_rate=Decimal("0.0200"),
        gst_rate=Decimal("0.1800")
    )
    
    gross = Decimal("1000.00")
    discount = Decimal("200.00")
    
    result = calculate_expected_payout(
        gross_amount=gross,
        restaurant_discount=discount,
        platform_discount=Decimal("0.00"),
        packaging_charge=Decimal("0.00"),
        taxes=Decimal("0.00"),
        terms=terms
    )
    
    # Net merchandise value = 1000 - 200 = 800.00
    # Commission = 22% of 800.00 = 176.00
    assert result["expected_commission"] == Decimal("176.00")
    # PG Fee = 2% of 800.00 = 16.00
    assert result["expected_pg_fee"] == Decimal("16.00")
    # Fixed fee = 5.00
    assert result["expected_fixed_fees"] == Decimal("5.00")
    # GST on (176 + 16 + 5 = 197) = 18% of 197 = 35.46
    assert result["expected_tax_on_commission"] == Decimal("35.46")
    # Expected payout = 1000 - 200 - 176 - 16 - 35.46 - 5 = 567.54
    assert result["expected_payout"] == Decimal("567.54")

def test_missing_commercial_terms():
    """When commercial terms are missing, system flags insufficient evidence and returns 0.00."""
    result = calculate_expected_payout(
        gross_amount=Decimal("1000.00"),
        restaurant_discount=Decimal("0.00"),
        platform_discount=Decimal("0.00"),
        packaging_charge=Decimal("0.00"),
        taxes=Decimal("0.00"),
        terms=None
    )
    assert result["has_terms"] is False
    assert result["expected_payout"] == Decimal("0.00")

def test_money_trail_verified_mismatch(standard_terms):
    """Tests 10-step Money Trail generation for an overcharged commission transaction."""
    expected_calc = calculate_expected_payout(
        gross_amount=Decimal("1200.00"),
        restaurant_discount=Decimal("0.00"),
        platform_discount=Decimal("0.00"),
        packaging_charge=Decimal("0.00"),
        taxes=Decimal("0.00"),
        terms=standard_terms
    )
    
    settlement_lines = [
        {
            "settlement_reference": "UTR-TEST-01",
            "net_allocated_payout": Decimal("746.88"),
            "commission_deducted": Decimal("360.00"), # 30% charged instead of 20%
            "line_type": "order_payout",
            "source_row_number": 15
        }
    ]
    
    steps, classification, category, exp_payout, act_payout, diff = build_money_trail(
        order_id="ORD-TEST-002",
        source_file_order="orders.csv",
        source_row_order=3,
        source_file_settlement="settlements.csv",
        source_rows_settlement=[15],
        terms=standard_terms,
        gross_amount=Decimal("1200.00"),
        restaurant_discount=Decimal("0.00"),
        expected_calc=expected_calc,
        settlement_lines=settlement_lines,
        tolerance=Decimal("1.00")
    )
    
    assert len(steps) == 10
    assert classification == "verified_mismatch"
    assert category == "commission_overcharge"
    # Base overcharge Rs 120 + 18% GST Rs 21.60 = Rs 141.60 total variance
    assert diff == Decimal("141.60")
    assert steps[0].step_name == "Source Order Identification"

    assert steps[9].step_name == "Recommended Action"

def test_cross_period_settlement_resolution(standard_terms):
    """Section 14.B: Apparent mismatch in Period 1 resolved by later Period 2 credit."""
    expected_calc = calculate_expected_payout(
        gross_amount=Decimal("1400.00"),
        restaurant_discount=Decimal("0.00"),
        platform_discount=Decimal("0.00"),
        packaging_charge=Decimal("0.00"),
        taxes=Decimal("0.00"),
        terms=standard_terms
    )
    
    # 2 settlement entries: initial underpayment + later credit adjustment
    settlement_lines = [
        {
            "settlement_reference": "UTR-BATCH-1",
            "net_allocated_payout": Decimal("894.96"),
            "commission_deducted": Decimal("400.00"),
            "line_type": "order_payout",
            "source_row_number": 35
        },
        {
            "settlement_reference": "UTR-BATCH-2",
            "net_allocated_payout": Decimal("141.60"),
            "commission_deducted": Decimal("-120.00"),
            "line_type": "cross_period_credit",
            "source_row_number": 6
        }
    ]
    
    steps, classification, category, exp_payout, act_payout, diff = build_money_trail(
        order_id="ORD-TEST-008",
        source_file_order="orders.csv",
        source_row_order=8,
        source_file_settlement="settlements.csv",
        source_rows_settlement=[35, 6],
        terms=standard_terms,
        gross_amount=Decimal("1400.00"),
        restaurant_discount=Decimal("0.00"),
        expected_calc=expected_calc,
        settlement_lines=settlement_lines,
        tolerance=Decimal("1.00")
    )
    
    assert classification == "reconciled"
    assert category == "cross_period_resolved"

def test_prioritization_engine():
    """Section 14.A: Tests ranking score computation."""
    # High financial difference + verified mismatch + older date = high/critical priority
    score, level, reasons = calculate_priority(
        difference_amount=Decimal("500.00"),
        classification="verified_mismatch",
        evidence_count=2,
        order_date=datetime(2026, 9, 1),
        settlement_date=date(2026, 10, 15)
    )
    
    assert level in ["high", "critical"]
    assert score >= Decimal("70.00")
    assert any("financial impact" in r.lower() for r in reasons)
