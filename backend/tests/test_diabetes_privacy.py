"""Diabetes records are private to the signed-in account that created them."""

import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.api import auth
from app.database.repositories import diabetes_repository as storage
from app.main import app

ACCOUNTS = ("first@example.test", "second@example.test")


class DiabetesPrivacyTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        self.addCleanup(folder.cleanup)
        for target in (
            patch.object(storage, "_mongo_col", None),
            patch.object(storage, "_sqlite_path", Path(folder.name) / "diabetes.sqlite3"),
            patch.object(auth, "find", lambda email: {"email": email} if email in ACCOUNTS else None),
        ):
            target.start()
            self.addCleanup(target.stop)
        self.client = TestClient(app)
        self.record_id = storage.diabetes_repository.save_assessment({"user_email": ACCOUNTS[0], "input": {"age": 40}})

    def headers(self, email):
        return {"Authorization": f"Bearer {auth.token_for({'email': email})}"}

    def test_signed_out_requests_are_rejected(self):
        for path in ("/api/diabetes/history", f"/api/diabetes/assessment/{self.record_id}"):
            self.assertEqual(self.client.get(path).status_code, 401, path)
            self.assertEqual(self.client.get(path, headers={"Authorization": "Bearer invalid"}).status_code, 401, path)
        self.assertEqual(self.client.post("/api/diabetes/predict", json={}).status_code, 401)

    def test_owner_reads_their_records(self):
        history = self.client.get("/api/diabetes/history", headers=self.headers(ACCOUNTS[0]))
        self.assertEqual([item["id"] for item in history.json()], [self.record_id])
        detail = self.client.get(f"/api/diabetes/assessment/{self.record_id}", headers=self.headers(ACCOUNTS[0]))
        self.assertEqual(detail.status_code, 200)

    def test_other_accounts_cannot_read_them(self):
        history = self.client.get("/api/diabetes/history", headers=self.headers(ACCOUNTS[1]))
        self.assertEqual(history.json(), [])
        detail = self.client.get(f"/api/diabetes/assessment/{self.record_id}", headers=self.headers(ACCOUNTS[1]))
        self.assertEqual(detail.status_code, 404)


if __name__ == "__main__":
    unittest.main()
