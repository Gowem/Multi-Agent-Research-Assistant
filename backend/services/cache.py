import redis.asyncio as aioredis
import json
from typing import Optional
from core.config import settings


_redis_client: Optional[aioredis.Redis] = None


async def get_redis() -> Optional[aioredis.Redis]:
    global _redis_client
    if _redis_client is None:
        try:
            _redis_client = await aioredis.from_url(settings.redis_url, decode_responses=True)
            await _redis_client.ping()
        except Exception:
            _redis_client = None
    return _redis_client


async def get_cached_response(key: str) -> Optional[dict]:
    client = await get_redis()
    if not client:
        return None
    try:
        data = await client.get(f"research:{key}")
        return json.loads(data) if data else None
    except Exception:
        return None


async def cache_response(key: str, data: dict, ttl: int = 3600) -> None:
    client = await get_redis()
    if not client:
        return
    try:
        await client.setex(f"research:{key}", ttl, json.dumps(data))
    except Exception:
        pass
