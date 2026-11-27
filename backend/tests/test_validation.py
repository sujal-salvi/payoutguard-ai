import pytest
from decimal import Decimal
from app.services.file_parser import parse_and_validate_file, clean_decimal, normalize_header

def test_clean_decimal():
    """Validates robust parsing of currency symbols, commas, and negative parenthesized numbers."""
    assert clean_decimal("₹1,250.50") == Decimal("1250.50")
    assert clean_decimal("$99.00") == Decimal("99.00")
    assert clean_decimal("(45.20)") == Decimal("-45.20")
    assert clean_decimal("-15.00") == Decimal("-15.00")
    assert clean_decimal(None) == Decimal("0.00")
    assert clean_decimal("") == Decimal("0.00")

def test_normalize_header():
    """Validates column alias detection for Zomato and Swiggy headers."""
    assert normalize_header("Order ID") == "order_id"
    assert normalize_header("platform order id") == "order_id"
    assert normalize_header("Item Total") == "gross_amount"
    assert normalize_header("Subtotal") == "gross_amount"
    assert normalize_header("Merchant Discount") == "restaurant_discount"
    assert normalize_header("Platform Fee") == "commission_deducted"

def test_csv_validation_with_duplicate():
    """Validates CSV parsing, duplicate order detection, and issue generation."""
    csv_content = (
        "Order ID,Order Date,Gross Amount\n"
        "ORD-001,2026-10-01 12:00:00,500.00\n"
        "ORD-001,2026-10-01 12:05:00,500.00\n" # Duplicate!
        "ORD-002,2026-10-01 12:30:00,750.00\n"
    ).encode("utf-8")
    
    df, result = parse_and_validate_file(
        content_bytes=csv_content,
        filename="test_orders.csv",
        file_type="order_report"
    )
    
    assert result.total_rows == 3
    assert any("duplicate" in issue.message.lower() for issue in result.issues)
    assert len(result.sample_rows) == 3
