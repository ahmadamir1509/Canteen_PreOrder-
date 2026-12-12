"""Sales dashboard and Oracle analytical SQL report routes."""

from flask import Blueprint, jsonify
import oracledb

from backend.auth import roles_required
from backend.oracle_db import format_oracle_error, query_all, query_one

report_bp = Blueprint("reports", __name__)


@report_bp.get("/api/reports/sales")
@roles_required("ADMIN")
def get_sales_reports():
    """Execute summary + Part 10 analytical SQL queries against Oracle (ADMIN only)."""
    try:
        summary = query_one(
            """
            SELECT
                COUNT(*) AS total_orders,
                SUM(
                    CASE
                        WHEN order_status IN ('PENDING', 'ACCEPTED', 'PREPARING', 'READY')
                        THEN 1 ELSE 0
                    END
                ) AS pending_orders,
                SUM(
                    CASE WHEN order_status = 'COMPLETED' THEN 1 ELSE 0 END
                ) AS completed_orders,
                NVL(
                    SUM(
                        CASE WHEN order_status <> 'CANCELLED' THEN total_amount ELSE 0 END
                    ),
                    0
                ) AS total_sales
            FROM ORDERS
            """
        )

        daily_running_sales = query_all(
            """
            SELECT
                TO_CHAR(order_date, 'YYYY-MM-DD') AS order_date,
                order_count,
                daily_sales,
                SUM(daily_sales) OVER (
                    ORDER BY order_date
                    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
                ) AS running_total,
                ROUND(
                    AVG(daily_sales) OVER (
                        ORDER BY order_date
                        ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
                    ),
                    2
                ) AS moving_avg_3d,
                LAG(daily_sales) OVER (ORDER BY order_date) AS prev_day_sales,
                daily_sales - LAG(daily_sales) OVER (ORDER BY order_date) AS sales_diff
            FROM (
                SELECT
                    TRUNC(created_at) AS order_date,
                    COUNT(*) AS order_count,
                    SUM(total_amount) AS daily_sales
                FROM ORDERS
                WHERE order_status <> 'CANCELLED'
                GROUP BY TRUNC(created_at)
            )
            ORDER BY order_date
            """
        )

        item_ranking = query_all(
            """
            SELECT
                category_id,
                category_name,
                item_id,
                item_name,
                total_sold,
                total_revenue,
                RANK() OVER (
                    PARTITION BY category_id
                    ORDER BY total_sold DESC, total_revenue DESC
                ) AS item_rank
            FROM (
                SELECT
                    f.category_id,
                    c.category_name,
                    f.item_id,
                    f.item_name,
                    NVL(
                        SUM(CASE WHEN o.order_status <> 'CANCELLED' THEN d.quantity ELSE 0 END),
                        0
                    ) AS total_sold,
                    NVL(
                        SUM(CASE WHEN o.order_status <> 'CANCELLED' THEN d.line_total ELSE 0 END),
                        0
                    ) AS total_revenue
                FROM FOOD_ITEMS f
                JOIN FOOD_CATEGORIES c ON f.category_id = c.category_id
                LEFT JOIN ORDER_DETAILS d ON f.item_id = d.item_id
                LEFT JOIN ORDERS o ON d.order_id = o.order_id
                GROUP BY f.category_id, c.category_name, f.item_id, f.item_name
            )
            ORDER BY category_id, item_rank, item_id
            """
        )
    except oracledb.DatabaseError as exc:
        msg, status = format_oracle_error(exc)
        return jsonify({"error": msg}), status

    popular_items = sorted(
        item_ranking,
        key=lambda r: (r["total_sold"], r["total_revenue"]),
        reverse=True,
    )

    return (
        jsonify(
            {
                "summary": {
                    "total_orders": int((summary or {}).get("total_orders") or 0),
                    "pending_orders": int((summary or {}).get("pending_orders") or 0),
                    "completed_orders": int((summary or {}).get("completed_orders") or 0),
                    "total_sales": float((summary or {}).get("total_sales") or 0),
                },
                "daily_running_sales": daily_running_sales,
                "item_ranking": item_ranking,
                "popular_items": popular_items,
            }
        ),
        200,
    )
