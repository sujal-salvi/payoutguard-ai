import io
import pandas as pd
from datetime import datetime, date, timedelta
from decimal import Decimal
from sqlalchemy.orm import Session
from app.models.entities import (
    Restaurant, Outlet, CommercialTerms, Order, Settlement, 
    SettlementLine, AuditRun, Discrepancy, DiscrepancyEvidence,
    Dispute, DisputeStatusHistory, Profile, RestaurantMember
)
from app.services.reconciliation import (
    calculate_expected_payout, build_money_trail, calculate_priority, quantize_money
)

DEMO_REST_ID = "11111111-1111-1111-1111-111111111111"
OUTLET_1_ID = "33333333-3333-3333-3333-333333333301" # Indiranagar
OUTLET_2_ID = "33333333-3333-3333-3333-333333333302" # Koramangala
TERMS_ID = "44444444-4444-4444-4444-444444444401"
USER_ID = "00000000-0000-0000-0000-000000000001"

def reset_and_seed_demo_workspace(db: Session) -> Dict[str, Any]:
    """
    Seeds a complete, reproducible multi-outlet demo workspace with 10 planted cases
    demonstrating verified mismatches, false alarms, and cross-settlement cases.
    """
    # 1. Clean up existing demo records
    db.query(DisputeStatusHistory).filter(DisputeStatusHistory.dispute_id.in_(
        db.query(Dispute.id).filter(Dispute.restaurant_id == DEMO_REST_ID)
    )).delete(synchronize_session=False)
    
    db.query(Dispute).filter(Dispute.restaurant_id == DEMO_REST_ID).delete(synchronize_session=False)
    
    db.query(DiscrepancyEvidence).filter(DiscrepancyEvidence.discrepancy_id.in_(
        db.query(Discrepancy.id).filter(Discrepancy.restaurant_id == DEMO_REST_ID)
    )).delete(synchronize_session=False)
    
    db.query(Discrepancy).filter(Discrepancy.restaurant_id == DEMO_REST_ID).delete(synchronize_session=False)
    db.query(SettlementLine).filter(SettlementLine.restaurant_id == DEMO_REST_ID).delete(synchronize_session=False)
    db.query(Settlement).filter(Settlement.restaurant_id == DEMO_REST_ID).delete(synchronize_session=False)
    db.query(Order).filter(Order.restaurant_id == DEMO_REST_ID).delete(synchronize_session=False)
    db.query(AuditRun).filter(AuditRun.restaurant_id == DEMO_REST_ID).delete(synchronize_session=False)
    
    db.commit()

    # 2. Verify or create User & Restaurant
    profile = db.query(Profile).filter(Profile.id == USER_ID).first()
    if not profile:
        profile = Profile(
            id=USER_ID,
            email="demo@payoutguard.ai",
            full_name="Sujal (Auditor)",
            role="owner"
        )
        db.add(profile)

    rest = db.query(Restaurant).filter(Restaurant.id == DEMO_REST_ID).first()
    if not rest:
        rest = Restaurant(
            id=DEMO_REST_ID,
            name="Biryani & Bowls Co. (Demo Workspace)",
            legal_entity="B&B Hospitality Private Limited",
            currency="INR",
            is_demo=True,
            settings={"auto_audit": True, "tolerance": 1.00}
        )
        db.add(rest)
        db.flush()
        
        member = RestaurantMember(
            restaurant_id=DEMO_REST_ID,
            user_id=USER_ID,
            role="owner"
        )
        db.add(member)

    # 3. Create Outlets
    outlet1 = db.query(Outlet).filter(Outlet.id == OUTLET_1_ID).first()
    if not outlet1:
        outlet1 = Outlet(
            id=OUTLET_1_ID,
            restaurant_id=DEMO_REST_ID,
            name="Indiranagar Flagship",
            code="BLR-IND-01",
            platform_outlet_ids={"zomato": "ZOM-BLR-01", "swiggy": "SWG-BLR-01"},
            city="Bengaluru"
        )
        db.add(outlet1)

    outlet2 = db.query(Outlet).filter(Outlet.id == OUTLET_2_ID).first()
    if not outlet2:
        outlet2 = Outlet(
            id=OUTLET_2_ID,
            restaurant_id=DEMO_REST_ID,
            name="Koramangala Cloud Kitchen",
            code="BLR-KOR-02",
            platform_outlet_ids={"zomato": "ZOM-BLR-02", "swiggy": "SWG-BLR-02"},
            city="Bengaluru"
        )
        db.add(outlet2)

    # 4. Create Commercial Terms
    terms = db.query(CommercialTerms).filter(CommercialTerms.id == TERMS_ID).first()
    if not terms:
        terms = CommercialTerms(
            id=TERMS_ID,
            restaurant_id=DEMO_REST_ID,
            platform="zomato",
            name="Zomato Master Commercial Agreement 2026",
            version=1,
            effective_from=date(2026, 1, 1),
            commission_rate=Decimal("0.2000"), # 20%
            commission_basis="gross_order_value",
            fixed_fee_per_order=Decimal("0.00"),
            payment_gateway_fee_rate=Decimal("0.0200"), # 2%
            gst_rate=Decimal("0.1800"), # 18%
            discount_funding_platform_share=Decimal("0.0000"),
            discount_funding_restaurant_share=Decimal("1.0000"),
            terms_metadata={"contract_ref": "ZOM-AGR-2026-991"}
        )
        db.add(terms)
        db.flush()

    # 5. Create Audit Run
    audit_run = AuditRun(
        restaurant_id=DEMO_REST_ID,
        outlet_id=None,
        run_number=1,
        name="October 2026 Monthly Reconciliation Run",
        status="completed",
        commercial_terms_id=TERMS_ID,
        tolerance_amount=Decimal("1.00"),
        created_at=datetime.utcnow() - timedelta(hours=2),
        completed_at=datetime.utcnow() - timedelta(hours=1, minutes=45)
    )
    db.add(audit_run)
    db.flush()

    # 6. Create Settlement Header
    settlement_1 = Settlement(
        restaurant_id=DEMO_REST_ID,
        audit_run_id=audit_run.id,
        platform="zomato",
        settlement_reference="UTR-ZOM-2026-OCT-B1",
        settlement_date=date(2026, 10, 15),
        period_start=date(2026, 10, 1),
        period_end=date(2026, 10, 14),
        gross_settlement_amount=Decimal("12500.00"),
        net_payout_amount=Decimal("8450.00"),
        deductions_amount=Decimal("4050.00")
    )
    db.add(settlement_1)
    
    settlement_2_cross_period = Settlement(
        restaurant_id=DEMO_REST_ID,
        audit_run_id=audit_run.id,
        platform="zomato",
        settlement_reference="UTR-ZOM-2026-OCT-B2",
        settlement_date=date(2026, 10, 22),
        period_start=date(2026, 10, 15),
        period_end=date(2026, 10, 21),
        gross_settlement_amount=Decimal("8000.00"),
        net_payout_amount=Decimal("5600.00"),
        deductions_amount=Decimal("2400.00")
    )
    db.add(settlement_2_cross_period)
    db.flush()

    # Define the 10 representative test cases
    cases = [
        # Case 1: Perfectly Reconciled
        {
            "order_id": "ORD-DEMO-001",
            "outlet_id": OUTLET_1_ID,
            "date": datetime(2026, 10, 5, 13, 30),
            "gross": Decimal("1000.00"),
            "discount": Decimal("100.00"),
            "status": "delivered",
            "settlements": [
                {
                    "settlement_id": settlement_1.id,
                    "ref": "UTR-ZOM-2026-OCT-B1",
                    "gross": Decimal("1000.00"),
                    "comm": Decimal("200.00"),
                    "pg": Decimal("18.00"), # 2% on 900
                    "gst": Decimal("39.24"), # 18% on 218
                    "net": Decimal("642.76"), # 1000 - 100 - 200 - 18 - 39.24 = 642.76
                    "type": "order_payout",
                    "row": 12
                }
            ],
            "terms": terms
        },
        # Case 2: Verified Mismatch — Commission Overcharge (Charged 30% instead of 20%)
        {
            "order_id": "ORD-DEMO-002",
            "outlet_id": OUTLET_1_ID,
            "date": datetime(2026, 10, 6, 14, 15),
            "gross": Decimal("1200.00"),
            "discount": Decimal("0.00"),
            "status": "delivered",
            "settlements": [
                {
                    "settlement_id": settlement_1.id,
                    "ref": "UTR-ZOM-2026-OCT-B1",
                    "gross": Decimal("1200.00"),
                    "comm": Decimal("360.00"), # 30% charged! Contract is 20% = 240
                    "pg": Decimal("24.00"),
                    "gst": Decimal("69.12"),
                    "net": Decimal("746.88"), # expected is 866.88. Underpaid by 120.00!
                    "type": "order_payout",
                    "row": 15
                }
            ],
            "terms": terms
        },
        # Case 3: Verified Mismatch — Missing Order Payout entirely
        {
            "order_id": "ORD-DEMO-003",
            "outlet_id": OUTLET_2_ID,
            "date": datetime(2026, 10, 7, 19, 45),
            "gross": Decimal("850.00"),
            "discount": Decimal("50.00"),
            "status": "delivered",
            "settlements": [], # Completely absent from settlement statement
            "terms": terms
        },
        # Case 4: Potential Discrepancy — Partial Settlement
        {
            "order_id": "ORD-DEMO-004",
            "outlet_id": OUTLET_1_ID,
            "date": datetime(2026, 10, 8, 20, 10),
            "gross": Decimal("1500.00"),
            "discount": Decimal("0.00"),
            "status": "delivered",
            "settlements": [
                {
                    "settlement_id": settlement_1.id,
                    "ref": "UTR-ZOM-2026-OCT-B1",
                    "gross": Decimal("750.00"), # Partial payout recorded
                    "comm": Decimal("150.00"),
                    "pg": Decimal("15.00"),
                    "gst": Decimal("29.70"),
                    "net": Decimal("555.30"), # Expected net was 1083.60
                    "type": "order_payout",
                    "row": 22
                }
            ],
            "terms": terms
        },
        # Case 5: Pending Settlement — False Alarm (Order placed on 14th Oct, batch cut off on 14th Oct)
        {
            "order_id": "ORD-DEMO-005",
            "outlet_id": OUTLET_2_ID,
            "date": datetime(2026, 10, 14, 22, 10),
            "gross": Decimal("950.00"),
            "discount": Decimal("0.00"),
            "status": "delivered",
            "settlements": [], # Delayed settlement within T+3 to T+7 window
            "terms": terms,
            "force_pending": True
        },
        # Case 6: Verified Mismatch — Duplicate Settlement Deduction
        {
            "order_id": "ORD-DEMO-006",
            "outlet_id": OUTLET_1_ID,
            "date": datetime(2026, 10, 9, 12, 0),
            "gross": Decimal("1100.00"),
            "discount": Decimal("0.00"),
            "status": "delivered",
            "settlements": [
                {
                    "settlement_id": settlement_1.id,
                    "ref": "UTR-ZOM-2026-OCT-B1",
                    "gross": Decimal("1100.00"),
                    "comm": Decimal("220.00"),
                    "pg": Decimal("22.00"),
                    "gst": Decimal("43.56"),
                    "net": Decimal("814.44"),
                    "type": "order_payout",
                    "row": 28
                },
                {
                    "settlement_id": settlement_1.id,
                    "ref": "UTR-ZOM-2026-OCT-B1",
                    "gross": Decimal("0.00"),
                    "comm": Decimal("220.00"), # Duplicate commission line deducted
                    "pg": Decimal("0.00"),
                    "gst": Decimal("39.60"),
                    "net": Decimal("-259.60"),
                    "type": "fee_deduction",
                    "row": 44
                }
            ],
            "terms": terms
        },
        # Case 7: Verified Mismatch — Cancellation 100% penalty instead of 50% contract
        {
            "order_id": "ORD-DEMO-007",
            "outlet_id": OUTLET_2_ID,
            "date": datetime(2026, 10, 10, 18, 20),
            "gross": Decimal("700.00"),
            "discount": Decimal("0.00"),
            "status": "cancelled",
            "settlements": [
                {
                    "settlement_id": settlement_1.id,
                    "ref": "UTR-ZOM-2026-OCT-B1",
                    "gross": Decimal("0.00"),
                    "comm": Decimal("140.00"),
                    "pg": Decimal("0.00"),
                    "gst": Decimal("25.20"),
                    "net": Decimal("-165.20"), # Deducted penalty when 50% food prep fee was agreed
                    "type": "cancellation_recovery",
                    "row": 31
                }
            ],
            "terms": terms
        },
        # Case 8: Reconciled — Cross-Settlement Intelligence (Resolved by Batch 2 Credit)
        {
            "order_id": "ORD-DEMO-008",
            "outlet_id": OUTLET_1_ID,
            "date": datetime(2026, 10, 11, 21, 0),
            "gross": Decimal("1400.00"),
            "discount": Decimal("0.00"),
            "status": "delivered",
            "settlements": [
                {
                    "settlement_id": settlement_1.id,
                    "ref": "UTR-ZOM-2026-OCT-B1",
                    "gross": Decimal("1400.00"),
                    "comm": Decimal("400.00"), # Erroneously deducted 400
                    "pg": Decimal("28.00"),
                    "gst": Decimal("77.04"),
                    "net": Decimal("894.96"),
                    "type": "order_payout",
                    "row": 35
                },
                {
                    "settlement_id": settlement_2_cross_period.id,
                    "ref": "UTR-ZOM-2026-OCT-B2", # Period 2 settlement
                    "gross": Decimal("0.00"),
                    "comm": Decimal("-120.00"), # Credit adjustment resolving prior overcharge!
                    "pg": Decimal("0.00"),
                    "gst": Decimal("-21.60"),
                    "net": Decimal("141.60"),
                    "type": "cross_period_credit",
                    "row": 6
                }
            ],
            "terms": terms
        },
        # Case 9: Insufficient Evidence — Special festival order with missing contract clause
        {
            "order_id": "ORD-DEMO-009",
            "outlet_id": OUTLET_2_ID,
            "date": datetime(2026, 10, 12, 13, 10),
            "gross": Decimal("1800.00"),
            "discount": Decimal("200.00"),
            "status": "delivered",
            "settlements": [
                {
                    "settlement_id": settlement_1.id,
                    "ref": "UTR-ZOM-2026-OCT-B1",
                    "gross": Decimal("1800.00"),
                    "comm": Decimal("450.00"),
                    "pg": Decimal("32.00"),
                    "gst": Decimal("86.76"),
                    "net": Decimal("1031.24"),
                    "type": "order_payout",
                    "row": 39
                }
            ],
            "terms": None # No terms mapped for special promo
        },
        # Case 10: Verified Mismatch — Unauthorized Platform Recovery Fee
        {
            "order_id": "ORD-DEMO-010",
            "outlet_id": OUTLET_1_ID,
            "date": datetime(2026, 10, 13, 15, 30),
            "gross": Decimal("1600.00"),
            "discount": Decimal("0.00"),
            "status": "delivered",
            "settlements": [
                {
                    "settlement_id": settlement_1.id,
                    "ref": "UTR-ZOM-2026-OCT-B1",
                    "gross": Decimal("1600.00"),
                    "comm": Decimal("320.00"),
                    "pg": Decimal("32.00"),
                    "gst": Decimal("63.36"),
                    "net": Decimal("684.64"), # Deducted arbitrary 500 tech infrastructure fee
                    "type": "fee_deduction",
                    "row": 42
                }
            ],
            "terms": terms
        }
    ]

    total_orders = len(cases)
    total_gross = sum([c["gross"] for c in cases])
    total_expected = Decimal("0.00")
    total_actual = Decimal("0.00")
    total_discrepancy = Decimal("0.00")
    reconciled_cnt = 0
    discrepant_cnt = 0
    missing_cnt = 0
    delayed_cnt = 0

    created_discrepancies = []

    for idx, c in enumerate(cases):
        row_num = idx + 2
        terms_obj = c.get("terms")
        
        # Calculate expected payout
        expected_calc = calculate_expected_payout(
            gross_amount=c["gross"],
            restaurant_discount=c["discount"],
            platform_discount=Decimal("0.00"),
            packaging_charge=Decimal("0.00"),
            taxes=Decimal("0.00"),
            terms=terms_obj
        )

        order_obj = Order(
            restaurant_id=DEMO_REST_ID,
            outlet_id=c["outlet_id"],
            audit_run_id=audit_run.id,
            platform="zomato",
            platform_order_id=c["order_id"],
            order_date=c["date"],
            order_status=c["status"],
            gross_amount=c["gross"],
            restaurant_discount=c["discount"],
            expected_commission=expected_calc["expected_commission"],
            expected_tax_on_commission=expected_calc["expected_tax_on_commission"],
            expected_fixed_fees=expected_calc["expected_fixed_fees"],
            expected_payout=expected_calc["expected_payout"],
            source_row_number=row_num
        )
        db.add(order_obj)
        db.flush()

        # Add settlement lines
        settlement_lines_data = []
        settlement_rows = []
        for s in c["settlements"]:
            line = SettlementLine(
                settlement_id=s["settlement_id"],
                restaurant_id=DEMO_REST_ID,
                outlet_id=c["outlet_id"],
                platform_order_id=c["order_id"],
                line_type=s["type"],
                order_date=c["date"],
                gross_amount=s["gross"],
                commission_deducted=s["comm"],
                gst_deducted=s["gst"],
                pg_fee_deducted=s["pg"],
                net_allocated_payout=s["net"],
                source_row_number=s["row"]
            )
            db.add(line)
            db.flush()
            settlement_lines_data.append({
                "settlement_reference": s["ref"],
                "net_allocated_payout": s["net"],
                "commission_deducted": s["comm"],
                "line_type": s["type"],
                "source_row_number": s["row"]
            })
            settlement_rows.append(s["row"])

        # Check delayed settlement case
        is_force_pending = c.get("force_pending", False)

        # Build Money Trail
        trail_steps, classification, category, exp_payout, act_payout, diff = build_money_trail(
            order_id=c["order_id"],
            source_file_order="zomato_orders_oct_2026.csv",
            source_row_order=row_num,
            source_file_settlement="zomato_settlement_oct_2026.csv",
            source_rows_settlement=settlement_rows,
            terms=terms_obj,
            gross_amount=c["gross"],
            restaurant_discount=c["discount"],
            expected_calc=expected_calc,
            settlement_lines=settlement_lines_data,
            tolerance=Decimal("1.00")
        )

        if is_force_pending:
            classification = "pending_settlement"
            category = "delayed_settlement"
            trail_steps[8].explanation = "Order date is within standard settlement processing window (T+3 to T+7). Not an overdue discrepancy."
            trail_steps[9].explanation = "Monitor next settlement cycle batch (UTR-ZOM-2026-OCT-B2). No dispute required."

        priority_score, priority_level, priority_reasons = calculate_priority(
            difference_amount=diff,
            classification=classification,
            evidence_count=len(settlement_lines_data),
            order_date=c["date"],
            settlement_date=date(2026, 10, 15)
        )

        discrepancy = Discrepancy(
            restaurant_id=DEMO_REST_ID,
            outlet_id=c["outlet_id"],
            audit_run_id=audit_run.id,
            order_id=order_obj.id,
            platform_order_id=c["order_id"],
            platform="zomato",
            classification=classification,
            category=category,
            gross_amount=c["gross"],
            expected_payout=exp_payout,
            actual_payout=act_payout,
            difference_amount=diff,
            priority_score=priority_score,
            priority_level=priority_level,
            priority_reasons=priority_reasons,
            dispute_deadline=date(2026, 11, 30),
            money_trail_steps=[step.model_dump(mode="json") for step in trail_steps]

        )
        db.add(discrepancy)
        db.flush()
        created_discrepancies.append(discrepancy)

        # Add Discrepancy Evidence records
        ev_order = DiscrepancyEvidence(
            discrepancy_id=discrepancy.id,
            evidence_type="order_row",
            title=f"Order Statement Record #{row_num}",
            description=f"Delivered order of ₹{c['gross']} with ₹{c['discount']} merchant discount.",
            source_reference=f"zomato_orders_oct_2026.csv:L{row_num}"
        )
        db.add(ev_order)

        if settlement_lines_data:
            ev_settle = DiscrepancyEvidence(
                discrepancy_id=discrepancy.id,
                evidence_type="settlement_row",
                title=f"Settlement UTR: {settlement_lines_data[0]['settlement_reference']}",
                description=f"Net allocated credit ₹{act_payout} across {len(settlement_lines_data)} line item(s).",
                source_reference=f"zomato_settlement_oct_2026.csv:Rows {settlement_rows}"
            )
            db.add(ev_settle)

        # Aggregate audit metrics
        total_expected += exp_payout
        total_actual += act_payout
        if classification == "reconciled":
            reconciled_cnt += 1
        elif classification == "pending_settlement":
            delayed_cnt += 1
        else:
            discrepant_cnt += 1
            total_discrepancy += abs(diff)
            if category == "missing_settlement":
                missing_cnt += 1

    # Update Audit Run totals
    audit_run.total_orders_audited = total_orders
    audit_run.total_settlements_processed = 12
    audit_run.total_gross_order_amount = total_gross
    audit_run.total_expected_payout = total_expected
    audit_run.total_actual_payout = total_actual
    audit_run.total_discrepancy_amount = total_discrepancy
    audit_run.total_reconciled_orders = reconciled_cnt
    audit_run.total_discrepant_orders = discrepant_cnt
    audit_run.total_missing_settlement_orders = missing_cnt
    audit_run.total_delayed_settlement_orders = delayed_cnt

    # 7. Create a Sample Dispute for ORD-DEMO-002 (Commission Overcharge)
    sample_discrepancy = next((d for d in created_discrepancies if d.platform_order_id == "ORD-DEMO-002"), None)
    if sample_discrepancy:
        sample_dispute = Dispute(
            restaurant_id=DEMO_REST_ID,
            outlet_id=OUTLET_1_ID,
            discrepancy_id=sample_discrepancy.id,
            dispute_reference="DISP-2026-OCT-0042",
            platform="zomato",
            category="commission_overcharge",
            amount_under_dispute=sample_discrepancy.difference_amount,
            status="draft",
            claim_title=f"Commission Rate Discrepancy for Order {sample_discrepancy.platform_order_id}",
            claim_body=(
                f"To the Zomato Partner Accounts Team,\n\n"
                f"We are writing to report an overcharge on Order ID {sample_discrepancy.platform_order_id} "
                f"fulfilled on 2026-10-06 at our Indiranagar outlet.\n\n"
                f"According to our active commercial agreement (Ref: ZOM-AGR-2026-991), our agreed commission rate "
                f"is 20.00% on gross order value (₹240.00 on ₹1,200.00 order).\n"
                f"However, the settlement report (UTR-ZOM-2026-OCT-B1, Row #15) reflects a commission deduction of ₹360.00 (30.00%), "
                f"resulting in an unauthorized deduction variance of ₹120.00.\n\n"
                f"Please review the attached evidence and credit the difference of ₹120.00 in the upcoming settlement batch.\n\n"
                f"Regards,\nBiryani & Bowls Co. Finance Team"
            ),
            supporting_evidence_summary=(
                "1. Order Report Row #3 (ORD-DEMO-002: Gross ₹1,200)\n"
                "2. Settlement Statement UTR-ZOM-2026-OCT-B1 Row #15 (Commission Deducted: ₹360)\n"
                "3. Contract Agreement ZOM-AGR-2026-991 Clause 3.1 (20% rate)"
            ),
            suggested_resolution="Credit adjustment of ₹120.00 to restaurant bank account.",
            created_by=USER_ID
        )
        db.add(sample_dispute)
        db.flush()

        history = DisputeStatusHistory(
            dispute_id=sample_dispute.id,
            previous_status=None,
            new_status="draft",
            change_notes="Dispute draft created automatically from verified audit discrepancy.",
            changed_by=USER_ID
        )
        db.add(history)

    db.commit()

    return {
        "status": "success",
        "message": "Demo workspace seeded with 10 representative test cases.",
        "restaurant_id": DEMO_REST_ID,
        "total_orders": total_orders,
        "reconciled": reconciled_cnt,
        "discrepancies": discrepant_cnt,
        "total_discrepancy_amount": float(total_discrepancy)
    }

