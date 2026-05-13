# InvestWise: Project Technical Documentation & Explanation

## 1. Project Overview
**InvestWise** is a high-fidelity Investment Decision Support System (DSS) designed to help users make data-driven decisions in Real Estate and Gold markets. Unlike simple calculators, InvestWise utilizes machine learning to forecast future prices, calculate realistic ROI, and provide AI-generated investment reasoning.

---

## 2. Technical Architecture (MERN Stack)
The project follows a standard professional architecture:
- **Frontend**: React.js with Tailwind CSS for a premium, dark-themed responsive UI.
- **Backend**: Node.js & Express.js handling API routing and authentication.
- **Database**: MongoDB for storing user profiles and analyzed/invested portfolios.
- **ML Engine**: Python scripts integrated via `child_process`, allowing the Node.js backend to leverage high-performance data science libraries.

---

## 3. Machine Learning Models Used

### A. XGBoost (Extreme Gradient Boosting)
- **Purpose**: Used for high-precision regression and "Investment Intelligence" scoring.
- **Why?**: XGBoost excels at capturing non-linear relationships between various market factors (e.g., how "Location" and "Infrastructure Growth" combine to impact price).
- **Application**: It evaluates the current market state and generates the `investmentScore` (0-100).

### B. Facebook Prophet
- **Purpose**: Specialized Time-Series Forecasting.
- **Why?**: Prophet is robust to missing data and handles seasonality/trends exceptionally well. It is used to project price curves 5–10 years into the future.
- **Application**: Generates the `trendData` (Year-by-Year predicted prices) and the "Confidence Bands" (Upper/Lower bounds).

---

## 4. "Did we train the model?" — The Training Strategy

A common question from mentors is whether the model is "pre-trained" or trained "on-the-fly."

**Our Approach**: **Just-in-Time (JIT) Dynamic Training**.
- **Why?**: Real estate and commodity markets are highly volatile. A model trained six months ago is already obsolete.
- **How it works**:
    1.  **Data Filtering**: When a user selects a location (e.g., "OMR Prime"), the system instantly filters the dataset (1,500+ records) for that specific micro-market.
    2.  **Local Training**: The Python engine initializes and trains a **location-specific** XGBoost and Prophet model in real-time (takes ~1-2 seconds).
    3.  **Adaptive Learning**: This ensures the prediction is based on the *latest* available data points and the *specific* historical volatility of that exact area.

---

## 5. Feature Engineering & Prediction Fields

### Real Estate Module
To predict the future value of a property, the model uses:
- **Location**: Categorized into *Premium Saturated* (stable growth) or *Emerging Corridors* (high growth).
- **Price per Sqft**: The baseline historical and current market rate.
- **Growth Factor**: A derived metric representing local infrastructure momentum.
- **Property Age**: Impacts the depreciation/appreciation curve.
- **Status & Builder**: Qualitative factors that influence market demand and liquidity.

### Gold Module
To predict gold prices and hedge effectiveness:
- **Historical Rates**: 10+ years of 22K and 24K pricing data.
- **Inflation Index**: Gold's primary driver as a value hedge.
- **Market Momentum**: A rolling indicator of demand strength.
- **USD Index**: The inverse correlation between the dollar and gold prices.

---

## 6. The Decision System (Scoring Logic)

The "Decision Support System" (DSS) uses **Weighted Multi-Criteria Analysis**:

- **Inputs**: It doesn't just look at the price. It looks at **CAGR (History)**, **Annualized Return (Future)**, **Volatility (Risk)**, and **Momentum (Market Demand)**.
- **The Scoring Formula**:
    - `Score = (Future_Trend * 2.2) + (ROI * 1.8) + (Momentum * 1.5) + (CAGR * 1.2)`
- **Thresholds**:
    - **78+**: Strong Buy (Asset is in an acceleration phase).
    - **58+**: Buy (Steady appreciation expected).
    - **38+**: Hold (Stable area, low risk, low explosive growth).
    - **Below 20**: Sell (Deteriorating momentum or negative slope).
- **The "Safety Guard"**: In "BUY" mode, the system will never suggest "SELL" for a healthy asset (positive growth, high confidence, stable metrics). It will instead default to "HOLD" or "WAIT," reflecting real-world wealth preservation strategies.

---

## 7. How the Trend & Graphs are Visualized

The "Trend Graph" you see on the dashboard is a visual representation of the ML output:

1.  **The Price Line**: This is the `yhat` (predicted value) from the Prophet model, blended with XGBoost's growth momentum factors.
2.  **The "Fan Chart" (Confidence Intervals)**: The shaded area around the line represents the **Statistical Uncertainty**. The models calculate a margin of error based on historical volatility. Notice that the shade gets *wider* as you look further into the future (e.g., Year 5 vs Year 1)—this represents increasing uncertainty over time.
3.  **Interactive Components**:
    - **Historical (Solid)**: Actual data points from the dataset.
    - **Predicted (Dashed)**: Future values generated by the AI.

---

## 8. Strategies & API Workflow
- **API Connection**: The frontend sends a JSON request to `/api/real-estate/predict`. The backend validates the user session and then executes the Python ML script using `sys.stdin`.
- **Strategies**: Based on the user's risk profile (Conservative, Balanced, Aggressive), the system analyzes the forecast and suggests an optimal "Diversification Split" between Real Estate, Gold, and Cash.

---

## 9. Key Talking Points for Your Mentor
- *"We used a **hybrid ML approach**, combining **XGBoost** for market scoring and **Prophet** for time-series forecasting to ensure both accuracy and statistical confidence."*
- *"The model is trained **dynamically (Just-in-Time)** for every request, ensuring that micro-market fluctuations are captured using the latest filtered dataset."*
- *"The visualization includes **Confidence Bands**, which statistically communicate the uncertainty of long-term forecasts—a standard practice in professional financial modeling."*
