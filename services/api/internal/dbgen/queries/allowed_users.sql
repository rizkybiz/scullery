-- name: ListAllowedUsers :many
-- Everyone ever added, current people first, for the admin's access page.
SELECT id, email, google_sub, added_by, added_at, revoked_at
FROM allowed_user
ORDER BY revoked_at IS NOT NULL, email;

-- name: AllowUser :one
-- Adds an email, or lets back in one that was revoked. Someone already allowed is left as
-- they are (the no-op update still returns the row), so adding twice is harmless.
INSERT INTO allowed_user (id, email, added_by)
VALUES ($1, $2, $3)
ON CONFLICT (email) DO UPDATE
SET revoked_at = NULL,
    added_by   = CASE WHEN allowed_user.revoked_at IS NULL THEN allowed_user.added_by ELSE EXCLUDED.added_by END,
    added_at   = CASE WHEN allowed_user.revoked_at IS NULL THEN allowed_user.added_at ELSE now() END
RETURNING id, email, google_sub, added_by, added_at, revoked_at;

-- name: RevokeUser :execrows
-- Takes access away. Revoking someone already revoked changes nothing.
UPDATE allowed_user
SET revoked_at = now()
WHERE id = $1 AND revoked_at IS NULL;

-- name: RecordSignIn :one
-- The check behind a Google sign-in, in one statement so two sign-ins cannot race. It
-- returns a row only for a current person whose email is on the list and whose Google id is
-- either not yet known (it is pinned now) or the same one. No row means: do not let them in.
UPDATE allowed_user
SET google_sub = $2
WHERE email = $1
  AND revoked_at IS NULL
  AND (google_sub IS NULL OR google_sub = $2)
RETURNING id, email, google_sub, added_by, added_at, revoked_at;
