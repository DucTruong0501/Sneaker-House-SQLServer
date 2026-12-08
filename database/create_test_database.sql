-- Separate disposable database. Do not use the business DB for tests.
USE master;
GO
IF DB_ID(N'SneakerHouseDemo_test') IS NULL
    CREATE DATABASE SneakerHouseDemo_test;
GO
