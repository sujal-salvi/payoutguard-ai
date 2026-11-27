import logging
import json
from sqlalchemy import text, inspect
from sqlalchemy.engine import Engine

logger = logging.getLogger("payoutguard.migrations")

def run_database_migrations(engine: Engine):
    """
    Safe incremental migrations for PayoutGuard AI:
    - Checks existing columns before altering tables
    - Works identically on PostgreSQL, Supabase, and SQLite
    - Preserves existing demo, user, order, and settlement records
    """
    logger.info("Checking database schema migrations...")
    try:
        inspector = inspect(engine)
        existing_tables = inspector.get_table_names()
        
        if "outlets" in existing_tables:
            columns = [c["name"] for c in inspector.get_columns("outlets")]
            
            # 1. outlet_code
            if "outlet_code" not in columns:
                logger.info("Adding column 'outlet_code' to 'outlets' table...")
                with engine.begin() as conn:
                    conn.execute(text("ALTER TABLE outlets ADD COLUMN outlet_code VARCHAR(64)"))
                    conn.execute(text("UPDATE outlets SET outlet_code = code WHERE outlet_code IS NULL AND code IS NOT NULL"))

            # 2. platforms
            if "platforms" not in columns:
                logger.info("Adding column 'platforms' to 'outlets' table...")
                with engine.begin() as conn:
                    # SQLite supports JSON as TEXT
                    conn.execute(text("ALTER TABLE outlets ADD COLUMN platforms JSON"))
                    # Default all existing outlets to both platforms
                    default_json = json.dumps(["zomato", "swiggy"])
                    conn.execute(text(f"UPDATE outlets SET platforms = '{default_json}' WHERE platforms IS NULL"))

            # 3. state
            if "state" not in columns:
                logger.info("Adding column 'state' to 'outlets' table...")
                with engine.begin() as conn:
                    conn.execute(text("ALTER TABLE outlets ADD COLUMN state VARCHAR(100)"))

            # 4. pincode
            if "pincode" not in columns:
                logger.info("Adding column 'pincode' to 'outlets' table...")
                with engine.begin() as conn:
                    conn.execute(text("ALTER TABLE outlets ADD COLUMN pincode VARCHAR(20)"))

            # 5. contact_person
            if "contact_person" not in columns:
                logger.info("Adding column 'contact_person' to 'outlets' table...")
                with engine.begin() as conn:
                    conn.execute(text("ALTER TABLE outlets ADD COLUMN contact_person VARCHAR(100)"))

            # 6. contact_phone
            if "contact_phone" not in columns:
                logger.info("Adding column 'contact_phone' to 'outlets' table...")
                with engine.begin() as conn:
                    conn.execute(text("ALTER TABLE outlets ADD COLUMN contact_phone VARCHAR(50)"))

            # 7. notes
            if "notes" not in columns:
                logger.info("Adding column 'notes' to 'outlets' table...")
                with engine.begin() as conn:
                    conn.execute(text("ALTER TABLE outlets ADD COLUMN notes TEXT"))

            logger.info("Outlet schema migrations verified successfully.")
    except Exception as e:
        logger.warning(f"Schema migration warning: {e}")
