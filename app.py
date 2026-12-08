"""Entry point; business logic lives in backend/ and database/."""
import sys
from backend.controllers import api

if __name__ == '__main__':
    api.main()
else:
    # Keep compatibility with test tools that assign app.DB to a temporary DB.
    sys.modules[__name__] = api
