import time
from collections import defaultdict
from typing import Dict, List
from fastapi import Request, HTTPException, Response
from starlette.middleware.base import BaseHTTPMiddleware

class RateLimiterMiddleware(BaseHTTPMiddleware):
    """
    In-Memory Sliding Window Rate Limiter Middleware.
    Limits client IPs to max_requests within time_window_seconds on sensitive endpoints.
    """
    _instances = []

    def __init__(self, app, max_requests: int = 60, time_window_seconds: int = 60):
        super().__init__(app)
        self.max_requests = max_requests
        self.time_window_seconds = time_window_seconds
        self.request_history: Dict[str, List[float]] = defaultdict(list)
        self.sensitive_paths = ["/api/v1/audio/upload", "/api/v1/incidents"]
        RateLimiterMiddleware._instances.append(self)

    @classmethod
    def reset_all(cls):
        """Reset request history for all instances (used in testing)."""
        for inst in cls._instances:
            inst.request_history.clear()

    def reset_history(self):
        """Reset request history for testing."""
        self.request_history.clear()

    async def dispatch(self, request: Request, call_next):
        # Only rate-limit POST/PATCH requests to sensitive endpoints
        path = request.url.path
        if request.method in ["POST", "PATCH"] and any(path.startswith(sp) for sp in self.sensitive_paths):
            client_ip = request.client.host if request.client else "127.0.0.1"
            now = time.time()
            cutoff = now - self.time_window_seconds

            # Filter out timestamps older than sliding window
            timestamps = [t for t in self.request_history[client_ip] if t > cutoff]
            self.request_history[client_ip] = timestamps

            if len(timestamps) >= self.max_requests:
                return Response(
                    content='{"detail": "Rate limit exceeded. Please try again later."}',
                    status_code=429,
                    media_type="application/json",
                    headers={"Retry-After": str(self.time_window_seconds)}
                )

            self.request_history[client_ip].append(now)

        return await call_next(request)
