"""API routes for the Sherlock backend"""

from fastapi import APIRouter, HTTPException
from sse_starlette.sse import EventSourceResponse
from models.schemas import InvestigateRequest
from core.orchestrator import InvestigationOrchestrator
from data.mock_provider import MockDataProvider
from config import settings
from api.streaming import sse_generator

router = APIRouter()


@router.post("/investigate")
async def investigate_incident(request: InvestigateRequest):
    """
    Main investigation endpoint. Streams SSE events with reasoning, tool calls, and results.
    """

    try:
        # Create data provider for the requested scenario
        data_provider = MockDataProvider(
            scenario=request.scenario,
            data_dir=settings.data_dir
        )

        # Create orchestrator
        orchestrator = InvestigationOrchestrator(data_provider)

        # Stream investigation
        event_stream = orchestrator.investigate(
            user_message=request.message,
            conversation_history=request.conversation_history
        )

        # Convert to SSE format
        sse_stream = sse_generator(event_stream)

        return EventSourceResponse(sse_stream)

    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Investigation failed: {str(e)}")


@router.get("/scenario/{scenario_id}/telemetry")
async def get_scenario_telemetry(scenario_id: str):
    """Return pre-loaded telemetry data for the dashboard view."""
    try:
        provider = MockDataProvider(scenario=scenario_id, data_dir=settings.data_dir)
        data = provider.data

        return {
            "service_graph": data.get("service_graph"),
            "metrics": data.get("metrics", {}),
            "deployments": data.get("deployments", []),
            "traces": data.get("traces", {}),
            "logs": {
                svc: entries.get("during_incident", [])
                for svc, entries in data.get("logs", {}).items()
            },
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "sherlock-backend"}


@router.get("/scenarios")
async def list_scenarios():
    """List available incident scenarios"""
    return {
        "scenarios": [
            {
                "id": "discount_code_latency",
                "name": "Discount Code Latency Spikes",
                "description": "Periodic latency spikes every ~4 hours traced to promotional discount codes causing N+1 database queries"
            },
            {
                "id": "deployment_bug",
                "name": "Deployment Bug - Retry Storm",
                "description": "A deployment introduced an infinite retry loop causing connection pool exhaustion"
            },
            {
                "id": "third_party_outage",
                "name": "Third-Party Outage",
                "description": "External payment API degradation causing checkout failures"
            }
        ]
    }
