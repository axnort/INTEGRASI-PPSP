<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Backend - SIMS</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap" rel="stylesheet">
    <style>
        :root {
            --primary: #1e293b;
            --accent: #3b82f6;
            --bg: #ffffff;
            --text: #334155;
            --text-muted: #94a3b8;
            --border: #f1f5f9;
        }

        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Roboto', sans-serif;
            background-color: var(--bg);
            color: var(--text);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }

        .container {
            width: 100%;
            max-width: 700px;
        }

        .header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 40px;
        }

        .brand {
            display: flex;
            align-items: center;
            gap: 12px;
        }

        .brand img {
            width: 32px;
            height: 32px;
        }

        .brand h1 {
            font-size: 18px;
            font-weight: 700;
            letter-spacing: -0.5px;
            color: var(--primary);
        }

        .status {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 12px;
            font-weight: 500;
            color: #10b981;
            padding: 4px 12px;
            background: #f0fdf4;
            border-radius: 100px;
        }

        .dot {
            width: 6px;
            height: 6px;
            background-color: #10b981;
            border-radius: 50%;
            box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.2);
        }

        .stats-grid {
            display: flex;
            gap: 32px;
            margin-bottom: 40px;
            border-bottom: 1px solid var(--border);
            padding-bottom: 24px;
        }

        .stat-item {
            display: flex;
            flex-direction: column;
            gap: 4px;
        }

        .stat-label {
            font-size: 11px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: var(--text-muted);
            font-weight: 600;
        }

        .stat-value {
            font-size: 14px;
            font-weight: 600;
            color: var(--primary);
        }

        .chart-container {
            height: 250px;
            width: 100%;
            margin-bottom: 40px;
        }

        .footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 11px;
            color: var(--text-muted);
            border-top: 1px solid var(--border);
            padding-top: 24px;
        }

        .footer a {
            color: var(--text-muted);
            text-decoration: none;
        }

        .footer a:hover {
            color: var(--accent);
        }
    </style>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
</head>

<body>
    <div class="container">
        <div class="header">
            <div class="brand">
                <img src="{{ asset('/images/logogram.png') }}" style="width: 32px; height: auto;" alt="">
                <h1>Sistem Informasi Manajemen Sekolah</h1>
            </div>
        </div>

        <div class="stats-grid">
            <!-- <div class="stat-item">
                <span class="stat-label">Environment</span>
                <span class="stat-value">{{ app()->environment() }}</span>
            </div> -->
            <div class="stat-item">
                <span class="stat-label">Laravel Version</span>
                <span class="stat-value">v{{ app()->version() }}</span>
            </div>
            <div class="stat-item">
                <span class="stat-label">Requests (1h)</span>
                <span class="stat-value" id="last-hour-count">0</span>
            </div>
            <div class="stat-item">
                <span class="stat-label">Total Logs</span>
                <span class="stat-value" id="total-count">0</span>
            </div>
        </div>

        <div class="chart-container">
            <canvas id="usageChart"></canvas>
        </div>

        <div class="footer">
            <span>&copy; {{ date('Y') }} SMK BOPKRI 2 Yogyakarta</span>
            <span>Made with ❤️ by <b>Informatics Students of UAJY</b></span>
        </div>
    </div>

    <script>
        const ctx = document.getElementById('usageChart').getContext('2d');
        let chart;

        function initChart(data) {
            chart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: data.map(d => d.time),
                    datasets: [{
                        label: 'Requests',
                        data: data.map(d => d.requests),
                        borderColor: '#3b82f6',
                        backgroundColor: 'transparent',
                        borderWidth: 1.5,
                        fill: false,
                        tension: 0.4,
                        pointRadius: 0,
                        pointHitRadius: 20
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            mode: 'index',
                            intersect: false,
                            backgroundColor: '#1e293b',
                            titleColor: '#fff',
                            bodyColor: '#fff',
                            displayColors: false,
                            padding: 8,
                            cornerRadius: 4,
                            callbacks: {
                                label: function (context) {
                                    return context.parsed.y + ' reqs';
                                }
                            }
                        }
                    },
                    scales: {
                        x: {
                            display: true,
                            grid: { display: false },
                            ticks: {
                                color: '#94a3b8',
                                font: { size: 10 },
                                maxTicksLimit: 6
                            }
                        },
                        y: {
                            display: true,
                            grid: { color: '#f1f5f9' },
                            border: { display: false },
                            ticks: {
                                color: '#94a3b8',
                                font: { size: 10 },
                                precision: 0,
                                maxTicksLimit: 5
                            }
                        }
                    }
                }
            });
        }

        async function updateStats() {
            try {
                const response = await fetch('/system/stats');
                const result = await response.json();

                if (result.status === 'success') {
                    const data = result.data;

                    if (!chart) {
                        initChart(data);
                    } else {
                        chart.data.labels = data.map(d => d.time);
                        chart.data.datasets[0].data = data.map(d => d.requests);
                        chart.update('none');
                    }

                    // Update counts
                    const lastHourCount = data.reduce((acc, curr) => acc + curr.requests, 0);
                    document.getElementById('last-hour-count').innerText = lastHourCount.toLocaleString();
                    document.getElementById('total-count').innerText = result.total_all_time.toLocaleString();
                }
            } catch (error) {
                console.error('Failed to fetch stats:', error);
                document.getElementById('update-status').innerText = 'Update failed';
            }
        }

        // Initial fetch
        updateStats();

        // Polling every 5 seconds
        setInterval(updateStats, 5000);
    </script>
</body>

</html>