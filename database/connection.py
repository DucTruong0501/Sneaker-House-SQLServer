"""Microsoft SQL Server data access via ODBC. No SQLite or mock fallback."""
import datetime
import os
import re
from collections.abc import Mapping

try:
    import pyodbc
except ImportError:
    pyodbc = None


class IntegrityError(Exception):
    """Database constraint violation, safe to report as a validation error."""


class Row(Mapping):
    def __init__(self, columns, values):
        self.values = tuple(
            value.isoformat(sep=' ') if isinstance(value, datetime.datetime) else value
            for value in values
        )
        self.data = dict(zip(columns, self.values))

    def __getitem__(self, key):
        return self.values[key] if isinstance(key, int) else self.data[key]

    def __iter__(self):
        return iter(self.data)

    def __len__(self):
        return len(self.data)


class Result:
    def __init__(self, cursor):
        self.rowcount = cursor.rowcount
        self.rows = []
        while cursor.description is None and cursor.nextset():
            pass
        if cursor.description:
            names = [column[0] for column in cursor.description]
            self.rows = [Row(names, value) for value in cursor.fetchall()]
        cursor.close()
        self.position = 0

    def fetchone(self):
        if self.position >= len(self.rows):
            return None
        row = self.rows[self.position]
        self.position += 1
        return row

    def fetchall(self):
        rows = self.rows[self.position:]
        self.position = len(self.rows)
        return rows

    def __iter__(self):
        return iter(self.fetchall())


class Connection:
    def __init__(self, raw):
        self.raw = raw
        self.write_locked = False

    def execute(self, sql, params=()):
        cursor = self.raw.cursor()
        try:
            cursor.execute(sql, *params)
            return Result(cursor)
        except pyodbc.IntegrityError as exc:
            cursor.close()
            raise IntegrityError('Dữ liệu vi phạm ràng buộc SQL Server') from exc
        except Exception:
            cursor.close()
            raise

    def insert(self, sql, params=()):
        """Get the identity from the same scope, not from an audit trigger."""
        cursor = self.raw.cursor()
        try:
            cursor.execute('SET NOCOUNT ON; ' + sql + '; SELECT CAST(SCOPE_IDENTITY() AS BIGINT) AS new_id;', *params)
            while cursor.description is None:
                if not cursor.nextset():
                    raise RuntimeError('SQL Server did not return identity')
            identity = cursor.fetchone()[0]
            if identity is None:
                raise RuntimeError('SQL Server returned NULL identity')
            return int(identity)
        except pyodbc.IntegrityError as exc:
            raise IntegrityError('Dữ liệu vi phạm ràng buộc SQL Server') from exc
        finally:
            cursor.close()

    def executemany(self, sql, params):
        cursor = self.raw.cursor()
        try:
            cursor.executemany(sql, list(params))
        except pyodbc.IntegrityError as exc:
            raise IntegrityError('Dữ liệu vi phạm ràng buộc SQL Server') from exc
        finally:
            cursor.close()

    def executescript(self, script):
        for batch in re.split(r'^\s*GO\s*$', script, flags=re.MULTILINE | re.IGNORECASE):
            if batch.strip():
                self.execute(batch)

    def begin_write(self):
        """Serialize application writes (orders, voucher, stock, payments)."""
        if not self.write_locked:
            # In ODBC manual-commit mode a table read starts an implicit transaction.
            self.execute("SELECT TOP (1) object_id FROM sys.objects")
            result = self.execute("""
                IF @@TRANCOUNT = 0 BEGIN TRANSACTION;
                DECLARE @result INT;
                EXEC @result = sys.sp_getapplock
                    @Resource=N'SneakerHouseWrite', @LockMode='Exclusive',
                    @LockOwner='Transaction', @LockTimeout=15000;
                SELECT @result AS result;
            """).fetchone()
            if not result or result[0] < 0:
                raise RuntimeError('Không lấy được khóa giao dịch SQL Server')
            self.write_locked = True

    def commit(self):
        self.raw.commit()
        self.write_locked = False

    def rollback(self):
        self.raw.rollback()
        self.write_locked = False

    def __enter__(self):
        return self

    def __exit__(self, typ, value, traceback):
        try:
            self.rollback() if typ else self.commit()
        finally:
            self.raw.close()


def quote(value):
    return '{' + str(value).replace('}', '}}') + '}'


def connect(database=None):
    if pyodbc is None:
        raise RuntimeError('Cài pyodbc: py -m pip install -r requirements.txt')
    database = database or os.getenv('SQL_DATABASE', 'SneakerHouseDemo')
    driver = os.getenv('SQL_DRIVER', 'ODBC Driver 18 for SQL Server')
    server = os.getenv('SQL_SERVER', 'localhost')
    parts = [f'DRIVER={quote(driver)}', f'SERVER={quote(server)}',
             f'DATABASE={quote(database)}', 'Encrypt=yes',
             'TrustServerCertificate=' + ('yes' if os.getenv('SQL_TRUST_CERT', '1') == '1' else 'no')]
    if os.getenv('SQL_AUTH', 'windows') == 'windows':
        parts.append('Trusted_Connection=yes')
    else:
        if not os.getenv('SQL_USER') or not os.getenv('SQL_PASSWORD'):
            raise RuntimeError('Cần SQL_USER và SQL_PASSWORD khi dùng SQL Authentication')
        parts.extend(['UID=' + quote(os.environ['SQL_USER']), 'PWD=' + quote(os.environ['SQL_PASSWORD'])])
    raw = pyodbc.connect(';'.join(parts), autocommit=False, timeout=10)
    connection = Connection(raw)
    connection.execute('SET NOCOUNT ON; SET XACT_ABORT ON; SET LOCK_TIMEOUT 15000;')
    return connection
