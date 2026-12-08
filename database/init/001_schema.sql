CREATE DATABASE IF NOT EXISTS demo;
USE demo;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categories (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  category_id BIGINT NOT NULL,
  name VARCHAR(255) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  CONSTRAINT fk_products_category
    FOREIGN KEY (category_id)
    REFERENCES categories(id)
);

CREATE TABLE IF NOT EXISTS orders (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_user
    FOREIGN KEY (user_id)
    REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS order_items (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  order_id BIGINT NOT NULL,
  product_id BIGINT NOT NULL,
  quantity INT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  CONSTRAINT fk_order_items_order
    FOREIGN KEY (order_id)
    REFERENCES orders(id),
  CONSTRAINT fk_order_items_product
    FOREIGN KEY (product_id)
    REFERENCES products(id)
);

INSERT INTO users (name, email) VALUES
  ('Ahmed', 'ahmed@example.com'),
  ('Ali', 'ali@example.com'),
  ('Sara', 'sara@example.com');

INSERT INTO categories (name) VALUES
  ('Electronics'),
  ('Books');

INSERT INTO products (category_id, name, price) VALUES
  (1, 'Laptop', 999.99),
  (1, 'Mouse', 29.99),
  (2, 'Clean Code', 39.99),
  (2, 'Database Design', 49.99);

INSERT INTO orders (user_id, created_at) VALUES
  (1, NOW() - INTERVAL 10 DAY),
  (1, NOW() - INTERVAL 5 DAY),
  (1, NOW() - INTERVAL 2 DAY),
  (1, NOW() - INTERVAL 1 DAY),
  (2, NOW() - INTERVAL 7 DAY),
  (2, NOW() - INTERVAL 3 DAY),
  (3, NOW() - INTERVAL 4 DAY);

INSERT INTO order_items (order_id, product_id, quantity, price) VALUES
  (1, 1, 1, 999.99),
  (1, 2, 2, 29.99),
  (2, 3, 1, 39.99),
  (2, 4, 1, 49.99),
  (3, 2, 1, 29.99),
  (3, 3, 2, 39.99),
  (4, 1, 1, 999.99),
  (5, 4, 1, 49.99),
  (5, 2, 1, 29.99),
  (6, 3, 1, 39.99),
  (7, 4, 2, 49.99);
