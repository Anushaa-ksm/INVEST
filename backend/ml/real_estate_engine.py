import sys
import json
import os
import pandas as pd
import numpy as np
import xgboost as xgb
from sklearn.preprocessing import LabelEncoder
from prophet import Prophet

def eprint(*args, **kwargs):
    print(*args, file=sys.stderr, **kwargs)

try:
    # 1. Read input JSON from stdin
    input_data = sys.stdin.read()
    request = json.loads(input_data)
except Exception as e:
    eprint("Failed to read input:", e)
    sys.exit(1)

# Paths
current_dir = os.path.dirname(os.path.abspath(__file__))
data_path = os.path.join(current_dir, '../data/chennai_real_estate_ai_dataset_1500.xlsx')

# Load Data
try:
    df = pd.read_excel(data_path)
except Exception as e:
    print(json.dumps({"error": f"Failed to load dataset: {e}"}))
    sys.exit(1)

# Preprocessing
df = df.dropna(subset=['Price_Lakhs', 'Area_Sqft', 'Location', 'Year'])
df['Price_Per_Sqft'] = df.apply(lambda row: row['Price_Per_Sqft'] if pd.notnull(row['Price_Per_Sqft']) else (row['Price_Lakhs'] * 100000 / row['Area_Sqft']), axis=1)
if 'Growth_Factor' not in df.columns and 'Annual_Growth_Rate' in df.columns:
    df['Growth_Factor'] = 1.0 + (df['Annual_Growth_Rate'] / 100.0)
elif 'Growth_Factor' not in df.columns:
    df['Growth_Factor'] = 1.0
df['Growth_Factor'] = df['Growth_Factor'].fillna(1.0)
df['Property_Age'] = df['Property_Age'].fillna(0).astype(int)

# Feature Engineering
# Create rolling appreciation trend proxies
df['Age_Bucket'] = pd.cut(df['Property_Age'], bins=[-1, 2, 5, 10, 50], labels=[0, 1, 2, 3])

# Encoding
le_loc = LabelEncoder()
df['Location_Enc'] = le_loc.fit_transform(df['Location'].str.strip().str.lower())

le_status = LabelEncoder()
df['Status_Enc'] = le_status.fit_transform(df['Status'].fillna('Ready to move'))

le_builder = LabelEncoder()
df['Builder_Enc'] = le_builder.fit_transform(df['Builder'].fillna('Unknown'))

current_year = int(df['Year'].max())

def train_base_valuation_model():
    """Trains an XGBoost model on the dataset to predict precise Price_Per_Sqft."""
    features = ['Location_Enc', 'Year', 'Property_Age', 'BHK', 'Status_Enc', 'Builder_Enc', 'Growth_Factor']
    X = df[features]
    y = df['Price_Per_Sqft']
    
    model = xgb.XGBRegressor(objective='reg:squarederror', n_estimators=100, max_depth=5, learning_rate=0.1, random_state=42)
    model.fit(X, y)
    return model

# Train the base model globally for the script execution
base_model = train_base_valuation_model()




def time_series_forecast(location_str, target_years, avg_growth_factor=1.0):
    """
    Prophet-based forecasting with premium/emerging market balancing.
    """

    loc_clean = location_str.strip().lower()
    loc_df = df[df['Location'].str.strip().str.lower() == loc_clean].copy()

    if len(loc_df) < 5:
        loc_df = df.copy()

    yearly_stats = loc_df.groupby('Year')['Price_Per_Sqft'].mean().reset_index()
    yearly_stats.columns = ['ds', 'y']

    yearly_stats['ds'] = pd.to_datetime(yearly_stats['ds'].astype(str) + '-01-01')

    model = Prophet(
        yearly_seasonality=False,
        weekly_seasonality=False,
        daily_seasonality=False,
        changepoint_prior_scale=0.15
    )

    model.fit(yearly_stats)

    future = model.make_future_dataframe(periods=max(target_years) - yearly_stats['ds'].dt.year.max(), freq='Y')
    forecast = model.predict(future)

    forecasts = {}

    # Market Categories
    PREMIUM_SATURATED = [
        'anna nagar', 't nagar', 'adyar', 'guindy', 'ecr', 'mylapore', 'nungambakkam', 'alwarpet'
    ]
    EMERGING_CORRIDORS = [
        'siruseri', 'navallur', 'perumbakkam', 'sholinganallur', 'omr prime', 'medavakkam', 'thalaambur'
    ]

    for _, row in forecast.iterrows():
        year = row['ds'].year

        if year in target_years:
            pred = float(row['yhat'])
            is_future = year > current_year
            years_out = max(0, year - current_year)

            # Emerging zones acceleration with saturation cap
            if loc_clean in EMERGING_CORRIDORS:
                # Accelerate in short term, then moderate
                acceleration = 1.0 + (0.04 * min(years_out, 3))
                if years_out > 3:
                    acceleration += (0.01 * (years_out - 3))
                pred *= min(1.20, acceleration)

            # Premium zones saturation flattening
            elif loc_clean in PREMIUM_SATURATED:
                # Slower flattening
                saturation_factor = 1.0 - (0.01 * years_out if is_future else 0)
                pred *= max(0.92, saturation_factor)
            
            # General momentum decay for long horizons
            if is_future and years_out > 5:
                decay = 0.98 ** (years_out - 5)
                pred *= decay

            forecasts[year] = max(0, pred)

    start_val = yearly_stats['y'].iloc[0]
    end_val = yearly_stats['y'].iloc[-1]

    years_diff = max(1, len(yearly_stats) - 1)

    historical_cagr = (end_val / start_val) ** (1 / years_diff) - 1

    return forecasts, historical_cagr, yearly_stats

