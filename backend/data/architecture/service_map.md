# Service Architecture Map

## Service Dependencies

```
User → [Load Balancer]
         ↓
    [API Gateway]
         ↓
    ┌────────────────────┐
    │  Checkout Service  │
    └────────────────────┘
         ↓         ↓
         ↓    [Payment Service] → External Payment APIs (Stripe, PayPal)
         ↓         ↓
    [Database]    [Message Queue]
         ↓
    [Inventory Service]
```

## Service Details

### Checkout Service
- **Language:** Python (FastAPI)
- **Instances:** 8 pods (auto-scaling 4-12)
- **Database:** PostgreSQL (connection pool: 100 max)
- **Dependencies:** Payment Service, Inventory Service, Database
- **SLAs:** 99.9% uptime, p95 latency < 500ms
- **Key Metrics:** error_rate, latency_p95, request_rate, db_connections

### Payment Service
- **Language:** Python (FastAPI)
- **Instances:** 6 pods (auto-scaling 3-10)
- **External APIs:** Stripe (primary), PayPal (fallback)
- **Timeout Configuration:** 5s per request, 3 retry attempts with exponential backoff
- **Circuit Breaker:** Enabled (threshold: 50% errors in 10s window)
- **Key Metrics:** external_api_latency, payment_success_rate, timeout_rate

### Inventory Service
- **Language:** Go
- **Instances:** 4 pods
- **Database:** PostgreSQL (separate from checkout)
- **Cache:** Redis for product lookups
- **Key Metrics:** cache_hit_rate, stock_check_latency

## Deployment Process
1. Code review + approval
2. CI pipeline (tests, linting, security scan)
3. Deploy to staging
4. Automated smoke tests
5. Gradual rollout to production (10% → 50% → 100%)
6. Health checks + metric monitoring

## Monitoring & Alerts
- **Metrics:** Prometheus + Grafana
- **Logs:** ELK Stack (Elasticsearch, Logstash, Kibana)
- **Traces:** Jaeger (distributed tracing)
- **Alerts:** PagerDuty integration
  - Error rate > 5% for 2 minutes
  - p95 latency > 2s for 5 minutes
  - Database connection pool > 90% for 3 minutes
