-- +goose Up

-- What someone on the list may do. The roles stack: 'write' includes 'read', and 'admin'
-- includes 'write'. The web app enforces them; the API only records them.
--
-- The default is 'write', which is what everyone on the list could already do, so existing
-- rows and a web app that does not send a role yet both keep working.
ALTER TABLE allowed_user
    ADD COLUMN role text NOT NULL DEFAULT 'write' CHECK (role IN ('read', 'write', 'admin'));

-- +goose Down
ALTER TABLE allowed_user DROP COLUMN role;
