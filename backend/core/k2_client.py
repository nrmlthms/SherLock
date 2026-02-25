"""K2-Think v2 API client with streaming and tool calling support"""

import httpx
import json
import re
from typing import AsyncIterator, Dict, Any, List, Optional
from config import settings


class K2Client:
    """Client for K2-Think v2 API with streaming support"""

    def __init__(self):
        self.api_base = settings.k2_api_base
        self.api_key = settings.k2_api_key
        self.model = settings.k2_model

    async def stream_chat_completion(
        self,
        messages: List[Dict[str, str]],
        tools: Optional[List[Dict[str, Any]]] = None,
        temperature: float = 0.7
    ) -> AsyncIterator[Dict[str, Any]]:
        """
        Stream chat completion from K2-Think v2 API.

        Yields parsed events:
        - {"type": "text", "content": "..."}
        - {"type": "tool_call", "id": "...", "name": "...", "arguments": {...}}
        - {"type": "done"}
        - {"type": "error", "error": "..."}
        """

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "Accept": "text/event-stream"
        }

        payload = {
            "model": self.model,
            "messages": messages,
            "stream": True,
            "temperature": temperature
        }

        # Try native tool calling first
        if tools:
            payload["tools"] = tools

        async with httpx.AsyncClient(timeout=120.0) as client:
            try:
                async with client.stream(
                    "POST",
                    f"{self.api_base}/chat/completions",
                    headers=headers,
                    json=payload
                ) as response:
                    response.raise_for_status()

                    # Buffer for incomplete lines
                    buffer = ""

                    async for chunk in response.aiter_text():
                        buffer += chunk
                        lines = buffer.split("\n")

                        # Keep last incomplete line in buffer
                        buffer = lines[-1]

                        for line in lines[:-1]:
                            line = line.strip()

                            if not line or line.startswith(":"):
                                continue

                            # Parse SSE format: "data: {...}"
                            if line.startswith("data: "):
                                data_str = line[6:]

                                if data_str == "[DONE]":
                                    yield {"type": "done"}
                                    continue

                                try:
                                    data = json.loads(data_str)
                                    parsed = self._parse_chunk(data)
                                    if parsed:
                                        yield parsed

                                except json.JSONDecodeError:
                                    continue

            except httpx.HTTPStatusError as e:
                yield {"type": "error", "error": f"API error: {e.response.status_code}"}
            except Exception as e:
                yield {"type": "error", "error": str(e)}

    def _parse_chunk(self, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Parse a chunk from the K2 API response"""

        choices = data.get("choices", [])
        if not choices:
            return None

        delta = choices[0].get("delta", {})

        # Text content
        if "content" in delta and delta["content"]:
            return {"type": "text", "content": delta["content"]}

        # Tool calls (native format)
        if "tool_calls" in delta:
            tool_calls = delta["tool_calls"]
            if tool_calls:
                tool_call = tool_calls[0]
                return {
                    "type": "tool_call",
                    "id": tool_call.get("id", f"call_{hash(str(tool_call))}"),
                    "name": tool_call.get("function", {}).get("name"),
                    "arguments": json.loads(tool_call.get("function", {}).get("arguments", "{}"))
                }

        return None

    def parse_tool_calls_from_text(self, text: str) -> List[Dict[str, Any]]:
        """
        Fallback: Parse tool calls from text using XML-like markers or Python function syntax.
        Used if the API doesn't support native tool calling.
        """

        tool_calls = []

        # Try XML format first
        xml_pattern = r"<tool_call>\s*<name>(.*?)</name>\s*<arguments>(.*?)</arguments>\s*</tool_call>"
        matches = re.finditer(xml_pattern, text, re.DOTALL)

        for match in matches:
            name = match.group(1).strip()
            args_str = match.group(2).strip()

            try:
                arguments = json.loads(args_str)
                tool_calls.append({
                    "id": f"call_{hash(match.group(0))}",
                    "name": name,
                    "arguments": arguments
                })
            except json.JSONDecodeError:
                continue

        # If no XML format found, try Python function call format
        # Example: get_recent_deployments(service="checkout", limit=10)
        if not tool_calls:
            func_pattern = r'(get_recent_deployments|get_deployment_diff|query_logs|get_metrics|get_runbook|get_trace|get_service_graph)\s*\((.*?)\)'
            matches = re.finditer(func_pattern, text, re.DOTALL)

            for match in matches:
                name = match.group(1).strip()
                args_str = match.group(2).strip()

                try:
                    # Convert Python kwargs to JSON dict
                    # Example: service="checkout", limit=10 -> {"service": "checkout", "limit": 10}
                    arguments = {}
                    if args_str:
                        # Parse key=value pairs
                        for arg in re.finditer(r'(\w+)=(["\']?)([^,)"\']+)\2', args_str):
                            key = arg.group(1)
                            value = arg.group(3)
                            # Try to convert to int if possible
                            try:
                                value = int(value)
                            except ValueError:
                                pass
                            arguments[key] = value

                    tool_calls.append({
                        "id": f"call_{hash(match.group(0))}",
                        "name": name,
                        "arguments": arguments
                    })
                except Exception:
                    continue

        return tool_calls
