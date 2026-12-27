CREATE TABLE IF NOT EXISTS users
(
    id            INT AUTO_INCREMENT PRIMARY KEY,
    username      VARCHAR(50)            NOT NULL,
    password_hash VARCHAR(255)           NOT NULL,
    role          ENUM ('admin', 'user') NOT NULL DEFAULT 'user',
    created_at    TIMESTAMP              NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_username (username)
);

CREATE TABLE IF NOT EXISTS sessions
(
    token_hash CHAR(64)  PRIMARY KEY,
    user_id    INT       NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS categories
(
    id          INT AUTO_INCREMENT PRIMARY KEY,
    user_id     INT          NULL,
    name        VARCHAR(100) NOT NULL,
    description TEXT,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    UNIQUE KEY unique_category_name (user_id, name)
);

CREATE TABLE IF NOT EXISTS attributes
(
    id        INT AUTO_INCREMENT PRIMARY KEY,
    user_id   INT                                                                 NULL,
    name      VARCHAR(100)                                                        NOT NULL,
    data_type ENUM ('text', 'number', 'date', 'list', 'boolean', 'url') NOT NULL,
    options   TEXT,
    featured  BOOLEAN                                                             NOT NULL DEFAULT FALSE,
    unit      VARCHAR(20)                                                         NULL,
    backlog   BOOLEAN                                                             NOT NULL DEFAULT FALSE,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    UNIQUE KEY unique_attribute_name (user_id, name)
);

CREATE TABLE IF NOT EXISTS category_attributes
(
    id           INT AUTO_INCREMENT PRIMARY KEY,
    category_id  INT NOT NULL,
    attribute_id INT NOT NULL,
    required     BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE CASCADE,
    FOREIGN KEY (attribute_id) REFERENCES attributes (id) ON DELETE CASCADE,
    UNIQUE KEY unique_category_attribute (category_id, attribute_id)
);

CREATE TABLE IF NOT EXISTS items
(
    id          INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(150) NOT NULL,
    category_id INT          NOT NULL,
    description TEXT,
    favorite    BOOLEAN      NOT NULL DEFAULT FALSE,
    FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE CASCADE,
    UNIQUE KEY unique_item_category (name, category_id)
);

CREATE TABLE IF NOT EXISTS item_images
(
    id       INT AUTO_INCREMENT PRIMARY KEY,
    item_id  INT          NOT NULL,
    path     VARCHAR(255) NOT NULL,
    position INT          NOT NULL,
    FOREIGN KEY (item_id) REFERENCES items (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS item_attribute_values
(
    id           INT AUTO_INCREMENT PRIMARY KEY,
    item_id      INT NOT NULL,
    attribute_id INT NOT NULL,
    value        TEXT,
    FOREIGN KEY (item_id) REFERENCES items (id) ON DELETE CASCADE,
    FOREIGN KEY (attribute_id) REFERENCES attributes (id) ON DELETE CASCADE,
    UNIQUE KEY unique_item_attribute (item_id, attribute_id)
);

CREATE TABLE IF NOT EXISTS reports
(
    id         INT AUTO_INCREMENT PRIMARY KEY,
    user_id    INT          NOT NULL,
    name       VARCHAR(100) NOT NULL,
    definition TEXT         NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    UNIQUE KEY unique_report_name (user_id, name)
);
