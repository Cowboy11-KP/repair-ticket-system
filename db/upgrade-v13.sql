-- MySQL 8.4. Run once on the existing v1.0 database after backup.
ALTER TABLE tickets
  MODIFY status ENUM('received','checking','waiting_parts','done','delivered','cancelled','awaiting_approval','repairing','quality_check') NOT NULL DEFAULT 'received',
  ADD brand VARCHAR(80) NULL,
  ADD model VARCHAR(100) NULL,
  ADD serial_no VARCHAR(100) NULL,
  ADD color VARCHAR(50) NULL,
  ADD accessories VARCHAR(500) NULL,
  ADD condition_text VARCHAR(1000) NULL,
  ADD due_date DATE NULL,
  ADD urgent TINYINT(1) NOT NULL DEFAULT 0,
  ADD assignee_id INT UNSIGNED NULL,
  ADD deposit BIGINT UNSIGNED NOT NULL DEFAULT 0,
  ADD INDEX idx_assignee (assignee_id),
  ADD INDEX idx_customer (customer_phone, customer_name),
  ADD INDEX idx_serial (serial_no),
  ADD CONSTRAINT fk_assignee FOREIGN KEY (assignee_id) REFERENCES users(id);

ALTER TABLE ticket_history
  MODIFY from_status ENUM('received','checking','waiting_parts','done','delivered','cancelled','awaiting_approval','repairing','quality_check') NULL,
  MODIFY to_status ENUM('received','checking','waiting_parts','done','delivered','cancelled','awaiting_approval','repairing','quality_check') NOT NULL,
  ADD kind ENUM('status','note','plan','quote') NOT NULL DEFAULT 'status',
  ADD photo MEDIUMBLOB NULL;

CREATE TABLE IF NOT EXISTS quotes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ticket_id INT UNSIGNED NOT NULL,
  items JSON NOT NULL,
  discount BIGINT UNSIGNED NOT NULL,
  total BIGINT UNSIGNED NOT NULL,
  decision ENUM('pending','approved','rejected','superseded') NOT NULL DEFAULT 'pending',
  created_by INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  decided_by INT UNSIGNED NULL,
  decided_at DATETIME NULL,
  FOREIGN KEY (ticket_id) REFERENCES tickets(id),
  FOREIGN KEY (created_by) REFERENCES users(id),
  FOREIGN KEY (decided_by) REFERENCES users(id)
) ENGINE=InnoDB;
