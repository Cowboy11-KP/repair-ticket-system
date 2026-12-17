CREATE TABLE IF NOT EXISTS ticket_estimates (
  ticket_id INT UNSIGNED PRIMARY KEY,
  items JSON NOT NULL,
  discount BIGINT UNSIGNED NOT NULL,
  total BIGINT UNSIGNED NOT NULL,
  FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- One immutable receipt per delivery event. Reopening keeps prior receipts.
CREATE TABLE IF NOT EXISTS delivery_payments (
  history_id BIGINT UNSIGNED PRIMARY KEY,
  total BIGINT UNSIGNED NOT NULL,
  deposit BIGINT UNSIGNED NOT NULL,
  cash BIGINT UNSIGNED NOT NULL,
  transfer BIGINT UNSIGNED NOT NULL,
  CHECK (total = deposit + cash + transfer),
  FOREIGN KEY (history_id) REFERENCES ticket_history(id) ON DELETE CASCADE
) ENGINE=InnoDB;
