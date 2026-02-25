"""Tool implementation functions that call the data provider"""

from typing import Dict, Any
from data.provider import DataProvider


class ToolExecutor:
    """Executes tool calls against the data provider"""

    def __init__(self, data_provider: DataProvider):
        self.data_provider = data_provider

    def execute(self, tool_name: str, arguments: Dict[str, Any]) -> Any:
        """Execute a tool call and return the result"""

        if tool_name == "get_recent_deployments":
            return self.data_provider.get_recent_deployments(
                service=arguments.get("service"),
                limit=arguments.get("limit", 10)
            )

        elif tool_name == "get_deployment_diff":
            return self.data_provider.get_deployment_diff(
                deployment_id=arguments.get("deployment_id")
            )

        elif tool_name == "query_logs":
            return self.data_provider.query_logs(
                service=arguments.get("service"),
                time_range=arguments.get("time_range"),
                level=arguments.get("level"),
                filter=arguments.get("filter"),
                limit=arguments.get("limit", 50)
            )

        elif tool_name == "get_metrics":
            return self.data_provider.get_metrics(
                service=arguments.get("service"),
                metric=arguments.get("metric"),
                time_range=arguments.get("time_range")
            )

        elif tool_name == "get_runbook":
            return self.data_provider.get_runbook(
                service=arguments.get("service"),
                symptom=arguments.get("symptom")
            )

        elif tool_name == "get_trace":
            return self.data_provider.get_trace(
                trace_id=arguments.get("trace_id")
            )

        elif tool_name == "get_service_graph":
            return self.data_provider.get_service_graph()

        else:
            return {"error": f"Unknown tool: {tool_name}"}
