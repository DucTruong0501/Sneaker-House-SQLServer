-- OTP khôi phục mật khẩu; không thay đổi các bảng hiện có.
IF OBJECT_ID(N'dbo.password_otps', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.password_otps (
        user_id INT NOT NULL PRIMARY KEY REFERENCES dbo.users(id),
        digest NVARCHAR(256) NOT NULL,
        expires BIGINT NOT NULL,
        attempts INT NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 5)
    );
END;
GO
