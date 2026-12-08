"""Explicitly opt in to destructive reset of a dedicated SQL Server test DB."""
import os
import app
from database.connection import connect


def reset_test_database():
    target = os.getenv('SQL_TEST_DATABASE', '')
    if os.getenv('SNEAKER_SQL_TEST') != '1' or not target.lower().endswith('_test') or target.lower() == str(app.DB).lower():
        raise RuntimeError('Set SNEAKER_SQL_TEST=1 and SQL_TEST_DATABASE=SneakerHouseDemo_test (dedicated empty DB).')
    # Confirm identity independently of the config before touching any tables.
    with connect(target) as c:
        actual = c.execute('SELECT DB_NAME() AS name').fetchone()['name']
        if actual.lower() != target.lower() or not actual.lower().endswith('_test'):
            raise RuntimeError('Refusing to reset a non-test database')
        c.begin_write()
        for table in ('receiving_lines','receiving','suppliers','product_images','categories','brands','banners','order_events','inventory_log','bank_receipts','items','wishlist','variants','sessions','password_otps','resets','reset_limits','orders','vouchers','products','users'):
            c.execute(f'DROP TABLE IF EXISTS dbo.{table}')
    app.DB = target
