import pytest
import uuid
from datetime import datetime
from decimal import Decimal
from app.services.demo_service import DEMO_REST_ID
from app.models.entities import Restaurant, Outlet, Order, Discrepancy, Profile, RestaurantMember
from app.core.security import create_access_token
from tests.conftest import TestingSessionLocal

def test_outlet_lifecycle_and_validation(client):
    """
    Tests:
    1. Creating a new outlet with required fields
    2. Required field validation errors
    3. Duplicate outlet warnings / conflict prevention
    4. Editing outlet details
    5. Soft-deactivating and reactivating the outlet
    """
    # Login demo user
    login_res = client.post("/api/auth/login", json={"email": "demo@payoutguard.ai"})
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Validation error: Missing required fields (empty name)
    invalid_payload = {
        "name": "",
        "city": "Bengaluru",
        "address": "123 Food Street"
    }
    res = client.post(f"/api/outlets?restaurant_id={DEMO_REST_ID}", json=invalid_payload, headers=headers)
    assert res.status_code == 400

    # 2. Successfully create outlet
    create_payload = {
        "name": "Whitefield Cloud Kitchen",
        "outlet_code": "BLR-WHI-01",
        "city": "Bengaluru",
        "state": "Karnataka",
        "address": "45 ITPL Main Road, Whitefield",
        "pincode": "560066",
        "contact_person": "Ramesh Kumar",
        "contact_phone": "+91 98765 43210",
        "notes": "Primary delivery hub for tech park orders",
        "platforms": ["zomato", "swiggy"]
    }
    res = client.post(f"/api/outlets?restaurant_id={DEMO_REST_ID}", json=create_payload, headers=headers)
    assert res.status_code == 201
    outlet_data = res.json()
    outlet_id = outlet_data["id"]
    assert outlet_data["name"] == "Whitefield Cloud Kitchen"
    assert outlet_data["is_active"] is True
    assert outlet_data["city"] == "Bengaluru"
    assert "zomato" in outlet_data["platforms"]

    # 3. Duplicate outlet warning (same name)
    res_dup = client.post(f"/api/outlets?restaurant_id={DEMO_REST_ID}", json=create_payload, headers=headers)
    assert res_dup.status_code == 409
    assert "already exists" in res_dup.json()["detail"]

    # 4. Edit outlet details
    update_payload = {
        "address": "Updated Address 99 ITPL Road",
        "contact_person": "Suresh Patel"
    }
    res_update = client.put(f"/api/outlets/{outlet_id}", json=update_payload, headers=headers)
    assert res_update.status_code == 200
    updated_data = res_update.json()
    assert updated_data["address"] == "Updated Address 99 ITPL Road"
    assert updated_data["contact_person"] == "Suresh Patel"

    # 5. Deactivate outlet
    res_deact = client.patch(f"/api/outlets/{outlet_id}/status?is_active=false", headers=headers)
    assert res_deact.status_code == 200
    assert res_deact.json()["is_active"] is False

    # 6. Reactivate outlet
    res_react = client.patch(f"/api/outlets/{outlet_id}/status?is_active=true", headers=headers)
    assert res_react.status_code == 200
    assert res_react.json()["is_active"] is True

def test_tenant_isolation_on_outlets(client):
    """
    Security Test:
    Ensures that an unauthorized user from another restaurant account
    CANNOT view, edit, or deactivate another account's outlets.
    """
    db = TestingSessionLocal()
    # Create distinct competitor restaurant and user
    comp_user_id = str(uuid.uuid4())
    comp_rest_id = str(uuid.uuid4())
    comp_outlet_id = str(uuid.uuid4())

    comp_user = Profile(
        id=comp_user_id,
        email="competitor@otherbrand.com",
        full_name="Competitor Boss"
    )
    comp_rest = Restaurant(
        id=comp_rest_id,
        name="Competitor Foods Co",
        is_demo=False
    )
    comp_member = RestaurantMember(
        restaurant_id=comp_rest_id,
        user_id=comp_user_id,
        role="owner"
    )
    comp_outlet = Outlet(
        id=comp_outlet_id,
        restaurant_id=comp_rest_id,
        name="Private Branch",
        city="Mumbai",
        address="Bandra West"
    )
    db.add_all([comp_user, comp_rest, comp_member, comp_outlet])
    db.commit()
    db.close()

    # User 1 (Demo User) tries to access competitor outlet
    login_res = client.post("/api/auth/login", json={"email": "demo@payoutguard.ai"})
    token1 = login_res.json()["access_token"]
    headers1 = {"Authorization": f"Bearer {token1}"}

    # Demo user cannot list competitor outlets
    res_forbidden_list = client.get(f"/api/outlets?restaurant_id={comp_rest_id}", headers=headers1)
    assert res_forbidden_list.status_code == 403

    # Demo user cannot edit competitor outlet
    res_forbidden_update = client.put(f"/api/outlets/{comp_outlet_id}", json={"name": "Hacked"}, headers=headers1)
    assert res_forbidden_update.status_code == 403

    # Demo user cannot toggle competitor outlet status
    res_forbidden_deact = client.patch(f"/api/outlets/{comp_outlet_id}/status?is_active=false", headers=headers1)
    assert res_forbidden_deact.status_code == 403

def test_delete_protection_with_financial_records(client):
    """
    Audit Trail Test:
    Outlets with financial records (orders/discrepancies) MUST NOT be hard-deleted.
    They must be safely soft-deactivated instead.
    """
    login_res = client.post("/api/auth/login", json={"email": "demo@payoutguard.ai"})
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Create outlet
    create_payload = {
        "name": "High Revenue Indiranagar Store",
        "city": "Bengaluru",
        "address": "100ft Road"
    }
    res = client.post(f"/api/outlets?restaurant_id={DEMO_REST_ID}", json=create_payload, headers=headers)
    outlet_id = res.json()["id"]

    # Attach an order to this outlet in DB
    db = TestingSessionLocal()
    order = Order(
        restaurant_id=DEMO_REST_ID,
        outlet_id=outlet_id,
        platform="zomato",
        platform_order_id="ORD-AUDIT-PRESERVE-01",
        order_date=datetime.utcnow(),
        gross_amount=Decimal("500.00"),
        expected_payout=Decimal("400.00")
    )
    db.add(order)
    db.commit()
    db.close()

    # Try to delete the outlet
    del_res = client.delete(f"/api/outlets/{outlet_id}", headers=headers)
    assert del_res.status_code == 200
    res_data = del_res.json()
    assert res_data["action"] == "deactivated"
    assert "preserve your financial" in res_data["message"]

    # Verify outlet still exists in database, but marked inactive
    db = TestingSessionLocal()
    outlet_in_db = db.query(Outlet).filter(Outlet.id == outlet_id).first()
    assert outlet_in_db is not None
    assert outlet_in_db.is_active is False
    db.close()

def test_copilot_outlet_comparison(client):
    """
    Copilot Multi-Outlet Intelligence:
    Tests that Ask PayoutGuard answers cross-outlet comparison questions cleanly.
    """
    login_res = client.post("/api/auth/login", json={"email": "demo@payoutguard.ai"})
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.post(
        "/api/copilot/query",
        json={
            "restaurant_id": DEMO_REST_ID,
            "query": "Which outlet has the most payment issues?"
        },
        headers=headers
    )
    assert res.status_code == 200
    resp_data = res.json()
    assert "response" in resp_data
    assert len(resp_data["response"]) > 10
