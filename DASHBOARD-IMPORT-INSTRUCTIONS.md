# Salary Processing Dashboard - Import Instructions

## Quick Import Steps

1. **Login to Grafana**
   - Navigate to your Grafana instance (typically `http://localhost:3000` or your configured URL)

2. **Open Dashboard Import**
   - Click the **+** icon in the left sidebar
   - Select **Import**
   - Or go directly to: `http://your-grafana-url/dashboard/import`

3. **Import the JSON**
   - Click **Upload JSON file**
   - Select `salary-processing-dashboard.json` from this directory
   - Or copy/paste the entire contents of the JSON file into the text area

4. **Configure Data Source**
   - In the import screen, select your **InfluxDB** data source from the dropdown
   - The dashboard expects your InfluxDB datasource to be configured with:
     - **Bucket**: `sprocket_main`
     - **Query Language**: Flux

5. **Click Import**
   - The dashboard will be created and opened automatically

## Dashboard Overview

The dashboard contains 4 main sections:

### 1. Critical Metrics (Top Row)
- **Salary Cap Violations**: Red alert if > 0 (THIS IS YOUR KEY METRIC)
- **Last Job Status**: Green (success), Red (failed), Yellow (skipped)
- **Last Job Duration**: Time taken for last salary processing run
- **Players Last Run**: Number of players processed

### 2. Job Performance
- **Job Duration Over Time**: Track performance trends
- **Players Processed Over Time**: Volume of players by run

### 3. Salary Processing Details
- **Rankout Distribution**: Stacked area showing hard/soft/regular updates
- **Salary Cap Violations Over Time**: Should always be flat at 0
- **Processing Breakdown History**: Detailed table of all runs

### 4. ELO Job Health
- **Job Status Distribution**: Pie chart of success/failure rates
- **Recent Failures**: Table with error messages for debugging

## Setting Up Alerts

### Critical Alert: Salary Cap Violations

1. Go to **Alerting** → **Alert rules** → **New alert rule**

2. Configure query:
   ```
   Data source: InfluxDB
   Query:
   from(bucket: "sprocket_main")
     |> range(start: -5m)
     |> filter(fn: (r) => r._measurement == "salary_processing")
     |> filter(fn: (r) => r._field == "salary_cap_violations")
     |> aggregateWindow(every: 5m, fn: max, createEmpty: false)
   ```

3. Set condition:
   - **WHEN**: `max()` **OF** query(A)
   - **IS ABOVE**: `0`

4. Configure notifications:
   - Set alert name: "Salary Cap Violations Detected"
   - Message: "CRITICAL: Players have salaries exceeding their skill group cap without rankout instructions!"
   - Add notification channel (email, Slack, Discord, etc.)

5. Save the alert rule

### Secondary Alert: Job Failures

1. Create another alert rule

2. Query:
   ```
   from(bucket: "sprocket_main")
     |> range(start: -1h)
     |> filter(fn: (r) => r._measurement == "weekly_salaries_job")
     |> filter(fn: (r) => r.status == "failed")
     |> count()
   ```

3. Set condition:
   - **WHEN**: `count()` **OF** query(A)
   - **IS ABOVE**: `0`

## Troubleshooting

### Dashboard Shows "No Data"

1. **Check InfluxDB Connection**:
   - Go to **Configuration** → **Data Sources**
   - Find your InfluxDB datasource
   - Click **Test** to verify connection

2. **Verify Bucket Name**:
   - Ensure your bucket is named `sprocket_main`
   - Or edit the dashboard JSON before importing to match your bucket name

3. **Check Time Range**:
   - The dashboard defaults to last 7 days
   - If you haven't run the job yet, no data will appear
   - Run a salary processing job first, then data should appear

### Queries Return Errors

1. **Ensure Flux is enabled**:
   - InfluxDB 2.x uses Flux by default
   - If using InfluxDB 1.x, you need to enable Flux or convert queries to InfluxQL

2. **Check Query Language Setting**:
   - Edit datasource
   - Ensure **Query Language** is set to **Flux**

## Next Steps

1. Run a weekly salary job to populate initial data
2. Set up the critical alerts above
3. Monitor the dashboard regularly, especially after each weekly run
4. Investigate immediately if **Salary Cap Violations** shows anything > 0
