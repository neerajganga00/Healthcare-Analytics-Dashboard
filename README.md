MedPulse — Healthcare Analytics Dashboard
Dashboard on GitHub Pages · GitHub repository
Synthetic data for practice only. All 1,200 visits, 300 patients and 30 doctors are fictional. The records were generated for educational use. They describe no real patients, clinicians, institutions or financial transactions.

Project overview
MedPulse brings together three related datasets to explore healthcare operations, patient visits and billing across January–December 2025. Each visit links to one patient and one doctor. You can follow a question across all three views by keeping the same filters active.
Business objectives
- Compare consultation volumes and waiting times across doctors and specialties.
- Explore patient demographics, locations, insurance coverage and repeat visits.
- Identify how much of the billed amount remains outstanding.
- Compare monthly trends in activity and billing.
Dashboard overview
01 · Doctor performance
Which doctors handle the most visits, and how long do patients wait?
Key metrics	Analysis
Total doctors, total consultations, average consultation duration and average waiting time	Top 10 doctors by consultations, specialty distribution, monthly consultation trend, waiting time by doctor and a sortable performance summary


02 · Patient analysis
How many different people visited, and how often did they return?
Key metrics	Analysis
Unique patients, total visits, repeat patient rate and average patient age	Age groups, patients by city, coverage distribution, monthly visits and the most common visit reasons


03 · Financial analysis
How much was billed, how much was collected and what remains unpaid?
Key metrics	Analysis
Total billed, total collected, outstanding payments and average bill per visit	Monthly billing trend, billing by specialty, paid versus pending amounts, consultation and test fees, and the top 10 doctors by billing


Interactive features
- Switch between views while keeping the selected filters.
- Filter by date range, doctor, specialty and city. Reset filters to restore the full dataset.
- Hover over a data point for its value or the surrounding chart area for calculated insights.
- Expand charts for a closer look and switch between light and dark themes.
- Explore animated charts and KPI cards in a responsive layout.
Dataset information
The source files contain AI-generated synthetic data. All monetary values are in Indian rupees (₹).
JSON file	Rows	Fields	Role	One row represents
Record.json	1,200	12	Fact	One visit, including wait time, fees and payment status
Patients.json	300	5	Dimension	One patient, including date of birth, city and coverage
Doctors.json	30	5	Dimension	One doctor, including specialty, experience and standard fee


Data model
The dashboard uses a star schema. Each doctor and patient can appear in multiple visit records.
```mermaid
erDiagram
    PATIENTS ||--o{ RECORD : Patient_ID
    DOCTORS ||--o{ RECORD : Doctor_ID
```
Lookup table	Visit table	Shared key	Relationship
Patients	Record	Patient_ID	One-to-many
Doctors	Record	Doctor_ID	One-to-many


Key metric definitions
Each calculation uses the visits included by the current filters.
Metric	Calculation
Total visits	Count of visit records
Unique patients	Count of distinct patient IDs
Repeat patient rate	Patients with at least two visits ÷ unique patients × 100
Average waiting time	Total waiting minutes ÷ visits
Average consultation duration	Total consultation minutes ÷ visits
Total billed	Sum of visit-level billed amounts
Total collected	Sum of billed amounts marked Paid
Outstanding payments	Sum of billed amounts marked Pending
Average bill per visit	Total billed ÷ visits


For example, a patient with three visits contributes three visits, one unique patient and one repeat patient. If a date filter includes only one of those visits, that person no longer counts as a repeat patient for the selected period.
Technology stack
Technology	Purpose
HTML5	Dashboard structure and navigation
CSS3	Responsive layout, themes and animations
JavaScript	Data joins, filtering, calculations and interactions
Chart.js	Interactive visualisations
JSON	Static data storage
GitHub Pages	Static hosting
Google Antigravity	AI-assisted development


Run locally
1. Download the repository as a ZIP and extract it, or clone the repository.
2. Open the folder containing index.html in Visual Studio Code.
3. Install the Live Server extension.
4. Right-click index.html and select Open with Live Server.
Use a local server so the browser can load the JSON files. An internet connection is needed to load Chart.js from its content delivery network.
Skills demonstrated
- Data modelling, table relationships and aggregation
- Exploratory analysis and KPI development
- Business intelligence and interactive data visualisation
- Dashboard design, AI-assisted development and static website deployment
Limitations
- Findings apply only to this synthetic practice dataset. They cannot support real clinical or operational decisions.
- The dashboard reads static files. Updating the data requires replacing those files.
- Payment status is recorded at the bill level. The data cannot distinguish partial payments.
- The dataset contains no operating costs, so profitability cannot be calculated.
- Consultation volume and waiting time alone cannot establish quality of care.
Acknowledgements
This practice project combines data analytics, business intelligence and web development. Google Antigravity assisted with the dashboard implementation, visual design and interactive features.
