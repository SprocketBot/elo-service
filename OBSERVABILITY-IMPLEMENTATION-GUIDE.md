# Observability Implementation Guide

## Summary

This document captures the process of adding comprehensive logging and metrics to the Sprocket salary processing system to track down issues where players' salaries increased beyond skill group limits without proper rankouts.

## The Problem

Players were having their salaries increased beyond the limit of their current skill group but remaining in that skill group. This only affected a handful of players while others in the same batch job were processed correctly (including proper rankups). We lacked sufficient logging and metrics to track down the root cause.

## Investigation Findings

### System Architecture

The salary processing system works as follows:

1. **EloConsumer** (`elo.consumer.ts`) - Runs a weekly cron job
   - Checks feature flags (`AUTO_SALARIES`, `AUTO_RANKOUTS`)
   - Calls `eloConnectorService.createJobAndWait(CalculateSalaries, {doRankouts: autoRankoutsEnabled})`
   - Receives salary data payload
   - Calls `playerService.saveSalaries(salaryData)`

2. **EloConnectorConsumer** (`elo-connector.consumer.ts`) - Bull queue consumer
   - Handles job completion/failure from ELO microservice
   - Parses results using Zod schemas
   - Calls success/failure listeners

3. **PlayerService.saveSalaries** (`player.service.ts`) - Processes salary data
   - Iterates through players
   - Handles three paths:
     - **HARD rankout**: Immediately moves player to new skill group
     - **SOFT rankout**: Keeps player in current group, offers rankdown (player must accept)
     - **No rankout**: Simple salary update

### Key Data Structures

**SalaryPayloadItem** (`CalculateSalaries.schema.ts`):
```typescript
{
  playerId: number,
  newSalary: number,
  rankout?: {
    skillGroupChange: "UP" | "DOWN",
    degreeOfStiffness: "SOFT" | "HARD",
    salary: number
  }
}
```

**GameSkillGroup** has a `salaryCap` field that defines the maximum salary for that skill group.

### Critical Discovery

**SOFT rankouts are only for rankdowns, not rankups.** When a player gets a SOFT rankout:
- They stay in their current skill group
- Their salary is updated to `newSalary` (NOT the rankout salary)
- They receive a notification to accept the rankdown
- If accepted, they move to the lower skill group with `rankout.salary`

This means SOFT rankouts intentionally allow players to have salaries exceeding their current skill group cap until they accept the rankdown offer.

## Solution Implemented

### 1. Enhanced Logging

#### Added to `elo-connector.consumer.ts`:
- Job ID and endpoint logging on completion/failure
- Summary stats for `CalculateSalaries` (total players, rankout counts)
- Detailed error logging with stack traces
- Fixed bug: failure callback was being called twice

#### Added to `elo.consumer.ts`:
- Job start/end timing
- Feature flag status
- Step-by-step progress tracking
- Total duration logging

#### Added to `player.service.saveSalaries`:
- **Summary stats at start**: Total players, hard/soft rankout breakdown
- **Per-player debug logging**:
  ```
  Player {id} ({name}): Current: salary={old}, skillGroup={name} (cap={cap}),
  New: salary={new}, rankout={UP/DOWN} (HARD/SOFT) to salary={rankoutSalary}, Team: {team}
  ```
- **Decision logging** for each path:
  - HARD rankout: Logs source/destination skill groups
  - SOFT rankout: Logs that player stays in current group with new salary
  - No rankout: Logs simple salary update
- **Critical warning**: When salary exceeds cap without rankout:
  ```
  WARN: Player {id} ({name}): NEW SALARY {amount} EXCEEDS SKILL GROUP CAP {cap}
  for {skillGroup} BUT NO RANKOUT PROVIDED!
  ```

### 2. InfluxDB Metrics

#### Infrastructure Setup

**Required imports** in each module:
```typescript
import {AnalyticsModule} from "@sprocketbot/common";

@Module({
  imports: [
    // ... other imports
    AnalyticsModule,
  ],
})
```

**Required injection** in services:
```typescript
import {AnalyticsEndpoint, AnalyticsService} from "@sprocketbot/common";

constructor(
  // ... other dependencies
  private readonly analyticsService: AnalyticsService,
) {}
```

#### Metrics Schema

All metrics use the Analytics microservice which writes to InfluxDB:
```typescript
await this.analyticsService.send(AnalyticsEndpoint.Analytics, {
  name: "measurement_name",
  tags: [["tag_name", "tag_value"]],      // Always strings
  booleans: [["field_name", true]],       // Boolean fields
  ints: [["field_name", 123]],            // Integer fields
  floats: [["field_name", 1.23]],         // Float fields
  strings: [["field_name", "value"]],     // String fields
});
```

#### Metrics Added

