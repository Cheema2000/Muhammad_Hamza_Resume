# Engineering projects

## MiniExchange — Java order-matching engine (personal learning project, in progress)
Stack: Java 21, JUnit, Git, Docker, Linux CLI, Claude Code.
- An immutable, validated Order model; prices and quantities are stored as long integers in minor units (cents) to avoid floating-point rounding errors.
- An OrderBook that finds the best bid and ask by price-time priority (highest bid, lowest ask, earlier order wins ties); internal order lists are exposed only as read-only views.
- 7 JUnit unit tests covering input validation, routing by side, read-only access and tie-breaking. The tie-break tests add orders in reverse time order so they cannot pass by accident.
- Runs in a Linux Docker container (JDK 21) to confirm it behaves the same on macOS and Linux.
- Analysed exchange-style logs with grep/cut/sort/uniq pipelines to count order rejections by reason.
- Uses Claude Code as a mentor: a CLAUDE.md file defines the workflow (he writes the code; Claude explains, reviews and sets tasks).
- Planned next steps: MySQL persistence and AWS deployment.

## HarborSafe — boat-handling simulator with reporting (personal project)
Stack: Unity, C#, ASP.NET Core, SQL Server, Docker, JavaScript, PHP, Moodle.
Repository: github.com/Cheema2000/HarbourSafe
- A Unity C# simulator that captures run telemetry (speed, heading, throttle, rudder) and scores each run on entry speed and heading.
- Posts the results as JSON to an ASP.NET Core API that saves them to SQL Server running in Docker, using parameterized queries.
- A JavaScript dashboard shows the runs.
- A Moodle 4.5 local plugin written in PHP (with a view capability and PHPUnit tests) reports the runs inside the learning platform. He learned PHP and Moodle plugin development within days to build it.

## Payroll ETL Pipeline (personal project)
Stack: Python, pandas, pytest.
- Processes 1,030 payroll records with validation rules and pytest test coverage.

## Loan and Expense Management API (learning project, in progress)
Stack: C#, ASP.NET.
- A .NET backend learning project built to grow his C#/.NET skills.

## Business systems analysis portfolio
- A 7-deliverable business systems analysis (BSA) portfolio for an Employee Leave Management System (github.com/Cheema2000/Leave_Management_System).
- BI dashboards in Power BI and Tableau (Tableau Public profile: public.tableau.com/app/profile/muhammad.hamza3770).
