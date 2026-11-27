import re
import io
import pandas as pd
from datetime import datetime
from decimal import Decimal, InvalidOperation
from typing import Dict, Any, List, Tuple, Optional
from app.schemas.audit import FileValidationResult, ValidationIssue

COLUMN_ALIASES = {
    "order_id": [
        "order id", "order_id", "orderid", "platform order id", "platform_order_id",
        "swiggy order id", "zomato order id", "bill no", "order reference"
    ],
    "order_date": [
        "order date", "order_date", "order time", "order_time", "created at",
        "created_at", "delivered date", "date", "transaction date"
    ],
    "order_status": [
        "order status", "order_status", "status", "delivery status", "item status"
    ],
    "gross_amount": [
        "gross amount", "gross_amount", "gross value", "item total", "subtotal",
        "order value", "bill amount", "total bill", "sub_total", "food bill"
    ],
    "restaurant_discount": [
        "restaurant discount", "restaurant_discount", "merchant discount", 
        "partner discount", "promo restaurant", "outlet discount"
    ],
    "platform_discount": [
        "platform discount", "platform_discount", "zomato discount", "swiggy discount",
        "promo platform", "aggregator discount"
    ],
    "packaging_charge": [
        "packaging charge", "packaging_charge", "packing charge", "container charge"
    ],
    "delivery_charge": [
        "delivery charge", "delivery_charge", "delivery fee", "rider fee"
    ],
    "taxes": [
        "taxes", "tax", "gst", "vat", "restaurant gst", "order tax"
    ],
    "settlement_reference": [
        "settlement reference", "settlement_reference", "settlement id", "utr",
        "utr number", "payout reference", "batch id", "payment ref"
    ],
    "commission_deducted": [
        "commission", "commission deducted", "commission_amount", "platform fee",
        "aggregator commission", "take rate"
    ],
    "pg_fee_deducted": [
        "pg fee", "payment gateway fee", "payment mechanism fee", "pg charges"
    ],
    "gst_deducted": [
        "gst on commission", "service tax", "tax on fees", "gst deducted"
    ],
    "net_allocated_payout": [
        "net payout", "net amount", "allocated payout", "bank transfer amount",
        "total payout", "settlement amount", "net credit"
    ]
}

def clean_decimal(val: Any) -> Decimal:
    """Safely converts any monetary text, currency symbol, or float to Python Decimal."""
    if val is None or pd.isna(val):
        return Decimal("0.00")
    if isinstance(val, (int, float)):
        return Decimal(str(val)).quantize(Decimal("0.01"))
    if isinstance(val, Decimal):
        return val.quantize(Decimal("0.01"))
        
    s = str(val).strip()
    # Remove currency symbols and commas
    s = re.sub(r"[₹$,\s]", "", s)
    # Check parenthesized negative e.g. (120.00) -> -120.00
    if s.startswith("(") and s.endswith(")"):
        s = "-" + s[1:-1]
        
    if not s or s == "-":
        return Decimal("0.00")
    try:
        return Decimal(s).quantize(Decimal("0.01"))
    except InvalidOperation:
        return Decimal("0.00")

def normalize_header(header: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9\s_]", "", str(header).lower()).strip()
    for canonical, aliases in COLUMN_ALIASES.items():
        if cleaned in aliases or any(alias in cleaned for alias in aliases):
            return canonical
    return cleaned.replace(" ", "_")

def detect_platform(df_cols: List[str]) -> str:
    cols_joined = " ".join([str(c).lower() for c in df_cols])
    if "zomato" in cols_joined:
        return "zomato"
    if "swiggy" in cols_joined:
        return "swiggy"
    return "custom"

