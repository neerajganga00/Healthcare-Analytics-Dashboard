# 🏥 MedPulse — Healthcare Analytics Dashboard

[🌐 Live Dashboard](https://neerajganga00.github.io/Healthcare-Analytics-Dashboard/) | [📂 GitHub Repository](https://github.com/neerajganga00/Healthcare-Analytics-Dashboard)

An interactive, web-based healthcare analytics dashboard designed to analyse doctor performance, patient demographics, operational efficiency and financial performance through three interconnected dashboards.

---

## 📌 Project Overview

This project demonstrates how multiple related datasets can be integrated into an interactive analytics application using HTML, CSS and JavaScript.

The objective is to transform raw healthcare records into meaningful business insights through dynamic visualisations, interactive filters and calculated performance indicators.

> [!NOTE]
> **Synthetic Dataset Disclaimer**
>
> All datasets used in this project are entirely synthetic and were generated for educational, analytical and practice purposes. They do not represent real patients, doctors, healthcare institutions or financial transactions. Any resemblance to actual individuals or organisations is purely coincidental.

---

## 🎯 Business Objectives

- Evaluate doctor workload and consultation efficiency.
- Understand patient demographics and visit patterns.
- Identify potential operational inefficiencies and waiting times.
- Monitor billing, collections and outstanding payments.
- Analyse healthcare service utilisation across specialties.
- Enable interactive, data-driven decision-making.

---

## 📊 Dashboard Overview

### 01. Doctor Performance

Evaluates individual doctor productivity, workload distribution and operational efficiency.

**Key Performance Indicators**

- Total Doctors
- Total Consultations
- Average Consultation Duration
- Average Waiting Time

**Visualisations**

| Visualisation | Chart Type |
|---------------|------------|
| Top 10 Doctors by Consultations | Horizontal Bar Chart |
| Consultations by Specialty | Doughnut Chart |
| Monthly Consultation Trend | Line Chart |
| Average Waiting Time by Doctor | Bar Chart |
| Doctor Performance Summary | Interactive Table |

**Business Questions**

- Which doctors handle the highest number of consultations?
- Which specialties experience the highest demand?
- Which doctors have the longest average patient waiting times?
- How does consultation volume change over time?

---

### 02. Patient Analysis

Explores patient demographics, geographical distribution, insurance coverage and visit behaviour.

**Key Performance Indicators**

- Total Unique Patients
- Total Visits
- Repeat Patient Rate
- Average Patient Age

**Visualisations**

| Visualisation | Chart Type |
|---------------|------------|
| Patient Age Group Distribution | Column Chart |
| Patients by City | Horizontal Bar Chart |
| Insurance Coverage Distribution | Doughnut Chart |
| Monthly Patient Visits | Line Chart |
| Most Common Visit Reasons | Bar Chart |

**Business Questions**

- Which age groups account for the largest patient population?
- Which cities contribute the highest number of patients?
- What percentage of patients return for multiple visits?
- What are the most common reasons for patient visits?

---

### 03. Financial Analysis

Provides an overview of healthcare billing, payment collection and financial performance.

**Key Performance Indicators**

- Total Amount Billed
- Total Amount Collected
- Outstanding Payments
- Average Bill per Visit

**Visualisations**

| Visualisation | Chart Type |
|---------------|------------|
| Monthly Billing Trend | Line Chart |
| Amount Billed by Specialty | Bar Chart |
| Paid vs Pending Amount | Doughnut Chart |
| Consultation Fees vs Test Fees | Stacked Column Chart |
| Top 10 Doctors by Amount Billed | Horizontal Bar Chart |

**Business Questions**

- How much has been billed and collected?
- Which specialties contribute the most to total billing?
- What proportion of billed amounts remains outstanding?
- How do consultation fees compare with diagnostic test fees?
- Which doctors account for the highest billing amounts?

---

## 🗃️ Dataset Information

The project consists of three interconnected JSON datasets following a dimensional data modelling approach.

| Dataset | Records | Columns | Table Type |
|---------|--------:|--------:|------------|
| Record.json | 1,200 | 12 | Fact |
| Patients.json | 300 | 5 | Dimension |
| Doctors.json | 30 | 5 | Dimension |

| Attribute | Details |
|-----------|---------|
| Data Period | January–December 2025 |
| Currency | Indian Rupee (₹) |
| Data Format | JSON |
| Original Format | CSV |
| Data Source | AI-generated synthetic data |
| Total Consultations | 1,200 |
| Total Patients | 300 |
| Total Doctors | 30 |
| Medical Specialties | 6 |

### Record.json

Contains visit-level transactional and financial information.

| Column | Description |
|--------|-------------|
| Record_ID | Unique visit identifier |
| Patient_ID | Patient reference key |
| Doctor_ID | Doctor reference key |
| Visit_Date | Date of consultation |
| Visit_Type | Consultation or follow-up |
| Visit_Reason | Reason for visiting |
| Wait_Minutes | Patient waiting time |
| Consultation_Minutes | Consultation duration |
| Consultation_Fee_INR | Consultation charges |
| Test_Fee_INR | Diagnostic test charges |
| Total_Billed_INR | Total amount billed |
| Payment_Status | Paid or Pending |

### Patients.json

Contains patient-level demographic information.

| Column | Description |
|--------|-------------|
| Patient_ID | Unique patient identifier |
| Patient_Name | Fictional patient name |
| Date_of_Birth | Patient date of birth |
| City | Residential city |
| Coverage | Insurance or payment coverage |

### Doctors.json

Contains doctor-level professional information.

| Column | Description |
|--------|-------------|
| Doctor_ID | Unique doctor identifier |
| Doctor_Name | Fictional doctor name |
| Specialty | Medical specialisation |
| Experience_Years | Years of professional experience |
| Consultation_Fee_INR | Standard consultation fee |

---

## 🔗 Data Model

The project follows a **Star Schema** with one central fact table and two dimension tables.

```mermaid
erDiagram
    PATIENTS ||--o{ RECORD : Patient_ID
    DOCTORS ||--o{ RECORD : Doctor_ID

    PATIENTS {
        string Patient_ID PK
        string Patient_Name
        date Date_of_Birth
        string City
        string Coverage
    }

    RECORD {
        string Record_ID PK
        string Patient_ID FK
        string Doctor_ID FK
        date Visit_Date
        string Visit_Type
        string Visit_Reason
        int Wait_Minutes
        int Consultation_Minutes
        int Consultation_Fee_INR
        int Test_Fee_INR
        int Total_Billed_INR
        string Payment_Status
    }

    DOCTORS {
        string Doctor_ID PK
        string Doctor_Name
        string Specialty
        int Experience_Years
        int Consultation_Fee_INR
    }
```

### Table Relationships

| Primary Table | Related Table | Relationship Key | Cardinality |
|---------------|---------------|------------------|-------------|
| Patients | Record | Patient_ID | One-to-Many |
| Doctors | Record | Doctor_ID | One-to-Many |

Each patient can have multiple visits, and each doctor can conduct multiple consultations.

The relationships enable cross-table analysis while maintaining the individual visit as the level of detail.

---

## 📐 Key Metric Definitions

All metrics are calculated dynamically based on the selected filters.

| Metric | Calculation |
|--------|-------------|
| Total Visits | Count of visit records |
| Total Doctors | Distinct count of Doctor_ID |
| Unique Patients | Distinct count of Patient_ID |
| Repeat Patient Rate | Patients with multiple visits / Unique patients × 100 |
| Average Waiting Time | Total waiting minutes / Total visits |
| Average Consultation Duration | Total consultation minutes / Total visits |
| Average Patient Age | Sum of valid unique patient ages / Patients with valid ages |
| Total Amount Billed | Sum of total billed amounts |
| Total Amount Collected | Sum of bills marked as Paid |
| Outstanding Payments | Sum of bills marked as Pending |
| Average Bill per Visit | Total amount billed / Total visits |

---

## ⚡ Interactive Features

### Dashboard Navigation

- Three interconnected dashboard views
- Persistent navigation bar
- Active dashboard indicators
- Smooth transitions between dashboards
- Filter selections retained across views

### Dynamic Filtering

- Date range filter
- Doctor filter
- Medical specialty filter
- City filter
- Reset filters functionality
- Dynamic KPI recalculation

### Intelligent Chart Insights

- Interactive data point tooltips
- Automatically calculated chart-specific insights
- Percentage contributions and comparisons
- Dynamic insights based on selected filters
- Expanded chart exploration

### User Interface

- Healthcare-inspired visual theme
- Light and dark mode
- Animated KPI counters
- Interactive hover effects
- Dynamic background elements
- Responsive dashboard layout
- Fullscreen chart visualisation
- Interactive performance tables

---

## 🛠️ Technology Stack

| Technology | Purpose |
|------------|---------|
| HTML5 | Application structure and navigation |
| CSS3 | Styling, animations and responsive design |
| JavaScript | Data processing, calculations and interactivity |
| Chart.js | Interactive data visualisations |
| JSON | Structured data storage |
| GitHub | Version control and project management |
| GitHub Pages | Static website hosting |
| Google Antigravity | AI-assisted application development |

---

## 🔄 Analytical Workflow

```mermaid
flowchart TD
    A[Business Problem Identification] --> B[Synthetic Data Generation]
    B --> C[CSV to JSON Conversion]
    C --> D[Data Validation]
    D --> E[Data Modelling]
    E --> F[Data Transformation]
    F --> G[KPI Development]
    G --> H[Dashboard Development]
    H --> I[Interactive Insights]
    I --> J[Testing and Validation]
    J --> K[GitHub Pages Deployment]
```

### 1. Data Preparation

- Generated synthetic healthcare datasets.
- Converted CSV files into structured JSON files.
- Validated numeric fields and data relationships.
- Established unique identifiers across datasets.

### 2. Data Modelling

- Identified fact and dimension tables.
- Established one-to-many relationships.
- Integrated patient, doctor and consultation information.
- Maintained visit-level data granularity.

### 3. Data Analysis

- Defined business questions and performance indicators.
- Calculated operational and financial metrics.
- Analysed patient demographics and visit behaviour.
- Developed dynamic aggregations and comparisons.

### 4. Data Visualisation

- Designed three business-focused dashboards.
- Implemented interactive charts and filters.
- Developed dynamic insights and tooltips.
- Applied a consistent healthcare-themed interface.

### 5. Deployment

- Prepared the application for static hosting.
- Organised project assets and data files.
- Configured relative file paths.
- Selected GitHub Pages as the hosting platform.

---

## 💡 Skills Demonstrated

### Data Analytics

- Data Cleaning and Preparation
- Data Transformation
- Data Aggregation
- Exploratory Data Analysis
- Dimensional Data Modelling
- Table Relationships
- KPI Development
- Business Problem Solving

### Business Intelligence

- Dashboard Development
- Data Visualisation
- Interactive Reporting
- Business Performance Analysis
- Operational Analysis
- Financial Analysis
- Data Storytelling

### Technical Skills

- HTML, CSS and JavaScript
- JSON Data Handling
- Chart.js
- Responsive Web Design
- AI-Assisted Development
- GitHub Repository Management
- Static Website Deployment

---

## 🚀 How to Run Locally

### Option 1 — Using VS Code

1. Download this repository as a ZIP file.
2. Extract the downloaded folder.
3. Open the project folder in Visual Studio Code.
4. Install the **Live Server** extension.
5. Right-click on `index.html`.
6. Select **Open with Live Server**.

The dashboard will open in your default browser.

### Option 2 — Using Git and Python

Clone the repository.

```bash
git clone https://github.com/neerajganga00/Healthcare-Analytics-Dashboard.git
```

Navigate to the project directory.

```bash
cd Healthcare-Analytics-Dashboard
```

Start a local HTTP server.

```bash
python3 -m http.server 8000
```

Open the following address in your browser.

```text
http://localhost:8000
```

> A local HTTP server is recommended to ensure that JSON files load correctly. An internet connection is required to load externally hosted libraries such as Chart.js.

---

## ⚠️ Project Limitations

- The dataset is entirely synthetic and intended exclusively for educational purposes.
- Insights generated from this dataset should not be interpreted as real-world healthcare findings.
- The application uses static JSON files without a live database connection.
- Financial analysis covers billing and collections. Profitability cannot be determined without operational cost data.
- Payment status is recorded at the individual bill level, limiting partial payment analysis.
- Consultation volume and waiting times alone cannot determine the clinical quality of healthcare services.
- The application is designed for analytical demonstration and is unsuitable for storing confidential medical information.

---

## 🎯 Future Improvements

- SQL database integration
- Automated data refresh
- Appointment cancellation and no-show analysis
- Patient satisfaction analysis
- Department-level performance benchmarking
- Advanced time-series analysis
- Dashboard export to PDF and Excel
- Predictive patient demand analysis

---

## 📝 Acknowledgements

This project was developed as a practical exercise in combining data analytics, business intelligence, web development and generative AI.

Google Antigravity was used to assist with application development, dashboard implementation, visual design and interactive functionality.

The project explores how AI-assisted development can complement traditional analytical workflows and enable the creation of interactive, web-based business intelligence solutions.

---

## 👤 Author

**Neeraj Kumar Ganga**

- [GitHub Profile](https://github.com/neerajganga00)
- [Project Repository](https://github.com/neerajganga00/Healthcare-Analytics-Dashboard)
- [Live Dashboard](https://neerajganga00.github.io/Healthcare-Analytics-Dashboard/)

---

*Developed for educational purposes using entirely synthetic healthcare data.*
