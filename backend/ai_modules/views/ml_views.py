import csv
import io
import math

import numpy as np
from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.views import APIView
from rest_framework.response import Response

from account.dao.loggingservice import logging_service

MAX_UPLOAD_ROWS = 1000


def _train_gd(X, y, lr, epochs):
    """Gradient descent shared by both views."""
    n = len(X)
    X_aug = np.column_stack([X, np.ones(n)])
    theta = np.zeros(2)
    loss_history = []

    for _ in range(epochs):
        y_pred = X_aug @ theta
        error = y_pred - y
        loss_history.append(float((error ** 2).mean()))
        theta -= lr * (2 / n) * (X_aug.T @ error)

    return float(theta[0]), float(theta[1]), loss_history


def _regression_metrics(y_true, y_pred):
    """MSE, RMSE, MAE, R-squared."""
    residuals = y_true - y_pred
    mse = float((residuals ** 2).mean())
    ss_res = float((residuals ** 2).sum())
    ss_tot = float(((y_true - y_true.mean()) ** 2).sum())
    return {
        "mse": round(mse, 6),
        "rmse": round(math.sqrt(mse), 6),
        "mae": round(float(np.abs(residuals).mean()), 6),
        "r2": round(1.0 - ss_res / ss_tot, 6) if ss_tot > 0 else 0.0,
    }


