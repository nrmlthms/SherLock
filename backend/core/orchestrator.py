"""Multi-turn investigation orchestration with tool execution"""

import json
import re
from typing import AsyncIterator, Dict, Any, List
from core.k2_client import K2Client
from core.prompt_builder import build_system_prompt
from tools.definitions import TOOL_DEFINITIONS
from tools.implementations import ToolExecutor
from data.provider import DataProvider


class InvestigationOrchestrator:
    """Orchestrates the multi-turn investigation loop with tool calling"""

    def __init__(self, data_provider: DataProvider):
        self.k2_client = K2Client()
        self.tool_executor = ToolExecutor(data_provider)
        self.max_turns = 10  # Prevent infinite loops

    async def investigate(
        self,
        user_message: str,
        conversation_history: List[Dict[str, str]] = None
    ) -> AsyncIterator[Dict[str, Any]]:
        """
        Main investigation loop that:
        1. Sends user message + context to K2
        2. Streams back reasoning and tool calls
        3. Executes tools
        4. Continues conversation with tool results
        5. Yields SSE events for frontend
        """

        if conversation_history is None:
            conversation_history = []

        # Build initial messages
        # Include tool definitions in prompt since K2 API may not support native tool calling
        messages = [
            {"role": "system", "content": build_system_prompt(include_tool_definitions=True)}
        ]
        messages.extend(conversation_history)
        messages.append({"role": "user", "content": user_message})

        turn = 0
        accumulated_text = ""

        while turn < self.max_turns:
            turn += 1

            tool_calls_in_turn = []
            text_in_turn = ""

            # Stream from K2
            async for event in self.k2_client.stream_chat_completion(
                messages=messages,
                tools=TOOL_DEFINITIONS,
                temperature=0.3  # Lower temperature for more deterministic tool calling
            ):
                if event["type"] == "text":
                    content = event["content"]
                    text_in_turn += content
                    accumulated_text += content
                    yield {"event": "text", "data": {"content": content}}

                elif event["type"] == "tool_call":
                    tool_calls_in_turn.append(event)
                    yield {
                        "event": "tool_call",
                        "data": {
                            "id": event["id"],
                            "name": event["name"],
                            "arguments": event["arguments"]
                        }
                    }

                elif event["type"] == "error":
                    yield {"event": "error", "data": {"error": event["error"]}}
                    return

                elif event["type"] == "done":
                    break

            # Check for conclusion in accumulated text
            if "<conclusion>" in accumulated_text:
                conclusion = self._parse_conclusion(accumulated_text)
                if conclusion:
                    yield {"event": "conclusion", "data": conclusion}
                    yield {"event": "done", "data": {}}
                    return

            # Fallback: Parse tool calls from text if native tool calling didn't work
            # IMPORTANT: Parse from accumulated_text not text_in_turn because tool calls
            # can be split across multiple SSE chunks
            if not tool_calls_in_turn:
                parsed_tool_calls = self.k2_client.parse_tool_calls_from_text(accumulated_text)

                print(f"[DEBUG] Parsed {len(parsed_tool_calls)} tool calls from accumulated text")
                print(f"[DEBUG] Accumulated text length: {len(accumulated_text)}")

                for tool_call in parsed_tool_calls:
                    tool_calls_in_turn.append(tool_call)
                    print(f"[DEBUG] Tool call: {tool_call['name']} with {tool_call['arguments']}")
                    yield {
                        "event": "tool_call",
                        "data": {
                            "id": tool_call["id"],
                            "name": tool_call["name"],
                            "arguments": tool_call["arguments"]
                        }
                    }

            # If no tool calls, we're done (model finished without tools)
            if not tool_calls_in_turn:
                yield {"event": "done", "data": {}}
                return

            # Execute tool calls
            tool_results = []
            for tool_call in tool_calls_in_turn:
                try:
                    result = self.tool_executor.execute(
                        tool_name=tool_call["name"],
                        arguments=tool_call["arguments"]
                    )
                    tool_results.append({
                        "tool_call_id": tool_call["id"],
                        "result": result
                    })

                    yield {
                        "event": "tool_result",
                        "data": {
                            "tool_call_id": tool_call["id"],
                            "name": tool_call["name"],
                            "result": result
                        }
                    }

                except Exception as e:
                    error_result = {"error": str(e)}
                    tool_results.append({
                        "tool_call_id": tool_call["id"],
                        "result": error_result
                    })
                    yield {
                        "event": "tool_result",
                        "data": {
                            "tool_call_id": tool_call["id"],
                            "name": tool_call["name"],
                            "result": error_result
                        }
                    }

            # Add assistant message with text and tool calls to history
            assistant_message = {"role": "assistant", "content": text_in_turn}
            messages.append(assistant_message)

            # Add tool results as user messages
            for tool_result in tool_results:
                tool_msg = {
                    "role": "user",
                    "content": f"Tool result for {tool_result['tool_call_id']}:\n{json.dumps(tool_result['result'], indent=2)}"
                }
                messages.append(tool_msg)

        # Max turns reached
        yield {"event": "error", "data": {"error": "Maximum investigation turns reached"}}

    def _parse_conclusion(self, text: str) -> Dict[str, Any]:
        """Parse structured conclusion from text"""

        conclusion_match = re.search(
            r"<conclusion>(.*?)</conclusion>",
            text,
            re.DOTALL
        )

        if not conclusion_match:
            return None

        conclusion_text = conclusion_match.group(1)

        # Extract sections
        root_cause = self._extract_section(conclusion_text, "root_cause")
        evidence_text = self._extract_section(conclusion_text, "evidence")
        immediate_fix = self._extract_section(conclusion_text, "immediate_fix")
        recommendations_text = self._extract_section(conclusion_text, "recommendations")

        # Parse evidence list
        evidence = []
        if evidence_text:
            for line in evidence_text.split("\n"):
                line = line.strip()
                if line.startswith("-"):
                    evidence.append(line[1:].strip())

        # Parse recommendations list
        recommendations = []
        if recommendations_text:
            for line in recommendations_text.split("\n"):
                line = line.strip()
                if line.startswith("-"):
                    recommendations.append(line[1:].strip())

        return {
            "root_cause": root_cause or "",
            "evidence": evidence,
            "immediate_fix": immediate_fix or "",
            "recommendations": recommendations
        }

    def _extract_section(self, text: str, section_name: str) -> str:
        """Extract content from XML-like section tags"""
        pattern = f"<{section_name}>(.*?)</{section_name}>"
        match = re.search(pattern, text, re.DOTALL)
        if match:
            return match.group(1).strip()
        return ""
