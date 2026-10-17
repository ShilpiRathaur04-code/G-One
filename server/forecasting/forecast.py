import csv
import json
from pathlib import Path

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder


DATA_FILE = Path(__file__).parent / "data" / "synthetic_weekly_demand.csv"


def main():
    with DATA_FILE.open(newline="", encoding="utf-8") as sample_file:
        rows = list(csv.DictReader(sample_file))

    history = [
        (row["blood_group"], int(row["week"]), int(row["units"]))
        for row in rows
    ]
    last_week = max(week for _, week, _ in history)
    next_week = last_week + 1

    model = Pipeline(
        [
            (
                "features",
                ColumnTransformer(
                    [("blood_group", OneHotEncoder(handle_unknown="ignore"), [0])],
                    remainder="passthrough",
                ),
            ),
            (
                "regressor",
                RandomForestRegressor(
                    n_estimators=80,
                    min_samples_leaf=2,
                    random_state=42,
                ),
            ),
        ]
    )
    model.fit(
        [[group, week] for group, week, _ in history],
        [units for _, _, units in history],
    )

    groups = sorted({group for group, _, _ in history})
    forecast_input = [[group, next_week] for group in groups]
    predicted_units = model.predict(forecast_input)
    previous_week = {
        group: units for group, week, units in history if week == last_week
    }
    forecasts = [
        {
            "bloodGroup": group,
            "predictedUnits": max(0, int(round(float(units)))),
            "lastSampleWeekUnits": int(previous_week[group]),
        }
        for group, units in zip(groups, predicted_units)
    ]

    print(
        json.dumps(
            {
                "success": True,
                "source": "bundled_synthetic_sample",
                "model": "RandomForestRegressor",
                "forecastWeek": next_week,
                "predictions": forecasts,
                "disclaimer": "Demonstration only: trained on bundled synthetic sample data, not real blood-network demand. Not for medical or emergency decisions.",
            }
        )
    )


if __name__ == "__main__":
    main()
