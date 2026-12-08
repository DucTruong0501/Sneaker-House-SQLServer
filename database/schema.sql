-- SQL Server 2019+. Run in the SneakerHouse database; UTF-8 source.
-- Idempotent initialization. GO separates SQL Server batches.
IF OBJECT_ID(N'dbo.users', N'U') IS NULL
CREATE TABLE dbo.users (
    id INT IDENTITY(1,1) PRIMARY KEY,
    email NVARCHAR(320) NOT NULL UNIQUE,
    name NVARCHAR(200) NOT NULL,
    pw NVARCHAR(256) NOT NULL,
    role NVARCHAR(20) NOT NULL DEFAULT N'CUSTOMER' CHECK (role IN (N'CUSTOMER',N'ADMIN')),
    google_sub NVARCHAR(255) NULL
);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.users') AND name=N'google_sub_unique')
CREATE UNIQUE INDEX google_sub_unique ON dbo.users(google_sub) WHERE google_sub IS NOT NULL;
GO
IF OBJECT_ID(N'dbo.sessions', N'U') IS NULL
CREATE TABLE dbo.sessions (token NVARCHAR(128) PRIMARY KEY, user_id INT NOT NULL REFERENCES dbo.users(id), expires BIGINT NOT NULL);
GO
IF OBJECT_ID(N'dbo.products', N'U') IS NULL
CREATE TABLE dbo.products (
    id INT IDENTITY(1,1) PRIMARY KEY, name NVARCHAR(250) NOT NULL,
    brand NVARCHAR(100) NOT NULL, category NVARCHAR(100) NOT NULL,
    color NVARCHAR(30) NOT NULL, price BIGINT NOT NULL CHECK(price>=0),
    old_price BIGINT NOT NULL, description NVARCHAR(MAX) NOT NULL,
    active INT NOT NULL DEFAULT 1 CHECK(active IN (0,1)), image NVARCHAR(2048) NOT NULL DEFAULT N'',
    CONSTRAINT CK_products_old_price CHECK (old_price >= price)
);
GO
IF OBJECT_ID(N'dbo.variants', N'U') IS NULL
CREATE TABLE dbo.variants (product_id INT NOT NULL REFERENCES dbo.products(id), size INT NOT NULL, stock INT NOT NULL CHECK(stock>=0), PRIMARY KEY(product_id,size));
GO
IF OBJECT_ID(N'dbo.orders', N'U') IS NULL
CREATE TABLE dbo.orders (
    id INT IDENTITY(1,1) PRIMARY KEY, user_id INT NOT NULL REFERENCES dbo.users(id),
    address NVARCHAR(1000) NOT NULL, total BIGINT NOT NULL CHECK(total>=0),
    status NVARCHAR(40) NOT NULL DEFAULT N'Chờ xác nhận', created DATETIME2(0) NOT NULL DEFAULT SYSUTCDATETIME(),
    payment_method NVARCHAR(30) NOT NULL DEFAULT N'COD', payment_status NVARCHAR(30) NOT NULL DEFAULT N'UNPAID',
    voucher NVARCHAR(30) NULL, discount BIGINT NOT NULL DEFAULT 0, stripe_session NVARCHAR(255) NULL
);
GO
IF OBJECT_ID(N'dbo.items', N'U') IS NULL
CREATE TABLE dbo.items (order_id INT NOT NULL REFERENCES dbo.orders(id), product_id INT NOT NULL REFERENCES dbo.products(id), size INT NOT NULL, qty INT NOT NULL CHECK(qty>0), price BIGINT NOT NULL CHECK(price>=0));
GO
IF OBJECT_ID(N'dbo.wishlist', N'U') IS NULL
CREATE TABLE dbo.wishlist (user_id INT NOT NULL REFERENCES dbo.users(id), product_id INT NOT NULL REFERENCES dbo.products(id), PRIMARY KEY(user_id,product_id));
GO
IF OBJECT_ID(N'dbo.resets', N'U') IS NULL
CREATE TABLE dbo.resets (hash NVARCHAR(64) PRIMARY KEY, user_id INT NOT NULL REFERENCES dbo.users(id), expires BIGINT NOT NULL);
GO
IF OBJECT_ID(N'dbo.reset_limits', N'U') IS NULL
CREATE TABLE dbo.reset_limits (email NVARCHAR(320) PRIMARY KEY, last BIGINT NOT NULL);
GO
IF OBJECT_ID(N'dbo.vouchers', N'U') IS NULL
CREATE TABLE dbo.vouchers (
    code NVARCHAR(30) PRIMARY KEY, kind NVARCHAR(20) NOT NULL, value BIGINT NOT NULL CHECK(value>0),
    min_total BIGINT NOT NULL DEFAULT 0, max_uses INT NOT NULL CHECK(max_uses>0), used INT NOT NULL DEFAULT 0 CHECK(used>=0),
    expires DATETIME2(0) NOT NULL, active INT NOT NULL DEFAULT 1
);
GO
IF OBJECT_ID(N'dbo.bank_receipts', N'U') IS NULL
CREATE TABLE dbo.bank_receipts (order_id INT PRIMARY KEY REFERENCES dbo.orders(id), reference NVARCHAR(100) UNIQUE NOT NULL, confirmed_by INT NOT NULL REFERENCES dbo.users(id), confirmed_at DATETIME2(0) NOT NULL DEFAULT SYSUTCDATETIME());
GO
IF OBJECT_ID(N'dbo.inventory_log', N'U') IS NULL
CREATE TABLE dbo.inventory_log (id INT IDENTITY(1,1) PRIMARY KEY, product_id INT NOT NULL REFERENCES dbo.products(id), size INT NOT NULL, before_qty INT NOT NULL, after_qty INT NOT NULL, reason NVARCHAR(300) NOT NULL, admin_id INT NOT NULL REFERENCES dbo.users(id), created DATETIME2(0) NOT NULL DEFAULT SYSUTCDATETIME());
GO
IF OBJECT_ID(N'dbo.order_events', N'U') IS NULL
CREATE TABLE dbo.order_events (id INT IDENTITY(1,1) PRIMARY KEY, order_id INT NOT NULL REFERENCES dbo.orders(id), event NVARCHAR(30) NOT NULL, old_value NVARCHAR(40), new_value NVARCHAR(40), created DATETIME2(0) NOT NULL DEFAULT SYSUTCDATETIME());
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.order_events') AND name=N'idx_order_events_order')
CREATE INDEX idx_order_events_order ON dbo.order_events(order_id,id);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.orders') AND name=N'idx_orders_user')
CREATE INDEX idx_orders_user ON dbo.orders(user_id,id);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.items') AND name=N'idx_items_order')
CREATE INDEX idx_items_order ON dbo.items(order_id);
GO
CREATE OR ALTER TRIGGER dbo.order_event_create ON dbo.orders AFTER INSERT AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.order_events(order_id,event,new_value,created)
    SELECT id,N'CREATED',status,created FROM inserted;
END;
GO
CREATE OR ALTER TRIGGER dbo.order_event_update ON dbo.orders AFTER UPDATE AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.order_events(order_id,event,old_value,new_value)
    SELECT i.id,N'STATUS',d.status,i.status FROM inserted i JOIN deleted d ON d.id=i.id WHERE i.status<>d.status;
    INSERT INTO dbo.order_events(order_id,event,old_value,new_value)
    SELECT i.id,N'PAYMENT',d.payment_status,i.payment_status FROM inserted i JOIN deleted d ON d.id=i.id WHERE i.payment_status<>d.payment_status;
END;
GO
