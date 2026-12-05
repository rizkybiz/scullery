package server

import (
	"cmp"
	"context"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/rizkybiz/scullery/services/api/internal/dbgen"
)

// allowedUser is one person on the Google sign-in list, as the API presents them. Like unit,
// it is its own type so the HTTP contract does not change when the database layer does.
type allowedUser struct {
	ID        uuid.UUID  `json:"id" format:"uuid" doc:"Identifies the entry. Use it to revoke."`
	Email     string     `json:"email" example:"cook@example.com" doc:"The Google account's email, lowercase."`
	GoogleSub *string    `json:"google_sub" nullable:"true" doc:"Google's id for the person, pinned at their first sign-in. Null until then."`
	AddedBy   string     `json:"added_by" example:"admin" doc:"Who added the email."`
	AddedAt   time.Time  `json:"added_at" doc:"When the email was added, or last let back in after a revoke."`
	RevokedAt *time.Time `json:"revoked_at" nullable:"true" doc:"When access was taken away. Null while the person is allowed."`
	Role      string     `json:"role" enum:"read,write,admin" doc:"What the person may do. The roles stack: write includes read, admin includes write."`
}

type listAllowedUsersOutput struct {
	Body struct {
		Users []allowedUser `json:"users" doc:"Everyone ever added: people with access first, then revoked ones, each by email."`
	}
}

type allowUserInput struct {
	Body struct {
		Email   string `json:"email" format:"email" maxLength:"254" doc:"The Google account to let in. Stored lowercase."`
		AddedBy string `json:"added_by" minLength:"1" maxLength:"254" doc:"Who is adding it: the signed-in admin's name or email, kept for the record."`
		Role    string `json:"role,omitempty" enum:"read,write,admin" doc:"What they may do. Left out, it is write."`
	}
}

type allowedUserOutput struct {
	Body allowedUser
}

type revokeUserInput struct {
	ID uuid.UUID `path:"id" format:"uuid" doc:"The entry to revoke, as listed."`
}

type setRoleInput struct {
	ID   uuid.UUID `path:"id" format:"uuid" doc:"The entry to change, as listed."`
	Body struct {
		Role string `json:"role" enum:"read,write,admin" doc:"What they may do from now on."`
	}
}

type currentUserInput struct {
	Body struct {
		Email string `json:"email" format:"email" maxLength:"254" doc:"The signed-in person's email."`
	}
}

type recordSignInInput struct {
	Body struct {
		Email     string `json:"email" format:"email" maxLength:"254" doc:"The email Google verified."`
		GoogleSub string `json:"google_sub" minLength:"1" maxLength:"255" doc:"Google's id for the person (the ID token's sub claim)."`
	}
}

