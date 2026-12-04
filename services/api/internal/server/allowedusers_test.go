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

func TestAllowedUserRoles(t *testing.T) {
	pool := dbtest.New(t)
	h := New(slog.New(slog.NewTextHandler(io.Discard, nil)), "test", Deps{Pool: pool})

	add := func(body string) map[string]any {
		rec := callAllowedUsers(t, h, http.MethodPost, "/allowed-users", body)
		if rec.Code != http.StatusCreated {
			t.Fatalf("allow %s: status = %d: %s", body, rec.Code, rec.Body)
		}
		return decodeUser(t, rec)
	}
	current := func(email string) (int, any) {
		rec := callAllowedUsers(t, h, http.MethodPost, "/allowed-users/current", `{"email":"`+email+`"}`)
		if rec.Code != http.StatusOK {
			return rec.Code, nil
		}
		return rec.Code, decodeUser(t, rec)["role"]
	}

	// Without a role, someone gets write: what everyone on the list could do before roles.
	if u := add(`{"email":"plain@example.com","added_by":"admin"}`); u["role"] != "write" {
		t.Errorf("default role = %v, want write", u["role"])
	}
	user := add(`{"email":"reader@example.com","added_by":"admin","role":"read"}`)
	id, _ := user["id"].(string)
	if user["role"] != "read" {
		t.Fatalf("role = %v, want read", user["role"])
	}

	// Adding someone already allowed does not change their role.
	if u := add(`{"email":"reader@example.com","added_by":"admin","role":"admin"}`); u["role"] != "read" {
		t.Errorf("second add changed the role to %v", u["role"])
	}

	// Changing the role shows up at once, whatever the case of the email.
	rec := callAllowedUsers(t, h, http.MethodPatch, "/allowed-users/"+id, `{"role":"admin"}`)
	if rec.Code != http.StatusOK || decodeUser(t, rec)["role"] != "admin" {
		t.Fatalf("set role = %d: %s", rec.Code, rec.Body)
	}
	if code, role := current("Reader@Example.com"); code != http.StatusOK || role != "admin" {
		t.Errorf("current = %d %v, want 200 admin", code, role)
	}

	// Revoked: no current access, and the role cannot be changed. Re-adding sets the new role.
	callAllowedUsers(t, h, http.MethodDelete, "/allowed-users/"+id, "")
	if code, _ := current("reader@example.com"); code != http.StatusForbidden {
		t.Errorf("revoked person = %d, want 403", code)
	}
	if rec := callAllowedUsers(t, h, http.MethodPatch, "/allowed-users/"+id, `{"role":"write"}`); rec.Code != http.StatusNotFound {
		t.Errorf("set role on a revoked entry = %d, want 404", rec.Code)
	}
	if u := add(`{"email":"reader@example.com","added_by":"admin","role":"read"}`); u["role"] != "read" {
		t.Errorf("re-allowed role = %v, want read", u["role"])
	}

	if code, _ := current("stranger@example.com"); code != http.StatusForbidden {
		t.Errorf("not on the list = %d, want 403", code)
	}
	for name, rec := range map[string]*httptest.ResponseRecorder{
		"unknown role on add": callAllowedUsers(t, h, http.MethodPost, "/allowed-users", `{"email":"a@example.com","added_by":"admin","role":"owner"}`),
		"unknown role on set": callAllowedUsers(t, h, http.MethodPatch, "/allowed-users/"+id, `{"role":"owner"}`),
	} {
		if rec.Code != http.StatusUnprocessableEntity {
			t.Errorf("%s: status = %d, want 422", name, rec.Code)
		}
	}
}
