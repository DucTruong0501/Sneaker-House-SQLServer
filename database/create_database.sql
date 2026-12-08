-- Execute in SSMS on your local SQL Server instance. Does not overwrite existing DB.
USE master;
GO
IF DB_ID(N'SneakerHouseDemo') IS NULL
    CREATE DATABASE SneakerHouseDemo;
GO
USE SneakerHouseDemo;
GO
SELECT DB_NAME() AS database_name, @@VERSION AS sql_server_version;
GO
