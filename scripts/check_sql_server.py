"""Read-only connection check using the actual configured SQL Server."""
from backend.config import DATABASE
from database.connection import connect


def main():
    with connect(DATABASE) as c:
        info = c.execute("SELECT DB_NAME() AS database_name, CAST(SERVERPROPERTY('ProductVersion') AS NVARCHAR(100)) AS version, CAST(SERVERPROPERTY('Edition') AS NVARCHAR(200)) AS edition").fetchone()
        print(dict(info))
        print('PASS: real SQL Server connection')


if __name__ == '__main__':
    main()
