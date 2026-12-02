package server

import (
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/rizkybiz/scullery/services/api/internal/db/dbtest"
)

// callAllowedUsers sends one request (JSON body when given) and returns the recorded response.
func callAllowedUsers(t *testing.T, h http.Handler, method, path, body string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest(method, path, strings.NewReader(body))
	if body != "" {
		req.Header.Set("Content-Type", "application/json")
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	return rec
}

func decodeUser(t *testing.T, rec *httptest.ResponseRecorder) map[string]any {
	t.Helper()
	var u map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &u); err != nil {
		t.Fatalf("decode: %v: %s", err, rec.Body)
	}
	return u
}

func TestAllowedUsersLifecycle(t *testing.T) {
	pool := dbtest.New(t)
	h := New(slog.New(slog.NewTextHandler(io.Discard, nil)), "test", Deps{Pool: pool})

	// Added with mixed case: stored lowercase.
	rec := callAllowedUsers(t, h, http.MethodPost, "/allowed-users", `{"email":"Cook@Example.com","added_by":"admin"}`)
	if rec.Code != http.StatusCreated {
		t.Fatalf("allow: status = %d: %s", rec.Code, rec.Body)
	}
	user := decodeUser(t, rec)
	id, _ := user["id"].(string)
	if user["email"] != "cook@example.com" || user["added_by"] != "admin" || user["google_sub"] != nil || user["revoked_at"] != nil {
		t.Fatalf("allowed user = %v", user)
	}

	// Adding the same email again changes nothing.
	again := decodeUser(t, callAllowedUsers(t, h, http.MethodPost, "/allowed-users", `{"email":"cook@example.com","added_by":"someone else"}`))
	if again["id"] != id || again["added_by"] != "admin" {
		t.Errorf("second add = %v, want the same entry, still added by admin", again)
	}

	// First sign-in pins the Google id; the same id works again; another id does not.
	signIn := func(email, sub string) int {
		body := `{"email":"` + email + `","google_sub":"` + sub + `"}`
		return callAllowedUsers(t, h, http.MethodPost, "/allowed-users/sign-in", body).Code
	}
	if code := signIn("cook@example.com", "sub-1"); code != http.StatusOK {
		t.Fatalf("first sign-in = %d, want 200", code)
	}
	if code := signIn("COOK@example.com", "sub-1"); code != http.StatusOK {
		t.Errorf("same person, other case = %d, want 200", code)
	}
	if code := signIn("cook@example.com", "sub-2"); code != http.StatusForbidden {
		t.Errorf("same email, different Google id = %d, want 403", code)
	}
	if code := signIn("stranger@example.com", "sub-3"); code != http.StatusForbidden {
		t.Errorf("email not on the list = %d, want 403", code)
	}

	// Revoking blocks sign-in but keeps the entry, with its pinned id.
	if rec := callAllowedUsers(t, h, http.MethodDelete, "/allowed-users/"+id, ""); rec.Code != http.StatusNoContent {
		t.Fatalf("revoke = %d: %s", rec.Code, rec.Body)
	}
	if code := signIn("cook@example.com", "sub-1"); code != http.StatusForbidden {
		t.Errorf("revoked person = %d, want 403", code)
	}
	if rec := callAllowedUsers(t, h, http.MethodDelete, "/allowed-users/"+id, ""); rec.Code != http.StatusNotFound {
		t.Errorf("revoking again = %d, want 404", rec.Code)
	}
	var list struct {
		Users []map[string]any `json:"users"`
	}
	if err := json.Unmarshal(callAllowedUsers(t, h, http.MethodGet, "/allowed-users", "").Body.Bytes(), &list); err != nil {
		t.Fatal(err)
	}
	if len(list.Users) != 1 || list.Users[0]["revoked_at"] == nil || list.Users[0]["google_sub"] != "sub-1" {
		t.Fatalf("list = %v, want one revoked entry with its pinned id", list.Users)
	}

	// Letting them back in keeps the pinned id, so the same Google account can sign in again.
	back := decodeUser(t, callAllowedUsers(t, h, http.MethodPost, "/allowed-users", `{"email":"cook@example.com","added_by":"admin2"}`))
	if back["revoked_at"] != nil || back["added_by"] != "admin2" || back["google_sub"] != "sub-1" {
		t.Errorf("re-allowed = %v", back)
	}
	if code := signIn("cook@example.com", "sub-1"); code != http.StatusOK {
		t.Errorf("sign-in after re-allowing = %d, want 200", code)
	}
}

func TestAllowedUsersRejectBadInput(t *testing.T) {
	pool := dbtest.New(t)
	h := New(slog.New(slog.NewTextHandler(io.Discard, nil)), "test", Deps{Pool: pool})

	for name, body := range map[string]string{
		"not an email": `{"email":"nope","added_by":"admin"}`,
		"no adder":     `{"email":"a@example.com","added_by":""}`,
	} {
		if rec := callAllowedUsers(t, h, http.MethodPost, "/allowed-users", body); rec.Code != http.StatusUnprocessableEntity {
			t.Errorf("%s: status = %d, want 422", name, rec.Code)
		}
	}
}
