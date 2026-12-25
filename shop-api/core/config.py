from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "Balaji Imitation Jewellery API"
    DATABASE_URL: str = "postgresql+asyncpg://user:password@localhost/shopdb"

    # Supabase
    SUPABASE_URL: str
    SUPABASE_KEY: str
    SUPABASE_SERVICE_ROLE_KEY: str
    SUPABASE_JWT_SECRET: str = ""

    # Admin & CORS
    ADMIN_EMAIL: str = "tobeyspideymail2002@gmail.com"
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"

    # Supabase Storage
    SUPABASE_STORAGE_BUCKET: str = "shop-media"

    # Razorpay
    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""
    RAZORPAY_WEBHOOK_SECRET: str = ""

    # Store / GST Invoice Details (override via environment variables before going live)
    STORE_NAME: str = "Balaji Imitation Jewellery"
    STORE_GSTIN: str = "UNREGISTERED / APPLY-BEFORE-LIVE"
    STORE_ADDRESS: str = "Update STORE_ADDRESS in environment variables, India"
    STORE_EMAIL: str = "tobeyspideymail2002@gmail.com"
    STORE_PHONE: str = "+91-XXXXXXXXXX"
    GST_RATE_PERCENT: float = 3.0  # HSN 7117 imitation jewellery typical GST rate (confirm with CA)

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


settings = Settings()
