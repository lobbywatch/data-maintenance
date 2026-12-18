CREATE TABLE feedback_requests (
    id BINARY(32) PRIMARY KEY DEFAULT (RANDOM_BYTES(32)),
    state ENUM('new','failed','sent','partial','completed') NOT NULL,

    personId INT(11) NOT NULL,
    personType ENUM('mp','lobbyist') NOT NULL,
    createdAt TIMESTAMP NOT NULL DEFAULT NOW(),
    updatedAt TIMESTAMP,
    sentAt TIMESTAMP,
    failedAt TIMESTAMP,
    message TINYTEXT,
    formData JSON  CHECK (JSON_VALID(formData))
    )
