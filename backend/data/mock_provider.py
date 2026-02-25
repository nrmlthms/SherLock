import json
from pathlib import Path
from typing import Dict, Any, List, Optional
from .provider import DataProvider


class MockDataProvider(DataProvider):
    """Mock data provider that loads from JSON scenario files"""

    def __init__(self, scenario: str, data_dir: Path):
        self.data_dir = data_dir
        self.scenario = scenario
        self.data = self._load_scenario(scenario)

    def _load_scenario(self, scenario: str) -> Dict[str, Any]:
        """Load scenario data from JSON file"""
        scenario_file = self.data_dir / "incidents" / f"scenario_{scenario}.json"
        if not scenario_file.exists():
            raise FileNotFoundError(f"Scenario file not found: {scenario_file}")

        with open(scenario_file, 'r') as f:
            return json.load(f)

    def get_recent_deployments(self, service: str, limit: int = 10) -> List[Dict[str, Any]]:
        """Get recent deployments for a service"""
        deployments = self.data.get("deployments", [])
        # Filter by service and return most recent first
        service_deployments = [d for d in deployments if d.get("service") == service]
        return sorted(
            service_deployments,
            key=lambda x: x.get("timestamp", ""),
            reverse=True
        )[:limit]

    def get_deployment_diff(self, deployment_id: str) -> Dict[str, Any]:
        """Get code diff for a specific deployment"""
        diffs = self.data.get("deployment_diffs", {})
        if deployment_id not in diffs:
            return {"error": f"No diff found for deployment {deployment_id}"}

        diff_data = diffs[deployment_id]
        # Find deployment metadata
        deployment = next(
            (d for d in self.data.get("deployments", []) if d.get("id") == deployment_id),
            {}
        )

        return {
            "deployment_id": deployment_id,
            "version": deployment.get("version"),
            "timestamp": deployment.get("timestamp"),
            "author": deployment.get("author"),
            "files_changed": diff_data.get("files_changed"),
            "additions": diff_data.get("additions"),
            "deletions": diff_data.get("deletions"),
            "diff": diff_data.get("diff")
        }

    def query_logs(
        self,
        service: str,
        time_range: str,
        level: Optional[str] = None,
        filter: Optional[str] = None,
        limit: int = 50
    ) -> List[Dict[str, Any]]:
        """Query application logs"""
        logs = self.data.get("logs", {}).get(service, {})

        # Simple time range mapping
        if "before" in time_range.lower():
            log_entries = logs.get("before_incident", [])
        else:
            log_entries = logs.get("during_incident", [])

        # Filter by level if specified
        if level:
            log_entries = [log for log in log_entries if log.get("level") == level.upper()]

        # Filter by keyword if specified (ensure filter is a string)
        if filter:
            filter = str(filter)
            log_entries = [
                log for log in log_entries
                if filter.lower() in log.get("message", "").lower()
            ]

        return log_entries[:limit]

    def get_metrics(
        self,
        service: str,
        metric: str,
        time_range: str
    ) -> List[Dict[str, Any]]:
        """Get time-series metrics"""
        metrics = self.data.get("metrics", {}).get(service, {})

        if metric not in metrics:
            return []

        return metrics[metric]

    def get_runbook(self, service: str, symptom: Optional[str] = None) -> str:
        """Get troubleshooting runbook"""
        runbook_file = self.data_dir / "runbooks" / f"{service}.md"

        if not runbook_file.exists():
            return f"No runbook found for service: {service}"

        with open(runbook_file, 'r') as f:
            content = f.read()

        # If symptom specified, try to extract relevant section
        if symptom:
            # Simple section extraction - look for headers matching symptom
            lines = content.split('\n')
            relevant_lines = []
            in_relevant_section = False

            for i, line in enumerate(lines):
                if line.startswith('#') and symptom.lower() in line.lower():
                    in_relevant_section = True
                elif line.startswith('#') and in_relevant_section:
                    break

                if in_relevant_section:
                    relevant_lines.append(line)

            if relevant_lines:
                return '\n'.join(relevant_lines)

        return content

    def get_trace(self, trace_id: str) -> Dict[str, Any]:
        """Get distributed trace by trace ID"""
        traces = self.data.get("traces", {})
        if trace_id not in traces:
            return {"error": f"No trace found for ID: {trace_id}"}
        return traces[trace_id]

    def get_service_graph(self) -> Dict[str, Any]:
        """Get service dependency graph"""
        graph = self.data.get("service_graph", {})
        if not graph:
            return {"error": "No service graph available"}
        return graph