def predict_mode(req):
    location = req.get('location', '')
    intent = req.get('intent', 'buy')
    years_horizon = int(req.get('years', 5))
    
    loc_clean = location.strip().lower()
    if loc_clean not in le_loc.classes_:
        # Handle unknown location
        loc_enc = le_loc.transform([le_loc.classes_[0]])[0]
    else:
        loc_enc = le_loc.transform([loc_clean])[0]
        
    # Get area stats
    loc_df = df[df['Location'].str.strip().str.lower() == loc_clean]
    avg_growth_factor = float(loc_df['Growth_Factor'].mean()) if len(loc_df) > 0 else 1.2
    
    # Target forecasting years
    horizon_year = current_year + years_horizon
    target_years = list(range(current_year - 5, horizon_year + 1))
    
    forecasts_sqft, cagr, yearly_history = time_series_forecast(location, target_years, avg_growth_factor)
    
    # Cap extreme CAGRs
    cagr = max(0.02, min(0.25, cagr))
    
    # Base Valuation Context
    current_estimated_value = 0.0
    budget = req.get('budget')
    purchase_year = req.get('purchaseYear')
    purchase_price = req.get('purchasePrice')
    historical_appreciation = 0.0
    
    if intent == 'buy':
        budget = float(budget) if budget else 0.0
        current_estimated_value = budget
    else:
        purchase_year = int(purchase_year) if purchase_year else current_year - 5
        purchase_price = float(purchase_price) if purchase_price else 0.0
        
        # Calculate current value based on time series multiplier
        if purchase_year in forecasts_sqft and current_year in forecasts_sqft:
            multiplier = forecasts_sqft[current_year] / forecasts_sqft[purchase_year]
        else:
            multiplier = (1 + cagr) ** max(0, current_year - purchase_year)
            
        current_estimated_value = purchase_price * multiplier
        historical_appreciation = ((current_estimated_value - purchase_price) / purchase_price) * 100 if purchase_price > 0 else 0
        
    # Confidence and Volatility calculation
    volatility = float(loc_df['Price_Per_Sqft'].std() / loc_df['Price_Per_Sqft'].mean()) if len(loc_df) > 2 else 0.5
    confidence = max(0, min(100, int(100 - (volatility * 100) + (len(loc_df) / 10))))
    volatility_index = round(volatility * 100, 1)

    # Generate Trend Data (Future values are based on the trend curve)
    trend_data = []
    start_year = purchase_year if intent == 'sell' else current_year - 5
    
    # Anchor point for scaling forecast to user's property value
    base_forecast_anchor = forecasts_sqft.get(current_year, 1.0)
    
    for y in range(start_year, horizon_year + 1):
        if y not in forecasts_sqft:
            continue
        
        f_sqft = forecasts_sqft[y]
        
        if intent == 'sell' and y == purchase_year:
            prop_val = purchase_price
        else:
            # Scale the predicted sqft price back to the property's overall value relative to current estimate
            scaling_factor = current_estimated_value / base_forecast_anchor if base_forecast_anchor > 0 else 0
            prop_val = f_sqft * scaling_factor
            
            # Apply growth factor adjustment to future predictions for non-linearity
            if y > current_year:
                diff_years = y - current_year
                # Blend the ARIMA/Poly trend with the intrinsic Growth_Factor momentum
                market_adjustment = 1 + ((avg_growth_factor - 1) * 0.05 * diff_years)
                prop_val = prop_val * market_adjustment
                
        is_predicted = y > current_year
        upper_bound = None
        lower_bound = None
        
        if is_predicted:
            diff_years = y - current_year
            # Fan out uncertainty by volatility
            uncertainty_margin = prop_val * (volatility * (diff_years / max(1, years_horizon)))
            upper_bound = round(float(prop_val + uncertainty_margin), 2)
            lower_bound = round(float(prop_val - uncertainty_margin), 2)
        else:
            upper_bound = round(float(prop_val), 2)
            lower_bound = round(float(prop_val), 2)

        trend_data.append({
            "year": y,
            "price": round(float(prop_val), 2),
            "type": "historical" if not is_predicted else "predicted",
            "sqft_market_rate": round(float(f_sqft), 0),
            "upper_bound": upper_bound,
            "lower_bound": lower_bound
        })

    future_price = trend_data[-1]['price'] if len(trend_data) > 0 else current_estimated_value
    total_gain = future_price - current_estimated_value
    gain_pct = (total_gain / current_estimated_value) * 100 if current_estimated_value > 0 else 0
    annualized_return = ((future_price / current_estimated_value) ** (1 / max(1, years_horizon)) - 1) * 100 if current_estimated_value > 0 else 0

    # Confidence calculation has been moved to top

    # Intelligent Recommendations based on Weighted Scoring Engine
    
    # 1. CAGR Score (0-10) - scaled so 6% is a 9/10
    # MARKET CLASSIFICATION
    PREMIUM_SATURATED = ['anna nagar', 't nagar', 'adyar', 'guindy', 'ecr', 'mylapore', 'nungambakkam', 'alwarpet']
    EMERGING_CORRIDORS = ['siruseri', 'navallur', 'perumbakkam', 'sholinganallur', 'omr prime', 'medavakkam', 'thalaambur']
    
    is_premium = loc_clean in PREMIUM_SATURATED
    is_emerging = loc_clean in EMERGING_CORRIDORS

    # 1. CAGR Score (0-10)
    cagr_score = max(0, min(10, cagr * 100))

    # 2. Future Trend Score - Boosted influence
    future_trend_score = max(0, min(10, annualized_return * 1.25))
    if annualized_return < 0:
        future_trend_score = -5

    # 3. Momentum Score - Differentiates emerging vs stable
    momentum_score = max(0, min(10, (avg_growth_factor - 1.0) * 30))

    # 4. ROI Score - Realistic contribution
    roi_score = max(0, min(10, (gain_pct / max(1, years_horizon)) * 1.8))

    # 5. Volatility Score - Reduced penalty
    volatility_score = max(0, min(10, 10 - (volatility * 12)))

    # Premium Saturation Logic - Softened penalty
    premium_penalty = 0.95 if is_premium else 1.0
    
    # Emerging Growth Bonus - Enhanced boost
    emerging_bonus = 1.20 if is_emerging else 1.0

    # Final Raw Score - Rebalanced weights
    raw_score = (
        (future_trend_score * 2.2) +    # Boosted
        (roi_score * 1.8) +             # Boosted
        (momentum_score * 1.5) +         # Boosted
        (cagr_score * 1.2) +             # Baseline
        (volatility_score * 1.0)         # Minimal penalty
    )

    # Confidence Multiplier - Reduced amplification
    # High confidence should only provide a slight boost
    confidence_multiplier = 0.95 + (confidence / 500.0)

    weighted_score = raw_score * confidence_multiplier
    weighted_score *= premium_penalty
    weighted_score *= emerging_bonus

    # Cap and floor
    weighted_score = max(0, min(100, weighted_score))

    action_signal = "WAIT"
    area_classification = "Indeterminate Area"
    recommendation_reasoning = []
    
    if intent == 'buy':
        if weighted_score >= 78:
            action_signal = "STRONG BUY"
            area_classification = "High Growth Corridor"
            recommendation_reasoning = [
                f"Exceptional momentum detected in {location} corridor.",
                f"Projected ROI (+{gain_pct:.1f}%) significantly outperforms city benchmark.",
                "Infrastructure acceleration supports sustained price growth.",
                "High statistical confidence in continued uptrend."
            ]
        elif weighted_score >= 58:
            action_signal = "BUY"
            area_classification = "Appreciation Zone"
            recommendation_reasoning = [
                f"Solid investment potential with {annualized_return:.1f}% p.a. expected return.",
                "Market dynamics show steady absorption and price support.",
                "Good balance between risk and reward over the 5-year horizon.",
                "Consistent historical growth validates current entry point."
            ]
        elif weighted_score >= 38:
            action_signal = "HOLD"
            area_classification = "Stable Market"
            recommendation_reasoning = [
                f"{'Premium area' if is_premium else 'Stable zone'} showing signs of market maturity.",
                "Appreciation is likely to track inflation rather than outperform.",
                "Safe for wealth preservation but limited explosive growth potential.",
                "Wait for specific property-level discounts or market correction."
            ]
        elif weighted_score >= 20:
            action_signal = "WAIT"
            area_classification = "Saturated / Slow Growth"
            recommendation_reasoning = [
                "Growth momentum has flattened significantly.",
                "Market nearing local price ceiling; limited upside potential.",
                "Risk of stagnation or low liquidity in the short term.",
                "Consider emerging corridors for better capital appreciation."
            ]
        else:
            action_signal = "SELL"
            area_classification = "Weak Performance Zone"
            recommendation_reasoning = [
                "Negative or flat growth trajectory detected.",
                "Significant risk of capital erosion in real terms.",
                "Area-specific headwinds impacting valuation momentum."
            ]
            
        # SELL safeguard for healthy areas
        if action_signal == "SELL" and cagr > 0 and annualized_return > 0 and confidence > 55 and avg_growth_factor > 1.05:
            action_signal = "WAIT"
            area_classification = "Conservative Outlook"
            recommendation_reasoning = ["Market showing resilience despite low momentum.", "Hold or wait for clearer trend direction."]
    else:
        # Sell Intent
        if weighted_score >= 78:
            action_signal = "HOLD"
            area_classification = "High Growth Corridor"
            recommendation_reasoning = [
                "Do NOT liquidate. Strong momentum indicates more upside ahead.",
                f"Projected future growth of {gain_pct:.1f}% justifies continued holding.",
                "Area is currently in an acceleration phase."
            ]
        elif weighted_score >= 58:
            action_signal = "HOLD"
            area_classification = "Appreciation Zone"
            recommendation_reasoning = [
                "Safe to hold as steady appreciation continues.",
                "Exit now might result in missing future steady gains.",
                "Yield remains attractive compared to low-risk alternatives."
            ]
        elif weighted_score >= 38:
            action_signal = "WAIT"
            area_classification = "Market Peak Nearing"
            recommendation_reasoning = [
                "Consider preparing for an exit as growth begins to normalize.",
                "Market saturation is slowing further price discovery.",
                "Protect existing gains while liquidity remains stable."
            ]
        elif weighted_score >= 20:
            action_signal = "SELL"
            area_classification = "Saturated Market"
            recommendation_reasoning = [
                "Time to liquidate as appreciation momentum is exhausted.",
                "Reinvest capital into high-growth corridors for better ROI.",
                "Market flattening detected; further holding may yield sub-par returns."
            ]
        else:
            action_signal = "STRONG SELL"
            area_classification = "Declining Market Zone"
            recommendation_reasoning = [
                "Immediate exit recommended to protect equity.",
                "Downward trajectory confirmed by trend analysis.",
                "High risk of price correction in the near term."
            ]

    # Smart Alerts and Risk Metrics
    smart_alerts = []
    risk_reasons = []
    
    if volatility_index > 15:
        risk_level = "High"
        market_stability = "Low"
        risk_reasons.append("Volatility increased due to inconsistent yearly price fluctuations.")
        risk_reasons.append(f"Standard deviation index is high ({volatility_index}).")
        smart_alerts.append({"alert": "High volatility detected", "reason": "Rapid yearly price fluctuations detected in historical trend analysis."})
    elif volatility_index > 5:
        risk_level = "Moderate"
        market_stability = "Moderate"
        risk_reasons.append("Market exhibits normal fluctuations with moderate liquidity risk.")
        risk_reasons.append("Forecast uncertainty widens gradually over the horizon.")
    else:
        risk_level = "Low"
        market_stability = "High"
        risk_reasons.append("Historical trend shows highly stable appreciation.")
        risk_reasons.append("Very low risk of sudden capital depreciation.")
        smart_alerts.append({"alert": "Stable investment corridor", "reason": "Consistent and predictable price growth with low volatility."})
        
    if gain_pct > 20:
        smart_alerts.append({"alert": "Strong long-term appreciation expected", "reason": f"Forecast model predicts positive {annualized_return:.1f}% CAGR continuation through {horizon_year}."})
    elif gain_pct < 5 and gain_pct > 0:
        smart_alerts.append({"alert": "ROI expected to be marginal", "reason": "Market growth is slowing down compared to the city average."})
        
    if avg_growth_factor < 1.0:
        smart_alerts.append({"alert": "Area momentum is slowing", "reason": "Time-series momentum factor is below baseline, indicating cooling demand."})
        risk_reasons.append("Area growth momentum fluctuates negatively.")
    elif avg_growth_factor > 1.2:
        smart_alerts.append({"alert": "High momentum zone identified", "reason": "XGBoost identifies strong underlying growth factors accelerating price."})
        
    if annualized_return < (cagr * 100):
        smart_alerts.append({"alert": "Growth slowing compared to history", "reason": "Future projected CAGR is lower than the historical trailing average."})
    elif (cagr * 100) > 5.0 and annualized_return > 5.0:
        smart_alerts.append({"alert": "Consistent positive growth", "reason": "Area has maintained positive CAGR and is forecasted to continue doing so."})

    forecast_interpretation = [
        f"Historical trend analysis shows {'stable' if volatility_index < 10 else 'volatile'} appreciation up to {current_year}.",
        f"Forecast slope remains {'positive' if annualized_return > 0 else 'negative'} through {horizon_year}.",
        f"Confidence band widening towards {horizon_year} indicates increasing statistical uncertainty.",
        f"Momentum factor ({avg_growth_factor}x) strongly influences the terminal valuation."
    ]
    
    roi_analysis = [
        f"Estimated {'profit' if total_gain >= 0 else 'loss'} over {years_horizon} years: ₹{abs(total_gain):.2f}L",
        f"Annualized return: {annualized_return:.2f}%",
        f"Overall capital appreciation: {gain_pct:.1f}%",
        f"Investment outlook: {'Favorable' if annualized_return >= 5.0 else 'Moderate' if annualized_return >= 2.0 else 'Weak'}"
    ]

    # Return structure
    output = {
        "location": location,
        "intent": intent,
        "years": years_horizon,
        "currentYear": current_year,
        "budget": budget if intent == 'buy' else None,
        "purchaseYear": purchase_year if intent == 'sell' else None,
        "purchasePrice": purchase_price if intent == 'sell' else None,
        "currentEstimatedValue": round(current_estimated_value, 2),
        "historicalAppreciation": round(historical_appreciation, 2),
        "annualizedReturn": round(annualized_return, 2),
        "cagr": round(cagr * 100, 2),
        "growthFactor": round(avg_growth_factor, 2),
        "marketConfidence": confidence,
        "futurePrice": round(future_price, 2),
        "totalGainPercent": round(gain_pct, 2),
        "actionSignal": action_signal,
        "areaClassification": area_classification,
        "recommendationReasoning": recommendation_reasoning,
        "riskReasons": risk_reasons,
        "forecastInterpretation": forecast_interpretation,
        "roiAnalysis": roi_analysis,
        "trendData": trend_data,
        "investmentScore": round(min(100, weighted_score), 1),
        "riskLevel": risk_level,
        "marketStability": market_stability,
        "volatilityIndex": volatility_index,
        "smartAlerts": smart_alerts
    }
    return output

def compare_mode(req):
    locations = req.get('locations', [])
    years = int(req.get('years', 5))
    results = []
    
    for loc in locations:
        out = predict_mode({
            "intent": "buy",
            "location": loc,
            "budget": 50, # normalize comparison base
            "years": years
        })
        results.append({
            "location": loc,
            "cagr": out['cagr'],
            "annualizedReturn": out['annualizedReturn'],
            "growthFactor": out['growthFactor'],
            "confidence": out['marketConfidence'],
            "actionSignal": out['actionSignal']
        })
        
    # Rank by Annualized Return
    results.sort(key=lambda x: x['annualizedReturn'], reverse=True)
    for i, r in enumerate(results):
        r['rank'] = i + 1
        
    return {"comparison": results}

if __name__ == "__main__":
    mode = request.get('mode', 'predict')
    
    if mode == 'compare':
        res = compare_mode(request)
    else:
        res = predict_mode(request)
        
    print(json.dumps(res))