**1. `weekly_salaries_job`** (Job-level):
```typescript
// On completion
{
  name: "weekly_salaries_job",
  tags: [["status", "completed"]],
  booleans: [
    ["auto_salaries_enabled", true],
    ["auto_rankouts_enabled", autoRankoutsEnabled],
  ],
  ints: [
    ["duration_ms", duration],
    ["total_players", totalPlayers],
    ["players_with_rankouts", playersWithRankouts],
    ["players_without_rankouts", totalPlayers - playersWithRankouts],
  ],
}

// On skip
{
  name: "weekly_salaries_job",
  tags: [["status", "skipped"], ["reason", "feature_disabled"]],
  booleans: [["auto_salaries_enabled", false]],
}

// On failure
{
  name: "weekly_salaries_job",
  tags: [["status", "failed"], ["job_name", job.name]],
  strings: [["error_message", error.message]],
}
```

**2. `salary_processing`** (Processing-level):
```typescript
{
  name: "salary_processing",
  ints: [
    ["total_players", totalPlayers],
    ["hard_rankouts", hardRankoutsProcessed],
    ["soft_rankouts", softRankoutsProcessed],
    ["regular_updates", regularUpdates],
    ["skipped_fp", skippedFP],
    ["skipped_no_change", skippedNoChange],
    ["salary_cap_violations", salaryCapViolations],  // 🚨 KEY METRIC
  ],
}
```

**3. `elo_job_completed`** (Job completion tracking):
```typescript
// On success
{
  name: "elo_job_completed",
  tags: [
    ["job_id", String(job)],
    ["endpoint", listener.endpoint],
    ["status", "success"],
  ],
}

// On failure
{
  name: "elo_job_completed",
  tags: [
    ["job_id", String(job)],
    ["endpoint", listener.endpoint],
    ["status", "parsing_error"],  // or "job_failed"
  ],
  strings: [["error_message", error.message]],
}
```

### 3. Grafana Dashboard

Created comprehensive dashboard with:
- **Critical alerts**: Salary cap violations (should always be 0)
- **Job performance**: Duration, success rate, volume
- **Processing breakdown**: Hard/soft/regular update distribution
- **ELO job health**: Success/failure tracking

Key dashboard features:
- Auto-refresh every 30s
- Color-coded alerts (red for violations)
- Historical trend analysis
- Detailed failure tables with error messages

## Implementation Checklist

When adding similar observability to another service:

### Phase 1: Understand the System
- [ ] Map the data flow through the system
- [ ] Identify key decision points
- [ ] Understand the data structures (especially payload schemas)
- [ ] Find where errors could occur silently

### Phase 2: Add Logging
- [ ] Add summary logging at start/end of major operations
- [ ] Add detailed debug logging for each item processed
- [ ] Log the current state vs. expected new state
- [ ] Add WARNING logs for anomalies (even if not errors)
- [ ] Include contextual data: IDs, names, relevant field values
- [ ] Fix any existing logging bugs

### Phase 3: Add Metrics
- [ ] Import `AnalyticsModule` in relevant modules
- [ ] Inject `AnalyticsService` in services that need metrics
- [ ] Add job-level metrics (duration, status, volume)
- [ ] Add processing-level metrics (breakdown by category)
- [ ] Add error metrics (failure counts, error types)
- [ ] Track key business metrics (violations, edge cases)

### Phase 4: Create Dashboards
- [ ] Create Flux queries for each metric
- [ ] Build Grafana dashboard with critical metrics at top
- [ ] Add trend charts for volume and performance
- [ ] Add detailed breakdown tables
- [ ] Set up alerts for critical conditions
- [ ] Document dashboard usage

## Best Practices

### Logging
1. **Use appropriate log levels**:
   - `ERROR`: Actual errors that prevent operation
   - `WARN`: Anomalies that shouldn't happen but don't prevent operation
   - `LOG`: Important events and decisions
   - `DEBUG`: Detailed per-item information

2. **Include context**:
   ```typescript
   this.logger.log(
     `Player ${id} (${name}): action details with old=${old}, new=${new}`
   );
   ```

3. **Log decisions, not just actions**:
   - Bad: "Updating player salary"
   - Good: "Player 123: No rankout - updating salary from 50 to 65 in Master league"

4. **Use structured logging for complex data**:
   ```typescript
   this.logger.debug(`Player ${id}: Current: salary=${current}, New: salary=${new}`);
   ```

### Metrics
1. **Use tags for dimensions** (grouping, filtering):
   - Status, endpoint, job type, etc.

2. **Use fields for measurements** (actual values):
   - Counts, durations, amounts

3. **Track both success and failure**:
   - Don't only emit metrics on errors
   - Track successful operations to establish baselines

4. **Use meaningful metric names**:
   - Prefix with service/domain: `salary_processing`, `elo_job_completed`
   - Be specific: `duration_ms` not just `duration`

