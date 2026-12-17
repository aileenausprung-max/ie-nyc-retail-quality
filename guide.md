# Order record guide – Regional Revenue Overview

Guide version: 3 (8 Dec 2026) – statuses ready / needs_info added

This guide is read by the n8n "Order record check" agent on every run. It decides whether one selected order record is complete enough to be used as evidence in the dashboard.

## R1 – Complete order record
A record is complete when every one of these fields has a value:
order_id, payment_date, region, channel, net_revenue, customer_id.

## R2 – First missing field
If R1 is not met, the record is incomplete. Report the first field in the R1 list that has no value. A field has no value when it is empty, null or "UNKNOWN".

## How to answer
- If every R1 field has a value: status = ready, rule = R1, reason = all R1 fields have a value, question = none.
- Otherwise: status = needs_info, rule = R2, reason = the first missing field from the R1 list, question = one specific question that asks for exactly that field for this order.