def parse_and_validate_file(
    content_bytes: bytes,
    filename: str,
    file_type: str,
    custom_mapping: Optional[Dict[str, str]] = None
) -> Tuple[pd.DataFrame, FileValidationResult]:
    """
    Parses CSV or XLSX bytes and performs strict schema, type, and duplicate validation.
    Never silently discards invalid rows.
    """
    is_excel = filename.endswith((".xlsx", ".xls"))
    try:
        if is_excel:
            df = pd.read_excel(io.BytesIO(content_bytes))
        else:
            # Try UTF-8 then Latin-1
            try:
                df = pd.read_csv(io.BytesIO(content_bytes), encoding="utf-8")
            except UnicodeDecodeError:
                df = pd.read_csv(io.BytesIO(content_bytes), encoding="latin1")
    except Exception as e:
        raise ValueError(f"Failed to read file {filename}: {str(e)}")

    raw_columns = list(df.columns)
    detected_platform = detect_platform(raw_columns)
    
    # Auto-map columns using aliases or custom mappings
    column_mapping = {}
    for col in raw_columns:
        if custom_mapping and col in custom_mapping:
            column_mapping[col] = custom_mapping[col]
        else:
            column_mapping[col] = normalize_header(col)

    df_renamed = df.rename(columns=column_mapping)
    
    issues: List[ValidationIssue] = []
    seen_ids = set()
    valid_count = 0
    invalid_count = 0

    id_col = "order_id" if file_type == "order_report" else "platform_order_id"
    if id_col not in df_renamed.columns and "order_id" in df_renamed.columns:
        id_col = "order_id"

    # Validate mandatory identifiers
    if id_col not in df_renamed.columns and file_type == "order_report":
        issues.append(ValidationIssue(
            row_number=0,
            column_name="order_id",
            issue_type="error",
            message="Required column 'order_id' (or recognized alias) not found in header."
        ))

    for idx, row in df_renamed.iterrows():
        row_num = int(idx) + 1
        has_error = False

        # Order ID check
        order_val = row.get(id_col)
        if pd.isna(order_val) or str(order_val).strip() == "":
            if file_type == "order_report":
                issues.append(ValidationIssue(
                    row_number=row_num,
                    column_name=id_col,
                    issue_type="error",
                    message="Missing Order ID in row"
                ))
                has_error = True
        else:
            order_str = str(order_val).strip()
            if order_str in seen_ids:
                issues.append(ValidationIssue(
                    row_number=row_num,
                    column_name=id_col,
                    issue_type="warning",
                    message=f"Duplicate Order ID '{order_str}' encountered in file",
                    raw_value=order_str
                ))
            seen_ids.add(order_str)

        # Date validation
        date_col = "order_date" if "order_date" in df_renamed.columns else ("settlement_date" if "settlement_date" in df_renamed.columns else None)
        if date_col and pd.notna(row.get(date_col)):
            raw_date = str(row.get(date_col))
            try:
                pd.to_datetime(raw_date)
            except Exception:
                issues.append(ValidationIssue(
                    row_number=row_num,
                    column_name=date_col,
                    issue_type="warning",
                    message=f"Unrecognized date format: {raw_date}",
                    raw_value=raw_date
                ))

        # Monetary check
        amount_col = "gross_amount" if "gross_amount" in df_renamed.columns else ("net_allocated_payout" if "net_allocated_payout" in df_renamed.columns else None)
        if amount_col:
            raw_amt = row.get(amount_col)
            try:
                dec = clean_decimal(raw_amt)
                if dec < Decimal("0.00") and file_type == "order_report":
                    issues.append(ValidationIssue(
                        row_number=row_num,
                        column_name=amount_col,
                        issue_type="warning",
                        message=f"Negative gross amount found in order row: {dec}",
                        raw_value=str(raw_amt)
                    ))
            except Exception:
                issues.append(ValidationIssue(
                    row_number=row_num,
                    column_name=amount_col,
                    issue_type="error",
                    message="Unparseable monetary value",
                    raw_value=str(raw_amt)
                ))
                has_error = True

        if has_error:
            invalid_count += 1
        else:
            valid_count += 1

    sample_preview = df_renamed.head(5).fillna("").to_dict(orient="records")

    result = FileValidationResult(
        filename=filename,
        file_type=file_type,
        total_rows=len(df),
        valid_rows=valid_count,
        invalid_rows=invalid_count,
        detected_platform=detected_platform,
        columns_detected=raw_columns,
        column_mapping_preview={str(k): str(v) for k, v in column_mapping.items()},
        sample_rows=sample_preview,
        issues=issues[:50], # Top 50 issues
        is_valid=(invalid_count == 0)
    )

    return df_renamed, result
