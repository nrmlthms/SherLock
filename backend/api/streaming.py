"""Server-Sent Events (SSE) streaming utilities"""

import json
from typing import AsyncIterator, Dict, Any
from sse_starlette.sse import ServerSentEvent


async def sse_generator(
    event_stream: AsyncIterator[Dict[str, Any]]
) -> AsyncIterator[ServerSentEvent]:
    """
    Convert event dictionaries to proper ServerSentEvent objects.
    sse-starlette will handle the wire format.
    """
    async for event in event_stream:
        event_type = event.get("event", "message")
        data = event.get("data", {})

        yield ServerSentEvent(
            data=json.dumps(data),
            event=event_type
        )
