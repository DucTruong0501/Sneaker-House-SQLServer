USE SneakerHouseDemo;
GO
SELECT DB_NAME() AS database_name, @@VERSION AS sql_server_version;
SELECT COUNT(*) AS products FROM dbo.products;
SELECT COUNT(*) AS variants FROM dbo.variants;
SELECT id,name,brand,price FROM dbo.products ORDER BY id;
SELECT id,user_id,total,status,payment_status,created FROM dbo.orders ORDER BY id DESC;
SELECT * FROM dbo.inventory_log ORDER BY id DESC;
SELECT * FROM dbo.order_events ORDER BY id DESC;
