from abc import ABC, abstractmethod
from typing import Dict, Any, List, Optional


class DataProvider(ABC):
    """Abstract interface for data sources (mock or real)"""

    @abstractmethod
    def get_recent_deployments(self, service: str, limit: int = 10) -> List[Dict[str, Any]]:
        """Get recent deployments for a service"""
        pass

    @abstractmethod
    def get_deployment_diff(self, deployment_id: str) -> Dict[str, Any]:
        """Get code diff for a specific deployment"""
        pass

    @abstractmethod
    def query_logs(
        self,
        service: str,
        time_range: str,
        level: Optional[str] = None,
        filter: Optional[str] = None,
        limit: int = 50
    ) -> List[Dict[str, Any]]:
        """Query application logs"""
        pass

    @abstractmethod
    def get_metrics(
        self,
        service: str,
        metric: str,
        time_range: str
    ) -> List[Dict[str, Any]]:
        """Get time-series metrics"""
        pass

    @abstractmethod
    def get_runbook(self, service: str, symptom: Optional[str] = None) -> str:
        """Get troubleshooting runbook"""
        pass

    @abstractmethod
    def get_trace(self, trace_id: str) -> Dict[str, Any]:
        """Get distributed trace by trace ID"""
        pass

    @abstractmethod
    def get_service_graph(self) -> Dict[str, Any]:
        """Get service dependency graph"""
        pass
