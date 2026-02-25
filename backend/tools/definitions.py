"""OpenAI-compatible tool definitions for K2-Think v2"""

TOOL_DEFINITIONS = [
    {
        "type": "function",
        "function": {
            "name": "get_recent_deployments",
            "description": "Get a list of recent deployments for a service. Use this to check if any code changes were deployed around the time of an incident.",
            "parameters": {
                "type": "object",
                "properties": {
                    "service": {
                        "type": "string",
                        "description": "The service name (e.g., 'checkout', 'payment', 'inventory')"
                    },
                    "limit": {
                        "type": "integer",
                        "description": "Maximum number of deployments to return (default: 10)",
                        "default": 10
                    }
                },
                "required": ["service"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_deployment_diff",
            "description": "Get the code diff for a specific deployment. Use this to examine what code changes were introduced in a deployment.",
            "parameters": {
                "type": "object",
                "properties": {
                    "deployment_id": {
                        "type": "string",
                        "description": "The deployment ID (e.g., 'dep_001')"
                    }
                },
                "required": ["deployment_id"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "query_logs",
            "description": "Search application logs for a service. Use this to find error messages, warnings, and other log entries.",
            "parameters": {
                "type": "object",
                "properties": {
                    "service": {
                        "type": "string",
                        "description": "The service name (e.g., 'checkout', 'payment')"
                    },
                    "time_range": {
                        "type": "string",
                        "description": "Time range to query (e.g., 'last_hour', 'before_incident', 'during_incident', '14:00-15:00')"
                    },
                    "level": {
                        "type": "string",
                        "enum": ["ERROR", "WARNING", "INFO", "DEBUG"],
                        "description": "Filter by log level (optional)"
                    },
                    "filter": {
                        "type": "string",
                        "description": "Keyword to filter log messages (optional, e.g., 'timeout', '500', 'payment')"
                    },
                    "limit": {
                        "type": "integer",
                        "description": "Maximum number of log entries to return (default: 50)",
                        "default": 50
                    }
                },
                "required": ["service", "time_range"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_metrics",
            "description": "Get time-series metrics for a service. Use this to analyze error rates, latency, throughput, and other performance metrics.",
            "parameters": {
                "type": "object",
                "properties": {
                    "service": {
                        "type": "string",
                        "description": "The service name (e.g., 'checkout', 'payment')"
                    },
                    "metric": {
                        "type": "string",
                        "enum": ["error_rate", "latency_p95", "request_rate", "db_connections", "external_api_latency"],
                        "description": "The metric to retrieve"
                    },
                    "time_range": {
                        "type": "string",
                        "description": "Time range for the metrics (e.g., 'last_hour', 'last_2_hours', '13:00-15:00')"
                    }
                },
                "required": ["service", "metric", "time_range"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_runbook",
            "description": "Retrieve troubleshooting runbook documentation for a service. Use this to get guidance on common issues and mitigation steps.",
            "parameters": {
                "type": "object",
                "properties": {
                    "service": {
                        "type": "string",
                        "description": "The service name (e.g., 'checkout_service', 'payment_service')"
                    },
                    "symptom": {
                        "type": "string",
                        "description": "Specific symptom or issue to look up (optional, e.g., 'timeout', 'high_error_rate')"
                    }
                },
                "required": ["service"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_trace",
            "description": "Get a distributed trace showing how a request flowed through all microservices, with timing for each span. Use this to identify which service is the bottleneck.",
            "parameters": {
                "type": "object",
                "properties": {
                    "trace_id": {
                        "type": "string",
                        "description": "The trace ID to look up (e.g., 'tr_300')"
                    }
                },
                "required": ["trace_id"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_service_graph",
            "description": "Get the service dependency graph showing all microservices and their connections. Highlights unhealthy services and high-latency edges.",
            "parameters": {
                "type": "object",
                "properties": {},
                "required": []
            }
        }
    }
]


def get_tool_definitions_as_prompt() -> str:
    """
    Fallback: Format tool definitions as a prompt string for models that don't support native tool calling.
    """
    prompt = """# Available Tools

You have access to the following tools to investigate incidents.

**IMPORTANT: You MUST call tools to gather evidence. Do not just describe what you would do - actually output tool calls.**

To use a tool, output this EXACT format:

<tool_call>
<name>tool_name</name>
<arguments>
{
  "arg1": "value1",
  "arg2": "value2"
}
</arguments>
</tool_call>

**Example:** If investigating checkout service errors after a deployment:

<tool_call>
<name>get_recent_deployments</name>
<arguments>
{
  "service": "checkout",
  "limit": 10
}
</arguments>
</tool_call>

<tool_call>
<name>query_logs</name>
<arguments>
{
  "service": "checkout",
  "time_range": "during_incident",
  "level": "ERROR"
}
</arguments>
</tool_call>

## Available Tools:

"""

    for tool_def in TOOL_DEFINITIONS:
        func = tool_def["function"]
        prompt += f"\n### {func['name']}\n"
        prompt += f"{func['description']}\n\n"
        prompt += "**Parameters:**\n"

        for param_name, param_info in func["parameters"]["properties"].items():
            required = param_name in func["parameters"].get("required", [])
            prompt += f"- `{param_name}` ({param_info['type']}"
            if not required:
                prompt += ", optional"
            prompt += f"): {param_info['description']}\n"

        prompt += "\n"

    return prompt
