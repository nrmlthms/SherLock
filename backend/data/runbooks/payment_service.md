# Payment Service Runbook

## Service Overview
Handles integration with external payment providers (Stripe, PayPal) and payment transaction management.

## Common Issues

### External Payment API Failures
**Symptoms:** 503 errors from payment provider, timeouts, failed transactions

**Possible Causes:**
1. Payment provider outage or degradation
2. Network issues between services
3. API key/credential issues
4. Rate limiting

**Investigation Steps:**
1. Check payment provider status page (status.stripe.com)
2. Review external_api_latency metrics
3. Look for 503/429 responses in logs
4. Verify no recent deployments changed API configuration
5. Check for any authentication errors

**Mitigation:**
- Enable circuit breaker to fail fast
- Switch to backup payment provider if available
- Implement graceful degradation (save order, retry later)
- Communicate with customers about payment issues
- Contact provider support

### High Latency Payment Processing
**Symptoms:** Slow checkout experience, timeout errors

**Possible Causes:**
1. Payment provider performance degradation
2. Large payload sizes
3. Missing timeout configuration
4. Network latency

**Investigation Steps:**
1. Compare current vs baseline external_api_latency
2. Check if issue started at specific time
3. Review recent code changes to payment calls
4. Test payment API directly (curl/Postman)

**Mitigation:**
- Add reasonable timeouts (5-10s)
- Implement async payment processing
- Cache payment provider responses where appropriate
- Add monitoring for external API SLAs

### Retry Storm / Infinite Loops
**Symptoms:** Exponentially growing request rates, connection exhaustion, CPU spikes

**Possible Causes:**
1. Unbounded retry loops (while True with no exit)
2. Missing exponential backoff
3. No maximum retry count
4. Synchronous retries blocking threads

**Investigation Steps:**
1. Check for while loops in payment retry logic
2. Verify retry configuration (max attempts, backoff strategy)
3. Look for removed timeout parameters
4. Review deployment diff for retry-related changes

**Mitigation:**
- Immediately rollback deployment if retry logic introduced
- Add max retry count (e.g., 3 attempts)
- Implement exponential backoff (2^n seconds)
- Add timeout to each retry attempt
- Use circuit breaker to stop cascading failures
