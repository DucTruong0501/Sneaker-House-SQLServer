-- Non-destructive upgrade. Existing historical costs remain unknown.
IF COL_LENGTH('dbo.products','unit_cost') IS NULL
ALTER TABLE dbo.products ADD unit_cost BIGINT NULL CHECK(unit_cost>=0);
GO
IF COL_LENGTH('dbo.items','unit_cost') IS NULL
ALTER TABLE dbo.items ADD unit_cost BIGINT NULL CHECK(unit_cost>=0);
GO
IF OBJECT_ID(N'dbo.suppliers',N'U') IS NULL
CREATE TABLE dbo.suppliers(id INT IDENTITY PRIMARY KEY,name NVARCHAR(200) NOT NULL UNIQUE,contact NVARCHAR(200) NOT NULL,phone NVARCHAR(40) NOT NULL,active BIT NOT NULL DEFAULT 1);
GO
IF OBJECT_ID(N'dbo.receiving',N'U') IS NULL
CREATE TABLE dbo.receiving(id INT IDENTITY PRIMARY KEY,supplier_id INT NOT NULL REFERENCES dbo.suppliers(id),admin_id INT NOT NULL REFERENCES dbo.users(id),reference NVARCHAR(100) NOT NULL UNIQUE,note NVARCHAR(500) NOT NULL,created DATETIME2(0) NOT NULL DEFAULT SYSUTCDATETIME());
GO
IF OBJECT_ID(N'dbo.receiving_lines',N'U') IS NULL
CREATE TABLE dbo.receiving_lines(receipt_id INT NOT NULL REFERENCES dbo.receiving(id),product_id INT NOT NULL,size INT NOT NULL,qty INT NOT NULL CHECK(qty>0),unit_cost BIGINT NOT NULL CHECK(unit_cost>=0),PRIMARY KEY(receipt_id,product_id,size),FOREIGN KEY(product_id,size) REFERENCES dbo.variants(product_id,size));
GO
IF OBJECT_ID(N'dbo.categories',N'U') IS NULL
CREATE TABLE dbo.categories(id INT IDENTITY PRIMARY KEY,name NVARCHAR(100) NOT NULL UNIQUE,active BIT NOT NULL DEFAULT 1);
GO
IF OBJECT_ID(N'dbo.brands',N'U') IS NULL
CREATE TABLE dbo.brands(id INT IDENTITY PRIMARY KEY,name NVARCHAR(100) NOT NULL UNIQUE,active BIT NOT NULL DEFAULT 1);
GO
IF OBJECT_ID(N'dbo.banners',N'U') IS NULL
CREATE TABLE dbo.banners(id INT IDENTITY PRIMARY KEY,title NVARCHAR(150) NOT NULL,subtitle NVARCHAR(350) NOT NULL,image NVARCHAR(2048) NOT NULL,active BIT NOT NULL DEFAULT 1,priority INT NOT NULL DEFAULT 0);
GO
IF OBJECT_ID(N'dbo.product_images',N'U') IS NULL
CREATE TABLE dbo.product_images(id INT IDENTITY PRIMARY KEY,product_id INT NOT NULL REFERENCES dbo.products(id),image NVARCHAR(2048) NOT NULL,position INT NOT NULL DEFAULT 0);
GO
