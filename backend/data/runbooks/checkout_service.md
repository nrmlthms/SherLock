# Checkout Service Runbook

## Service Overview
The checkout service handles order processing, payment orchestration, and order finalization.

## Common Issues

### High Error Rate
**Symptoms:** Spike in 500 errors, timeouts, user complaints

**Possible Causes:**
1. Database connection pool exhaustion
2. External payment API issues
3. Recent deployment bugs
4. Resource exhaustion (CPU/memory)

**Investigation Steps:**
1. Check recent deployments within the last 2-4 hours
2. Review error logs for specific error types
3. Check database connection pool metrics
4. Verify external payment API health
5. Review deployment diffs if recent changes exist

**Mitigation:**
- If caused by deployment: Roll back to last known good version
- If database connections exhausted: Restart service or scale horizontally
- If external API issue: Enable circuit breaker or use fallback provider

### Payment Processing Timeouts
**Symptoms:** PaymentTimeoutError in logs, customers report failed checkouts

**Possible Causes:**
1. External payment provider degradation
2. Network connectivity issues
3. Retry logic bugs (infinite loops, no timeouts)
4. Database locks

**Investigation Steps:**
1. Check external API latency metrics
2. Review retry logic in recent code changes
3. Check for unbounded loops or missing timeouts
4. Verify payment provider status page

**Mitigation:**
- Add or reduce timeout values
- Implement exponential backoff
- Add circuit breaker pattern
- Contact payment provider support

### Database Connection Pool Exhaustion
**Symptoms:** "Failed to acquire database connection", high connection count

**Possible Causes:**
1. Connection leaks (not properly closing connections)
2. Long-running transactions
3. Sudden traffic spike
4. Retry logic creating too many concurrent requests

**Investigation Steps:**
1. Check db_connections metric
2. Review recent code for connection handling
3. Look for retry loops that might spawn multiple connections
4. Check for uncommitted transactions

**Mitigation:**
- Restart service to clear leaked connections
- Fix connection leaks in code
- Increase connection pool size (temporary)
- Add connection timeout configuration