class LinearRegressionView(APIView):
    """
    Demo mode: gradient descent on synthetic data.
    Accepts hyperparameters, returns data points, learned params, and loss history.
    """

    def post(self, request):
        try:
            n_samples = min(int(request.data.get("n_samples", 100)), 500)
            noise = float(request.data.get("noise", 0.5))
            lr = float(request.data.get("learning_rate", 0.1))
            epochs = min(int(request.data.get("epochs", 200)), 2000)
            true_slope = float(request.data.get("true_slope", 4.0))
            true_intercept = float(request.data.get("true_intercept", 1.5))
        except (ValueError, TypeError):
            return Response(
                {"error": "Invalid parameter types"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        np.random.seed(int(request.data.get("seed", 42)))
        X = 2 * np.random.rand(n_samples)
        y = true_slope * X + true_intercept + np.random.randn(n_samples) * noise

        learned_slope, learned_intercept, loss_history = _train_gd(X, y, lr, epochs)

        logging_service(
            "INFO",
            "ML: Linear Regression",
            f"n={n_samples}, lr={lr}, epochs={epochs}",
        )

        return Response({
            "data_points": {"x": X.tolist(), "y": y.tolist()},
            "params": {
                "true_slope": true_slope,
                "true_intercept": true_intercept,
                "learned_slope": round(learned_slope, 4),
                "learned_intercept": round(learned_intercept, 4),
            },
            "loss_history": loss_history,
            "final_mse": round(loss_history[-1], 6) if loss_history else None,
        })


class LinearRegressionUploadView(APIView):
    """
    Upload mode: train on user-provided CSV.
    Supports multiple input features and multiple output targets (matrix GD).
    """
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        csv_file = request.FILES.get("file")
        if not csv_file:
            return Response({"error": "No CSV file provided"}, status=400)

        raw_in = request.data.get("input_columns", "").strip()
        raw_out = request.data.get("output_columns", "").strip()
        input_cols = [c.strip() for c in raw_in.split(",") if c.strip()]
        output_cols = [c.strip() for c in raw_out.split(",") if c.strip()]

        if not input_cols:
            return Response({"error": "At least one input column is required"}, status=400)
        if not output_cols:
            return Response({"error": "At least one output column is required"}, status=400)
        overlap = set(input_cols) & set(output_cols)
        if overlap:
            return Response({"error": f"Columns cannot be both input and output: {list(overlap)}"}, status=400)

        try:
            lr = float(request.data.get("learning_rate", 0.1))
            epochs = min(int(request.data.get("epochs", 300)), 2000)
        except (ValueError, TypeError):
            return Response({"error": "Invalid hyperparameter values"}, status=400)

        try:
            content = csv_file.read().decode("utf-8")
            reader = csv.DictReader(io.StringIO(content))
            headers = reader.fieldnames or []
        except UnicodeDecodeError:
            return Response({"error": "File must be UTF-8 encoded text"}, status=400)
        except Exception as e:
            return Response({"error": f"Failed to parse CSV: {e}"}, status=400)

        if not headers:
            return Response({"error": "CSV has no headers"}, status=400)
        for col in input_cols + output_cols:
            if col not in headers:
                return Response({"error": f"Column '{col}' not found. Available: {list(headers)}"}, status=400)

        rows = list(reader)
        if len(rows) < 2:
            return Response({"error": "CSV needs at least 2 data rows"}, status=400)
        if len(rows) > MAX_UPLOAD_ROWS:
            return Response({"error": f"Too many rows ({len(rows)}). Maximum is {MAX_UPLOAD_ROWS}."}, status=400)

        try:
            X = np.array([[float(row[c]) for c in input_cols] for row in rows])   # n x d
            Y = np.array([[float(row[c]) for c in output_cols] for row in rows])  # n x k
        except (ValueError, KeyError):
            return Response({"error": "Selected columns must contain only numeric values"}, status=400)

        if np.any(np.isnan(X)) or np.any(np.isnan(Y)):
            return Response({"error": "Data contains NaN values"}, status=400)

        n = len(rows)
        d = len(input_cols)
        k = len(output_cols)

        # Normalize to prevent gradient explosion on large-scale data
        X_mean, X_std = X.mean(axis=0), X.std(axis=0)
        X_std[X_std == 0] = 1.0
        Y_mean, Y_std = Y.mean(axis=0), Y.std(axis=0)
        Y_std[Y_std == 0] = 1.0
        Xn = (X - X_mean) / X_std
        Yn = (Y - Y_mean) / Y_std

        # Matrix gradient descent on normalized data
        Xn_aug = np.column_stack([Xn, np.ones(n)])
        W = np.zeros((d + 1, k))
        loss_history = []

        for _ in range(epochs):
            Error = Xn_aug @ W - Yn
            loss_history.append(float((Error ** 2).mean()))
            W -= lr * (2 / n) * (Xn_aug.T @ Error)

        if np.any(np.isnan(W)) or np.any(np.isinf(W)):
            return Response({"error": "Training diverged. Try a lower learning rate."}, status=400)

        # Denormalize coefficients back to original scale
        W_orig = np.zeros((d + 1, k))
        for i in range(d):
            W_orig[i, :] = W[i, :] * Y_std / X_std[i]
        for j in range(k):
            W_orig[d, j] = W[d, j] * Y_std[j] + Y_mean[j] - (W_orig[:d, j] * X_mean).sum()

        # Predictions and metrics in original scale
        X_aug = np.column_stack([X, np.ones(n)])
        Y_pred_final = X_aug @ W_orig

        per_output = {}
        for i, col in enumerate(output_cols):
            per_output[col] = _regression_metrics(Y[:, i], Y_pred_final[:, i])

        coefficients = {}
        for i, out_col in enumerate(output_cols):
            coeff = {in_col: round(float(W_orig[j, i]), 6) for j, in_col in enumerate(input_cols)}
            coeff["intercept"] = round(float(W_orig[d, i]), 6)
            coefficients[out_col] = coeff

        logging_service(
            "INFO",
            "ML: Linear Regression (Upload)",
            f"n={n}, in={input_cols}, out={output_cols}, lr={lr}, epochs={epochs}",
        )

        return Response({
            "data_points": {
                "x": X.tolist(),
                "y": Y.tolist(),
                "y_pred": Y_pred_final.tolist(),
            },
            "columns": {"input": input_cols, "output": output_cols},
            "coefficients": coefficients,
            "metrics": per_output,
            "loss_history": loss_history,
            "n_samples": n,
        })