def generate_sample_csv_data() -> Dict[str, str]:
    """Generates sample CSV strings for testing the upload workflow."""
    orders_csv = (
        "Order ID,Order Date,Restaurant Name,Order Status,Gross Amount,Restaurant Discount,Customer Payable\n"
        "ORD-DEMO-001,2026-10-05 13:30:00,Indiranagar Flagship,delivered,1000.00,100.00,900.00\n"
        "ORD-DEMO-002,2026-10-06 14:15:00,Indiranagar Flagship,delivered,1200.00,0.00,1200.00\n"
        "ORD-DEMO-003,2026-10-07 19:45:00,Koramangala Cloud Kitchen,delivered,850.00,50.00,800.00\n"
        "ORD-DEMO-004,2026-10-08 20:10:00,Indiranagar Flagship,delivered,1500.00,0.00,1500.00\n"
        "ORD-DEMO-005,2026-10-14 22:10:00,Koramangala Cloud Kitchen,delivered,950.00,0.00,950.00\n"
        "ORD-DEMO-006,2026-10-09 12:00:00,Indiranagar Flagship,delivered,1100.00,0.00,1100.00\n"
        "ORD-DEMO-007,2026-10-10 18:20:00,Koramangala Cloud Kitchen,cancelled,700.00,0.00,700.00\n"
        "ORD-DEMO-008,2026-10-11 21:00:00,Indiranagar Flagship,delivered,1400.00,0.00,1400.00\n"
        "ORD-DEMO-009,2026-10-12 13:10:00,Koramangala Cloud Kitchen,delivered,1800.00,200.00,1600.00\n"
        "ORD-DEMO-010,2026-10-13 15:30:00,Indiranagar Flagship,delivered,1600.00,0.00,1600.00\n"
    )

    settlement_csv = (
        "Settlement Reference,Platform Order ID,Line Type,Order Date,Gross Amount,Commission Deducted,PG Fee,GST on Services,Net Allocated Payout\n"
        "UTR-ZOM-2026-OCT-B1,ORD-DEMO-001,order_payout,2026-10-05,1000.00,200.00,18.00,39.24,642.76\n"
        "UTR-ZOM-2026-OCT-B1,ORD-DEMO-002,order_payout,2026-10-06,1200.00,360.00,24.00,69.12,746.88\n"
        "UTR-ZOM-2026-OCT-B1,ORD-DEMO-004,order_payout,2026-10-08,750.00,150.00,15.00,29.70,555.30\n"
        "UTR-ZOM-2026-OCT-B1,ORD-DEMO-006,order_payout,2026-10-09,1100.00,220.00,22.00,43.56,814.44\n"
        "UTR-ZOM-2026-OCT-B1,ORD-DEMO-006,fee_deduction,2026-10-09,0.00,220.00,0.00,39.60,-259.60\n"
        "UTR-ZOM-2026-OCT-B1,ORD-DEMO-007,cancellation_recovery,2026-10-10,0.00,140.00,0.00,25.20,-165.20\n"
        "UTR-ZOM-2026-OCT-B1,ORD-DEMO-008,order_payout,2026-10-11,1400.00,400.00,28.00,77.04,894.96\n"
        "UTR-ZOM-2026-OCT-B2,ORD-DEMO-008,cross_period_credit,2026-10-11,0.00,-120.00,0.00,-21.60,141.60\n"
        "UTR-ZOM-2026-OCT-B1,ORD-DEMO-009,order_payout,2026-10-12,1800.00,450.00,32.00,86.76,1031.24\n"
        "UTR-ZOM-2026-OCT-B1,ORD-DEMO-010,fee_deduction,2026-10-13,1600.00,320.00,32.00,63.36,684.64\n"
    )

    return {
        "orders.csv": orders_csv,
        "settlements.csv": settlement_csv
    }

