-- repair-ticket-system: schema MySQL 8
-- Dat file nay vao thu muc db/ cua du an.

CREATE DATABASE IF NOT EXISTS repairdesk
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE repairdesk;

-- Nguoi dung noi bo: nhan vien va chu tiem
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username      VARCHAR(50)  NOT NULL,
  session_version INT UNSIGNED NOT NULL DEFAULT 0,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('staff', 'owner') NOT NULL DEFAULT 'staff',
  is_active     TINYINT(1)   NOT NULL DEFAULT 1,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username)
) ENGINE=InnoDB;

-- Phieu sua chua
CREATE TABLE IF NOT EXISTS tickets (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code              VARCHAR(20)  NOT NULL,
  customer_name     VARCHAR(100) NOT NULL,
  customer_phone    VARCHAR(20)  NOT NULL,
  phone_last4       CHAR(4)      NOT NULL,
  device_type       VARCHAR(50)  NOT NULL,
  issue_description TEXT         NOT NULL,
  status            ENUM('received','checking','waiting_parts','done','delivered','cancelled','awaiting_approval','repairing','quality_check')
                    NOT NULL DEFAULT 'received',
  created_by        INT UNSIGNED NOT NULL,
  created_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
                    ON UPDATE CURRENT_TIMESTAMP,
  brand VARCHAR(80) NULL,
  model VARCHAR(100) NULL,
  serial_no VARCHAR(100) NULL,
  color VARCHAR(50) NULL,
  accessories VARCHAR(500) NULL,
  condition_text VARCHAR(1000) NULL,
  due_date DATE NULL,
  urgent TINYINT(1) NOT NULL DEFAULT 0,
  assignee_id INT UNSIGNED NULL,
  deposit BIGINT UNSIGNED NOT NULL DEFAULT 0,
  INDEX idx_assignee (assignee_id),
  INDEX idx_customer (customer_phone, customer_name),
  INDEX idx_serial (serial_no),
  CONSTRAINT fk_assignee FOREIGN KEY (assignee_id) REFERENCES users(id),
  PRIMARY KEY (id),
  UNIQUE KEY uq_tickets_code (code),
  KEY idx_tickets_status (status),
  KEY idx_tickets_created_at (created_at),
  CONSTRAINT fk_tickets_created_by
    FOREIGN KEY (created_by) REFERENCES users (id)
) ENGINE=InnoDB;

-- Lich su doi trang thai va ghi chu
CREATE TABLE IF NOT EXISTS ticket_history (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  ticket_id   INT UNSIGNED NOT NULL,
  from_status ENUM('received','checking','waiting_parts','done','delivered','cancelled','awaiting_approval','repairing','quality_check') NULL,
  to_status   ENUM('received','checking','waiting_parts','done','delivered','cancelled','awaiting_approval','repairing','quality_check') NOT NULL,
  note        TEXT NULL,
  is_internal TINYINT(1)   NOT NULL DEFAULT 0,
  changed_by  INT UNSIGNED NOT NULL,
  changed_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  kind ENUM('status','note','plan','quote') NOT NULL DEFAULT 'status',
  photo MEDIUMBLOB NULL,
  PRIMARY KEY (id),
  KEY idx_history_ticket (ticket_id, changed_at),
  CONSTRAINT fk_history_ticket
    FOREIGN KEY (ticket_id) REFERENCES tickets (id) ON DELETE CASCADE,
  CONSTRAINT fk_history_user
    FOREIGN KEY (changed_by) REFERENCES users (id)
) ENGINE=InnoDB;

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
