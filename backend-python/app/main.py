"""Same job as main.ts: start the web server."""

import uvicorn

from app.app_config import AppConfig

# This block runs for "python -m app.main", but not when another file imports this one
if __name__ == "__main__":
    config = AppConfig()
    uvicorn.run(
        "app.app_module:create_app",
        factory=True,
        host=config.host,
        port=config.port,
        reload=True,  # restart when a file changes, like "nest start --watch"
        reload_dirs=["app"],
    )
