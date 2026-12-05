-- Shorter label: the unit (% of budget) already tells it apart from defence spending as % of GDP.
UPDATE indicators SET label = 'Defence spending' WHERE id = 'defence_pct_budget';
