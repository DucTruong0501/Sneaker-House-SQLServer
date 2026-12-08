-- Additive migration: no DROP or DELETE. Historical orders retain original totals.
IF COL_LENGTH('dbo.orders','recipient') IS NULL
ALTER TABLE dbo.orders ADD recipient NVARCHAR(200) NULL, phone NVARCHAR(30) NULL, province NVARCHAR(100) NULL, ward NVARCHAR(100) NULL, note NVARCHAR(500) NULL, shipping_fee BIGINT NOT NULL DEFAULT 0, request_key NVARCHAR(64) NULL;
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.orders') AND name=N'idx_order_request')
CREATE UNIQUE INDEX idx_order_request ON dbo.orders(user_id,request_key) WHERE request_key IS NOT NULL;
GO
IF COL_LENGTH('dbo.orders','carrier') IS NULL
ALTER TABLE dbo.orders ADD carrier NVARCHAR(100) NULL, tracking_code NVARCHAR(100) NULL, admin_note NVARCHAR(500) NULL, cancel_reason NVARCHAR(300) NULL;
GO