func registerAllowedUsers(api huma.API, deps Deps) {
	q := func() *dbgen.Queries { return dbgen.New(deps.Pool) }

	huma.Register(api, huma.Operation{
		OperationID: "list-allowed-users",
		Method:      http.MethodGet,
		Path:        "/allowed-users",
		Summary:     "List who may sign in with Google",
		Description: "For the admin's access page. Includes revoked entries, so the record of who had access is kept.",
		Tags:        []string{"allowed-users"},
	}, func(ctx context.Context, _ *struct{}) (*listAllowedUsersOutput, error) {
		rows, err := q().ListAllowedUsers(ctx)
		if err != nil {
			deps.Logger.ErrorContext(ctx, "list allowed users", "error", err)
			return nil, huma.Error500InternalServerError("could not list allowed users")
		}
		out := &listAllowedUsersOutput{}
		out.Body.Users = make([]allowedUser, len(rows))
		for i, r := range rows {
			out.Body.Users[i] = allowedUser(r)
		}
		return out, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "allow-user",
		Method:      http.MethodPost,
		Path:        "/allowed-users",
		Summary:     "Let an email sign in with Google",
		Description: "Adds the email, or lets back in one that was revoked (keeping its pinned Google id), " +
			"with the role given. Adding someone already allowed changes nothing, their role included.",
		Tags:          []string{"allowed-users"},
		DefaultStatus: http.StatusCreated,
	}, func(ctx context.Context, in *allowUserInput) (*allowedUserOutput, error) {
		id, err := uuid.NewV7()
		if err != nil {
			return nil, huma.Error500InternalServerError("could not allow the user")
		}
		// Not a `default` tag: that would make the field required in the web app's generated types.
		role := cmp.Or(in.Body.Role, "write")
		row, err := q().AllowUser(ctx, dbgen.AllowUserParams{
			ID:      id,
			Email:   strings.ToLower(strings.TrimSpace(in.Body.Email)),
			AddedBy: in.Body.AddedBy,
			Role:    role,
		})
		if err != nil {
			deps.Logger.ErrorContext(ctx, "allow user", "error", err)
			return nil, huma.Error500InternalServerError("could not allow the user")
		}
		return &allowedUserOutput{Body: allowedUser(row)}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "set-user-role",
		Method:      http.MethodPatch,
		Path:        "/allowed-users/{id}",
		Summary:     "Change what someone may do",
		Description: "Only for someone who has access; a revoked entry is let back in by adding it again.",
		Tags:        []string{"allowed-users"},
		Errors:      []int{http.StatusNotFound},
	}, func(ctx context.Context, in *setRoleInput) (*allowedUserOutput, error) {
		row, err := q().SetRole(ctx, dbgen.SetRoleParams{ID: in.ID, Role: in.Body.Role})
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, huma.Error404NotFound("no one with access has that id")
		}
		if err != nil {
			deps.Logger.ErrorContext(ctx, "set user role", "id", in.ID, "error", err)
			return nil, huma.Error500InternalServerError("could not change the role")
		}
		return &allowedUserOutput{Body: allowedUser(row)}, nil
	})

	// A POST so that the email travels in the body, not in a URL that ends up in logs.
	huma.Register(api, huma.Operation{
		OperationID: "get-current-user",
		Method:      http.MethodPost,
		Path:        "/allowed-users/current",
		Summary:     "Look up someone's access as it is now",
		Description: "Called by the web app before it changes anything for a Google sign-in, so that a revoke or " +
			"a role change applies at once. 403 means they have no access.",
		Tags:   []string{"allowed-users"},
		Errors: []int{http.StatusForbidden},
	}, func(ctx context.Context, in *currentUserInput) (*allowedUserOutput, error) {
		row, err := q().GetCurrentUser(ctx, strings.ToLower(strings.TrimSpace(in.Body.Email)))
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, huma.Error403Forbidden("this Google account is not on the list")
		}
		if err != nil {
			deps.Logger.ErrorContext(ctx, "get current user", "error", err)
			return nil, huma.Error500InternalServerError("could not look up the user")
		}
		return &allowedUserOutput{Body: allowedUser(row)}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID:   "revoke-user",
		Method:        http.MethodDelete,
		Path:          "/allowed-users/{id}",
		Summary:       "Take away someone's Google sign-in",
		Description:   "Marks the entry revoked; it stays listed. Their signed-in session, if any, lasts until it expires.",
		Tags:          []string{"allowed-users"},
		DefaultStatus: http.StatusNoContent,
		Errors:        []int{http.StatusNotFound},
	}, func(ctx context.Context, in *revokeUserInput) (*struct{}, error) {
		n, err := q().RevokeUser(ctx, in.ID)
		if err != nil {
			deps.Logger.ErrorContext(ctx, "revoke user", "id", in.ID, "error", err)
			return nil, huma.Error500InternalServerError("could not revoke the user")
		}
		if n == 0 {
			return nil, huma.Error404NotFound("no one with access has that id")
		}
		return nil, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "record-sign-in",
		Method:      http.MethodPost,
		Path:        "/allowed-users/sign-in",
		Summary:     "Check a Google sign-in against the list",
		Description: "Called by the web app after Google has verified someone. Succeeds only for a current entry " +
			"whose pinned Google id is this one, or not yet set (it is pinned now). Otherwise 403: do not sign them in.",
		Tags:   []string{"allowed-users"},
		Errors: []int{http.StatusForbidden},
	}, func(ctx context.Context, in *recordSignInInput) (*allowedUserOutput, error) {
		row, err := q().RecordSignIn(ctx, dbgen.RecordSignInParams{
			Email:     strings.ToLower(strings.TrimSpace(in.Body.Email)),
			GoogleSub: &in.Body.GoogleSub,
		})
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, huma.Error403Forbidden("this Google account is not on the list")
		}
		if err != nil {
			deps.Logger.ErrorContext(ctx, "record sign-in", "error", err)
			return nil, huma.Error500InternalServerError("could not check the sign-in")
		}
		return &allowedUserOutput{Body: allowedUser(row)}, nil
	})
}