def seed_workspace_for_restaurant(db: Session, target_restaurant_id: str, target_outlet_id: Optional[str] = None) -> AuditRun:
    """
    Seeds a representative reconciliation audit run for ANY given restaurant and outlet,
    enabling fresh users to test the full audit workflow on their own workspace.
    """
    if target_restaurant_id == DEMO_REST_ID:
        reset_and_seed_demo_workspace(db)
        return db.query(AuditRun).filter(AuditRun.restaurant_id == DEMO_REST_ID).order_by(AuditRun.created_at.desc()).first()

    rest = db.query(Restaurant).filter(Restaurant.id == target_restaurant_id).first()
    if not rest:
        raise ValueError(f"Restaurant {target_restaurant_id} not found")

    # Clean up prior records for this restaurant
    db.query(DisputeStatusHistory).filter(DisputeStatusHistory.dispute_id.in_(
        db.query(Dispute.id).filter(Dispute.restaurant_id == target_restaurant_id)
    )).delete(synchronize_session=False)
    db.query(Dispute).filter(Dispute.restaurant_id == target_restaurant_id).delete(synchronize_session=False)
    db.query(DiscrepancyEvidence).filter(DiscrepancyEvidence.discrepancy_id.in_(
        db.query(Discrepancy.id).filter(Discrepancy.restaurant_id == target_restaurant_id)
    )).delete(synchronize_session=False)
    db.query(Discrepancy).filter(Discrepancy.restaurant_id == target_restaurant_id).delete(synchronize_session=False)
    db.query(SettlementLine).filter(SettlementLine.restaurant_id == target_restaurant_id).delete(synchronize_session=False)
    db.query(Settlement).filter(Settlement.restaurant_id == target_restaurant_id).delete(synchronize_session=False)
    db.query(Order).filter(Order.restaurant_id == target_restaurant_id).delete(synchronize_session=False)
    db.query(AuditRun).filter(AuditRun.restaurant_id == target_restaurant_id).delete(synchronize_session=False)
    db.commit()

    # Get or create outlet
    outlet = None
    if target_outlet_id:
        outlet = db.query(Outlet).filter(Outlet.id == target_outlet_id, Outlet.restaurant_id == target_restaurant_id).first()
    if not outlet:
        outlet = db.query(Outlet).filter(Outlet.restaurant_id == target_restaurant_id).first()
    if not outlet:
        outlet = Outlet(
            id=str(uuid.uuid4()) if 'uuid' in globals() else f"out-{target_restaurant_id[:8]}",
            restaurant_id=target_restaurant_id,
            name=f"{rest.name} Main",
            code="MAIN-01",
            city="Bengaluru",
            is_active=True
        )
        db.add(outlet)
        db.flush()

    # Get or create commercial terms
    terms = db.query(CommercialTerms).filter(CommercialTerms.restaurant_id == target_restaurant_id).first()
    if not terms:
        terms = CommercialTerms(
            restaurant_id=target_restaurant_id,
            platform="zomato",
            name="Zomato Master Agreement",
            version=1,
            effective_from=date(2026, 1, 1),
            commission_rate=Decimal("0.2000"),
            commission_basis="gross_order_value",
            fixed_fee_per_order=Decimal("0.00"),
            payment_gateway_fee_rate=Decimal("0.0200"),
            gst_rate=Decimal("0.1800"),
            discount_funding_platform_share=Decimal("0.0000"),
            discount_funding_restaurant_share=Decimal("1.0000"),
            terms_metadata={"contract_ref": "ZOM-AGR-CUSTOM"}
        )
        db.add(terms)
        db.flush()

    # Create Audit Run
    audit_run = AuditRun(
        restaurant_id=target_restaurant_id,
        outlet_id=outlet.id,
        run_number=1,
        name=f"Reconciliation Run - {rest.name}",
        status="completed",
        commercial_terms_id=terms.id,
        tolerance_amount=Decimal("1.00"),
        created_at=datetime.utcnow() - timedelta(hours=1),
        completed_at=datetime.utcnow()
    )
    db.add(audit_run)
    db.flush()

    # Create Settlements
    settlement_1 = Settlement(
        restaurant_id=target_restaurant_id,
        audit_run_id=audit_run.id,
        platform="zomato",
        settlement_reference="UTR-ZOM-2026-B1",
        settlement_date=date(2026, 10, 15),
        period_start=date(2026, 10, 1),
        period_end=date(2026, 10, 14),
        gross_settlement_amount=Decimal("12500.00"),
        net_payout_amount=Decimal("8450.00"),
        deductions_amount=Decimal("4050.00")
    )
    db.add(settlement_1)

    settlement_2 = Settlement(
        restaurant_id=target_restaurant_id,
        audit_run_id=audit_run.id,
        platform="zomato",
        settlement_reference="UTR-ZOM-2026-B2",
        settlement_date=date(2026, 10, 22),
        period_start=date(2026, 10, 15),
        period_end=date(2026, 10, 21),
        gross_settlement_amount=Decimal("8000.00"),
        net_payout_amount=Decimal("5600.00"),
        deductions_amount=Decimal("2400.00")
    )
    db.add(settlement_2)
    db.flush()

    cases = [
        {
            "order_id": "ORD-001",
            "date": datetime(2026, 10, 5, 13, 30),
            "gross": Decimal("1000.00"),
            "discount": Decimal("100.00"),
            "status": "delivered",
            "settlements": [
                {
                    "settlement_id": settlement_1.id,
                    "ref": "UTR-ZOM-2026-B1",
                    "gross": Decimal("1000.00"),
                    "comm": Decimal("200.00"),
                    "pg": Decimal("18.00"),
                    "gst": Decimal("39.24"),
                    "net": Decimal("642.76"),
                    "type": "order_payout",
                    "row": 2
                }
            ],
            "terms": terms
        },
        {
            "order_id": "ORD-002",
            "date": datetime(2026, 10, 6, 14, 15),
            "gross": Decimal("1200.00"),
            "discount": Decimal("0.00"),
            "status": "delivered",
            "settlements": [
                {
                    "settlement_id": settlement_1.id,
                    "ref": "UTR-ZOM-2026-B1",
                    "gross": Decimal("1200.00"),
                    "comm": Decimal("360.00"),
                    "pg": Decimal("24.00"),
                    "gst": Decimal("69.12"),
                    "net": Decimal("746.88"),
                    "type": "order_payout",
                    "row": 3
                }
            ],
            "terms": terms
        },
        {
            "order_id": "ORD-003",
            "date": datetime(2026, 10, 7, 19, 45),
            "gross": Decimal("850.00"),
            "discount": Decimal("50.00"),
            "status": "delivered",
            "settlements": [],
            "terms": terms
        },
        {
            "order_id": "ORD-004",
            "date": datetime(2026, 10, 8, 20, 10),
            "gross": Decimal("1500.00"),
            "discount": Decimal("0.00"),
            "status": "delivered",
            "settlements": [
                {
                    "settlement_id": settlement_1.id,
                    "ref": "UTR-ZOM-2026-B1",
                    "gross": Decimal("750.00"),
                    "comm": Decimal("150.00"),
                    "pg": Decimal("15.00"),
                    "gst": Decimal("29.70"),
                    "net": Decimal("555.30"),
                    "type": "order_payout",
                    "row": 4
                }
            ],
            "terms": terms
        },
        {
            "order_id": "ORD-005",
            "date": datetime(2026, 10, 14, 22, 10),
            "gross": Decimal("950.00"),
            "discount": Decimal("0.00"),
            "status": "delivered",
            "settlements": [],
            "terms": terms,
            "force_pending": True
        }
    ]

    total_orders = len(cases)
    total_gross = sum([c["gross"] for c in cases])
    total_expected = Decimal("0.00")
    total_actual = Decimal("0.00")
    total_discrepancy = Decimal("0.00")
    reconciled_cnt = 0
    discrepant_cnt = 0
    missing_cnt = 0
    delayed_cnt = 0

    created_discrepancies = []

    for idx, c in enumerate(cases):
        row_num = idx + 2
        terms_obj = c.get("terms")
        
        expected_calc = calculate_expected_payout(
            gross_amount=c["gross"],
            restaurant_discount=c["discount"],
            platform_discount=Decimal("0.00"),
            packaging_charge=Decimal("0.00"),
            taxes=Decimal("0.00"),
            terms=terms_obj
        )

        order_obj = Order(
            restaurant_id=target_restaurant_id,
            outlet_id=outlet.id,
            audit_run_id=audit_run.id,
            platform="zomato",
            platform_order_id=c["order_id"],
            order_date=c["date"],
            order_status=c["status"],
            gross_amount=c["gross"],
            restaurant_discount=c["discount"],
            expected_commission=expected_calc["expected_commission"],
            expected_tax_on_commission=expected_calc["expected_tax_on_commission"],
            expected_fixed_fees=expected_calc["expected_fixed_fees"],
            expected_payout=expected_calc["expected_payout"],
            source_row_number=row_num
        )
        db.add(order_obj)
        db.flush()

        settlement_lines_data = []
        settlement_rows = []
        for s in c["settlements"]:
            line = SettlementLine(
                settlement_id=s["settlement_id"],
                restaurant_id=target_restaurant_id,
                outlet_id=outlet.id,
                platform_order_id=c["order_id"],
                line_type=s["type"],
                order_date=c["date"],
                gross_amount=s["gross"],
                commission_deducted=s["comm"],
                gst_deducted=s["gst"],
                pg_fee_deducted=s["pg"],
                net_allocated_payout=s["net"],
                source_row_number=s["row"]
            )
            db.add(line)
            db.flush()
            settlement_lines_data.append({
                "settlement_reference": s["ref"],
                "net_allocated_payout": s["net"],
                "commission_deducted": s["comm"],
                "line_type": s["type"],
                "source_row_number": s["row"]
            })
            settlement_rows.append(s["row"])

        trail_steps, classification, category, exp_payout, act_payout, diff = build_money_trail(
            order_id=c["order_id"],
            source_file_order="orders.csv",
            source_row_order=row_num,
            source_file_settlement="settlements.csv",
            source_rows_settlement=settlement_rows,
            terms=terms_obj,
            gross_amount=c["gross"],
            restaurant_discount=c["discount"],
            expected_calc=expected_calc,
            settlement_lines=settlement_lines_data,
            tolerance=Decimal("1.00")
        )

        if c.get("force_pending"):
            classification = "pending_settlement"
            category = "delayed_settlement"

        priority_score, priority_level, priority_reasons = calculate_priority(
            difference_amount=diff,
            classification=classification,
            evidence_count=len(settlement_lines_data),
            order_date=c["date"],
            settlement_date=date(2026, 10, 15)
        )

        discrepancy = Discrepancy(
            restaurant_id=target_restaurant_id,
            outlet_id=outlet.id,
            audit_run_id=audit_run.id,
            order_id=order_obj.id,
            platform_order_id=c["order_id"],
            platform="zomato",
            classification=classification,
            category=category,
            gross_amount=c["gross"],
            expected_payout=exp_payout,
            actual_payout=act_payout,
            difference_amount=diff,
            priority_score=priority_score,
            priority_level=priority_level,
            priority_reasons=priority_reasons,
            money_trail_steps=[step.model_dump(mode="json") for step in trail_steps],
            resolution_notes=None
        )
        db.add(discrepancy)
        db.flush()
        created_discrepancies.append(discrepancy)

        # Discrepancy Evidence
        order_ev = DiscrepancyEvidence(
            discrepancy_id=discrepancy.id,
            evidence_type="order_row",
            title=f"Order Statement Record #{row_num}",
            description=f"Platform Order ID: {c['order_id']}",
            source_reference=f"orders.csv:row_{row_num}",
            metadata_json={
                "order_id": c["order_id"],
                "gross_amount": float(c["gross"]),
                "restaurant_discount": float(c["discount"]),
                "order_status": c["status"]
            }
        )
        db.add(order_ev)

        for s in settlement_lines_data:
            settle_ev = DiscrepancyEvidence(
                discrepancy_id=discrepancy.id,
                evidence_type="settlement_row",
                title=f"Settlement Statement Row #{s['source_row_number']}",
                description=f"UTR: {s['settlement_reference']}, Payout: ₹{s['net_allocated_payout']}",
                source_reference=f"settlements.csv:row_{s['source_row_number']}",
                metadata_json={
                    "settlement_reference": str(s.get("settlement_reference", "")),
                    "net_allocated_payout": float(s.get("net_allocated_payout", 0)),
                    "commission_deducted": float(s.get("commission_deducted", 0)),
                    "line_type": str(s.get("line_type", "")),
                    "source_row_number": int(s.get("source_row_number", 0))
                }
            )
            db.add(settle_ev)

        total_expected += exp_payout
        total_actual += act_payout
        if classification == "reconciled":
            reconciled_cnt += 1
        elif classification == "pending_settlement":
            delayed_cnt += 1
        else:
            discrepant_cnt += 1
            total_discrepancy += abs(diff)
            if category == "missing_settlement":
                missing_cnt += 1

    audit_run.total_orders_audited = total_orders
    audit_run.total_settlements_processed = len(cases)
    audit_run.total_gross_order_amount = total_gross
    audit_run.total_expected_payout = total_expected
    audit_run.total_actual_payout = total_actual
    audit_run.total_discrepancy_amount = total_discrepancy
    audit_run.total_reconciled_orders = reconciled_cnt
    audit_run.total_discrepant_orders = discrepant_cnt
    audit_run.total_missing_settlement_orders = missing_cnt
    audit_run.total_delayed_settlement_orders = delayed_cnt

    db.commit()
    db.refresh(audit_run)
    return audit_run
