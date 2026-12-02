-- +goose Up

-- The people an admin has let sign in with Google. The web app asks this table on every
-- Google sign-in; it is not a user table, because the admin and reviewer still sign in with
-- a password held in the web app's environment.
--
--   * email is stored lowercase (Google treats case as insignificant) and is unique.
--   * google_sub is Google's stable id for the person. It is empty until their first sign-in,
--     then pinned: an email address can be reassigned to someone else, a sub cannot.
--   * Revoking sets revoked_at instead of deleting, so "who had access, when" survives.
CREATE TABLE allowed_user (
    id          uuid PRIMARY KEY,
    email       text NOT NULL UNIQUE CHECK (email = lower(email)),
    google_sub  text UNIQUE,
    added_by    text NOT NULL,
    added_at    timestamptz NOT NULL DEFAULT now(),
    revoked_at  timestamptz
);

-- +goose Down
DROP TABLE allowed_user;