5. **Emit metrics at the right granularity**:
   - Job-level: Overall stats (total time, total count)
   - Processing-level: Breakdown by category
   - Item-level: Only if needed for debugging (can be high cardinality)

### Dashboards
1. **Most critical metrics at the top**:
   - Big number stats with color-coded thresholds
   - Red for bad, green for good

2. **Use appropriate visualizations**:
   - Time series for trends
   - Pie charts for distributions
   - Tables for detailed breakdowns
   - Stat panels for single values

3. **Set appropriate time ranges**:
   - 7 days for recent trends
   - 30-90 days for historical analysis
   - 24 hours for failure investigation

4. **Auto-refresh for operational dashboards**:
   - 30s-1m for active monitoring
   - 5m for general dashboards

## Files Modified in This Implementation

1. `core/src/elo/elo.module.ts` - Added AnalyticsModule
2. `core/src/elo/elo.consumer.ts` - Added job-level logging and metrics
3. `core/src/elo/elo-connector/elo-connector.module.ts` - Added AnalyticsModule
4. `core/src/elo/elo-connector/elo-connector.consumer.ts` - Enhanced logging, fixed bug, added metrics
5. `core/src/franchise/franchise.module.ts` - Added AnalyticsModule
6. `core/src/franchise/player/player.service.ts` - Comprehensive per-player logging and metrics

## Key Takeaways for ELO Service

When implementing in the ELO service (the service that calculates salaries):

1. **Log the decision-making process**:
   - Why did a player get a rankout vs not?
   - What were the threshold calculations?
   - What skill group limits are being checked?

2. **Emit metrics about the calculations**:
   - How many players were evaluated?
   - How many crossed thresholds?
   - Distribution of salary changes

3. **Validate your output**:
   - Before returning results, check for violations
   - Log warnings if returning salary > cap without rankout
   - This catches bugs before they reach the consumer

4. **Track algorithm behavior**:
   - Are thresholds being applied correctly?
   - Are edge cases handled properly?
   - Track statistical distributions to spot anomalies

## Common Pitfalls to Avoid

1. **Don't log the entire payload**: Use summary stats instead
   ```typescript
   // Bad
   this.logger.debug(`Payload: ${JSON.stringify(hugePayload)}`);

   // Good
   this.logger.log(`Processing ${payload.length} items`);
   ```

2. **Don't emit metrics in loops**: Aggregate first, emit once
   ```typescript
   // Bad
   for (const item of items) {
     await this.analyticsService.send(...); // N calls
   }

   // Good
   let count = 0;
   for (const item of items) {
     count++;
   }
   await this.analyticsService.send(...); // 1 call
   ```

3. **Don't use `await` unnecessarily on metrics**: Fire and forget is usually fine
   ```typescript
   // Metrics emission doesn't need to block
   void this.analyticsService.send(...);
   ```

4. **Don't forget to track counters**: Use local variables to track counts through async operations
   ```typescript
   let violations = 0;
   await Promise.allSettled(items.map(async item => {
     if (isViolation(item)) violations++; // Won't work across async!
   }));
   ```
   Solution: Track in a way that survives async boundaries (see implementation for example with counters).

## Useful Flux Query Patterns

**Detect anomalies** (value shouldn't exceed threshold):
```flux
from(bucket: "sprocket_main")
  |> range(start: -30d)
  |> filter(fn: (r) => r._measurement == "metric_name")
  |> filter(fn: (r) => r._field == "field_name")
  |> filter(fn: (r) => r._value > threshold)
```

**Calculate percentages**:
```flux
from(bucket: "sprocket_main")
  |> range(start: -30d)
  |> filter(fn: (r) => r._measurement == "metric")
  |> filter(fn: (r) => r._field == "total" or r._field == "subset")
  |> pivot(rowKey: ["_time"], columnKey: ["_field"], valueColumn: "_value")
  |> map(fn: (r) => ({
      _time: r._time,
      percentage: float(v: r.subset) / float(v: r.total) * 100.0
  }))
```

**Latest value** (for stat panels):
```flux
from(bucket: "sprocket_main")
  |> range(start: -7d)
  |> filter(fn: (r) => r._measurement == "metric")
  |> filter(fn: (r) => r._field == "field")
  |> sort(columns: ["_time"], desc: true)
  |> limit(n: 1)
```

**Aggregate by tag**:
```flux
from(bucket: "sprocket_main")
  |> range(start: -7d)
  |> filter(fn: (r) => r._measurement == "metric")
  |> group(columns: ["tag_name", "status"])
  |> count()
  |> group()
  |> pivot(rowKey: ["tag_name"], columnKey: ["status"], valueColumn: "_value")
```

## Next Steps

1. Apply these same patterns to the ELO service
2. Focus on logging the salary calculation logic
3. Emit metrics about threshold checks and decision points
4. Create dashboard to track ELO service health
5. Set up alerts for anomalous behavior
6. Cross-reference logs between both services when investigating issues
