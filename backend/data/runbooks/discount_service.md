# Discount Calculation Service Runbook

## Service Overview
Handles discount and promotional code validation, eligibility checking, and discount amount calculation for checkout.

## Common Issues

### High Latency in Discount Calculation
**Symptoms:** Checkout latency spikes, discount calculation takes >1s, periodic slowdowns

**Possible Causes:**
1. N+1 query problem for promotional discount codes
2. Large cart sizes combined with per-product eligibility checks
3. Database connection pool exhaustion on promo DB
4. Missing database indexes on promo_product_eligibility table

**Investigation Steps:**
1. Check db_queries_per_request metric for the discount_calculation service
2. Compare latency between promotional vs standard discount codes
3. Look for correlation between cart size and latency
4. Check deployment history for changes to discount calculation logic
5. Review traces showing discount_calculation span durations

**Mitigation:**
- Batch eligibility queries: SELECT ... WHERE promo_id = %s AND product_id IN (...)
- Add caching layer for promo eligibility data
- Add database index on (promo_id, product_id) compound key
- Implement circuit breaker to fall back to flat discount on timeout

### Periodic Latency Spikes
**Symptoms:** Latency spikes at regular intervals (e.g., every 4 hours)

**Possible Causes:**
1. Marketing email campaigns driving promotional code usage
2. Scheduled promotional events triggering discount code traffic
3. Cron jobs or batch processes competing for DB resources

**Investigation Steps:**
1. Correlate spike timing with marketing campaign schedule
2. Check if spikes correlate with specific discount codes
3. Look at request_rate alongside latency to see traffic patterns
4. Verify if non-promotional checkouts are also affected

**Mitigation:**
- Pre-compute eligibility during off-peak hours
- Rate limit promotional code processing
- Scale up database resources during known campaign windows
