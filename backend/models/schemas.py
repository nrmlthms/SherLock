from pydantic import BaseModel, Field
from typing import Literal, Optional, Dict, Any, List
from datetime import datetime


class InvestigateRequest(BaseModel):
    message: str
    scenario: Literal["deployment_bug", "third_party_outage", "discount_code_latency"] = "discount_code_latency"
    conversation_history: Optional[List[Dict[str, str]]] = None


class SSEEvent(BaseModel):
    event: Literal["text", "tool_call", "tool_result", "hypothesis", "conclusion", "done", "error"]
    data: Dict[str, Any]


class ToolCall(BaseModel):
    id: str
    name: str
    arguments: Dict[str, Any]


class ToolResult(BaseModel):
    tool_call_id: str
    result: Any
    error: Optional[str] = None


class Hypothesis(BaseModel):
    hypothesis: str
    confidence: str
    reasoning: str


class Conclusion(BaseModel):
    root_cause: str
    evidence: List[str]
    immediate_fix: str
    recommendations: List[str]
